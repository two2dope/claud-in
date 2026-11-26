// O cofre de contexto lido do disco: o que entra no balão, na aba Cofre, nos prazos e na captura de notas.

import { atom, read, update } from 'claude-code'

import type { CofreView, DreamView } from '../../types'
import { COFRE_FILE, countPending, freeNoteName, healthNotes, HOT_FILE, hotLine, isSafeNoteName, noteFileStem, NOTES_DIR, parseHot, parseHotDeadlines, parseHotLists, PENDING_FILE, resolveCofre } from '../cofre'
import { dayKey, type Deadline } from '../datas'
import { dreamCandidates, findDream } from '../dream'
import { short } from '../texto'
import { speak } from './fala'
import { trimEnd, userDir } from './usuario'

// Caminho do cofre (só leitura), ou null com o recurso desligado.
const cofre = atom({ plugin: 'claudin', key: 'cofre' } as const, null as string | null)
// Prazos lidos do _hot do cofre: espelho só de leitura, sem gravar de volta (ids começam com "cofre:").
// Vista da aba Cofre: o que o _hot diz hoje, já em texto curto. null até a primeira leitura.
const cofreView = atom({ plugin: 'claudin', key: 'cofreView' } as const, null as CofreView | null)
const noteText = atom({ plugin: 'claudin', key: 'noteText' } as const, '')
const NOTE_MAX = 4000
const cofreDeadlines = atom({ plugin: 'claudin', key: 'cofreDeadlines' } as const, [] as Deadline[])

// Lê, só leitura, o que o cofre tem hoje: o texto do _hot (ou null) e quantos itens abertos a fila tem (ou null).
async function readCofreFiles($: any): Promise<{ root: string; hot: string | null; pending: number | null } | null> {
  const root = await read($, cofre)
  if (!root) return null
  let hot: string | null = null
  let pending: number | null = null
  try {
    const hf = `${root}/${HOT_FILE}`
    if (await $.fs.exists(hf)) hot = String(await $.fs.read(hf))
  } catch {
    hot = null
  }
  try {
    const pf = `${root}/${PENDING_FILE}`
    if (await $.fs.exists(pf)) pending = countPending(String(await $.fs.read(pf)))
  } catch {
    pending = null
  }
  return { root, hot, pending }
}

export async function loadCofreDeadlines($: any) {
  const c = await readCofreFiles($)
  if (!c || c.hot === null) return update($, cofreDeadlines, () => [])
  try {
    const today = dayKey(new Date(await $.clock.now()))
    const list = parseHotDeadlines(c.hot, today)
    await update($, cofreDeadlines, () => list.map((d, i) => ({ id: `cofre:${d.date}:${i}`, date: d.date, title: d.title })))
  } catch {
    await update($, cofreDeadlines, () => [])
  }
}

// Memória do Claude (Dream), só leitura: o índice MEMORY.md do projeto aberto, ou o de uma pasta acima. null sem ele.
async function loadDream($: any): Promise<DreamView | null> {
  try {
    const cwd = String(await $.session.cwd())
    const cfg = await $.env.get('CLAUDE_CONFIG_DIR')
    const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
    const configDir = cfg ? trimEnd(cfg) : home ? `${trimEnd(home)}/.claude` : null
    if (!cwd || !configDir) return null
    const found = await findDream(dreamCandidates(configDir, cwd), async (p: string) => ((await $.fs.exists(p)) ? String(await $.fs.read(p)) : null))
    return found ? { path: found.path, count: found.items.length, titles: found.items.slice(0, 3).map(i => i.title) } : null
  } catch {
    return null
  }
}

// Vista da aba Cofre: próximo passo, urgentes, fios e avisos de saúde, lidos do _hot e da fila, mais a memória do Claude.
export async function loadCofreView($: any) {
  const c = await readCofreFiles($)
  if (!c) return update($, cofreView, () => null)
  const dream = await loadDream($)
  if (c.hot === null) return update($, cofreView, () => ({ hasHot: false, next: null, urgent: [], fios: [], notes: [], dream }))
  try {
    const today = dayKey(new Date(await $.clock.now()))
    const hot = parseHot(c.hot)
    const lists = parseHotLists(c.hot)
    await update($, cofreView, () => ({ hasHot: true, next: hot.next, urgent: lists.urgent, fios: lists.fios, notes: healthNotes(hot, today, c.pending), dream }))
  } catch {
    await update($, cofreView, () => ({ hasHot: false, next: null, urgent: [], fios: [], notes: [], dream }))
  }
}

// Captura rápida: cria UM arquivo novo em <cofre>/Raw/Notas. É a única escrita do Claudin no cofre: nunca edita
// nem apaga, e não mexe no _pending nem no selo (o ciclo diário enfileira e sela).
let capturing = false
export async function captureNote($: any, raw: string) {
  const root = await read($, cofre)
  const text = raw.trim()
  if (!root || !text || capturing) return
  capturing = true // dois envios seguidos não podem escolher o mesmo nome
  try {
    const today = dayKey(new Date(await $.clock.now()))
    const dir = `${root}/${NOTES_DIR}`
    const name = await freeNoteName(noteFileStem(text, today), (n: string) => $.fs.exists(`${dir}/${n}`))
    if (!name || !isSafeNoteName(name)) {
      await speak($, 'err', 'Não achei um nome seguro para a nota.')
      return
    }
    await update($, noteText, () => '')
    await $.fs.write(`${dir}/${name}`, `${text.slice(0, NOTE_MAX)}\n`)
    await speak($, 'ok', `Nota guardada no cofre: ${short(name, 30)}.`)
  } catch {
    await speak($, 'err', 'Não consegui guardar a nota no cofre.')
  } finally {
    capturing = false
  }
}

// Frase do cofre na saudação: próximo passo e urgentes do _hot, mais avisos de saúde. Sem o que dizer: nada, em silêncio.
export async function cofreHotLine($: any, today: string): Promise<string> {
  try {
    const c = await readCofreFiles($)
    if (!c || c.hot === null) return ''
    const hot = parseHot(c.hot)
    return hotLine(hot, healthNotes(hot, today, c.pending)) ?? ''
  } catch {
    return ''
  }
}

// Cofre: caminho em <config>/claudin/cofre.json (arquivo pessoal, nunca do plugin). Sem ele, ou com a pasta
// inexistente, o recurso fica desligado em silêncio.
export async function loadCofre($: any) {
  const user = await userDir($)
  let home: string | undefined
  try {
    home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? undefined
  } catch {
    home = undefined
  }
  const file = user ? `${user}/${COFRE_FILE}` : null
  const path = file
    ? await resolveCofre(async () => ((await $.fs.exists(file)) ? await $.fs.read(file) : null), (p: string) => $.fs.exists(p), home)
    : null
  await update($, cofre, () => path)
}

export function readCofre($: any) {
  return read($, cofre)
}

export function readCofreDeadlines($: any) {
  return read($, cofreDeadlines)
}

export function readCofreView($: any) {
  return read($, cofreView)
}

export function readNoteText($: any) {
  return read($, noteText)
}

export function updateNoteText($: any, change: (value: typeof noteText.initial) => typeof noteText.initial) {
  return update($, noteText, change)
}
