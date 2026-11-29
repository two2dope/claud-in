// O turno em curso: contagem de arquivos, comandos, falhas e agentes, as falas de ferramenta e o resumo final.

import { atom, read, update } from 'claude-code'

import type { Action, Mood, Say, TurnStats } from '../../types'
import { contextLevel, contextWarn, presetById } from '../contexto'
import { liveCount, span } from '../frota'
import { base, short } from '../texto'
import { loadContext, readCtxLevel, readCtxPreset, updateCtxLevel } from './contexto'
import { pinAction, readSay, speak, updateSay } from './fala'
import { readFleet } from './frota'

const lastCmd = atom({ plugin: 'claudin', key: 'lastCmd' } as const, '')
const lastFile = atom({ plugin: 'claudin', key: 'lastFile' } as const, '')
const turn = atom({ plugin: 'claudin', key: 'turn' } as const, { files: [], cmds: 0, errors: 0, agents: 0 } as TurnStats)

// Comandos que merecem um aviso antes de rodar. Lista curta; não substitui as permissões do app.
const RISKY = /\brm\s+(-[a-z]*r|-[a-z]*f)|git\s+push\b.*(--force|\s-f\b)|git\s+reset\s+--hard|git\s+clean\s+-[a-z]*f|drop\s+(table|database)|remove-item\b.*-recurse|\bdel\s+\/[sq]|\bformat\s+[a-z]:|mkfs|:\(\)\s*\{/i
const SLOW_MS = 30000
const SHOW_TOOK_MS = 10_000

// Volta a ficar parado depois de um tempo sem novidade. Com agente vivo, espera mais um intervalo:
// o Claudin só descansa quando a frota esvazia.
function settle($: any, seq: number, ms: number) {
  return $.clock.after(ms, async () => {
    const s = await readSay($)
    if (s.seq !== seq) return
    if (liveCount(await readFleet($)) > 0) {
      settle($, seq, ms)
      return
    }
    await updateSay($, (x: Say): Say => ({ ...x, mood: 'idle', text: 'Aguardando.', seq: x.seq + 1 }))
  })
}

// Resumo do fim do turno principal, com o aviso de contexto quando ele sobe de nível.
export async function sayTurnEnd($: any, e: any) {
  const ok = e.reason === 'answer'
  const st = await read($, turn)
  const parts = [
    st.files.length ? `${st.files.length} arquivo${st.files.length > 1 ? 's' : ''} editado${st.files.length > 1 ? 's' : ''}` : '',
    st.cmds ? `${st.cmds} comando${st.cmds > 1 ? 's' : ''}` : '',
    st.errors ? `${st.errors} falha${st.errors > 1 ? 's' : ''}` : '',
    st.agents ? `${st.agents} agente${st.agents > 1 ? 's' : ''}` : '',
  ].filter(Boolean)
  // Turno curto não precisa de cronômetro.
  const done = e.durationMs >= SHOW_TOOK_MS ? `Pronto em ${span(e.durationMs)}` : 'Pronto'
  const summary = parts.length ? `${done}: ${parts.join(', ')}.` : `${done}. Nada a reportar.`
  // Janela de contexto: avisa uma vez ao subir de nível; descer (depois de /compact ou /clear) rearma.
  const pct = await loadContext($)
  const levels = presetById(await readCtxPreset($)).levels
  const warn = pct === null || !ok ? null : contextWarn(await readCtxLevel($), pct, levels)
  // Sem leitura nada muda; turno interrompido não marca o nível como visto (o aviso sai no próximo).
  if (pct !== null && ok) await updateCtxLevel($, () => contextLevel(pct, levels))
  const next1: Action | null =
    st.errors > 0
      ? { label: 'investigar falhas', text: 'Houve falhas neste turno. Resuma o que falhou e proponha como corrigir.' }
      : st.files.length > 0
        ? { label: 'rodar testes', text: 'Rode os testes do projeto e me diga o resultado.' }
        : null
  await pinAction($, null) // o turno acabou: daqui em diante manda o botão do resumo
  await speak(
    $,
    ok ? (st.errors ? 'err' : warn?.mood === 'alert' ? 'alert' : 'ok') : 'err',
    ok ? (warn ? `${summary} ${warn.text}` : summary) : e.reason === 'aborted' ? 'Interrompido.' : 'O turno terminou com erro.',
    ok ? (st.errors > 0 ? next1 : warn?.action ?? next1) : null,
  )
  const s = await readSay($)
  settle($, s.seq, 20000)
}

export function readLastCmd($: any) {
  return read($, lastCmd)
}

export function readLastFile($: any) {
  return read($, lastFile)
}

export function readTurn($: any) {
  return read($, turn)
}

export async function resetTurn($: any) {
  await pinAction($, null)
  await update($, turn, () => ({ files: [], cmds: 0, errors: 0, agents: 0 }))
}

export async function countAgent($: any) {
  await update($, turn, (s: TurnStats) => ({ ...s, agents: s.agents + 1 }))
}

// Antes da ferramenta do turno principal: o balão, o último comando e arquivo, a contagem e o aviso de demora.
// Devolve o alvo (para a fala de falha) e o relógio do aviso, que quem chamou cancela quando a ferramenta acaba.
export async function beforeTool($: any, e: any) {
  const t = e.tool as string
  const line: [Mood, string] =
    t === 'Read' ? ['read', `Lendo ${base(e.file_path)}.`]
    : t === 'Edit' || t === 'Write' ? ['code', `Editando ${base(e.file_path)}.`]
    : t === 'Bash' ? ['run', `Rodando: ${short(e.command, 30)}`]
    : t === 'Grep' || t === 'Glob' ? ['search', `Buscando ${short(e.pattern, 24)}.`]
    : t === 'WebSearch' || t === 'WebFetch' ? ['search', 'Pesquisando na web.']
    : t === 'Agent' ? ['think', 'Subagente em campo.']
    : ['run', `Usando ${t}.`]
  const target = t === 'Bash' ? short(e.command, 30) : base(e.file_path) || t
  const isRisky = t === 'Bash' && typeof e.command === 'string' && RISKY.test(e.command)
  let slow: { cancel: () => void } | null = null
  try {
    if (isRisky) {
      await speak($, 'alert', `Cuidado: ${short(e.command, 40)} pode apagar ou sobrescrever coisas. Confira antes de aprovar.`)
    } else {
      await speak($, line[0], line[1])
    }
    if (t === 'Bash' && typeof e.command === 'string') await update($, lastCmd, () => e.command)
    if ((t === 'Edit' || t === 'Write') && e.file_path) await update($, lastFile, () => e.file_path)
    await update($, turn, (s: TurnStats) => ({
      ...s,
      files: (t === 'Edit' || t === 'Write') && e.file_path && !s.files.includes(e.file_path) ? [...s.files, e.file_path] : s.files,
      cmds: t === 'Bash' ? s.cmds + 1 : s.cmds,
      errors: s.errors,
    }))
    slow = $.clock.after(SLOW_MS, () => {
      speak($, 'run', `Ainda rodando: ${target} (${SLOW_MS / 1000} s+).`)
    })
  } catch {
    // o balão não pode impedir a ferramenta
  }
  return { slow, target }
}

export async function afterTool($: any, e: any, ran: any, target: string) {
  const t = e.tool as string
  try {
    if (ran && (ran.isError === true || ran.deny !== undefined)) {
      await update($, turn, (s: TurnStats) => ({ ...s, errors: s.errors + 1 }))
      const act = {
        label: 'investigar',
        text: `Investigue por que falhou: ${t === 'Bash' ? e.command : `${t} em ${e.file_path ?? ''}`}. Explique a causa e proponha o próximo passo.`,
      }
      await pinAction($, act)
      await speak($, 'err', `Falhou: ${t === 'Bash' ? short(e.command, 28) : `${t} ${target}`}. Quer que eu investigue?`, act)
    }
  } catch {
    // idem
  }
}
