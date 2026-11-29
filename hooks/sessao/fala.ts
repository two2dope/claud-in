// O que o Claudin diz: o balão, o registro das últimas falas, o modo de pausa e a ação oferecida.

import { atom, read, update } from 'claude-code'

import type { Action, Mode, ModeKind, Mood, Say } from '../../types'

const say = atom({ plugin: 'claudin', key: 'say' } as const, {
  mood: 'idle',
  text: 'Online. Monitorando.',
  seq: 0,
} as Say)
const log = atom({ plugin: 'claudin', key: 'log' } as const, [] as string[])
const mode = atom({ plugin: 'claudin', key: 'mode' } as const, { kind: 'normal', until: 0 } as Mode)
const action = atom({ plugin: 'claudin', key: 'action' } as const, null as Action | null)
// O botão de uma falha: fica no balão até o fim do turno, mesmo com falas novas por cima.
const pinned = atom({ plugin: 'claudin', key: 'pinned' } as const, null as Action | null)
const MODE_LINE: Record<ModeKind, string> = {
  normal: 'Modo normal.',
  cafe: 'Café na mão. Pode mandar.',
  cigarro: 'Pausa de 10 min. Só aviso de erro ou risco.',
  meditar: 'Meditando. Só aviso de erro ou risco.',
  thuglife: 'Thug life. Sem pressa, sem drama.',
}
const BREAK_MS = 10 * 60 * 1000

// Em meditar e cigarro o Claudin só fala de erro ou risco; o resto vai só para o histórico.
// Devolve true quando a fala saiu; nos modos calmos só erro e alerta falam, o resto fica só no histórico.
export async function speak($: any, mood: Mood, text: string, act: Action | null = null): Promise<boolean> {
  await update($, log, (l: string[]) => [...l, text].slice(-6))
  const m = await read($, mode)
  if ((m.kind === 'meditar' || m.kind === 'cigarro') && mood !== 'err' && mood !== 'alert') return false
  const held = await read($, pinned)
  await update($, action, () => act ?? held)
  await update($, say, (s: Say) => ({ mood, text, seq: s.seq + 1 }))
  return true
}

export async function setMode($: any, kind: ModeKind) {
  const now = await $.clock.now()
  await update($, mode, () => ({ kind, until: kind === 'cigarro' ? now + BREAK_MS : 0 }))
  await update($, say, (s: Say): Say => ({ mood: 'idle', text: MODE_LINE[kind], seq: s.seq + 1 }))
}

export function readAction($: any) {
  return read($, action)
}

export function updateAction($: any, change: (value: typeof action.initial) => typeof action.initial) {
  return update($, action, change)
}

export function pinAction($: any, act: Action | null) {
  return update($, pinned, () => act)
}

// Botão usado: sai do balão e, se era o da falha, não volta com a próxima fala.
export async function releaseAction($: any, used: Action) {
  await update($, pinned, (p: Action | null) => (p?.text === used.text ? null : p))
  await update($, action, () => null)
}

export function readLog($: any) {
  return read($, log)
}

export function readMode($: any) {
  return read($, mode)
}

export function updateMode($: any, change: (value: typeof mode.initial) => typeof mode.initial) {
  return update($, mode, change)
}

export function readSay($: any) {
  return read($, say)
}

export function updateSay($: any, change: (value: typeof say.initial) => typeof say.initial) {
  return update($, say, change)
}
