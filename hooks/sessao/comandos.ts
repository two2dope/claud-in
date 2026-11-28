// Comandos e atalhos: a Cola da oficina, os atalhos da pessoa, a lista de comandos e os favoritos.

import { atom, read, update } from 'claude-code'

import type { Action, ColaView } from '../../types'
import { resolveCofre } from '../cofre'
import { COLA_FILE, parseCatalogo } from '../cola'
import { baseName } from '../texto'
import { dataRoots, userDir } from './usuario'

type Cmd = { name: string; description: string }
const cmds = atom({ plugin: 'claudin', key: 'cmds' } as const, [] as Cmd[])
const query = atom({ plugin: 'claudin', key: 'query' } as const, '')
const favs = atom({ plugin: 'claudin', key: 'favs' } as const, [] as string[])
const extraShortcuts = atom({ plugin: 'claudin', key: 'extraShortcuts' } as const, [] as Action[])
// Cola da Oficina (só leitura): caminho do catalogo.json em <config>/claudin/cola.json, ou null com a aba desligada.
// Fica dentro de Comandos: o botão 📋 ao lado da busca alterna para a lista da oficina. A vista é relida toda vez que abre, então a oficina pode crescer sem reiniciar.
const cola = atom({ plugin: 'claudin', key: 'cola' } as const, null as string | null)
const colaView = atom({ plugin: 'claudin', key: 'colaView' } as const, null as ColaView | null)
const colaQuery = atom({ plugin: 'claudin', key: 'colaQuery' } as const, '')
const colaOpen = atom({ plugin: 'claudin', key: 'colaOpen' } as const, false)
const colaGroup = atom({ plugin: 'claudin', key: 'colaGroup' } as const, '') // plugin aberto na lista (um de cada vez)

// Skills criadas pelo usuário aparecem tanto como /nome quanto como /pacote:nome. Agrupa pelo nome-base e pela
// descrição e mantém a forma mais curta; um /pacote:nome com descrição diferente é outro comando e fica.
export const dedupe = (list: Cmd[]): Cmd[] => {
  const best = new Map<string, Cmd>()
  for (const c of list) {
    const key = `${baseName(c.name)}|${c.description}`
    const cur = best.get(key)
    if (!cur || c.name.length < cur.name.length) best.set(key, c)
  }
  return list.filter(c => best.get(`${baseName(c.name)}|${c.description}`) === c)
}

// Cola: mesmo formato do cofre.json ({ "path": "..." }), mas aponta para o arquivo catalogo.json.
export async function loadCola($: any) {
  const user = await userDir($)
  let home: string | undefined
  try {
    home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? undefined
  } catch {
    home = undefined
  }
  const file = user ? `${user}/${COLA_FILE}` : null
  const path = file
    ? await resolveCofre(async () => ((await $.fs.exists(file)) ? await $.fs.read(file) : null), (p: string) => $.fs.exists(p), home)
    : null
  await update($, cola, () => path)
}

export async function loadColaView($: any) {
  const path = await read($, cola)
  if (!path) return update($, colaView, () => null)
  try {
    const parsed = parseCatalogo(await $.fs.read(path))
    await update($, colaView, () => ({ readable: parsed !== null, groups: parsed?.groups ?? [], scripts: parsed?.scripts ?? [] }))
  } catch {
    await update($, colaView, () => ({ readable: false, groups: [], scripts: [] }))
  }
}

// Atalhos do usuário: shortcuts.json, lista de { label, text }. O da pasta do usuário vence o do plugin.
export async function loadShortcuts($: any) {
  let path: string | undefined
  for (const root of await dataRoots($)) {
    if (await $.fs.exists(`${root}/shortcuts.json`)) {
      path = `${root}/shortcuts.json`
      break
    }
  }
  if (!path) return
  try {
    const list = JSON.parse(await $.fs.read(path))
    const ok = Array.isArray(list) ? list.filter((x: any) => typeof x?.label === 'string' && typeof x?.text === 'string') : []
    await update($, extraShortcuts, () => ok.slice(0, 12))
  } catch {
    await update($, extraShortcuts, () => [])
  }
}

// Canivete "/": comandos que a pessoa pode rodar agora (internos, de plugins e de MCP) e favoritos guardados entre sessões.
export async function loadCommands($: any) {
  const list = await $.command.list()
  await update($, cmds, () => list.slice(0, 400).map((c: any) => ({ name: String(c.name), description: String(c.description ?? '') })))
}

// Favoritos: os do usuário ficam em $.store. Na primeira vez, entram os de favorites-seed.json (uma vez só,
// para um favorito removido depois não voltar).
export async function loadFavs($: any) {
  const raw = await $.store.get('favs')
  let list: string[] = Array.isArray(raw) ? raw.filter((x: unknown) => typeof x === 'string') : []
  if (!(await $.store.get('favsSeeded'))) {
    let path: string | undefined
    for (const root of await dataRoots($)) {
      if (await $.fs.exists(`${root}/favorites-seed.json`)) {
        path = `${root}/favorites-seed.json`
        break
      }
    }
    if (path) {
      try {
        const seed = JSON.parse(await $.fs.read(path))
        if (Array.isArray(seed)) list = [...list, ...seed.filter((x: unknown) => typeof x === 'string' && !list.includes(x))]
      } catch {
        // seed inválido: segue sem ele
      }
    }
    await $.store.set('favs', list)
    await $.store.set('favsSeeded', true)
  }
  await update($, favs, () => list)
}

export async function toggleFav($: any, name: string) {
  const cur = await read($, favs)
  const same = (f: string) => f === name || baseName(f) === baseName(name)
  const next = cur.some(same) ? cur.filter((n: string) => !same(n)) : [...cur, name]
  await $.store.set('favs', next)
  await update($, favs, () => next)
}

export function readCmds($: any) {
  return read($, cmds)
}

export function readCola($: any) {
  return read($, cola)
}

export function readColaGroup($: any) {
  return read($, colaGroup)
}

export function updateColaGroup($: any, change: (value: typeof colaGroup.initial) => typeof colaGroup.initial) {
  return update($, colaGroup, change)
}

export function readColaOpen($: any) {
  return read($, colaOpen)
}

export function updateColaOpen($: any, change: (value: typeof colaOpen.initial) => typeof colaOpen.initial) {
  return update($, colaOpen, change)
}

export function readColaQuery($: any) {
  return read($, colaQuery)
}

export function updateColaQuery($: any, change: (value: typeof colaQuery.initial) => typeof colaQuery.initial) {
  return update($, colaQuery, change)
}

export function readColaView($: any) {
  return read($, colaView)
}

export function readExtraShortcuts($: any) {
  return read($, extraShortcuts)
}

export function readFavs($: any) {
  return read($, favs)
}

export function readQuery($: any) {
  return read($, query)
}

export function updateQuery($: any, change: (value: typeof query.initial) => typeof query.initial) {
  return update($, query, change)
}
