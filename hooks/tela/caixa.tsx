// A caixa de ferramentas: abas, campos de busca e de entrada, as linhas da aba aberta e a paginação.

import { tabLabel } from '../abas'
import { CORAL } from '../desenho'
import { addEntry, updateDdText } from '../sessao/agenda'
import { captureNote, updateNoteText } from '../sessao/cofre'
import { updateColaQuery, updateQuery } from '../sessao/comandos'
import { CAT_LABEL, COFRE_CAT, FLEET_CAT, openSpot, pickTab, toggleCola, updateBoxOpen, updateBoxPage } from '../sessao/menu'
import { toggleCenario } from '../sessao/qg'
import type { Timer } from '../sessao/tempo'
import { itemsFor, type View } from './itens'
import { CHIP_BG, chipSvg, iconButton, ROW_BG, ROW_HOVER, timerRow } from './pecas'

export const TOOLBOX_W = 56
const PAGE = 4
const PAGE_CMD = 3

type BoxView = View & {
  isPane: boolean
  open: boolean
  cats: string[]
  page: number
  noteTxt: string
  ddq: string
  activeTimers: Timer[]
  nowT: number
  colaPath: string | null
  cenarioOn: boolean
}

export function caixa($: any, ui: any, v: BoxView) {
  const { Box, Text, Button, Svg, Input, Link } = ui
  const { cat, isPane, open, cats, page, noteTxt, ddq, activeTimers, nowT, colaPath, cenarioOn, colaShown, colaV, colaQ, q } = v
  const items = itemsFor($, v)

  const placeholder =
    cat === 'comandos' && colaShown && items.length === 0 ? (colaV && !colaV.readable ? 'catálogo ilegível' : colaQ ? 'Nenhuma skill encontrada.' : 'Catálogo vazio.') : cat === 'comandos' && items.length === 0 ? 'Nenhum comando encontrado.' : cat === 'prazos' && items.length === 0 ? 'Vazia. Ex.: 05/11 prazo · 09:00 lembrete' : cat === FLEET_CAT && items.length === 0 ? 'Nenhum agente por aqui.' : cat === COFRE_CAT && items.length === 0 ? 'Sem Wiki/_hot.md ainda.' : ''

  // Menu em estilo mIRC: barra de menus em texto, divisória e lista vertical paginada, uma coluna.
  const size_ = cat === 'comandos' || cat === 'prazos' || cat === COFRE_CAT ? PAGE_CMD : PAGE
  const pages = Math.max(1, Math.ceil(items.length / size_))
  const pg = Math.min(page, pages - 1)
  const rows = items.slice(pg * size_, pg * size_ + size_)
  const line = '─'.repeat(TOOLBOX_W - 18)

  const chips = isPane && !!Svg // superfície gráfica com espaço: fichas e linhas com fundo
  const body = (
    <Box flexDirection="column" alignItems="flex-start" width="100%">
      {chips ? <Text dimColor>caixa de ferramentas</Text> : <Text dimColor>🧰 Caixa de ferramentas</Text>}
      {chips ? (
        // No painel lateral: abas como fichas com o nome, a aberta em coral, como na ilustração do README.
        <Box flexDirection="row" flexWrap="wrap" columnGap={1} rowGap={1} marginTop={1} marginBottom={1}>
          {cats.map(c => (
            <Box key={`chip-${c}`} backgroundColor={c === cat ? CORAL : CHIP_BG} paddingX={1}>
              {chipSvg(c) ? (
                iconButton(ui, `cat-${c}`, c, CAT_LABEL[c] ?? c, () => pickTab($, c), '', c === cat ? CAT_LABEL[c] ?? c : '')
              ) : (
                <Button key={`cat-${c}`} plain label={tabLabel(c, CAT_LABEL[c] ?? c, c === cat).replace('▸', '').trim()} onPress={() => pickTab($, c)} />
              )}
            </Box>
          ))}
        </Box>
      ) : (
        <Box flexDirection="row">
          {cats.map(c => (
            <Button key={`cat-${c}`} plain label={tabLabel(c, CAT_LABEL[c] ?? c, c === cat)} onPress={() => pickTab($, c)} />
          ))}
        </Box>
      )}
      {chips ? null : <Text dimColor>{line}</Text>}
      {cat === 'comandos' && Input ? (
        <Box key="q-row" flexDirection="row" columnGap={1} marginBottom={chips ? 1 : 0}>
          {colaShown ? (
            <Input
              key="cl-q"
              placeholder="buscar skill…"
              value={colaQ}
              onSubmit={() => items.find(x => !x.text)?.onPress?.({})}
              onInput={(v: string) => {
                updateColaQuery($, () => v)
                updateBoxPage($, () => 0)
              }}
            />
          ) : (
            <Input
              key="q"
              placeholder="buscar comando…"
              value={q}
              onSubmit={() => items[0]?.onPress?.({})}
              onInput={(v: string) => {
                updateQuery($, () => v)
                updateBoxPage($, () => 0)
              }}
            />
          )}
          {colaPath ? <Button key="cl-open" plain label={colaShown ? '▸📋' : '📋'} onPress={() => toggleCola($, colaShown)} /> : null}
        </Box>
      ) : null}
      {cat === COFRE_CAT && Input ? (
        <Input
          key="cf-note"
          placeholder="capturar nota…"
          value={noteTxt}
          onSubmit={(v: string) => captureNote($, typeof v === 'string' && v ? v : noteTxt)}
          onInput={(v: string) => updateNoteText($, () => v)}
        />
      ) : null}
      {cat === 'prazos' && Input ? (
        <Input
          key="dq"
          placeholder="05/11 prazo · 09:00 lembrete"
          value={ddq}
          onSubmit={(v: string) => addEntry($, typeof v === 'string' && v ? v : ddq)}
          onInput={(v: string) => updateDdText($, () => v)}
        />
      ) : null}
      {placeholder ? <Text dimColor>{placeholder}</Text> : null}
      {cat === 'tempo'
        ? activeTimers.slice(0, 2).map((t: Timer, i: number) => timerRow($, ui, t, `tm${i}`, nowT))
        : null}
      {rows.map(x =>
        x.sep ? (
          <Text key={x.key} dimColor>{line}</Text>
        ) : x.href && Link ? (
          <Box key={x.key} paddingX={chips ? 1 : 0}>
            <Link href={x.href} label={`↗ ${x.label}`} />
          </Box>
        ) : x.text ? (
          <Text key={x.key}>{`  ${x.label}`}</Text>
        ) : x.onStar ? (
          <Box key={x.key} flexDirection="row" columnGap={1}>
            <Button key={`${x.key}-star`} plain label={x.starred ? '★' : '☆'} onPress={x.onStar} />
            <Button key={x.key} plain label={x.label} onPress={x.onPress} />
          </Box>
        ) : x.onDelete ? (
          <Box key={x.key} flexDirection="row" columnGap={1}>
            <Text>{x.label}</Text>
            <Button key={`${x.key}-x`} plain label="✕" onPress={x.onDelete} />
          </Box>
        ) : chips ? (
          <Box key={`row-${x.key}`} width="100%" backgroundColor={ROW_BG} paddingX={1} marginBottom={1} hover={{ backgroundColor: ROW_HOVER }}>
            <Button key={x.key} plain label={x.label} onPress={x.onPress} />
          </Box>
        ) : (
          <Button key={x.key} plain label={`  ${x.label}`} onPress={x.onPress} />
        ),
      )}
      {pages > 1 || chips ? (
        // Rodapé: a paginação à esquerda e, no painel, o ícone Sobre à direita (versão e links do projeto).
        <Box key="pager-row" flexDirection="row" justifyContent="space-between" alignItems="center" width="100%">
          {pages > 1 ? (
            <Box key="pager" flexDirection="row" columnGap={2}>
              {pg > 0 ? <Button key="prev" plain label="‹ anterior" onPress={() => updateBoxPage($, () => pg - 1)} /> : <Text dimColor>‹ anterior</Text>}
              <Text dimColor>{pg + 1}/{pages}</Text>
              {pg < pages - 1 ? <Button key="next" plain label="próxima ›" onPress={() => updateBoxPage($, () => pg + 1)} /> : <Text dimColor>próxima ›</Text>}
            </Box>
          ) : (
            <Box key="pager-gap" />
          )}
          {chips ? iconButton(ui, 'sb-open', 'sobre', 'Sobre o Claudin', () => openSpot($, 'sobre')) : null}
        </Box>
      ) : null}
    </Box>
  )

  return (
    <Box key="toolbox" flexDirection="column" alignItems="flex-end" {...(isPane ? { alignSelf: 'flex-end' } : { position: 'absolute', top: 0, right: 0, width: TOOLBOX_W })}>
      <Box flexDirection="row" columnGap={1}>
        {Svg ? iconButton(ui, 'sc', 'antena', 'antena: liga o QG', () => toggleCenario($, isPane), cenarioOn && isPane ? '▾' : '') : null}
        {Svg && !open ? (
          iconButton(ui, 'tb', 'caixa', 'caixa de ferramentas', () => updateBoxOpen($, (v: boolean) => !v))
        ) : (
          <Button key="tb" label={open ? '✕' : '🧰'} onPress={() => updateBoxOpen($, (v: boolean) => !v)} />
        )}
      </Box>
      {open ? (
        <Box flexDirection="column" borderStyle={isPane && Svg ? 'single' : 'round'} borderColor="subtle" marginTop={1} paddingX={1} paddingY={isPane && Svg ? 1 : 0} width={isPane ? undefined : TOOLBOX_W} height={isPane ? undefined : 10} overflow="hidden" alignItems="flex-start">
          {body}
        </Box>
      ) : null}
    </Box>
  )
}
