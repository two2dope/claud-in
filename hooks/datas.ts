// Datas da Agenda e do Timer: contagem em dias, leitura de prazos e de lembretes. Tudo puro (sem `$`).
export type Reminder = { id: string; hh: number; mm: number; days: number[]; title: string; last?: string }
export type Deadline = { id: string; date: string; title: string }

// Prazos e datas importantes: guardados em $.store, com contagem regressiva em dias.
export const pad2 = (n: number) => String(n).padStart(2, '0')
export const dayStart = (ms: number) => {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}
export const daysUntil = (date: string, nowMs: number) => {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((new Date(y!, m! - 1, d!).getTime() - dayStart(nowMs)) / 86400000)
}
export const dayLabel = (n: number) => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n < 0 ? `atrasado ${-n}d` : `D-${n}`)

// Aceita "2026-11-05 título", "05/11/2026 título", "05/11 título" (próxima ocorrência), "hoje" e "amanhã".
export function parseDeadline(text: string, nowMs: number): { date: string; title: string } | null {
  const t = text.trim()
  const today = new Date(dayStart(nowMs))
  const fmt = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(.+)$/.exec(t)
  if (m) return valid(+m[1]!, +m[2]!, +m[3]!, m[4]!)
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(.+)$/.exec(t)
  if (m) return valid(+m[3]!, +m[2]!, +m[1]!, m[4]!)
  m = /^(\d{1,2})\/(\d{1,2})\s+(.+)$/.exec(t)
  if (m) {
    const first = valid(today.getFullYear(), +m[2]!, +m[1]!, m[3]!)
    if (first && daysUntil(first.date, nowMs) >= 0) return first
    return valid(today.getFullYear() + 1, +m[2]!, +m[1]!, m[3]!)
  }
  m = /^(hoje|amanhã|amanha)\s+(.+)$/i.exec(t)
  if (m) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + (m[1]!.toLowerCase() === 'hoje' ? 0 : 1))
    return { date: fmt(d), title: m[2]! }
  }
  return null
  function valid(y: number, mo: number, d: number, title: string) {
    const dt = new Date(y, mo - 1, d)
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null
    return { date: fmt(dt), title }
  }
}

// Lembretes recorrentes: "09:00 título" (todo dia), "seg-sex 18:00 título" ou um dia ("qua 9h título").
const DAY_NAMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`

export function parseReminder(text: string): Omit<Reminder, 'id'> | null {
  const m = /^(?:(seg-sex|dom|seg|ter|qua|qui|sex|sab|sáb)\s+)?(\d{1,2})(?::(\d{2})|h(\d{2})?)\s+(.+)$/i.exec(text.trim())
  if (!m) return null
  const hh = +m[2]!
  const mm = +(m[3] ?? m[4] ?? 0)
  if (hh > 23 || mm > 59) return null
  const tag = (m[1] ?? '').toLowerCase().replace('sáb', 'sab')
  const days = tag === 'seg-sex' ? [1, 2, 3, 4, 5] : tag ? [DAY_NAMES.indexOf(tag)] : [0, 1, 2, 3, 4, 5, 6]
  return { hh, mm, days, title: m[5]! }
}

export const daysLabel = (days: number[]) =>
  days.length === 7 ? 'todo dia' : days.join() === '1,2,3,4,5' ? 'seg-sex' : days.map(d => DAY_NAMES[d]).join(',')

export const fmtLeft = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
