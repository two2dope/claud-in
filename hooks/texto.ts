// Recortes de texto usados nas falas e nas listas. Puro (sem `$`).
export const baseName = (n: string) => n.split(':').pop() ?? n

export const short = (s: unknown, n = 38) =>
  typeof s === 'string' ? (s.length > n ? s.slice(0, n - 1) + '…' : s) : ''
export const base = (p: unknown) => short(typeof p === 'string' ? p.split(/[\\/]/).pop() : '')
