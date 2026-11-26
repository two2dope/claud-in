// A Agenda: prazos, lembretes recorrentes e o aviso do dia.

import { atom, read, update } from 'claude-code'

import { mergeDeadlines } from '../cofre'
import { dayKey, dayLabel, daysLabel, daysUntil, pad2, parseDeadline, parseReminder, type Deadline, type Reminder } from '../datas'
import { short } from '../texto'
import { cofreHotLine, readCofreDeadlines } from './cofre'
import { speak } from './fala'
import { playChime, readTimers } from './tempo'

const reminders = atom({ plugin: 'claudin', key: 'reminders' } as const, [] as Reminder[])
const deadlines = atom({ plugin: 'claudin', key: 'deadlines' } as const, [] as Deadline[])
const ddText = atom({ plugin: 'claudin', key: 'ddText' } as const, '')

export async function loadDeadlines($: any) {
  const raw = await $.store.get('deadlines')
  const list: Deadline[] = Array.isArray(raw)
    ? raw.filter((x: any) => x && typeof x.id === 'string' && typeof x.date === 'string' && typeof x.title === 'string')
    : []
  await update($, deadlines, () => list)
}

async function saveDeadlines($: any, list: Deadline[]) {
  await $.store.set('deadlines', list)
  await update($, deadlines, () => list)
}

async function addDeadline($: any, text: string) {
  const now = await $.clock.now()
  const parsed = parseDeadline(text, now)
  if (!parsed) return speak($, 'idle', 'Não entendi a data. Use 05/11 título ou 2026-11-05 título.')
  const cur = await read($, deadlines)
  if (cur.some(d => d.date === parsed.date && d.title.trim().toLowerCase() === parsed.title.trim().toLowerCase())) {
    await update($, ddText, () => '')
    return speak($, 'idle', 'Esse prazo já está na Agenda.')
  }
  await saveDeadlines($, [...cur, { id: `${now}-${Math.floor(Math.random() * 1e6)}`, ...parsed }])
  await update($, ddText, () => '')
  await speak($, 'ok', `Prazo salvo: ${parsed.title} (${dayLabel(daysUntil(parsed.date, now))}).`)
}

export async function removeDeadline($: any, id: string) {
  const cur = await read($, deadlines)
  await saveDeadlines($, cur.filter(d => d.id !== id))
}

export async function loadReminders($: any) {
  const raw = await $.store.get('reminders')
  const list: Reminder[] = Array.isArray(raw)
    ? raw.filter((r: any) => r && typeof r.id === 'string' && typeof r.title === 'string' && Array.isArray(r.days))
    : []
  await update($, reminders, () => list)
}

async function saveReminders($: any, list: Reminder[]) {
  await $.store.set('reminders', list)
  await update($, reminders, () => list)
}

// Dispara o lembrete uma vez por dia, a partir da hora marcada. Se o app abrir depois da hora, ainda dispara no mesmo dia.
export async function checkReminders($: any) {
  const cur = await read($, reminders)
  if (cur.length === 0) return
  const now = await $.clock.now()
  const d = new Date(now)
  const today = dayKey(d)
  const minutes = d.getHours() * 60 + d.getMinutes()
  const due = cur.filter(r => r.days.includes(d.getDay()) && minutes >= r.hh * 60 + r.mm && r.last !== today)
  if (due.length === 0) return
  for (const r of due) {
    const late = minutes - (r.hh * 60 + r.mm) > 5
    playChime($)
    await speak($, 'alert', `🔁 ${r.title}${late ? ` (era ${pad2(r.hh)}:${pad2(r.mm)})` : ''}`)
  }
  await saveReminders($, cur.map(r => (due.includes(r) ? { ...r, last: today } : r)))
}

// Uma entrada só: o texto vira lembrete (tem hora) ou prazo (tem data).
export async function addEntry($: any, text: string) {
  const r = parseReminder(text)
  if (r) {
    const now = await $.clock.now()
    const cur = await read($, reminders)
    await saveReminders($, [...cur, { id: `${now}-${Math.floor(Math.random() * 1e6)}`, ...r }])
    await update($, ddText, () => '')
    await speak($, 'ok', `Lembrete salvo: ${pad2(r.hh)}:${pad2(r.mm)} ${daysLabel(r.days)} · ${r.title}.`)
    return
  }
  await addDeadline($, text)
}

export async function removeReminder($: any, id: string) {
  const cur = await read($, reminders)
  await saveReminders($, cur.filter(r => r.id !== id))
}

// Saudação do dia: prazos atrasados, de hoje e de amanhã, lembretes de hoje e timers pausados. Uma vez por dia.
export async function greetToday($: any, force: boolean) {
  const now = await $.clock.now()
  const d = new Date(now)
  const today = dayKey(d)
  if (!force && (await $.store.get('lastGreeting')) === today) return
  const local = await read($, deadlines)
  const dl = mergeDeadlines(local, await readCofreDeadlines($))
  const rm = await read($, reminders)
  const tm = await readTimers($)
  const over = dl.filter(x => daysUntil(x.date, now) < 0)
  const hoje = dl.filter(x => daysUntil(x.date, now) === 0)
  const amanha = dl.filter(x => daysUntil(x.date, now) === 1)
  const rToday = rm.filter(r => r.days.includes(d.getDay()))
  const paused = tm.filter(t => t.paused !== undefined)
  const names = (l: Deadline[]) => l.slice(0, 2).map(x => short(x.title, 18)).join(', ')
  const parts = [
    over.length ? `${over.length} atrasado${over.length > 1 ? 's' : ''} (${names(over)})` : '',
    hoje.length ? `hoje: ${names(hoje)}` : '',
    amanha.length ? `amanhã: ${names(amanha)}` : '',
    rToday.length ? `${rToday.length} lembrete${rToday.length > 1 ? 's' : ''} hoje` : '',
    paused.length ? `${paused.length} timer pausado` : '',
    await cofreHotLine($, today),
  ].filter(Boolean)
  if (parts.length === 0) {
    await $.store.set('lastGreeting', today)
    if (force) await speak($, 'idle', 'Nada pendente na agenda.')
    return
  }
  const hour = d.getHours()
  const hi = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  // O alerta vem só dos prazos digitados no Claudin; um prazo do cofre (espelho) não fura meditar nem cigarro.
  const urgent = local.some(x => daysUntil(x.date, now) <= 0)
  const spoken = await speak($, urgent ? 'alert' : 'idle', `${hi}. ${parts.join(' · ')}.`)
  // Saudação engolida por um modo calmo não conta como dada: volta na próxima sessão.
  if (spoken) await $.store.set('lastGreeting', today)
}

export function readDdText($: any) {
  return read($, ddText)
}

export function updateDdText($: any, change: (value: typeof ddText.initial) => typeof ddText.initial) {
  return update($, ddText, change)
}

export function readDeadlines($: any) {
  return read($, deadlines)
}

export function readReminders($: any) {
  return read($, reminders)
}
