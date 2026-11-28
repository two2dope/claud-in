// Onde o Claudin está: acima do prompt, no painel lateral ou escondido.

import { atom, read, update } from 'claude-code'

const isQuiet = atom({ plugin: 'claudin', key: 'isQuiet' } as const, true)
const isLogOpen = atom({ plugin: 'claudin', key: 'isLogOpen' } as const, false)
const isSide = atom({ plugin: 'claudin', key: 'isSide' } as const, false)
const isHidden = atom({ plugin: 'claudin', key: 'isHidden' } as const, false)

// O Claudin só some de verdade com o mod descarregado. Em qualquer outro caso há caminho de volta:
// a faixa reaparece sozinha se o painel lateral não está de pé, e /claudin reposiciona os dois.
export async function paneIsUp($: any) {
  try {
    return (await $.ui.panes()).some((p: any) => p.id === 'claudin' && p.isPlaced)
  } catch {
    return false
  }
}

// Põe o Claudin na faixa (side=false) ou no painel lateral (side=true). Se o painel não
// puder ser desenhado, cai para a faixa, para ele nunca ficar invisível.
export async function placeClaudin($: any, side: boolean): Promise<'faixa' | 'lateral'> {
  await update($, isHidden, () => false)
  if (side) {
    const opened = await $.ui.open({ id: 'claudin', title: 'Claudin' })
    if (opened?.isPlaced) {
      await update($, isSide, () => true)
      return 'lateral'
    }
  }
  await update($, isSide, () => false)
  await $.ui.close({ id: 'claudin' })
  return 'faixa'
}

export function readIsHidden($: any) {
  return read($, isHidden)
}

export function updateIsHidden($: any, change: (value: typeof isHidden.initial) => typeof isHidden.initial) {
  return update($, isHidden, change)
}

export function readIsLogOpen($: any) {
  return read($, isLogOpen)
}

export function updateIsLogOpen($: any, change: (value: typeof isLogOpen.initial) => typeof isLogOpen.initial) {
  return update($, isLogOpen, change)
}

export function readIsQuiet($: any) {
  return read($, isQuiet)
}

export function updateIsQuiet($: any, change: (value: typeof isQuiet.initial) => typeof isQuiet.initial) {
  return update($, isQuiet, change)
}

export function readIsSide($: any) {
  return read($, isSide)
}

export function updateIsSide($: any, change: (value: typeof isSide.initial) => typeof isSide.initial) {
  return update($, isSide, change)
}
