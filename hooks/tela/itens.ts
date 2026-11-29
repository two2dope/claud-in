// O que cada aba da caixa mostra: uma função por aba, que devolve a lista de itens. Nada aqui desenha.

import type { Action, CofreView, ColaView, FleetRow, Mode, ModeKind } from '../../types'
import { HOT_FILE, mergeDeadlines } from '../cofre'
import { flattenCola, withClaudin } from '../cola'
import { contextLine, HANDOFF, type ContextPreset } from '../contexto'
import { dayLabel, daysLabel, daysUntil, pad2, type Reminder } from '../datas'
import { FLEET_MAX_ROWS, orderRows, rowLine } from '../frota'
import { profileById } from '../perfil'
import { greetToday, removeDeadline, removeReminder } from '../sessao/agenda'
import { cycleSize, cycleSkin, SIZES, skinLabel } from '../sessao/aparencia'
import { loadCofreDeadlines } from '../sessao/cofre'
import { dedupe, toggleFav, updateColaGroup } from '../sessao/comandos'
import { cycleCtxPreset, cycleProfile, updateProfileTold } from '../sessao/contexto'
import { setMode, speak } from '../sessao/fala'
import { placeClaudin, updateIsLogOpen, updateIsQuiet } from '../sessao/lugar'
import { COFRE_CAT, FLEET_CAT, SOBRE_CAT, updateBoxPage } from '../sessao/menu'
import { saveTimers, startTimer } from '../sessao/tempo'
import { baseName, short } from '../texto'

const REPO_URL = 'https://github.com/two2dope/claud-in'
const VERSION = '0.10.0' // igual ao plugin.json
const SHORTCUTS: { label: string; text: string }[] = [
  { label: 'resumir', text: 'Resuma em poucas linhas o que você fez até agora.' },
  { label: 'explicar erro', text: 'Explique o último erro que apareceu e proponha o próximo passo.' },
  { label: 'rodar testes', text: 'Rode os testes do projeto e me diga o resultado.' },
  { label: 'próximo passo', text: 'Qual é o próximo passo mais útil agora? Responda em uma frase.' },
  {
    label: 'TRIZ',
    text:
      'Analise via TRIZ. 1) Contradição: formule "parâmetro A vs. parâmetro B" em uma frase. 2) IFR: como esta função seria entregue sem código ou infraestrutura nova? ' +
      '3) Separação: qual princípio resolve (no tempo, no espaço, entre as partes e o todo, ou sob condição) e qual a mudança concreta.',
  },
]
const PETS = ['Anotado. Continuo de olho.', 'Pode seguir, eu cuido do resto.', 'Presente.', 'Precisa de algo?', 'Tudo sob controle.']

const MODES: ModeKind[] = ['normal', 'cafe', 'cigarro', 'meditar', 'thuglife']
const MODE_LABEL: Record<ModeKind, string> = { normal: 'normal', cafe: 'café', cigarro: 'cigarro', meditar: 'meditar', thuglife: 'thug life' }

type Item = { key: string; label: string; onPress: (p: any) => void; sep?: boolean; text?: boolean; href?: string; starred?: boolean; onStar?: () => void; onDelete?: () => void }

// O que as abas precisam saber; quem lê o estado é o desenho, que assim sabe quando redesenhar.
export type View = {
  cat: string
  cmd: string
  file: string
  cofreRoot: string | null
  ctxP: number | null
  ctxPre: ContextPreset
  curProfile: string
  profAct: Action | null
  m: Mode
  size: (typeof SIZES)[number]
  skinSel: string
  quiet: boolean
  showLog: boolean
  side: boolean
  extras: Action[]
  allCmds: { name: string; description: string }[]
  q: string
  favList: string[]
  colaShown: boolean
  colaV: ColaView | null
  colaG: string
  colaQ: string
  dls: ReturnType<typeof mergeDeadlines>
  rems: Reminder[]
  nowDl: number
  cv: CofreView | null
  fleetRows: FleetRow[]
  nowF: number
}

// Preenche o prompt; quem envia é a pessoa.
function fill($: any, text: string) {
  return () => $.prompt.fill({ text, mode: 'replace' })
}

function promptsItems($: any, { extras }: View): Item[] {
  return [...SHORTCUTS, ...extras].map((x, i) => ({ key: `sc${i}`, label: x.label, onPress: fill($, x.text) }))
}

function acoesItems($: any, { cmd, file, cofreRoot, ctxP, ctxPre, curProfile, profAct }: View): Item[] {
  return [
    {
      key: 'a-cmd',
      label: 'copiar comando',
      onPress: async (p: any) => {
        if (!cmd) return speak($, 'idle', 'Ainda não rodei nenhum comando.')
        await $.ui.copy({ text: cmd, surface: p.surface })
        await speak($, 'ok', 'Comando copiado.')
      },
    },
    {
      key: 'a-file',
      label: 'copiar caminho',
      onPress: async (p: any) => {
        if (!file) return speak($, 'idle', 'Ainda não editei nenhum arquivo.')
        await $.ui.copy({ text: file, surface: p.surface })
        await speak($, 'ok', 'Caminho copiado.')
      },
    },
    {
      key: 'a-dir',
      label: 'abrir pasta',
      onPress: async () => {
        const dir = await $.session.cwd()
        await $.process.run(['explorer.exe', String(dir)])
        await speak($, 'ok', 'Pasta aberta.')
      },
    },
    // Só com o cofre ligado; preenche o prompt e quem envia é a pessoa.
    ...(cofreRoot ? [{ key: 'a-cofre', label: 'próximo passo do cofre', onPress: fill($, `Leia ${cofreRoot}/${HOT_FILE} e me ajude com o próximo passo.`) }] : []),
    // Janela de contexto: só mostra e sugere; compactar e limpar preenchem o prompt e quem envia é a pessoa.
    { key: 'a-ctx', label: contextLine(ctxP, ctxPre.levels), text: true, onPress: () => {} },
    { key: 'a-compact', label: 'compactar (/compact)', onPress: fill($, '/compact ') },
    { key: 'a-handoff', label: 'handoff (chat novo)', onPress: fill($, HANDOFF.text) },
    { key: 'a-clear', label: 'limpar contexto (/clear)', onPress: fill($, '/clear ') },
    // Perfil cognitivo: fora do padrão, uma diretriz curta que só preenche o prompt; no padrão, nada aparece.
    ...(profAct
      ? [
          {
            key: 'a-perfil',
            label: profAct.label,
            onPress: async () => {
              await $.prompt.fill({ text: profAct.text, mode: 'replace' })
              await updateProfileTold($, () => curProfile)
            },
          },
        ]
      : []),
  ]
}

function ajustesItems($: any, { m, size, skinSel, quiet, showLog, side, ctxPre, curProfile }: View): Item[] {
  return [
    { key: 'mode', label: `modo: ${MODE_LABEL[m.kind as ModeKind]}`, onPress: () => setMode($, MODES[(MODES.indexOf(m.kind as ModeKind) + 1) % MODES.length] ?? 'normal') },
    { key: 'size', label: `tamanho: ${size.label}`, onPress: () => cycleSize($) },
    { key: 'skin', label: `skin: ${skinLabel(skinSel)}`, onPress: () => cycleSkin($) },
    { key: 'sep1', label: '', sep: true, onPress: () => {} },
    { key: 'quiet', label: quiet ? 'ver tools' : 'ocultar tools', onPress: () => updateIsQuiet($, (v: boolean) => !v) },
    { key: 'log', label: showLog ? 'fechar histórico' : 'histórico', onPress: () => updateIsLogOpen($, (v: boolean) => !v) },
    { key: 'sep2', label: '', sep: true, onPress: () => {} },
    { key: 'greet', label: 'saudação do dia', onPress: async () => { await loadCofreDeadlines($); await greetToday($, true) } },
    { key: 'pet', label: 'afagar', onPress: () => speak($, 'ok', PETS[Math.floor(Math.random() * PETS.length)] ?? 'Presente.') },
    { key: 'ctx', label: `contexto: ${ctxPre.label}`, onPress: () => cycleCtxPreset($) },
    { key: 'perfil', label: `perfil: ${profileById(curProfile).label}`, onPress: () => cycleProfile($) },
    {
      key: 'side',
      label: side ? '↔ prompt' : '↔ lateral',
      onPress: async () => {
        const where = await placeClaudin($, !side)
        if (!side && where === 'faixa') await speak($, 'alert', 'Sem espaço para o painel lateral; fiquei acima do prompt.')
      },
    },
  ]
}

function colaItems($: any, { colaV, colaG, colaQ }: View): Item[] {
  if (!colaV?.readable) return []
  return flattenCola(withClaudin({ groups: colaV.groups, scripts: colaV.scripts }), colaG, colaQ).map((r): Item => {
      if (r.kind === 'head' || r.kind === 'note') return { key: r.key, label: r.kind === 'note' ? `  ${r.label}` : r.label, text: true, onPress: () => {} }
      if (r.kind === 'group') {
        return {
          key: r.key,
          label: r.label,
          onPress: async () => {
            await updateBoxPage($, () => 0)
            await updateColaGroup($, (v: string) => (v === r.group ? '' : r.group ?? ''))
          },
        }
      }
      // Preenche o prompt e o Claudin diz o que a skill faz; quem envia é a pessoa.
      return {
        key: r.key,
        label: `  ${r.label}`,
        onPress: async () => {
          await fill($, r.command ?? '')()
          if (r.say) await speak($, 'idle', short(r.say, 220))
        },
      }
    })
}

function comandosItems($: any, { allCmds, q, favList }: View): Item[] {
  const favRank = (n: string) => {
    const i = favList.findIndex(f => f === n || baseName(f) === baseName(n))
    return i < 0 ? Number.MAX_SAFE_INTEGER : i
  }
  return dedupe(allCmds)
    .filter(c => !q || `${c.name} ${c.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => favRank(a.name) - favRank(b.name))
    .map(c => ({
      key: `cmd-${c.name}`,
      label: `/${c.name}`,
      starred: favRank(c.name) !== Number.MAX_SAFE_INTEGER,
      onStar: () => toggleFav($, c.name),
      onPress: fill($, `/${c.name} `),
    }))
}

function tempoItems($: any): Item[] {
  return [
    { key: 't5', label: 'timer 5 min', onPress: () => startTimer($, 'timer 5 min', 5) },
    { key: 't10', label: 'timer 10 min', onPress: () => startTimer($, 'timer 10 min', 10) },
    { key: 't25', label: 'pomodoro 25 min', onPress: () => startTimer($, 'pomodoro 25 min', 25) },
    { key: 't5b', label: 'pausa 5 min', onPress: () => startTimer($, 'pausa 5 min', 5) },
    { key: 'tstop', label: 'parar todos', onPress: () => saveTimers($, []) },
  ]
}

function prazosItems($: any, { dls, rems, nowDl }: View): Item[] {
  return [
    ...[...dls]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => {
        const n = daysUntil(d.date, nowDl)
        const dot = n < 0 ? '🔴' : n <= 3 ? '🟡' : '🟢'
        // Prazo do cofre é espelho só de leitura: sem botão de apagar.
        if (d.id.startsWith('cofre:')) return { key: `dl-${d.id}`, label: `${dot} ${dayLabel(n)} · ${d.title} · do cofre`, text: true, onPress: () => {} }
        return {
          key: `dl-${d.id}`,
          label: `${dot} ${dayLabel(n)} · ${d.title}`,
          onPress: () => {},
          onDelete: () => removeDeadline($, d.id),
        }
      }),
    ...[...rems]
      .sort((a, b) => a.hh * 60 + a.mm - (b.hh * 60 + b.mm))
      .map(r => ({
        key: `rm-${r.id}`,
        label: `🔁 ${pad2(r.hh)}:${pad2(r.mm)} ${daysLabel(r.days)} · ${r.title}`,
        onPress: () => {},
        onDelete: () => removeReminder($, r.id),
      })),
  ]
}

function cofreItems($: any, { cv, cofreRoot }: View): Item[] {
  if (!cv) return []
  const more = (l: string[]) => (l.length > 1 ? ` (+${l.length - 1})` : '')
  const rows: Item[] = []
  // A memória do Claude vai por último, só leitura; o botão só preenche o prompt.
  const dreamRows = (): Item[] =>
    cv.dream
      ? [
          { key: 'cf-dm', label: `memória do Claude: ${cv.dream.count} ${cv.dream.count === 1 ? 'item' : 'itens'}`, text: true, onPress: () => {} },
          ...cv.dream.titles.map((t, i) => ({ key: `cf-dm${i}`, label: short(`· ${t}`, 44), text: true, onPress: () => {} })),
          { key: 'cf-dmf', label: 'ler a memória do Claude', onPress: fill($, `Leia ${cv.dream.path} e me diga o que vale lembrar nesta sessão.`) },
        ]
      : []
  if (!cv.hasHot) return dreamRows()
  if (cv.next) rows.push({ key: 'cf-next', label: short(`próximo: ${cv.next}`, 46), text: true, onPress: () => {} })
  if (cv.urgent.length) rows.push({ key: 'cf-urg', label: short(`! ${cv.urgent[0]}`, 40) + more(cv.urgent), text: true, onPress: () => {} })
  rows.push({ key: 'cf-fill', label: 'próximo passo do cofre', onPress: fill($, `Leia ${cofreRoot}/${HOT_FILE} e me ajude com o próximo passo.`) })
  if (cv.fios.length) rows.push({ key: 'cf-fio', label: short(`· ${cv.fios[0]}`, 40) + more(cv.fios), text: true, onPress: () => {} })
  cv.notes.forEach((n, i) => rows.push({ key: `cf-n${i}`, label: `⚠ ${n}`, text: true, onPress: () => {} }))
  return [...rows, ...dreamRows()]
}

function frotaItems({ fleetRows, nowF }: View): Item[] {
  const ordered = orderRows(fleetRows)
  const shown: Item[] = ordered.slice(0, FLEET_MAX_ROWS).map(r => ({ key: `ag-${r.id}`, label: rowLine(r, nowF), text: true, onPress: () => {} }))
  const more = ordered.length - FLEET_MAX_ROWS
  return more > 0 ? [...shown, { key: 'ag-more', label: `+${more} agentes`, text: true, onPress: () => {} }] : shown
}

function sobreItems(): Item[] {
  return [
    { key: 'sb-v', label: `Claudin ${VERSION} · caranguejo com cérebro`, text: true, onPress: () => {} },
    { key: 'sb-o', label: 'Mascote do Claude Code, feito no mangue de Recife em espírito.', text: true, onPress: () => {} },
    { key: 'sb-git', label: 'repositório no GitHub', href: REPO_URL, onPress: () => {} },
    { key: 'sb-hero', label: 'página do projeto (README)', href: `${REPO_URL}#readme`, onPress: () => {} },
    { key: 'sb-rel', label: 'novidades (releases)', href: `${REPO_URL}/releases`, onPress: () => {} },
    { key: 'sb-leg', label: 'legends-claude, o projeto irmão', href: 'https://github.com/leolegends/legends-claude', onPress: () => {} },
    { key: 'sb-bra', label: 'Brainiact, o irmão no Antigravity', href: 'https://github.com/two2dope/brainiact', onPress: () => {} },
  ]
}

export function itemsFor($: any, v: View): Item[] {
  const { cat } = v
  if (cat === 'prompts') return promptsItems($, v)
  if (cat === 'acoes') return acoesItems($, v)
  if (cat === 'ajustes') return ajustesItems($, v)
  if (cat === 'comandos') return v.colaShown ? colaItems($, v) : comandosItems($, v)
  if (cat === 'tempo') return tempoItems($)
  if (cat === 'prazos') return prazosItems($, v)
  if (cat === COFRE_CAT) return cofreItems($, v)
  if (cat === FLEET_CAT) return frotaItems(v)
  if (cat === SOBRE_CAT) return sobreItems()
  return []
}
