// A frota de agentes na sessão: as linhas guardadas, a conferência com o motor e os três eventos de subagente.

import { atom, read, update } from 'claude-code'

import type { FleetRow } from '../../types'
import { STATIONS } from '../cenario'
import { clip, failSay, finish, liveCount, reconcile, revive, shouldSaySpawn, spawnSay, upsert } from '../frota'
import { seatRows } from '../minis'
import { readFleetMap } from './aparencia'
import { pinAction, speak } from './fala'

const fleet = atom({ plugin: 'claudin', key: 'fleet' } as const, [] as FleetRow[])

// Frota de subagentes. As linhas vêm dos eventos (rápidos) e são conferidas com $.agent.list() a cada tique.
// Uma falha é dita uma única vez por agente (`told`); um agente interrompido pela pessoa não é falha a dizer.
const told = new Set<string>()
let lastSpawnSayAt = -Infinity

async function commitFleet($: any, fn: (rows: FleetRow[]) => FleetRow[]) {
  const overrides = await readFleetMap($)
  // Toda mudança na frota passa por aqui, então as bancadas do QG acompanham as linhas.
  await update($, fleet, (rows: FleetRow[]) => seatRows(fn(rows), STATIONS.length, overrides))
  const rows = await read($, fleet)
  for (const r of rows) {
    if (r.state !== 'failed' || told.has(r.id)) continue
    told.add(r.id)
    const f = failSay(r)
    await pinAction($, f.action)
    await speak($, 'err', f.text, f.action)
  }
  for (const id of told) if (!rows.some(r => r.id === id)) told.delete(id)
}

export async function syncFleet($: any) {
  try {
    let listed: any[] | null = null
    try {
      listed = await $.agent.list()
    } catch {
      listed = null // sem lista (sem sessão ligada, por exemplo): só a idade das linhas manda
    }
    const now = await $.clock.now()
    await commitFleet($, rows => reconcile(rows, listed, now))
  } catch {
    // um erro da frota nunca pode parar o resto do tique do Claudin
  }
}

export function readFleet($: any) {
  return read($, fleet)
}

// Um subagente nasceu: a linha entra na frota e, no máximo uma vez a cada SPAWN_SAY_MS, o balão avisa.
export async function onSpawn($: any, e: any, result: any, now: number) {
  await commitFleet($, rows =>
    upsert(rows, result.agentId, now, r => ({
      ...revive(r, now),
      type: clip(e.subagentType || r.type, 40),
      description: clip(e.description || r.description, 120),
      model: result.model ?? r.model,
    })),
  )
  told.delete(result.agentId) // um agente retomado que falhar de novo é anunciado de novo
  if (shouldSaySpawn(lastSpawnSayAt, now)) {
    lastSpawnSayAt = now
    const rows = await read($, fleet)
    const row = rows.find(r => r.id === result.agentId)
    if (row) await speak($, 'think', spawnSay(row, liveCount(rows)))
  }
}

export async function onAgentTool($: any, e: any) {
  const now = await $.clock.now()
  told.delete(e.agentId)
  await commitFleet($, rows => upsert(rows, e.agentId, now, r => ({ ...revive(r, now), tools: r.tools + 1, lastTool: String(e.tool) })))
}

export async function onAgentEnd($: any, e: any) {
  const now = await $.clock.now()
  if (e.reason === 'aborted') told.add(e.agentId)
  await commitFleet($, rows => finish(rows, e.agentId, e.reason === 'answer' ? 'done' : 'failed', now))
}
