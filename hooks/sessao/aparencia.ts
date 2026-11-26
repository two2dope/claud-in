// A cara do Claudin: sprites, skins, miniaturas da frota e tamanho do desenho.

import { atom, read, update } from 'claude-code'

import { SKINS } from '../desenho'
import { MINI_KINDS, parseFleetMap } from '../minis'
import { miniSvg } from '../minis-arte'
import { dataRoots, prefGet, prefSet } from './usuario'

const sprites = atom({ plugin: 'claudin', key: 'sprites' } as const, {} as Record<string, string>)
const sizeIdx = atom({ plugin: 'claudin', key: 'sizeIdx' } as const, 0)
export const SIZES: { w: number; h: number; label: string }[] = [
  { w: 64, h: 48, label: 'médio' },
  { w: 44, h: 33, label: 'pequeno' },
  { w: 84, h: 63, label: 'grande' },
]
// Skins: o padrão é a Mangue. 'classico' é o Claudin chapado de antes (e o único que usa os sprites soltos do usuário).
// Pastas sprites/<skin>/<pose>.svg do usuário viram skins de arte própria. A escolha fica em $.store.
const DEFAULT_SKIN = 'mangue'
const CLASSIC_SKIN = 'classico'
const skin = atom({ plugin: 'claudin', key: 'skin' } as const, DEFAULT_SKIN)
const skinArt = atom({ plugin: 'claudin', key: 'skinArt' } as const, {} as Record<string, string>)
// Miniaturas da frota: arte por criatura (sprites/frota/<criatura>) e o mapa tipo -> criatura do usuário (fleet-map.json).
const miniArt = atom({ plugin: 'claudin', key: 'miniArt' } as const, {} as Record<string, string>)
const fleetMap = atom({ plugin: 'claudin', key: 'fleetMap' } as const, {} as Record<string, string>)
const skinNames = atom({ plugin: 'claudin', key: 'skinNames' } as const, [] as string[])

const MOODS = ['idle', 'think', 'read', 'code', 'run', 'search', 'ok', 'err', 'alert']

// Lê um sprite: SVG vale como está; PNG vira <image> dentro de um SVG de 64x48, pixelado.
async function readSprite($: any, path: string, ext: string): Promise<string> {
  if (ext === 'svg') return await $.fs.read(path)
  const { base64 } = await $.fs.read(path, { as: 'bytes' })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><image href="data:image/png;base64,${base64}" width="64" height="48" preserveAspectRatio="xMidYMid meet" style="image-rendering:pixelated"/></svg>`
}

export async function loadSprites($: any) {
  const found: Record<string, string> = {}
  const roots = await dataRoots($)
  for (const m of MOODS) {
    done: for (const root of roots) {
      for (const ext of ['svg', 'png']) {
        const path = `${root}/sprites/${m}.${ext}`
        if (!(await $.fs.exists(path))) continue
        found[m] = await readSprite($, path, ext)
        break done
      }
    }
  }
  await update($, sprites, () => found)
}

// Skins: as do plugin (Mangue, Maré, Malungo) são o mesmo Claudin com outra paleta e vêm do código, então herdam
// movimento, olhar e modos. Cada pasta de <config>/claudin/sprites/<nome>/ com poses em SVG vira uma skin de arte própria.
// "frota" guarda as miniaturas, não é skin.
const SKIN_RESERVED = ['frota', CLASSIC_SKIN]
const SKIN_LABEL: Record<string, string> = { mare: 'maré', [CLASSIC_SKIN]: 'clássico' }
export const skinLabel = (name: string) => SKIN_LABEL[name] ?? (name || DEFAULT_SKIN)

async function listSkins($: any): Promise<string[]> {
  const found = new Set<string>()
  for (const root of await dataRoots($)) {
    try {
      for (const e of await $.fs.list(`${root}/sprites`)) if (e.kind === 'dir' && !SKIN_RESERVED.includes(e.name) && !SKINS[e.name]) found.add(e.name)
    } catch {
      // pasta sem sprites/: nenhuma skin ali
    }
  }
  return [...Object.keys(SKINS), ...[...found].sort(), CLASSIC_SKIN]
}

// Pose que a skin não tem fica de fora e o desenho padrão cobre.
async function loadSkinArt($: any, name: string) {
  const found: Record<string, string> = {}
  if (name && name !== CLASSIC_SKIN && !SKINS[name]) {
    const roots = await dataRoots($)
    for (const m of MOODS) {
      done: for (const root of roots) {
        for (const ext of ['svg']) { // o desktop não desenha PNG embutido: skins só em SVG
          const path = `${root}/sprites/${name}/${m}.${ext}`
          try {
            if (!(await $.fs.exists(path))) continue
            found[m] = await readSprite($, path, ext)
          } catch {
            continue
          }
          break done
        }
      }
    }
  }
  await update($, skinArt, () => found)
}

export async function loadMinis($: any) {
  const found: Record<string, string> = {}
  const roots = await dataRoots($)
  for (const kind of MINI_KINDS) {
    done: for (const root of roots) {
      for (const ext of ['svg']) {
        const path = `${root}/sprites/frota/${kind}.${ext}`
        try {
          if (!(await $.fs.exists(path))) continue
          found[kind] = await readSprite($, path, ext)
        } catch {
          continue
        }
        break done
      }
    }
  }
  for (const kind of MINI_KINDS) found[kind] ??= miniSvg(kind) // sem arquivo do usuário, a criatura sai do código
  await update($, miniArt, () => found)
  let map: Record<string, string> = {}
  for (const root of roots) {
    try {
      if (await $.fs.exists(`${root}/fleet-map.json`)) {
        map = parseFleetMap(String(await $.fs.read(`${root}/fleet-map.json`)))
        break
      }
    } catch {
      map = {}
    }
  }
  await update($, fleetMap, () => map)
}

export async function loadSize($: any) {
  const saved = await prefGet($, 'sizeIdx')
  if (typeof saved === 'number' && saved >= 0 && saved < SIZES.length) await update($, sizeIdx, () => saved)
}

export async function cycleSize($: any) {
  const next = ((await read($, sizeIdx)) + 1) % SIZES.length
  await prefSet($, 'sizeIdx', next)
  await update($, sizeIdx, () => next)
}

export async function loadSkin($: any) {
  const names = await listSkins($)
  await update($, skinNames, () => names)
  const saved = await prefGet($, 'skin')
  const hasOwnSprites = Object.keys(await read($, sprites)).length > 0
  const chosen = typeof saved === 'string' && names.includes(saved) ? saved : hasOwnSprites ? CLASSIC_SKIN : DEFAULT_SKIN
  await update($, skin, () => chosen)
  await loadSkinArt($, chosen)
}

export async function cycleSkin($: any) {
  const all = await read($, skinNames)
  const next = all[(all.indexOf(await read($, skin)) + 1) % all.length] ?? DEFAULT_SKIN
  await prefSet($, 'skin', next)
  await update($, skin, () => next)
  await loadSkinArt($, next)
}

export function readFleetMap($: any) {
  return read($, fleetMap)
}

export function readMiniArt($: any) {
  return read($, miniArt)
}

export function readSizeIdx($: any) {
  return read($, sizeIdx)
}

export function readSkin($: any) {
  return read($, skin)
}

export function readSkinArt($: any) {
  return read($, skinArt)
}

export function readSprites($: any) {
  return read($, sprites)
}
