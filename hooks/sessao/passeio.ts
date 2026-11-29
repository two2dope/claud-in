// O passeio: o relógio de 1,5 s que confere timers, lembretes e frota e move o Claudin.

import { atom, read, update } from 'claude-code'

import type { Mood, Say, Walk } from '../../types'
import { standAt } from '../cenario'
import { checkReminders } from './agenda'
import { readMode, readSay, updateMode, updateSay } from './fala'
import { syncFleet } from './frota'
import { readCenario } from './qg'
import { checkTimers } from './tempo'

const walk = atom({ plugin: 'claudin', key: 'walk' } as const, { x: 0, dir: 1 } as Walk)

export const MAX_X = 36
// No QG o passeio cobre a sala inteira: walk.x (0 a MAX_X) vira a fração SCENE_X0 + SCENE_SPAN * x / MAX_X da faixa.
export const SCENE_X0 = 0.08
export const SCENE_SPAN = 0.84
// Trabalhando, o Claudin vai até o canto da sala que combina com o que faz (fração da largura da faixa).
const SCENE_AT: Partial<Record<Mood, number>> = { code: 0.44, run: 0.776, read: 0.27, search: 0.6, think: 0.66, alert: 0.84 }

// Passeia pela faixa enquanto está parado.
export async function stroll($: any) {
  await checkTimers($)
  await checkReminders($)
  await syncFleet($)
  const m = await readMode($)
  if (m.kind === 'cigarro' && (await $.clock.now()) >= m.until) {
    await updateMode($, () => ({ kind: 'normal', until: 0 }))
    await updateSay($, (s: Say): Say => ({ mood: 'ok', text: 'De volta.', seq: s.seq + 1 }))
    return
  }
  if (m.kind === 'meditar' || m.kind === 'cigarro') return
  const s = await readSay($)
  // No QG o Claudin anda até um objetivo: o canto do que está fazendo ou o objeto clicado. Chegando, fica um pouco.
  if (await readCenario($)) {
    const at = SCENE_AT[s.mood as Mood]
    const workGoal = at === undefined ? undefined : Math.round(((standAt(at) - SCENE_X0) / SCENE_SPAN) * MAX_X)
    if (workGoal === undefined && s.mood !== 'idle' && s.mood !== 'ok') return
    // Só grava quando a posição muda: cada gravação redesenha o painel inteiro, com a faixa do QG.
    const w0 = await read($, walk)
    const w1 = stepToward(w0, workGoal ?? w0.goal)
    if (w1.x !== w0.x || w1.dir !== w0.dir || w1.goal !== w0.goal) await update($, walk, () => w1)
    return
  }
  if (s.mood !== 'idle' && s.mood !== 'ok') return
  await update($, walk, (w: Walk) => {
    const x = w.x + w.dir * 3
    return x >= MAX_X ? { x: MAX_X, dir: -1 } : x <= 0 ? { x: 0, dir: 1 } : { x, dir: w.dir }
  })
}

// Um passo no QG: rumo ao objetivo (mais ligeiro), parado um tempo ao chegar, ou passeando de borda a borda.
// A pausa ao chegar conta fora do estado (restLeft): contar no estado redesenharia o painel a cada passo parado.
let restLeft = 0
function stepToward(w: Walk, goal: number | undefined): Walk {
  if (goal !== undefined) {
    const d = goal - w.x
    if (Math.abs(d) <= 4) {
      restLeft = 6 // chegou: fica uns 9 s de frente para o objeto
      return { x: goal, dir: w.dir }
    }
    return { x: w.x + Math.sign(d) * 4, dir: Math.sign(d), goal }
  }
  if (restLeft > 0) {
    restLeft--
    return w
  }
  const x = w.x + w.dir * 2
  return x >= MAX_X ? { x: MAX_X, dir: -1 } : x <= 0 ? { x: 0, dir: 1 } : { x, dir: w.dir }
}

export function readWalk($: any) {
  return read($, walk)
}

// Manda o Claudin até um ponto do QG (fração da largura); o passo acontece no passeio e ele fica um pouco por lá.
export async function andarAte($: any, cx: number) {
  const goal = Math.round(Math.max(0, Math.min(1, (standAt(cx) - SCENE_X0) / SCENE_SPAN)) * MAX_X)
  const w = await read($, walk)
  if (w.goal !== goal && w.x !== goal) await update($, walk, (): Walk => ({ x: w.x, dir: goal >= w.x ? 1 : -1, goal }))
}
