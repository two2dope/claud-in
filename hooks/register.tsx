import type { Register } from 'claude-code'

import { greetToday, loadDeadlines, loadReminders } from './sessao/agenda'
import { loadMinis, loadSize, loadSkin, loadSprites } from './sessao/aparencia'
import { loadCofre, loadCofreDeadlines, loadCofreView } from './sessao/cofre'
import { loadCola, loadCommands, loadFavs, loadShortcuts } from './sessao/comandos'
import { forgetContext, loadCtxPreset, loadProfile } from './sessao/contexto'
import { speak } from './sessao/fala'
import { onAgentEnd, onAgentTool, onSpawn, syncFleet } from './sessao/frota'
import { placeClaudin, readIsSide, updateIsHidden, updateIsSide } from './sessao/lugar'
import { stroll } from './sessao/passeio'
import { forgetPanelContext, loadCenario, refreshPanel } from './sessao/qg'
import { loadTimers } from './sessao/tempo'
import { afterTool, beforeTool, countAgent, resetTurn, sayTurnEnd } from './sessao/turno'
import { draw, hideRow } from './tela/tela'

export const register: Register = on => {
  on('prompt.submit', async ($, e, next) => {
    // O balão e a contagem nunca podem barrar o envio do prompt: o que falhar é engolido.
    try {
      await resetTurn($)
      await speak($, 'think', 'Analisando.')
      await refreshPanel($)
    } catch {
      // idem
    }
    return next(e)
  })

  // Um subagente nasce: o turno conta mais um e a frota ganha a linha dele.
  on('agent.spawn', async ($, e: any, next) => {
    const result: any = await next(e)
    try {
      if (result?.agentId) {
        const now = await $.clock.now()
        await countAgent($)
        await onSpawn($, e, result, now)
      }
    } catch {
      // o Claudin nunca fica entre o Claude e o subagente
    }
    return result
  })

  on('tool.call', async ($, e: any, next) => {
    if (e.agentId) {
      // Ferramenta de subagente só atualiza a linha dele: sem balão, sem lastCmd, sem contagem do turno principal.
      try {
        await onAgentTool($, e)
      } catch {
        // idem
      }
      return next(e)
    }
    const watch = await beforeTool($, e)
    let ran: any
    try {
      ran = await next(e)
    } finally {
      watch.slow?.cancel()
    }
    await afterTool($, e, ran, watch.target)
    return ran
  })

  on('session.compact', async ($, e, next) => {
    // Nada aqui pode impedir o /compact: o que falhar é engolido.
    try {
      await speak($, 'think', 'Compactando a sessão.')
    } catch {
      // idem
    }
    const result: any = await next(e)
    try {
      // Aqui o app ainda não instalou a compactação: ler o uso agora traria os números de antes. Eles são esquecidos,
      // e a leitura nova vem na próxima resposta. Vetada, prévia ou de subagente não muda a janela da conversa.
      const input = e as { trigger?: string; agentId?: string }
      if (!result?.skip && input.trigger !== 'precompute' && !input.agentId) {
        await forgetContext($)
        await forgetPanelContext($)
      }
    } catch {
      // idem
    }
    return result
  })

  on('turn.complete', async ($, e: any, next) => {
    if (e.agentId) {
      // Fim do turno de um subagente: desfecho na frota, sem o resumo do turno principal.
      try {
        await onAgentEnd($, e)
      } catch {
        // idem
      }
      return next(e)
    }
    // O resumo e o aviso de contexto nunca podem barrar o fim do turno: o que falhar é engolido.
    try {
      await sayTurnEnd($, e)
    } catch {
      // idem
    }
    await refreshPanel($, true)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, draw)

  on('ui.render', { component: 'Pane', requestId: 'claudin' }, draw)

  on('ui.render', { component: 'ToolUse' }, hideRow)
  on('ui.render', { component: 'ToolResult' }, hideRow)
  on('ui.render', { component: 'ToolGroup' }, hideRow)
  on('ui.render', { component: 'ToolProgress' }, hideRow)
  on('ui.render', { component: 'Spinner' }, hideRow)

  // Fechar o painel pelo X da janela devolve o Claudin à faixa.
  on('ui.close', { id: 'claudin' }, async ($, e: any, next) => {
    if (e.origin?.kind === 'person') await updateIsSide($, () => false)
    return next(e)
  })

  // /claudin: traz o Claudin de volta, onde ele estiver sumido.
  on('command.run', { command: 'claudin' }, async ($, e: any) => {
    const arg = String(e.args ?? '').trim().toLowerCase()
    if (arg === 'ocultar' || arg === 'esconder') {
      await updateIsHidden($, () => true)
      await $.ui.close({ id: 'claudin' })
      return { text: 'Claudin oculto. /claudin traz ele de volta.' }
    }
    if (arg === 'lateral') {
      const where = await placeClaudin($, true)
      return { text: where === 'lateral' ? 'Claudin no painel lateral.' : 'Sem espaço para o painel lateral; Claudin ficou acima do prompt.' }
    }
    if (arg === '' || arg === 'prompt' || arg === 'faixa') {
      const where = await placeClaudin($, arg === '' && (await readIsSide($)))
      return { text: where === 'lateral' ? 'Claudin de volta no painel lateral.' : 'Claudin de volta acima do prompt.' }
    }
    return { text: 'Uso: /claudin [lateral | prompt | ocultar]. Sem argumento, traz o Claudin de volta onde estava.' }
  })

  on('session.start', async ($, e, next) => {
    $.ui.status(undefined)
    await $.command.register({ name: 'claudin', description: 'Traz o Claudin de volta (lateral, prompt ou ocultar)', argumentHint: '[lateral|prompt|ocultar]' })
    if (await readIsSide($)) await placeClaudin($, true)
    await loadSprites($)
    await loadSkin($)
    await loadSize($)
    await loadCtxPreset($)
    await loadProfile($)
    await loadCenario($)
    await refreshPanel($)
    await loadMinis($)
    await loadShortcuts($)
    await loadCofre($)
    await loadCofreDeadlines($)
    await loadCofreView($)
    await loadCola($)
    await loadFavs($)
    await loadTimers($)
    await loadDeadlines($)
    await loadReminders($)
    await greetToday($, false)
    await loadCommands($)
    await syncFleet($)
    $.clock.every(1500, () => stroll($))
    return next(e)
  })
}
