// O QG: ligar a faixa, a luz e o neon, e ler o que os monitores mostram.

import { atom, read, update } from 'claude-code'

import type { Panel } from '../cenario'
import { cacheHit, topCategories } from '../contexto'
import { speak } from './fala'
import { placeClaudin } from './lugar'
import { prefGet, prefSet } from './usuario'

// QG do Claudin no Mangue: a faixa de pixel art acima do mascote, ligada pelo botão 📡 (guardada em $.store).
const cenario = atom({ plugin: 'claudin', key: 'cenario' } as const, false)
// Interruptor da lanterna do QG: true apaga a luz da sala (guardado em $.store).
const lightsOff = atom({ plugin: 'claudin', key: 'lightsOff' } as const, false)
// Segundo interruptor do QG: o modo neon (guardado em $.store).
const neonOn = atom({ plugin: 'claudin', key: 'neonOn' } as const, false)
// O que os monitores mostram, lido do engine nos eventos (início, envio, fim de turno) e não a cada desenho.
const panelInfo = atom({ plugin: 'claudin', key: 'panelInfo' } as const, null as Panel | null)

export async function loadCenario($: any) {
  const saved = await prefGet($, 'cenario')
  await update($, cenario, () => saved === true)
  const off = await $.store.get('lightsOff')
  await update($, lightsOff, () => off === true)
  const neon = await $.store.get('neonOn')
  await update($, neonOn, () => neon === true)
}

export async function toggleNeon($: any) {
  const next = !(await read($, neonOn))
  await $.store.set('neonOn', next)
  await update($, neonOn, () => next)
  await speak($, 'idle', next ? 'Modo neon ligado.' : 'Modo neon desligado.')
}

export async function toggleLights($: any) {
  const next = !(await read($, lightsOff))
  await $.store.set('lightsOff', next)
  await update($, lightsOff, () => next)
  await speak($, 'idle', next ? 'Luz apagada.' : 'Luz acesa.')
}

// O que os monitores do QG mostram: modelo, contexto, tokens, custo e limites. Nada aqui pode barrar o desenho.
// `deep` (fim de turno) também pede o raio-x do contexto, que custa mais; nos outros eventos ficam os últimos valores.
export async function refreshPanel($: any, deep = false) {
  try {
    const p = await readPanel($, deep)
    await update($, panelInfo, (prev: any) => (deep ? p : { ...p, cache: prev?.cache, raiox: prev?.raiox }))
  } catch {
    // sem painel
  }
}

// Depois de compactar, os monitores largam o que dependia da janela antiga (contexto, tokens, cache e raio-x).
export async function forgetPanelContext($: any) {
  await update($, panelInfo, (prev: any) => {
    if (!prev) return prev
    const { ctx, tokens, cache, raiox, ...rest } = prev
    return rest
  })
}

async function readPanel($: any, deep = false): Promise<Panel> {
  const p: Panel = {}
  try {
    p.model = await $.session.model()
  } catch {
    // sem modelo
  }
  if (deep) {
    try {
      const b = (await $.session.usage({ breakdown: 'summary' }))?.context?.breakdown
      const hit = cacheHit(b?.apiUsage)
      if (hit !== null) p.cache = hit
      const top = topCategories(b)
      if (top) p.raiox = top
    } catch {
      // sem raio-x: os monitores seguem sem as duas linhas
    }
  }
  try {
    const u = await $.session.usage()
    const c = u?.context
    if (typeof c?.percent === 'number') p.ctx = Math.round(c.percent)
    if (typeof c?.tokens === 'number') p.tokens = c.tokens
    if (typeof c?.window === 'number') p.window = c.window
    if (typeof u?.cost?.usd === 'number') p.usd = u.cost.usd
    for (const r of Array.isArray(u?.rateLimits) ? u.rateLimits : []) {
      if (/five|5h/i.test(String(r?.kind))) p.limit5h = r.percentUsed
      if (/seven|7d/i.test(String(r?.kind))) p.limit7d = r.percentUsed
    }
  } catch {
    // sem leitura
  }
  return p
}

// O QG só aparece no painel lateral: na linha do prompt ele e a caixa aberta empurram a conversa para cima.
// Na linha do prompt, o 📡 liga o QG e leva o Claudin para o painel; no painel, ele liga e desliga.
export async function toggleCenario($: any, inPane: boolean) {
  await refreshPanel($)
  if (!inPane) {
    await prefSet($, 'cenario', true)
    await update($, cenario, () => true)
    if ((await placeClaudin($, true)) !== 'lateral') await speak($, 'idle', 'O QG mora no painel lateral, e não consegui abrir o painel agora.')
    return
  }
  const next = !(await read($, cenario))
  await prefSet($, 'cenario', next)
  await update($, cenario, () => next)
}

export function readCenario($: any) {
  return read($, cenario)
}

export function readLightsOff($: any) {
  return read($, lightsOff)
}

export function readNeonOn($: any) {
  return read($, neonOn)
}

export function readPanelInfo($: any) {
  return read($, panelInfo)
}
