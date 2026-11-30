// A janela de contexto: ocupação, faixas de aviso e o perfil cognitivo escolhido.

import { atom, read, update } from 'claude-code'

import { CONTEXT_PRESETS, contextLevel, DEFAULT_PRESET, presetById, readPercent } from '../contexto'
import { DEFAULT_PROFILE, nextProfile, profileById } from '../perfil'

// Janela de contexto: a última leitura (porcentagem) e o nível já avisado, para avisar uma vez por nível.
const ctxPct = atom({ plugin: 'claudin', key: 'ctxPct' } as const, null as number | null)
const ctxLevel = atom({ plugin: 'claudin', key: 'ctxLevel' } as const, 0)
// Faixa dos avisos de contexto (id de CONTEXT_PRESETS), escolhida em Ajustes e guardada em $.store.
const ctxPreset = atom({ plugin: 'claudin', key: 'ctxPreset' } as const, DEFAULT_PRESET)
// Perfil cognitivo escolhido em Ajustes (guardado) e o último que a pessoa mandou ao Claude (só na memória do mod).
const profile = atom({ plugin: 'claudin', key: 'profile' } as const, DEFAULT_PROFILE)
const profileTold = atom({ plugin: 'claudin', key: 'profileTold' } as const, null as string | null)

// Lê a ocupação da janela de contexto. Sem leitura (falha, ainda sem resposta) devolve null, sem lançar.
export async function loadContext($: any): Promise<number | null> {
  let pct: number | null = null
  try {
    pct = readPercent(await $.session.usage())
  } catch {
    pct = null
  }
  await update($, ctxPct, () => pct)
  return pct
}

// A janela foi compactada: a ocupação lida antes não vale mais, e o aviso se rearma para quando ela encher de novo.
export async function forgetContext($: any) {
  await update($, ctxPct, () => null)
  await update($, ctxLevel, () => 0)
}

export async function loadCtxPreset($: any) {
  const saved = await $.store.get('ctxPreset')
  await update($, ctxPreset, () => presetById(saved).id)
}

export async function loadProfile($: any) {
  const saved = await $.store.get('profile')
  await update($, profile, () => profileById(saved).id)
}

export async function cycleProfile($: any) {
  const next = nextProfile(await read($, profile))
  await $.store.set('profile', next.id)
  await update($, profile, () => next.id)
}

export async function cycleCtxPreset($: any) {
  const current = presetById(await read($, ctxPreset)).id
  const i = CONTEXT_PRESETS.findIndex(p => p.id === current)
  const next = CONTEXT_PRESETS[(i + 1) % CONTEXT_PRESETS.length] ?? presetById(DEFAULT_PRESET)
  await $.store.set('ctxPreset', next.id)
  await update($, ctxPreset, () => next.id)
  // O nível já avisado passa a valer pela faixa nova, para ela não disparar de imediato por um valor que a pessoa já viu.
  const seen = await read($, ctxPct)
  await update($, ctxLevel, () => contextLevel(seen, next.levels))
}

export function readCtxLevel($: any) {
  return read($, ctxLevel)
}

export function updateCtxLevel($: any, change: (value: typeof ctxLevel.initial) => typeof ctxLevel.initial) {
  return update($, ctxLevel, change)
}

export function readCtxPct($: any) {
  return read($, ctxPct)
}

export function readCtxPreset($: any) {
  return read($, ctxPreset)
}

export function readProfile($: any) {
  return read($, profile)
}

export function readProfileTold($: any) {
  return read($, profileTold)
}

export function updateProfileTold($: any, change: (value: typeof profileTold.initial) => typeof profileTold.initial) {
  return update($, profileTold, change)
}
