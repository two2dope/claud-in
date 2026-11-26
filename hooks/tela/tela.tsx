// O desenho do Claudin: lê o estado, monta o balão, o mascote e as miniaturas, e junta a caixa e o QG.

import type { Mood } from '../../types'
import { withOutline } from '../cenario'
import { mergeDeadlines } from '../cofre'
import { presetById } from '../contexto'
import { CORAL, lookFor, SKINS, sprite } from '../desenho'
import { summaryLine } from '../frota'
import { pickMinis } from '../minis'
import { profileAction, profileById } from '../perfil'
import { readDdText, readDeadlines, readReminders } from '../sessao/agenda'
import { readFleetMap, readMiniArt, readSizeIdx, readSkin, readSkinArt, readSprites, SIZES } from '../sessao/aparencia'
import { readCofre, readCofreDeadlines, readCofreView, readNoteText } from '../sessao/cofre'
import { readCmds, readCola, readColaGroup, readColaOpen, readColaQuery, readColaView, readExtraShortcuts, readFavs, readQuery } from '../sessao/comandos'
import { readCtxPct, readCtxPreset, readProfile, readProfileTold } from '../sessao/contexto'
import { readAction, readLog, readMode, readSay, updateAction } from '../sessao/fala'
import { readFleet } from '../sessao/frota'
import { paneIsUp, readIsHidden, readIsLogOpen, readIsQuiet, readIsSide } from '../sessao/lugar'
import { CATS, COFRE_CAT, FLEET_CAT, readBoxCat, readBoxOpen, readBoxPage, SOBRE_CAT } from '../sessao/menu'
import { MAX_X, readWalk } from '../sessao/passeio'
import { readCenario } from '../sessao/qg'
import { readTick, readTimers, type Timer } from '../sessao/tempo'
import { readLastCmd, readLastFile } from '../sessao/turno'
import { caixa, TOOLBOX_W } from './caixa'
import { MINI_ROLE, timerRow, tomato } from './pecas'
import { faixaQg } from './qg'

const BORDER: Record<string, string> = { err: 'error', alert: 'warning', ok: 'success' }
const PANE_RANGE = 14

export async function draw($: any, e: any, next: any) {
  if (e.props?.hasSurvey || (await readIsHidden($))) return next(e)
  const s = await readSay($)
  const custom = await readSprites($)
  const quiet = await readIsQuiet($)
  const side = await readIsSide($)
  const isPane = e.component === 'Pane'
  if (side && !isPane && (await paneIsUp($))) return next(e)
  const size = SIZES[await readSizeIdx($)] ?? SIZES[0]!
  const w = await readWalk($)
  const thoughts = await readLog($)
  const showLog = await readIsLogOpen($)
  const m = await readMode($)
  const act = await readAction($)
  const open = await readBoxOpen($)
  const catRaw = await readBoxCat($)
  const page = await readBoxPage($)
  const allCmds = await readCmds($)
  const q = await readQuery($)
  const favList = await readFavs($)
  const activeTimers = await readTimers($)
  const dls = mergeDeadlines(await readDeadlines($), await readCofreDeadlines($))
  const rems = await readReminders($)
  const ddq = await readDdText($)
  const nowDl = dls.length > 0 ? await $.clock.now() : 0
  const cofreRoot = await readCofre($)
  const cv = await readCofreView($)
  const colaPath = await readCola($)
  const colaV = await readColaView($)
  const colaQ = await readColaQuery($)
  const colaG = await readColaGroup($)
  const ctxP = await readCtxPct($)
  const ctxPre = presetById(await readCtxPreset($))
  const curProfile = profileById(await readProfile($)).id
  const profAct = profileAction(curProfile, await readProfileTold($))
  const cenarioOn = !!(await readCenario($))
  const colaShown = !!colaPath && (await readColaOpen($))
  const skinSel = await readSkin($)
  const skinSprites = await readSkinArt($)
  const skinDef = SKINS[skinSel]
  const miniSprites = await readMiniArt($)
  const userFleetMap = await readFleetMap($)
  const noteTxt = await readNoteText($)
  const fleetRows = await readFleet($)
  const nowF = fleetRows.length > 0 ? await $.clock.now() : 0
  const fleetLine = summaryLine(fleetRows, nowF)
  const cats = [...CATS, ...(fleetRows.length > 0 ? [FLEET_CAT] : []), ...(cofreRoot ? [COFRE_CAT] : []), 'ajustes']
  const cat = cats.includes(catRaw) || catRaw === SOBRE_CAT ? catRaw : 'prompts' // aba que sumiu (frota vazia, cofre desligado) não prende a caixa
  const nowT = activeTimers.length > 0 ? (await readTick($)) || (await $.clock.now()) : 0
  const extras = await readExtraShortcuts($)
  const cmd = await readLastCmd($)
  const file = await readLastFile($)
  const ui = $.ui.resolve(e) as any
  const { Box, Text, Button, Svg } = ui
  const cols = typeof e.props?.bodyColumns === 'number' ? e.props.bodyColumns : 100
  const reserved = open ? TOOLBOX_W + 2 : 14
  const range = isPane ? PANE_RANGE : Math.max(0, cols - reserved - 32)
  const x = Math.round((w.x / MAX_X) * range)
  const colW = isPane ? undefined : Math.max(20, cols - reserved - x)
  const first = [...activeTimers].sort((a: Timer, b: Timer) => Number(a.paused !== undefined) - Number(b.paused !== undefined) || a.endsAt - b.endsAt)[0]
  const glyph = { idle: '(•ᴗ•)', think: '(•_•?)', read: '(•‿•)📖', code: '⌨(•̀ᴗ•́)', run: '(•̀ᴗ•́)⚙', search: '(•ᴗ•)🔍', ok: '\\(^ᴗ^)/', err: '(x_x)', alert: '(•o•)!' }[s.mood as Mood]

  const toolbox = caixa($, ui, {
    cat, cmd, file, cofreRoot, ctxP, ctxPre, curProfile, profAct, m, size, skinSel, quiet, showLog, side, extras, allCmds, q, favList,
    colaShown, colaV, colaG, colaQ, dls, rems, nowDl, cv, fleetRows, nowF,
    isPane, open, cats, page, noteTxt: noteTxt, ddq, activeTimers, nowT, colaPath, cenarioOn,
  })

  const mascotSrc = Svg ? ((m.kind === 'normal' ? skinSprites[s.mood] : undefined) ?? (skinDef ? undefined : custom[s.mood]) ?? sprite(s.mood, m.kind, lookFor(s.mood as Mood, w.dir, open), skinDef)) : ''
  const mascot = Svg ? <Svg source={mascotSrc} alt="Claudin, o mascote" width={size.w} height={size.h} isInteractive /> : null
  // No QG o Claudin ganha contorno e sombra para não se perder no fundo.
  const sceneSprite = Svg ? <Svg source={withOutline(mascotSrc)} alt="Claudin, o mascote" width={size.w} height={size.h} /> : null
  // Miniaturas da frota ao lado do mascote: até 2 criaturas (×n quando há vários do tipo) e +N nos agentes sem miniatura.
  // Em meditar e cigarro ficam de fora (modos calmos).
  const calm = m.kind === 'meditar' || m.kind === 'cigarro'
  const picked0 = calm || !Svg ? { shown: [], extra: 0 } : pickMinis(fleetRows, 2, userFleetMap)
  const lost = picked0.shown.filter(x => !miniSprites[x.kind]).reduce((n, x) => n + x.count, 0) // sem arte: entra no +N
  const picked = { shown: picked0.shown.filter(x => miniSprites[x.kind]), extra: picked0.extra + lost }
  const miniPx = Math.max(10, Math.round(size.h * 0.6))
  const miniRow = [
    ...picked.shown.flatMap(x =>
      miniSprites[x.kind]
        ? [
            <Box key={`mini-${x.kind}`} flexDirection="row" alignItems="flex-end">
              <Svg source={miniSprites[x.kind]} alt={`${x.count} agente${x.count > 1 ? 's' : ''}: ${MINI_ROLE[x.kind]}`} width={miniPx} height={miniPx} />
              {x.count > 1 ? <Text dimColor>{`×${x.count}`}</Text> : null}
            </Box>,
          ]
        : [],
    ),
    ...(picked.extra > 0 && picked.shown.length > 0 ? [<Text key="mini-more" dimColor>{`+${picked.extra}`}</Text>] : []),
  ]

  // Com a faixa ligada as miniaturas da frota ficam nas bancadas dela e não ao lado do mascote.
  const sceneOn = cenarioOn && !!Svg && isPane // o QG só no painel lateral
  const miniBeside = sceneOn ? [] : miniRow
  const sceneMascot = sceneOn // o mascote anda dentro da faixa; o balão fica logo abaixo
  const qgNode = sceneOn
    ? await faixaQg($, ui, { cols, size, w, sceneSprite, picked, miniSprites, miniPx, activeTimers, fleetRows, isWorking: !!e.props?.isWorking })
    : null

  const root = (
    <Box flexDirection={isPane ? 'column' : 'row'} alignItems="flex-start" width="100%" minHeight={!isPane && open ? 13 : undefined}>
      <Box key="claudin" flexDirection="column" marginLeft={x} width={colW} alignItems="flex-start">
        {sceneMascot ? <Text dimColor>  ▴</Text> : null}
        <Box borderStyle="round" borderColor={BORDER[s.mood] ?? 'subtle'} paddingX={1}>
          {showLog ? (
            <Box flexDirection="column">
              {thoughts.map((t: string, i: number) => (
                <Text key={`t${i}`} dimColor>· {t}</Text>
              ))}
            </Box>
          ) : (
            <Box flexDirection="column">
              <Box flexDirection="row" columnGap={1} alignItems="center">
                {/pomodoro/i.test(s.text) && s.mood === 'alert' ? tomato(ui) : null}
                <Text dimColor={s.mood === 'idle'} color={s.mood === 'err' ? 'error' : s.mood === 'alert' ? 'warning' : undefined}>{s.text}</Text>
              </Box>
              {fleetLine ? <Text key="fleet-line" dimColor>{`◆ ${fleetLine}`}</Text> : null}
              {first ? timerRow($, ui, first, 'bt', nowT) : null}
              {act ? (
                <Box key="act-row" marginTop={1}>
                  <Button
                    key="act"
                    label={act.label}
                    onPress={async () => {
                      await $.prompt.fill({ text: act.text, mode: 'replace' })
                      await updateAction($, () => null)
                    }}
                  />
                </Box>
              ) : null}
            </Box>
          )}
        </Box>
        {sceneMascot ? null : <Text dimColor>  ╰▾</Text>}
        {sceneMascot ? null : Svg ? (
          miniBeside.length > 0 ? (
            <Box flexDirection="row" alignItems="flex-end" columnGap={1}>
              {mascot}
              {miniBeside}
            </Box>
          ) : (
            mascot
          )
        ) : (
          <Text color={CORAL}>{glyph}</Text>
        )}
      </Box>
      {toolbox}
    </Box>
  )
  return qgNode ? (
    <Box flexDirection="column" width="100%">
      {qgNode}
      {root}
    </Box>
  ) : (
    root
  )
}

export async function hideRow($: any, e: any, next: any) {
  if (await readIsQuiet($)) {
    const { Box } = $.ui.resolve(e) as any
    return <Box />
  }
  return next(e)
}
