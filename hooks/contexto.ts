// Janela de contexto: o Claudin lê a ocupação em $.session.usage().context.percent e avisa, uma vez por nível, que
// vale compactar. Só sugere: o botão do balão preenche o prompt com /compact e quem envia é a pessoa. Nunca compacta
// nem limpa sozinho. Os limites vêm de uma faixa escolhida em Ajustes (guardada entre sessões).
import type { Action } from '../types'

export type ContextPreset = { id: string; label: string; levels: number[] }

// Três limites crescentes: primeiro lembrete calmo, depois alerta, depois o nível alto. "desligado" não tem nenhum.
export const CONTEXT_PRESETS: ContextPreset[] = [
  { id: 'cedo', label: '50/70/85%', levels: [50, 70, 85] },
  { id: 'medio', label: '60/80/90%', levels: [60, 80, 90] },
  { id: 'tarde', label: '70/85/95%', levels: [70, 85, 95] },
  { id: 'off', label: 'desligado', levels: [] },
]
export const DEFAULT_PRESET = 'cedo'

// A faixa pelo id guardado; id desconhecido, vazio ou que não é texto cai na padrão.
export const presetById = (id: unknown): ContextPreset =>
  CONTEXT_PRESETS.find(p => p.id === id) ?? (CONTEXT_PRESETS.find(p => p.id === DEFAULT_PRESET) as ContextPreset)

const DEFAULT_LEVELS = presetById(DEFAULT_PRESET).levels

export const contextLevel = (percent?: number | null, levels: number[] = DEFAULT_LEVELS): number => {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return 0
  return levels.filter(limit => percent >= limit).length
}

export type ContextWarn = { level: number; text: string; mood: 'idle' | 'alert'; action: Action }

const COMPACT: Action = { label: 'compactar', text: '/compact ' }

// Passagem para um chat novo: diferente do /compact (que resume dentro da mesma conversa), pede um resumo
// estruturado para colar numa janela limpa. Só preenche o prompt; quem envia é a pessoa.
export const HANDOFF: Action = {
  label: 'handoff',
  text:
    'Prepare um handoff para eu continuar num chat novo. Em tópicos curtos: objetivo, o que já foi feito, decisões tomadas e por quê, ' +
    'arquivos mexidos, pendências e o próximo passo único. Sem enfeite, para eu colar na primeira mensagem.',
}

// Avisa só ao SUBIR de nível. Descer (depois de um /compact ou /clear) não avisa e rearma o aviso.
export function contextWarn(prev: number, percent: number, levels: number[] = DEFAULT_LEVELS): ContextWarn | null {
  const level = contextLevel(percent, levels)
  if (level <= prev) return null
  const p = Math.round(percent)
  const text =
    level === 1
      ? `Contexto em ${p}%. Se a conversa vai longe, vale um /compact.`
      : level === 2
        ? `Contexto em ${p}%. Compacte agora para não perder o fio.`
        : `Contexto em ${p}%. Hora de /compact, ou /clear se for mudar de assunto.`
  return { level, text, mood: level === 1 ? 'idle' : 'alert', action: COMPACT }
}

export const contextLine = (percent: number | null, levels: number[] = DEFAULT_LEVELS): string =>
  percent === null ? 'contexto: sem leitura ainda' : `contexto: ${percent}% da janela${contextLevel(percent, levels) > 0 ? ' · vale compactar' : ''}`

// ── Diagnóstico do contexto para os monitores: taxa de cache e as categorias que mais pesam ──
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)

// Quanto da entrada da última resposta veio do cache de prompt, de 0 a 100; null sem leitura (janela nova, recém
// compactada ou campo ausente). apiUsage é o ModelUsage da última resposta, não o acumulado da sessão.
export function cacheHit(apiUsage: unknown): number | null {
  const u = apiUsage as { input_tokens?: unknown; cache_read_input_tokens?: unknown; cache_creation_input_tokens?: unknown } | null | undefined
  if (!u || typeof u !== 'object') return null
  const read = num(u.cache_read_input_tokens)
  const total = num(u.input_tokens) + num(u.cache_creation_input_tokens) + read
  return total > 0 ? Math.round((read / total) * 100) : null
}

// Rótulos curtos (cabem nos monitores) para as linhas que o /context mostra; nome desconhecido vira as 6 primeiras letras.
const CATEGORY_SHORT: [RegExp, string][] = [
  [/system prompt/i, 'SYS'],
  [/system tools/i, 'TOOLS'],
  [/mcp/i, 'MCP'],
  [/memory/i, 'MEM'],
  [/custom agents|agents/i, 'AGT'],
  [/skills/i, 'SKILL'],
  [/messages/i, 'MSG'],
]
const shortName = (name: string): string => CATEGORY_SHORT.find(([re]) => re.test(name))?.[1] ?? name.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase()
const kTok = (n: number): string => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)))

// As categorias que ocupam a janela, da maior para a menor, como uma linha de letreiro: "MSG 45k · SYS 12k · ...".
// Só as de `kind` "used": espaço livre, reserva da compactação e ferramentas adiadas não ocupam a janela.
export function topCategories(breakdown: unknown, max = 5): string | null {
  const cats = (breakdown as { categories?: unknown } | null | undefined)?.categories
  if (!Array.isArray(cats)) return null
  const rows = cats
    .filter((c): c is { name: string; tokens: number; kind: string } => !!c && typeof c.name === 'string' && c.kind === 'used' && num(c.tokens) > 0)
    .sort((a, b) => num(b.tokens) - num(a.tokens))
    .slice(0, max)
    .map(c => `${shortName(c.name)} ${kTok(num(c.tokens))}`)
  return rows.length ? rows.join(' · ') : null
}

// O que $.session.usage() devolveu vira uma porcentagem inteira de 0 a 100, ou null sem leitura.
export function readPercent(usage: unknown): number | null {
  const percent = (usage as { context?: { percent?: unknown } } | null | undefined)?.context?.percent
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return null
  return Math.max(0, Math.min(100, Math.round(percent)))
}
