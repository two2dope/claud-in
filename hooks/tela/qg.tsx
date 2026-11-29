// A faixa do QG no painel lateral: a arte com os monitores, o Claudin, as miniaturas nas bancadas e os pontos
// que abrem as abas.

import type { FleetRow, Walk } from '../../types'
import { BENCH_SPOTS, composeQg, type Hotspot, moreBadge, pct, pomodoroOf, SPOTS, stationCol, STATIONS, withHalo, withOutline } from '../cenario'
import { QG_ART } from '../cenario-arte'
import { presetById } from '../contexto'
import { shortType, clip } from '../frota'
import { MINI_BASE } from '../minis-arte'
import { SIZES } from '../sessao/aparencia'
import { readCtxPreset } from '../sessao/contexto'
import { openSpot } from '../sessao/menu'
import { MAX_X, SCENE_SPAN, SCENE_X0 } from '../sessao/passeio'
import { readLightsOff, readNeonOn, readPanelInfo } from '../sessao/qg'
import type { Timer } from '../sessao/tempo'
import { readTurn } from '../sessao/turno'

// Pontos do QG, da esquerda para a direita. Cada um ganha uma coluna que vai do meio do caminho até o vizinho da
// esquerda ao meio do caminho até o da direita (as colunas não se cruzam). Dentro dela o ícone é ancorado por
// porcentagem no ponto marcado, e não por célula inteira: assim ele não pula de lugar quando a janela muda de largura.
// Pontos quase na mesma vertical (o relógio e a porta, o quadro da lua e o cofre) dividem uma coluna, com uma âncora
// para cada: coluna estreita demais arredonda para 0% e o botão some.
type IconCol = { id: string; spots: Hotspot[]; cx: number; b: [number, number] }
// Recalculadas a cada desenho porque as bancadas só viram ponto com um agente sentado. A coluna leva o nome do
// primeiro ponto fixo que tem, para uma bancada que entra nela não mudar a chave.
const iconCols = (spots: Hotspot[]): IconCol[] => {
  const groups: Hotspot[][] = []
  for (const sp of [...spots].sort((a, b) => a.cx - b.cx)) {
    const last = groups[groups.length - 1]
    if (last && sp.cx - last[last.length - 1]!.cx < 0.02) last.push(sp)
    else groups.push([sp])
  }
  const cx = groups.map(g => g.reduce((t, s) => t + s.cx, 0) / g.length)
  return groups.map((g, i) => ({ id: (g.find(s => !s.id.startsWith('bancada-')) ?? g[0]!).id, spots: g, cx: cx[i]!, b: [i === 0 ? 0 : (cx[i - 1]! + cx[i]!) / 2, i === groups.length - 1 ? 1 : (cx[i]! + cx[i + 1]!) / 2] }))
}
// Altura de uma linha do painel em fração da altura da faixa: a faixa tem 76/360 da largura, e uma linha mede ~2,2
// células de largura. Serve para centrar o ícone na vertical no ponto marcado.
const rowFrac = (cols: number) => (2.2 * 360) / (76 * Math.max(20, cols))

type Faixa = {
  cols: number
  size: (typeof SIZES)[number]
  w: Walk
  sceneSprite: any
  calm: boolean // meditar e cigarro: bancadas vazias
  miniSprites: Record<string, string>
  activeTimers: Timer[]
  fleetRows: FleetRow[]
  isWorking: boolean
}

export async function faixaQg($: any, ui: any, { cols, size, w, sceneSprite, calm, miniSprites, activeTimers, fleetRows, isWorking }: Faixa) {
  const { Box, Button, Svg } = ui
  // Um agente por bancada (a vaga e a criatura vêm da linha da frota); quem não coube vira +N.
  const live = calm ? [] : fleetRows.filter(r => r.state === 'running' || r.state === 'waiting')
  const crew = live.flatMap(r => (r.seat && miniSprites[r.seat.kind] ? [{ row: r, seat: r.seat }] : []))
  const waitingOutside = live.length - crew.length
  // Maiores que ao lado do mascote, para saltar do cenário; no painel estreito encolhem para não se cobrirem.
  const benchPx = Math.min(Math.round(size.h * 0.85), Math.max(30, Math.round(cols * 0.85)))
  const benchCells = Math.ceil(benchPx / 8)
  // Posição do Claudin na faixa (o passeio leva ele até o canto do que está fazendo). O sprite mede ~size.w/8
  // células; a conta centra ele no ponto e não deixa sair pelas bordas.
  const spriteCells = Math.ceil(size.w / 8)
  const sceneFrac = SCENE_X0 + (SCENE_SPAN * Math.max(0, Math.min(MAX_X, w.x))) / MAX_X
  const sceneX = Math.max(0, Math.min(cols - spriteCells - 1, Math.round(sceneFrac * cols - spriteCells / 2)))
  const nowQ = await $.clock.now()
  const clock = new Date(nowQ)
  const panel = { ...((await readPanelInfo($)) ?? {}), agents: fleetRows.length, tools: (await readTurn($)).cmds, levels: presetById(await readCtxPreset($)).levels }
  const art = composeQg(QG_ART.svg, {
    w: QG_ART.w,
    h: QG_ART.h,
    minutes: clock.getHours() * 60 + clock.getMinutes(),
    pomo: pomodoroOf(activeTimers, nowQ),
    lightsOff: !!(await readLightsOff($)),
    neon: !!(await readNeonOn($)),
    panel,
    working: isWorking,
  })
  return (
    <Box key="qg" position="relative" width="100%">
      <Svg key="qg-art" source={art} alt="QG do Claudin: a base dos caranguejos com cérebro, em uma cabana de palafita no mangue" />
      <Box key="qg-claudin" position="absolute" bottom={0} left={sceneX}>
        {sceneSprite}
      </Box>
      {crew.map(({ row, seat }) => (
        <Box key={`qg-mini-${seat.kind}`} position="absolute" bottom={0} left={stationCol(seat.bench, cols, benchCells)}>
          <Svg
            source={withHalo(withOutline(miniSprites[seat.kind]!), MINI_BASE[seat.kind], row.state === 'running')}
            alt={`Agente ${shortType(row.type) || 'subagente'}${row.description ? `: ${clip(row.description, 40)}` : ''}${row.state === 'waiting' ? ' (esperando)' : ''}`}
            width={benchPx}
            height={benchPx}
          />
        </Box>
      ))}
      {waitingOutside > 0 ? (
        <Box key="qg-mini-more" position="absolute" bottom={0} left={stationCol(STATIONS.length - 1, cols, benchCells) + benchCells}>
          <Svg source={moreBadge(waitingOutside)} alt={`mais ${waitingOutside} agente${waitingOutside > 1 ? 's' : ''} sem bancada`} width={25} height={15} />
        </Box>
      ) : null}
      {/* Pontos do QG: o botão é o próprio ícone, numa camada só desenhada por último. Cada coluna tem âncoras de
          altura e largura zero no ponto marcado; o ícone fica numa caixa absoluta de 3 células presa à âncora
          (uma célula para a esquerda, para centrar o emoji), então não encolhe nem pula com a janela. */}
      <Box key="qg-zones" position="absolute" top={0} left={0} right={0} bottom={0} flexDirection="row">
        {iconCols([...SPOTS, ...crew.map(c => BENCH_SPOTS[c.seat.bench]!)]).map(col => {
          const sp = col
          const [b0, b1] = col.b
          const half = rowFrac(cols) / 2
          const anchors: { y: number; x: number; node: any; key: string }[] = col.spots
            .map(s => ({
              key: s.id,
              x: s.cx,
              y: s.cy,
              node: (
                <Box key={`zone-${s.id}`} position="absolute" top={0} left={-1} width={3}>
                  {/* O ícone é desenhado dentro da faixa; aqui fica só o botão em branco (U+2800 não some como
                      espaço), que acende ao passar o ponteiro. */}
                  <Button key={`spot-${s.id}`} plain label={'\u2800\u2800'} onPress={() => openSpot($, s.id)} />
                </Box>
              ),
            }))
            .sort((a, b) => a.y - b.y)
          let used = 0
          return (
            <Box key={`qg-col-${sp.id}`} flexDirection="column" width={pct(b1 - b0)}>
              {anchors.flatMap(a => {
                const top = Math.max(used, a.y - half)
                const gap = top - used
                used = top
                return [
                  <Box key={`qg-sp-${sp.id}-${a.key}`} height={pct(gap)} />,
                  <Box key={`qg-row-${sp.id}-${a.key}`} flexDirection="row" height={0}>
                    <Box width={pct((a.x - b0) / (b1 - b0))} />
                    <Box position="relative" width={0} height={0}>
                      {a.node}
                    </Box>
                  </Box>,
                ]
              })}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
