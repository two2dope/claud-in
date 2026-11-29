// A caixa de ferramentas: qual aba está aberta e o que cada objeto do QG abre.

import { atom, read, update } from 'claude-code'

import { BENCH_SPOTS, SPOTS } from '../cenario'
import { cycleSkin, readSkin, skinLabel } from './aparencia'
import { loadCofreDeadlines, loadCofreView, readCofre } from './cofre'
import { loadColaView, loadCommands, readCola, readColaOpen, updateColaGroup, updateColaOpen } from './comandos'
import { loadContext } from './contexto'
import { speak } from './fala'
import { andarAte } from './passeio'
import { toggleLights, toggleNeon } from './qg'

const boxOpen = atom({ plugin: 'claudin', key: 'boxOpen' } as const, false)
const boxPage = atom({ plugin: 'claudin', key: 'boxPage' } as const, 0)
const boxCat = atom({ plugin: 'claudin', key: 'boxCat' } as const, 'prompts')
// Ordem das abas: Ações, Prompts, Comandos, Timer, Agenda, (Frota), (Cofre) e Ajustes por último.
export const CATS = ['acoes', 'prompts', 'comandos', 'tempo', 'prazos']
export const FLEET_CAT = 'frota' // a aba só aparece enquanto há agentes, para não alargar o menu à toa
export const COFRE_CAT = 'cofre' // a aba só aparece com o cofre ligado
export const SOBRE_CAT = 'sobre' // aba escondida: só a placa de madeira do QG abre
export const CAT_LABEL: Record<string, string> = { prompts: 'Prompts', acoes: 'Ações', comandos: 'Comandos', ajustes: 'Ajustes', tempo: 'Timer', prazos: 'Agenda', frota: 'Frota', cofre: 'Cofre' }

// O último ponto clicado, para saber se o clique numa bancada repete o mesmo agente.
let lastBench = ''

// Uma zona do QG abre a aba do que o objeto representa (a luz, o neon e o caranguejo agem na hora); com o cofre
// desligado só o Claudin avisa.
// Os menus gravam só o que muda: cada gravação redesenha o painel inteiro (com a faixa do QG).
export async function openSpot($: any, id: string) {
  const spot = SPOTS.find(s => s.id === id) ?? BENCH_SPOTS.find(s => s.id === id)
  if (!spot) return
  // O passeio até o objeto clicado vai por último, depois da resposta do menu, para o clique não esperar o redesenho.
  if (spot.id === 'luz') return toggleLights($)
  if (spot.id === 'neon') return toggleNeon($)
  if (spot.id === 'skin') return nextSkin($)
  // Segundo clique no mesmo objeto com a aba dele aberta: fecha o menu. As bancadas dividem a aba Frota, então só o
  // mesmo agente clicado de novo fecha; outro agente a mantém aberta.
  const tab = spot.id === 'sobre' ? SOBRE_CAT : spot.tab
  const sameObject = !spot.id.startsWith('bancada-') || spot.id === lastBench
  lastBench = spot.id
  if (sameObject && (await read($, boxOpen)) && (await read($, boxCat)) === tab) {
    await update($, boxOpen, () => false)
    return
  }
  if (spot.id === 'sobre') {
    if ((await read($, boxPage)) !== 0) await update($, boxPage, () => 0)
    if ((await readColaOpen($)) !== false) await updateColaOpen($, () => false)
    if ((await read($, boxCat)) !== SOBRE_CAT) await update($, boxCat, () => SOBRE_CAT)
    if ((await read($, boxOpen)) !== true) await update($, boxOpen, () => true)
    await andarAte($, spot.cx)
    return
  }
  if (spot.id === 'cofre' && !(await readCofre($))) return speak($, 'idle', 'O cofre não está ligado: falta o cofre.json em <config>/claudin.')
  if ((await read($, boxPage)) !== 0) await update($, boxPage, () => 0)
  if ((await readColaOpen($)) !== false) await updateColaOpen($, () => false)
  if ((await read($, boxCat)) !== spot.tab) await update($, boxCat, () => spot.tab)
  if ((await read($, boxOpen)) !== true) await update($, boxOpen, () => true)
  await andarAte($, spot.cx)
  if (spot.tab === 'comandos') {
    await loadCommands($)
    if (await readCola($)) {
      await loadColaView($)
      await updateColaGroup($, () => '')
      await updateColaOpen($, () => true)
    }
  }
  if (spot.tab === 'prazos') await loadCofreDeadlines($)
  if (spot.tab === 'cofre') await loadCofreView($)
  if (spot.tab === 'acoes') await loadContext($)
}

// O caranguejo da porta: passa para a próxima skin e diz qual é.
async function nextSkin($: any) {
  await cycleSkin($)
  await speak($, 'idle', `Skin: ${skinLabel(await readSkin($))}.`)
}

export function readBoxCat($: any) {
  return read($, boxCat)
}

function updateBoxCat($: any, change: (value: typeof boxCat.initial) => typeof boxCat.initial) {
  return update($, boxCat, change)
}

export function readBoxOpen($: any) {
  return read($, boxOpen)
}

export function updateBoxOpen($: any, change: (value: typeof boxOpen.initial) => typeof boxOpen.initial) {
  return update($, boxOpen, change)
}

export function readBoxPage($: any) {
  return read($, boxPage)
}

export function updateBoxPage($: any, change: (value: typeof boxPage.initial) => typeof boxPage.initial) {
  return update($, boxPage, change)
}

// Abre uma aba pela caixa: volta à primeira página, fecha a Cola e carrega o que a aba mostra.
export async function pickTab($: any, c: string) {
  if ((await readBoxPage($)) !== 0) await updateBoxPage($, () => 0)
  if ((await readColaOpen($)) !== false) await updateColaOpen($, () => false)
  if ((await readBoxCat($)) !== c) await updateBoxCat($, () => c)
  if (c === 'comandos') await loadCommands($)
  if (c === 'acoes') await loadContext($)
  if (c === 'prazos') await loadCofreDeadlines($)
  if (c === COFRE_CAT) await loadCofreView($)
}

export async function toggleCola($: any, shown: boolean) {
  await updateBoxPage($, () => 0)
  if (!shown) await loadColaView($)
  await updateColaGroup($, () => '')
  await updateColaOpen($, () => !shown)
}
