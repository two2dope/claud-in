// Timers e pomodoro: carregar, salvar, iniciar, pausar, reiniciar, cancelar e avisar quando acaba.

import { atom, read, update } from 'claude-code'

import { speak } from './fala'

export type Timer = { label: string; endsAt: number; ms?: number; id?: string; paused?: number }
export const idOf = (t: Timer) => t.id ?? String(t.endsAt)
const timers = atom({ plugin: 'claudin', key: 'timers' } as const, [] as Timer[])
const tick = atom({ plugin: 'claudin', key: 'tick' } as const, 0)

// Timers: guardados em $.store com o instante de término, então sobrevivem a um recarregamento do mod.
export async function loadTimers($: any) {
  const raw = await $.store.get('timers')
  const list: Timer[] = Array.isArray(raw)
    ? raw.filter((t: any) => t && typeof t.label === 'string' && typeof t.endsAt === 'number')
    : []
  await update($, timers, () => list)
}

export async function saveTimers($: any, list: Timer[]) {
  await $.store.set('timers', list)
  await update($, timers, () => list)
}

export async function startTimer($: any, label: string, minutes: number) {
  const now = await $.clock.now()
  const cur = await read($, timers)
  const id = `${now}-${Math.floor(Math.random() * 1e6)}`
  await saveTimers($, [...cur, { label, endsAt: now + minutes * 60000, ms: minutes * 60000, id }])
  await speak($, 'ok', `${label.charAt(0).toUpperCase()}${label.slice(1)} iniciado.`)
}

// A cada passo do relógio: dispara os timers vencidos (o aviso atravessa os modos silenciosos, é pedido do usuário)
// e redesenha o tempo restante enquanto houver timer ativo.
// Toca sounds/timer.wav. $.audio.play não toca no Windows, então usa o SoundPlayer do PowerShell, sem esperar o fim.
export function playChime($: any) {
  const path = `${$.plugin.root}/sounds/timer.wav`.split("'").join("''")
  $.process
    .run(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', `(New-Object Media.SoundPlayer '${path}').PlaySync()`], { timeoutMs: 15000 })
    .catch(() => {})
}

export async function checkTimers($: any) {
  const cur = await read($, timers)
  const running = cur.filter(t => t.paused === undefined)
  if (running.length === 0) return
  const now = await $.clock.now()
  const due = running.filter(t => t.endsAt <= now)
  if (due.length === 0) {
    await update($, tick, () => now)
    return
  }
  let rest = cur.filter(t => !due.includes(t))
  for (const t of due) {
    playChime($)
    await speak($, 'alert', t.label.startsWith('pomodoro') ? `${t.label}: acabou.` : `⏰ ${t.label}: acabou.`)
    if (t.label.startsWith('pomodoro')) rest = [...rest, { label: 'pausa 5 min', endsAt: now + 5 * 60000, ms: 5 * 60000, id: `${now}-pausa` }]
  }
  await saveTimers($, rest)
}

// Duração original do timer; os guardados antes desta versão não têm `ms`, então lê os minutos do rótulo.
const durationOf = (t: Timer) => t.ms ?? (Number(/(\d+)\s*min/.exec(t.label)?.[1] ?? 0) * 60000)

export async function cancelTimer($: any, id: string) {
  const cur = await read($, timers)
  const gone = cur.find(t => idOf(t) === id)
  await saveTimers($, cur.filter(t => idOf(t) !== id))
  if (gone) await speak($, 'idle', `${gone.label} cancelado.`)
}

export async function restartTimer($: any, id: string) {
  const cur = await read($, timers)
  const t = cur.find(x => idOf(x) === id)
  const ms = t ? durationOf(t) : 0
  if (!t || ms <= 0) return
  const now = await $.clock.now()
  await saveTimers($, cur.map(x => (idOf(x) === id ? { ...x, id, endsAt: now + ms, ms, paused: undefined } : x)))
  await speak($, 'ok', `${t.label} reiniciado.`)
}

// Pausa guarda o tempo que falta; retomar recalcula o término a partir de agora.
export async function pauseTimer($: any, id: string) {
  const cur = await read($, timers)
  const t = cur.find(x => idOf(x) === id)
  if (!t) return
  const now = await $.clock.now()
  const resume = t.paused !== undefined
  await saveTimers(
    $,
    cur.map(x =>
      idOf(x) !== id
        ? x
        : resume
          ? { ...x, id, endsAt: now + (x.paused ?? 0), paused: undefined }
          : { ...x, id, paused: Math.max(0, x.endsAt - now) },
    ),
  )
  await speak($, 'idle', `${t.label} ${resume ? 'retomado' : 'pausado'}.`)
}

export function readTick($: any) {
  return read($, tick)
}

export function readTimers($: any) {
  return read($, timers)
}
