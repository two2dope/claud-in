// QG do Claudin no Mangue: a faixa de pixel art atrás do mascote. Tudo aqui é puro (sem `$`): a luz por hora do
// relógio, o relógio de parede que só mostra o pomodoro e os pontos que abrem as abas da caixa de ferramentas.
// A imagem e o que se acrescenta a ela vão num ÚNICO SVG: o desktop mede o layout em células, e dois elementos
// empilhados deixam uma emenda.

import { contextLevel } from './contexto'
import { VECTOR_ICON, VECTOR_SIDE } from './icones-vetor'

export const QG_LIMIT = 131072 // caracteres que o Svg do mod aceita

// Ponto do QG: o retângulo do objeto na imagem (fração da largura e da altura), a aba que abre, o ícone que é o botão
// e o centro onde ele fica (cx, cy). `always` deixa o ícone aceso; os outros ficam apagados até o ponteiro passar.
export type Spot = { id: 'sobre' | 'cola' | 'ajustes' | 'prompts' | 'luz' | 'neon' | 'skin' | 'cofre' | 'agenda' | 'tempo' | 'servidor'; tab: string; label: string; name: string; pin: string; cx: number; cy: number; always?: boolean; size?: number; tag?: [number, number]; x0: number; y0: number; x1: number; y1: number }

export const SPOTS: Spot[] = [
  { id: 'sobre', tab: 'sobre', label: 'Placa de madeira: sobre o Claudin', name: 'Sobre', pin: 'ℹ️', cx: 0.124, cy: 0.39, x0: 0.1, y0: 0.12, x1: 0.158, y1: 0.62 },
  { id: 'ajustes', tab: 'ajustes', label: 'Bancada de ferramentas: os ajustes do Claudin', name: 'Ajustes', pin: '⚙️', cx: 0.248, cy: 0.769, x0: 0.165, y0: 0.33, x1: 0.27, y1: 0.8 },
  { id: 'cola', tab: 'comandos', label: 'Pastas de skills da prateleira: a Cola da oficina', name: 'Cola', pin: '📚', cx: 0.216, cy: 0.12, x0: 0.16, y0: 0.0, x1: 0.28, y1: 0.279 },
  { id: 'neon', tab: '', label: 'Globo de plasma ao lado da terceira cadeira: o modo neon', name: 'Neon', pin: '🔮', cx: 0.538, cy: 0.655, always: true, size: 11, x0: 0.525, y0: 0.58, x1: 0.552, y1: 0.75 },
  { id: 'luz', tab: '', label: 'Quadro da lua: acende e apaga a luz da sala', name: 'Luz', pin: '🌙', cx: 0.574, cy: 0.146, always: true, size: 7.5, x0: 0.556, y0: 0.07, x1: 0.592, y1: 0.25 },
  { id: 'cofre', tab: 'cofre', label: 'Cofre: o cofre de contexto', name: 'Cofre', pin: '🔐', cx: 0.584, cy: 0.452, x0: 0.553, y0: 0.318, x1: 0.614, y1: 0.589 },
  { id: 'prompts', tab: 'prompts', label: 'Livros deitados da prateleira: os prompts prontos', name: 'Prompts', pin: '💬', cx: 0.687, cy: 0.097, x0: 0.64, y0: 0.04, x1: 0.71, y1: 0.25 },
  { id: 'agenda', tab: 'prazos', label: 'Calendário: a Agenda', name: 'Agenda', pin: '📅', cx: 0.689, cy: 0.424, x0: 0.6285, y0: 0.318, x1: 0.705, y1: 0.576 },
  { id: 'servidor', tab: 'acoes', label: 'Servidor: ações e janela de contexto', name: 'Ações', pin: '⚡', cx: 0.776, cy: 0.81, size: 7.5, x0: 0.725, y0: 0.252, x1: 0.797, y1: 0.935 },
  { id: 'tempo', tab: 'tempo', label: 'Relógio: o pomodoro', name: 'Tempo', pin: '⏱', cx: 0.841, cy: 0.207, x0: 0.818, y0: 0.103, x1: 0.866, y1: 0.31 },
  { id: 'skin', tab: '', label: 'Caranguejo da porta: troca a skin do Claudin', name: 'Skin', pin: '🦀', cx: 0.845, cy: 0.572, always: true, x0: 0.818, y0: 0.42, x1: 0.872, y1: 0.93 },
]

// Onde o Claudin pode parar: perto do caranguejo da porta ele passa para a direita, para não cobrir o botão.
export const standAt = (cx: number): number => {
  const door = SPOTS.find(s => s.id === 'skin')!.cx
  return Math.abs(cx - door) < 0.065 ? door + 0.07 : cx
}

// Porcentagens CSS de uma zona, para o desktop pôr o retângulo clicável sobre o objeto.
// Inteiro: o motor só aceita porcentagem inteira ("12%"), e 1% da faixa é menos de um objeto.
export const pct = (f: number): string => `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%`

// As quatro bancadas, onde as miniaturas da frota ficam em pé (fração da largura).
export const STATIONS = [0.378, 0.467, 0.563, 0.658]
// Um ponto por bancada, no corpo da miniatura: só existe com um agente sentado nela e abre a aba da frota.
export const BENCH_SPOTS = STATIONS.map((cx, i) => ({ id: `bancada-${i}`, tab: 'frota', cx, cy: 0.82 }))
// O que um botão do QG precisa saber para se posicionar.
export type Hotspot = { id: string; cx: number; cy: number }
// Linha do chão onde as miniaturas pisam (fração da altura).
export const FLOOR_Y = 0.92

// O relógio de parede, em frações da imagem: centro e raio horizontal (a imagem é 360x76).
const CLOCK = { cx: 303.0 / 360, cy: 15.2 / 76, r: 7.8 }
// Lanternas (fração da largura e da altura): é por onde a luz sai à noite.
const LAMPS: [number, number][] = [
  [0.292, 0.138],
  [0.339, 0.055],
  [0.482, 0.055],
  [0.536, 0.138],
  [0.717, 0.055],
]
// Raio da luz das lanternas (fração da largura): o buraco na escuridão e o brilho quente.
export const LAMP_HOLE = 0.07
export const LAMP_GLOW = 0.055
// Telas dos monitores (fração: x, y, largura, altura), que brilham à noite.
const SCREENS: [number, number, number, number][] = [
  [0.33, 0.14, 0.18, 0.2],
  [0.33, 0.38, 0.18, 0.2],
]

// Coluna da esquerda de uma miniatura de `cells` células, centrada na bancada.
export const stationCol = (i: number, cols: number, cells = 2): number => Math.max(0, Math.round((STATIONS[i] ?? 0) * cols - cells / 2))

// ── a luz do dia ──
export type Sky = { dark: number; warm: boolean; lamps: boolean }

// Escuridão ao longo do dia, em minutos desde a meia-noite: [minuto, escuridão de 0 a 1].
const DARK: [number, number][] = [
  [0, 0.62],
  [300, 0.6],
  [360, 0.38],
  [420, 0.1],
  [480, 0],
  [960, 0],
  [1020, 0.1],
  [1080, 0.28],
  [1140, 0.46],
  [1200, 0.58],
  [1440, 0.62],
]

export function skyAt(minutes: number): Sky {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes)) return { dark: 0, warm: false, lamps: false }
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440
  let dark = 0
  for (let i = 1; i < DARK.length; i++) {
    const [m0, d0] = DARK[i - 1]!
    const [m1, d1] = DARK[i]!
    if (m <= m1) {
      dark = d0 + ((d1 - d0) * (m - m0)) / (m1 - m0)
      break
    }
  }
  const warm = (m >= 330 && m <= 450) || (m >= 960 && m <= 1110) // amanhecer e fim da tarde
  return { dark: Math.round(dark * 1000) / 1000, warm, lamps: dark >= 0.3 }
}

// ── o relógio de parede: só o pomodoro ──
export type Pomo = { fraction: number }
type TimerLike = { label: string; endsAt: number; ms?: number; paused?: number }

// Quanto falta do primeiro pomodoro ativo (0 a 1 do total), ou null sem pomodoro. O total vem do rótulo ("pomodoro 25 min").
export function pomodoroOf(timers: TimerLike[], now: number): Pomo | null {
  const t = timers.find(x => /^pomodoro/i.test(x.label))
  if (!t) return null
  const minutes = Number(/(\d+)\s*min/i.exec(t.label)?.[1] ?? 25) || 25
  const total = t.ms && t.ms > 0 ? t.ms : minutes * 60_000 // o timer grava o total; sem ele vale o rótulo
  const left = t.paused !== undefined ? t.paused : t.endsAt - now
  return { fraction: Math.round(Math.max(0, Math.min(1, left / total)) * 1000) / 1000 }
}

// A fatia vermelha que falta, a partir das 12 horas no sentido horário. Cheia vira um disco; vazia, nada.
function wedge(w: number, h: number, fraction: number): string {
  if (!(fraction > 0)) return ''
  const cx = CLOCK.cx * w
  const cy = CLOCK.cy * h
  const rr = CLOCK.r - 2.4
  if (fraction >= 0.999) return `<circle class="pomo" cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${rr}" fill="#e0483a" shape-rendering="auto"/>`
  const a = fraction * Math.PI * 2
  const x = cx + rr * Math.sin(a)
  const y = cy - rr * Math.cos(a)
  const large = fraction > 0.5 ? 1 : 0
  return `<path class="pomo" d="M${cx.toFixed(2)} ${cy.toFixed(2)}L${cx.toFixed(2)} ${(cy - rr).toFixed(2)}A${rr} ${rr} 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z" fill="#e0483a" shape-rendering="auto"/>`
}

// Sem pomodoro, o relógio marca a hora do computador: ponteiro das horas curto e grosso, dos minutos longo.
function hands(w: number, h: number, minutes: number): string {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes)) return ''
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440
  const cx = CLOCK.cx * w
  const cy = CLOCK.cy * h
  const r = CLOCK.r - 2.4
  const hand = (turn: number, len: number, width: number) => {
    const a = turn * Math.PI * 2
    return `<line x1="${cx.toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx + len * Math.sin(a)).toFixed(2)}" y2="${(cy - len * Math.cos(a)).toFixed(2)}" stroke="#2b1a10" stroke-width="${width}" stroke-linecap="round"/>`
  }
  return `<g class="hands" shape-rendering="auto">${hand(((m / 60) % 12) / 12, r * 0.55, 1.1)}${hand((m % 60) / 60, r * 0.9, 0.7)}<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="0.7" fill="#e0483a"/></g>`
}

// ── os monitores: um painel com o que vale a pena ver da sessão ──
// Telas da parede (fração x0, y0, x1, y1), da esquerda para a direita e de cima para baixo.
export const MONITORS: [number, number, number, number][] = [
  [0.338, 0.187, 0.363, 0.28],
  [0.33, 0.333, 0.363, 0.495],
  [0.372, 0.333, 0.418, 0.495],
  [0.428, 0.333, 0.466, 0.495],
  [0.477, 0.333, 0.513, 0.495],
  [0.33, 0.533, 0.363, 0.682],
  [0.372, 0.533, 0.418, 0.682],
  [0.428, 0.533, 0.466, 0.682],
  [0.477, 0.533, 0.513, 0.682],
]

export type Panel = { model?: string; ctx?: number | null; tokens?: number; window?: number; usd?: number; limit5h?: number; limit7d?: number; agents?: number; tools?: number; levels?: number[]; cache?: number; raiox?: string }

// "claude-opus-5-5" vira "OPUS 5.5"; desconhecido, as primeiras letras.
export function modelShort(id: string | undefined): string {
  if (!id) return ''
  const m = /(opus|sonnet|haiku|fable)[-_ ]?(\d+)?(?:[-_.](\d{1,2})(?!\d))?/i.exec(id)
  if (!m) return id.replace(/^claude-/i, '').slice(0, 6).toUpperCase()
  return [m[1]!.toUpperCase(), m[2] ? (m[3] ? `${m[2]}.${m[3]}` : m[2]) : ''].filter(Boolean).join(' ')
}

export const kTokens = (n: number): string => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)))

// O painel em três monitores desenhados com moldura própria (não dependem do encaixe na arte), cada um com pouca
// coisa e letra grande: em cima modelo e contexto; no meio tokens, custo e limites; embaixo agentes e comandos.
export const DISPLAY: [number, number, number, number] = [0.37, 0.108, 0.512, 0.302]
export const DISPLAY_MID: [number, number, number, number] = [0.369, 0.318, 0.516, 0.484]
// O de baixo termina antes do encosto das cadeiras (topo em ~0,66).
export const DISPLAY_LOW: [number, number, number, number] = [0.369, 0.5, 0.516, 0.645]

const pad = (a: string, b: string, width: number) => {
  const gap = Math.max(1, width - a.length - b.length)
  return a + ' '.repeat(gap) + b
}

// As linhas de cada monitor, só com o que existe. Contexto e tokens são a exceção: com a sessão lida (há modelo) eles
// ficam com "--" quando o app não os entrega (logo após o /compact), para as telas e a letra não mudarem de tamanho.
export function panelLines(p: Panel): { top: string[]; mid: string[]; low: string[] } {
  const W = 16
  const model = modelShort(p.model)
  const ctx = typeof p.ctx === 'number' ? `CTX ${p.ctx}%` : model ? 'CTX --' : ''
  const tok = typeof p.tokens === 'number' ? `TOK ${kTokens(p.tokens)}` : model ? 'TOK --' : ''
  const usd = typeof p.usd === 'number' ? `$${p.usd.toFixed(2)}` : ''
  const l5 = typeof p.limit5h === 'number' ? `5H ${Math.round(p.limit5h)}%` : ''
  const l7 = typeof p.limit7d === 'number' ? `7D ${Math.round(p.limit7d)}%` : ''
  const top = [model, ctx].filter(Boolean)
  const mid = [tok || usd ? pad(tok, usd, W) : '', l5 || l7 ? pad(l5, l7, W) : ''].filter(Boolean)
  const low = typeof p.agents === 'number' || typeof p.tools === 'number' ? [pad(`AGT ${p.agents ?? 0}`, `CMD ${p.tools ?? 0}`, W)] : []
  return { top, mid, low }
}

// Cor do texto por nível (0 a 3, as faixas dos Ajustes): verde, amarelo, laranja, vermelho.
export const LEVEL_COLORS = ['#b9ffc8', '#ffe27a', '#ffa24d', '#ff6b5e']
const BAR_COLORS = ['#5fd08a', '#e6c84f', '#f08a3c', '#e8574a']
export const toneOf = (value: number | undefined, levels?: number[]): number =>
  typeof value === 'number' ? Math.min(levels ? contextLevel(value, levels) : contextLevel(value), LEVEL_COLORS.length - 1) : 0

// Um trecho de linha com a sua cor. No nível mais alto leva um "!" na frente: a cor sozinha não basta para todo mundo.
type Seg = { t: string; tone: number }
const mark = (t: string, tone: number): string => (tone >= 3 && t ? `!${t}` : t)
const segLine = (a: string, ta: number, b: string, tb: number, width: number): Seg[] => {
  const left = mark(a, ta)
  const right = mark(b, tb)
  const gap = Math.max(1, width - left.length - right.length)
  return [{ t: left, tone: ta }, { t: ' '.repeat(gap), tone: 0 }, { t: right, tone: tb }].filter(x => x.t)
}

// Um monitor desenhado: moldura, tela e as linhas centradas, com letra do maior tamanho que cabe.
// Cada linha é um texto de uma cor só ou uma lista de trechos, cada um na sua cor.
// Uma linha também pode alternar entre duas páginas (fade, 8 s) ou ser um letreiro que rola e para nas pontas.
// Tudo anima dentro do SVG (CSS), sem redesenho; o CSS das páginas e do letreiro entra em `css`.
type Line = string | Seg[] | { pages: (string | Seg[])[] } | { ticker: string }
const TICKER_VISIBLE = 16 // colunas que o letreiro mostra de uma vez; é o que conta para o tamanho da letra
const lineText = (l: string | Seg[]) => (typeof l === 'string' ? l.length : l.reduce((n, x) => n + x.t.length, 0))
const lineLen = (l: Line): number =>
  typeof l === 'string' || Array.isArray(l) ? lineText(l) : 'pages' in l ? Math.max(...l.pages.map(lineText), 1) : Math.min(l.ticker.length, TICKER_VISIBLE)
export const PAGES_CSS = '@keyframes pga{0%,44%{opacity:1}50%,94%{opacity:0}100%{opacity:1}}@keyframes pgb{0%,44%{opacity:0}50%,94%{opacity:1}100%{opacity:0}}.pga{animation:pga 8s infinite}.pgb{animation:pgb 8s infinite}'

function monitor(r: [number, number, number, number], lines: Line[], w: number, h: number, css: string[] = []): string {
  if (lines.length === 0) return ''
  const esc = (t: string) => t.replace(/[<>&]/g, '')
  const len = lineLen
  const [x0, y0, x1, y1] = r
  const X = x0 * w
  const Y = y0 * h
  const W = (x1 - x0) * w
  const H = (y1 - y0) * h
  const b = 1.2
  const longest = Math.max(...lines.map(len), 1)
  const fs = Math.min((W - 2 * b - 1.5) / (longest * 0.6), (H - 2 * b - 0.6) / (lines.length * 1.1))
  const cx = X + W / 2
  const block = lines.length * fs * 1.1
  const top = Y + b + (H - 2 * b - block) / 2 + fs * 0.88
  let out = `<rect x="${X.toFixed(1)}" y="${Y.toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="0.8" fill="#2a2d2b"/>`
  out += `<rect x="${(X + b).toFixed(1)}" y="${(Y + b).toFixed(1)}" width="${(W - 2 * b).toFixed(1)}" height="${(H - 2 * b).toFixed(1)}" fill="#03170a"/>`
  const bodyOf = (l: string | Seg[]) => (typeof l === 'string' ? esc(l) : l.map(x => `<tspan fill="${LEVEL_COLORS[x.tone]}">${esc(x.t)}</tspan>`).join(''))
  const textAt = (k: number, body: string, extra = '') =>
    `<text ${extra}x="${cx.toFixed(1)}" y="${(top + k * fs * 1.1).toFixed(1)}" font-size="${fs.toFixed(2)}" fill="${LEVEL_COLORS[0]}" text-anchor="middle" font-family="monospace" font-weight="700" xml:space="preserve">${body}</text>`
  lines.forEach((l, k) => {
    if (typeof l === 'string' || Array.isArray(l)) {
      out += textAt(k, bodyOf(l))
    } else if ('pages' in l) {
      // Duas páginas se revezam; com uma só, ela fica parada.
      const [a, b2] = l.pages
      if (a !== undefined && b2 !== undefined) {
        css.push(PAGES_CSS)
        out += `<g class="pga">${textAt(k, bodyOf(a))}</g><g class="pgb">${textAt(k, bodyOf(b2))}</g>`
      } else if (a !== undefined) out += textAt(k, bodyOf(a))
    } else {
      // Letreiro: cabendo, fica parado e centrado; passando, segura no começo, rola até o fim, segura e volta.
      const textLen = l.ticker.length * fs * 0.6
      const visible = W - 2 * b - 1.5
      const dist = textLen - visible
      if (dist <= 0) out += textAt(k, esc(l.ticker))
      else {
        const id = `tk${Math.round(x0 * 1000)}`
        css.push(`@keyframes ${id}{0%,22%{transform:translateX(0)}78%,100%{transform:translateX(-${dist.toFixed(1)}px)}}.${id}{animation:${id} 12s ease-in-out infinite alternate}`)
        out += `<clipPath id="c${id}"><rect x="${(X + b + 0.75).toFixed(1)}" y="${(Y + b).toFixed(1)}" width="${visible.toFixed(1)}" height="${(H - 2 * b).toFixed(1)}"/></clipPath>`
        out += `<g clip-path="url(#c${id})"><text class="${id}" x="${(X + b + 0.75).toFixed(1)}" y="${(top + k * fs * 1.1).toFixed(1)}" font-size="${fs.toFixed(2)}" fill="${LEVEL_COLORS[0]}" font-family="monospace" font-weight="700" xml:space="preserve">${esc(l.ticker)}</text></g>`
      }
    }
  })
  return out
}

export function panelSvg(p: Panel, working = false, w = 360, h = 76): string {
  const { top, mid, low } = panelLines(p)
  // A cor segue as faixas dos Ajustes (p.levels): contexto, limite de 5h e de 7 dias usam a mesma.
  const tCtx = toneOf(p.ctx ?? undefined, p.levels)
  const t5 = toneOf(p.limit5h, p.levels)
  const t7 = toneOf(p.limit7d, p.levels)
  const l5 = typeof p.limit5h === 'number' ? `5H ${Math.round(p.limit5h)}%` : ''
  const l7 = typeof p.limit7d === 'number' ? `7D ${Math.round(p.limit7d)}%` : ''
  const topLines: Line[] = top.map(l => (l.startsWith('CTX') ? [{ t: mark(l, tCtx), tone: tCtx }] : l))
  // No meio, a linha dos limites reveza com a taxa de cache quando as duas existem; embaixo, o raio-x rola.
  const cacheLine = typeof p.cache === 'number' ? `CACHE HIT ${Math.round(p.cache)}%` : ''
  const midLines: Line[] = mid.map(l => {
    if (!/^(5H|7D) /.test(l.trim())) return l
    const limits = segLine(l5, t5, l7, t7, 16)
    return cacheLine ? { pages: [limits, cacheLine] } : limits
  })
  if (cacheLine && !mid.some(l => /^(5H|7D) /.test(l.trim()))) midLines.push(cacheLine)
  const lowLines: Line[] = p.raiox && low.length > 0 ? [...low, { ticker: p.raiox }] : low
  const css: string[] = []
  let out = `<g class="panel" shape-rendering="auto">`
  out += monitor(DISPLAY, topLines, w, h)
  out += monitor(DISPLAY_MID, midLines, w, h, css)
  out += monitor(DISPLAY_LOW, lowLines, w, h, css)
  if (css.length) out += `<style>${[...new Set(css)].join('')}</style>`
  if (typeof p.ctx === 'number') {
    const [x0, , x1, y1] = DISPLAY
    const f = Math.max(0, Math.min(1, p.ctx / 100))
    out += `<rect x="${(x0 * w + 2.2).toFixed(1)}" y="${(y1 * h - 2.1).toFixed(1)}" width="${(((x1 - x0) * w - 4.4) * f).toFixed(2)}" height="0.5" fill="${BAR_COLORS[tCtx]}"/>`
  }
  if (working) {
    const [, y0, x1] = DISPLAY
    out += `<rect x="${(x1 * w - 3.2).toFixed(1)}" y="${(y0 * h + 2).toFixed(1)}" width="1.1" height="1.1" fill="#b9ffc8"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect>`
  }
  return out + '</g>'
}

// ── a vida do cenário: tudo animado dentro do SVG, sem custo de redesenho ──
// Desenhada por cima da escuridão: linhas de "código" nas telas da esquerda, LEDs do servidor e vaga-lumes verdes
// piscando pelas raízes do mangue.
// Classes de animação comuns: piscar em cinco ritmos (b0 a b4), crescer como linha de código (w) e pulsar (n).
const ANIM_CSS =
  '<style>@keyframes p{50%{opacity:.15}}@keyframes q{50%{opacity:1}}@keyframes s{0%{transform:scaleX(0)}60%,90%{transform:scaleX(1)}100%{transform:scaleX(0)}}' +
  '.b0{animation:p .7s infinite}.b1{animation:p 1.1s infinite}.b2{animation:p 1.5s infinite}.b3{animation:p 1.9s infinite}.b4{animation:p 2.4s infinite}' +
  '.w{transform-box:fill-box;transform-origin:left;animation:s 3s infinite}.n{opacity:.65;animation:q 2.2s infinite}' +
  '@keyframes v{0%,60%,100%{opacity:0}15%,45%{opacity:1}}.f0{animation:v 2s infinite}.f1{animation:v 2.7s infinite}.f2{animation:v 3.4s infinite}.f3{animation:v 4.1s infinite}</style>'

const SMALL_SCREENS = [MONITORS[1]!, MONITORS[5]!]
// Área dos LEDs no rack. A gaveta de baixo (de ~0,72 até o pé) fica sem LED: lá mora só o raio, aceso.
const SERVER = [0.737, 0.3, 0.785, 0.7]

export function ambientSvg(w = 360, h = 76, night = false): string {
  const f = (n: number) => n.toFixed(1)
  let out = '<g class="vida" shape-rendering="auto"><defs><filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="0.9"/></filter></defs>' + ANIM_CSS
  SMALL_SCREENS.forEach(([x0, y0, x1, y1], i) => {
    const X = x0 * w + 1.5
    const W = (x1 - x0) * w - 3
    const H = (y1 - y0) * h
    for (let l = 0; l < 3; l++) {
      const y = y0 * h + H * (0.28 + l * 0.22)
      const dur = 2.2 + ((i * 3 + l * 5) % 7) * 0.45
      const full = f(W * (0.45 + ((i + l) % 3) * 0.2))
      out += `<rect class="w" style="animation-duration:${dur.toFixed(1)}s" x="${f(X)}" y="${f(y)}" height="0.9" width="${full}" fill="#9dffb5" opacity=".75"/>`
    }
  })
  const [sx0, sy0, sx1, sy1] = SERVER as [number, number, number, number]
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 3; c++) {
      const x = (sx0 + ((sx1 - sx0) * (c + 0.5)) / 3) * w
      const y = (sy0 + ((sy1 - sy0) * (r + 0.5)) / 5) * h
      const color = (r + c) % 4 === 0 ? '#ffb347' : '#5dff8a'
      out += `<rect class="b${(r * 7 + c * 3) % 5}" x="${f(x)}" y="${f(y)}" width=".9" height=".9" fill="${color}"/>`
    }
  }
  // Vaga-lumes verdes: um halo borrado e um ponto, piscando fora de compasso; de dia, mais discretos.
  const paths = [
    'M10 20 q8 -6 14 4 t10 8 t-12 10 t-10 -12z',
    'M20 50 q10 -8 16 2 t-4 12 t-14 -6z',
    'M6 36 q6 -10 12 -2 t4 10 t-12 -2z',
    'M28 10 q6 4 2 10 t-10 2 t8 -12z',
    'M335 18 q-8 8 -14 0 t-8 10 t12 8 t10 -18z',
    'M345 46 q-10 6 -16 -2 t2 -10 t14 12z',
    'M352 30 q-6 -8 -12 -2 t-2 10 t14 -8z',
    'M326 58 q8 -4 12 2 t-4 8 t-8 -10z',
  ]
  // O piscar vem das classes f0 a f3 (CSS); de dia o grupo fica um pouco mais discreto.
  out += `<g opacity="${night ? 1 : 0.7}">`
  paths.forEach((d, i) => {
    out += `<g class="f${i % 4}" style="animation-delay:${(i * 0.37).toFixed(1)}s"><animateMotion path="${d}" dur="${(9 + i * 2.1).toFixed(1)}s" repeatCount="indefinite"/><circle r="2" fill="#7dff4a" opacity=".55" filter="url(#glow)"/><circle r=".75" fill="#e2ffb0"/></g>`
  })
  out += '</g>'
  return out + '</g>'
}

// ── modo neon: o segundo interruptor deixa a sala com cara de laboratório ──
// Um tom roxo por cima e tiras de neon (ciano e magenta) na prateleira, nas bancadas, no rack e no chão, pulsando.
// Trechos de neon na borda das bancadas (fração da largura), com vãos nas quatro cadeiras.
export const NEON_DESK: [number, number][] = [
  [0.315, 0.361],
  [0.409, 0.444],
  [0.491, 0.518],
  [0.532, 0.538],
  [0.584, 0.635],
  [0.683, 0.72],
]

export function neonSvg(w = 360, h = 76): string {
  const f = (n: number) => n.toFixed(1)
  const strip = (x0: number, y: number, x1: number, color: string, _dur: number) => {
    const a = `x1="${f(x0 * w)}" y1="${f(y * h)}" x2="${f(x1 * w)}" y2="${f(y * h)}" stroke="${color}"`
    return `<line ${a} stroke-width="5" opacity=".55" filter="url(#ng)"/><line class="n" ${a} stroke-width="1" stroke-linecap="round"/>`
  }
  let out = `<g class="neon" shape-rendering="auto"><defs><filter id="ng" x="-20%" y="-400%" width="140%" height="900%"><feGaussianBlur stdDeviation="2"/></filter></defs>`
  // Um tom roxo leve e uma luz rosada clara por cima: a sala fica colorida, não escura.
  out += `<rect width="${w}" height="${h}" fill="#3b0a6e" opacity=".14"/><rect width="${w}" height="${h}" fill="#ff9be8" opacity=".07"/>`
  // Sob as duas prateleiras, só entre as mãos-francesas.
  out += strip(0.176, 0.33, 0.257, '#00f0ff', 2.6)
  out += strip(0.576, 0.272, 0.684, '#00f0ff', 2.4)
  // Borda das bancadas, com vãos onde ficam as cadeiras.
  for (const [a, b] of NEON_DESK) out += strip(a, 0.766, b, '#ff2bd6', 2.1)
  // Faixas horizontais no rack do servidor.
  for (const y of [0.375, 0.47, 0.56, 0.655]) out += strip(0.743, y, 0.786, '#00f0ff', 1.8) // a gaveta do raio fica sem neon
  // Rodapé: só no assoalho do deck, da rampa (em frente à bancada de ferramentas) até a porta; nada sobre a rampa
  // nem nas margens do mangue.
  out += strip(0.3, 0.955, 0.892, '#a84bff', 3.3)
  return out + '</g>'
}

// Ícones do QG: vetores de VECTOR_SIDE x VECTOR_SIDE (hooks/icones-vetor.ts), desenhada com ICON_UNITS de lado no centro
// marcado de cada ponto (ou `size`). O relógio não tem ícone: ele é o próprio.
export const ICON_UNITS = 9
// Arte de cada ponto (o mesmo desenho das fichas da caixa de ferramentas).
export const SPOT_ART: Record<Spot['id'], string> = { sobre: 'sobre', cola: 'cola', ajustes: 'ajustes', prompts: 'prompts', luz: 'lua', neon: 'neon', skin: 'frota', cofre: 'cofre', agenda: 'prazos', tempo: '', servidor: 'acoes' }
// Brilho atrás do ícone: uma cópia borrada e pulsando. O raio do servidor brilha sempre (ligado); a lua do quadro,
// só com a luz apagada.
const glowing = (id: Spot['id'], lightsOff: boolean) => id === 'servidor' || (id === 'luz' && lightsOff)
export function iconsSvg(w = 360, h = 76, lightsOff = false): string {
  let out = '<g class="icones"><defs><filter id="ig" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.4"/><feComponentTransfer><feFuncA type="linear" slope="3.5"/></feComponentTransfer></filter></defs>'
  for (const sp of SPOTS) {
    const art = VECTOR_ICON[SPOT_ART[sp.id]]
    if (!art) continue
    const u = sp.size ?? ICON_UNITS
    const x = sp.cx * w - u / 2
    const y = sp.cy * h - u / 2
    const t = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(u / VECTOR_SIDE).toFixed(4)})"`
    // O brilho reaproveita o desenho com <use> (que leva junto o transform do grupo), atrás dele, em vez de repetir o
    // desenho: a faixa vive no limite de caracteres.
    if (glowing(sp.id, lightsOff)) out += `<use href="#i-${sp.id}" class="n" filter="url(#ig)"/><g id="i-${sp.id}" ${t}>${art}</g>`
    else out += `<g ${t}>${art}</g>`
  }
  return out + '</g>'
}

// Um véu escuro bem leve na imagem toda, para o Claudin e as miniaturas se destacarem do fundo.
export const VEIL = 0.1

// ── a imagem com luz e relógio ──
export type QgState = { w: number; h: number; minutes: number; pomo: Pomo | null; lightsOff?: boolean; neon?: boolean; panel?: Panel | null; working?: boolean }

// O monitor pequeno de cima à esquerda pulsa em coral enquanto há agentes.
export function fleetPulse(agents: number, w = 360, h = 76): string {
  if (!(agents > 0)) return ''
  const [x0, y0, x1, y1] = MONITORS[0]!
  return `<rect class="pulse" x="${(x0 * w).toFixed(1)}" y="${(y0 * h).toFixed(1)}" width="${((x1 - x0) * w).toFixed(1)}" height="${((y1 - y0) * h).toFixed(1)}" fill="#ff8a5c" opacity=".2" shape-rendering="auto"><animate attributeName="opacity" values=".1;.55;.1" dur="1.2s" repeatCount="indefinite"/></rect>`
}

function lightBody(w: number, h: number, sky0: Sky, lightsOff = false): string {
  // Luz apagada: de dia a sala escurece um pouco; à noite as lanternas não abrem a escuridão.
  const sky: Sky = lightsOff ? { ...sky0, dark: Math.min(0.75, sky0.dark + 0.18), lamps: false } : sky0
  if (sky.dark <= 0) return ''
  const X = (f: number) => (f * w).toFixed(1)
  const Y = (f: number) => (f * h).toFixed(1)
  const tint = sky.warm ? '#ff8a3d' : '#0b1440'
  const holes = sky.lamps ? LAMPS.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${(w * LAMP_HOLE).toFixed(1)}" fill="url(#hole)"/>`).join('') : ''
  const glows = sky.lamps ? LAMPS.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${(w * LAMP_GLOW).toFixed(1)}" fill="url(#warm)" shape-rendering="auto"/>`).join('') : ''
  const screens = sky.dark >= 0.3 ? SCREENS.map(([x, y, rw, rh]) => `<rect x="${X(x)}" y="${Y(y)}" width="${X(rw)}" height="${Y(rh)}" fill="#7cc8ff" opacity=".22" filter="url(#blur)" shape-rendering="auto"/>`).join('') : ''
  const defs =
    `<radialGradient id="warm"><stop offset="0" stop-color="#ffd27a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="hole"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>` +
    `<filter id="blur"><feGaussianBlur stdDeviation="${(w / 120).toFixed(1)}"/></filter>` +
    `<mask id="lit"><rect width="${w}" height="${h}" fill="#fff"/>${holes}</mask>`
  return `<defs>${defs}</defs><rect width="${w}" height="${h}" fill="${tint}" opacity="${sky.dark}" shape-rendering="auto" mask="url(#lit)"/>${glows}${screens}`
}

// A imagem com o véu, a luz da hora e o relógio (fatia do pomodoro ou ponteiros) dentro do mesmo SVG.
export function composeQg(base: string, s: QgState): string {
  const end = base.lastIndexOf('</svg>')
  if (end < 0) return base
  const veil = `<rect width="${s.w}" height="${s.h}" fill="#140b05" opacity="${VEIL}"/>`
  const night = skyAt(s.minutes).dark >= 0.3 || !!s.lightsOff
  const clock = s.pomo ? wedge(s.w, s.h, s.pomo.fraction) : hands(s.w, s.h, s.minutes)
  const panel = s.panel ? panelSvg(s.panel, s.working, s.w, s.h) + fleetPulse(s.panel.agents ?? 0, s.w, s.h) : ''
  const icons = iconsSvg(s.w, s.h, s.lightsOff)
  // Em camadas, da mais necessária para a mais enfeite: o que não couber no limite do motor fica de fora, a começar
  // pela vida do cenário e depois o neon; os ícones, o painel e o relógio sempre entram.
  const essential = veil + lightBody(s.w, s.h, skyAt(s.minutes), s.lightsOff)
  const neon = s.neon ? neonSvg(s.w, s.h) : ''
  const life = ambientSvg(s.w, s.h, night)
  const make = (extra: string) => base.slice(0, end) + essential + extra + panel + clock + icons + base.slice(end)
  for (const extra of [neon + life, neon, '']) {
    const out = make(extra)
    if (out.length <= QG_LIMIT) return out
  }
  const bare = base.slice(0, end) + panel + clock + icons + base.slice(end)
  return bare.length <= QG_LIMIT ? bare : base
}

// Contorno escuro e sombra num personagem (o Claudin, uma miniatura) para ele saltar do cenário. O viewBox ganha
// uma margem para o contorno não ser cortado na borda; o desenho encolhe um pouco por isso.
export function withOutline(svg: string): string {
  const vb = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)
  if (!vb || svg.includes('id="ol"')) return svg
  const [x, y, w, h] = vb.slice(1).map(Number) as [number, number, number, number]
  const pad = Math.max(w, h) * 0.06
  const box = `viewBox="${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2}"`
  const open = svg.indexOf('>', svg.indexOf('<svg')) + 1
  const end = svg.lastIndexOf('</svg>')
  if (open <= 0 || end < open) return svg
  const r = (pad * 0.5).toFixed(2)
  const filter =
    `<defs><filter id="ol" x="-25%" y="-25%" width="150%" height="150%">` +
    `<feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="d"/>` +
    `<feFlood flood-color="#120a04" flood-opacity=".8"/><feComposite in2="d" operator="in" result="o"/>` +
    `<feGaussianBlur in="d" stdDeviation="${r}" result="b"/><feOffset in="b" dy="${r}" result="s"/>` +
    `<feFlood flood-color="#000" flood-opacity=".45"/><feComposite in2="s" operator="in" result="sh"/>` +
    `<feMerge><feMergeNode in="sh"/><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
  return svg.slice(0, open).replace(vb[0], box) + filter + `<g filter="url(#ol)">` + svg.slice(open, end) + '</g></svg>'
}

// Lado da miniatura na bancada, em px: até 85% da altura do Claudin e nunca tão alta que cubra o monitor de baixo
// (a faixa cresce com as colunas do painel).
export const benchSize = (claudinH: number, cols: number): number => Math.max(22, Math.min(Math.round(claudinH * 0.85), Math.floor(cols * 0.65)))

// Destaque de um agente na bancada: um brilho na cor da criatura em volta da silhueta, atrás dela. Pulsa enquanto
// ela trabalha e fica parado e fraco enquanto espera. O viewBox ganha folga para o brilho não ser cortado (use uma
// miniatura maior para compensar). Arte sem viewBox passa intacta.
export function withHalo(svg: string, color: string, running: boolean): string {
  const vb = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)
  const open = svg.indexOf('>', svg.indexOf('<svg')) + 1
  const end = svg.lastIndexOf('</svg>')
  if (!vb || open <= 0 || end < open) return svg
  const [x, y, w, h] = vb.slice(1).map(Number) as [number, number, number, number]
  const pad = Math.max(w, h) * 0.1
  const box = `viewBox="${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2}"`
  const r = (pad * 0.45).toFixed(2)
  const filter =
    `<defs><filter id="halo" x="-30%" y="-30%" width="160%" height="160%">` +
    `<feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="d"/><feGaussianBlur in="d" stdDeviation="${r}" result="b"/>` +
    `<feFlood flood-color="${color}"/><feComposite in2="b" operator="in"/>` +
    `<feComponentTransfer><feFuncA type="linear" slope="2.2"/></feComponentTransfer></filter></defs>`
  const pulse = running ? '<animate attributeName="opacity" values=".35;1;.35" dur="1.4s" repeatCount="indefinite"/>' : ''
  const glow = `<use class="halo" href="#bicho" filter="url(#halo)" opacity="${running ? 1 : 0.4}" shape-rendering="auto">${pulse}</use>`
  return svg.slice(0, open).replace(vb[0], box) + filter + glow + `<g id="bicho">${svg.slice(open, end)}</g></svg>`
}

// A placa de quem não coube nas bancadas.
export const moreBadge = (n: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 12"><rect x=".5" y=".5" width="19" height="11" rx="5.5" fill="#120a04" opacity=".85"/>` +
  `<text x="10" y="8.8" font-size="8" font-family="monospace" font-weight="700" text-anchor="middle" fill="#ffd27a">+${n}</text></svg>`
