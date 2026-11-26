// Peças que a tela repete: o tomate do pomodoro, a linha de um timer, o botão com ícone e as cores da caixa.
// `ui` são os componentes que o motor entrega para a superfície que está sendo desenhada.

import { fmtLeft } from '../datas'
import { VECTOR_ICON, VECTOR_SIDE } from '../icones-vetor'
import { cancelTimer, idOf, pauseTimer, restartTimer, type Timer } from '../sessao/tempo'

// Cores da caixa no painel lateral, como na ilustração do README.
export const CHIP_BG = '#2b2b2b'
// Ícone em vetor (o mesmo desenho dos ícones do QG) das fichas da caixa e dos botões da antena e da caixa.
const CHIP_ART: Record<string, string> = { comandos: 'cola' }
export const chipSvg = (id: string): string => {
  const art = VECTOR_ICON[CHIP_ART[id] ?? id]
  return art ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VECTOR_SIDE} ${VECTOR_SIDE}" width="22" height="22">${art}</svg>` : ''
}
export const ROW_BG = '#242424'
export const ROW_HOVER = '#303030'

export const MINI_ROLE: Record<string, string> = { siri: 'explorar', garca: 'planejar', guaiamum: 'executar', aratu: 'revisar', caranguejinho: 'outros' }

// Tomatinho sendo espremido, em loop: o corpo achata e alarga, as folhas descem e o suco pinga.
const TOMATO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14">
<g>
<animateTransform attributeName="transform" type="translate" values="0 0;0 .9;0 0" dur=".9s" repeatCount="indefinite"/>
<path d="M7 2.2 L5 3.4 L3.6 2.8 L5.2 4.2 L7 3.6 L8.8 4.2 L10.4 2.8 L9 3.4 Z" fill="#3f9b3f"/>
</g>
<ellipse cx="7" cy="8.4" rx="5" ry="4.4" fill="#e0402f">
<animate attributeName="rx" values="5;6.3;5" dur=".9s" repeatCount="indefinite"/>
<animate attributeName="ry" values="4.4;3.3;4.4" dur=".9s" repeatCount="indefinite"/>
<animate attributeName="cy" values="8.4;9.2;8.4" dur=".9s" repeatCount="indefinite"/>
</ellipse>
<rect x="4" y="6.6" width="1.4" height="1" fill="#f08a7e"/>
<circle cx="7" cy="12.6" r=".6" fill="#e0402f"><animate attributeName="cy" values="11.5;13.6;11.5" dur=".9s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur=".9s" repeatCount="indefinite"/></circle>
</svg>`

// O tomatinho, ou o emoji onde não há SVG.
export function tomato(ui: any) {
  const { Svg, Text } = ui
  return Svg ? <Svg source={TOMATO} alt="tomate sendo espremido" width={20} height={20} isInteractive /> : <Text>🍅</Text>
}

export function timerRow($: any, ui: any, t: Timer, key: string, nowT: number) {
  const { Box, Text, Button } = ui
  const isPomo = (label: string) => label.startsWith('pomodoro')
  return (
    <Box key={key} flexDirection="row" columnGap={1} alignItems="center">
      {isPomo(t.label) ? tomato(ui) : <Text>⏱</Text>}
      <Text dimColor={t.paused !== undefined}>
        {t.label} · {fmtLeft(t.paused !== undefined ? t.paused : t.endsAt - nowT)}
        {t.paused !== undefined ? ' (pausado)' : ''}
      </Text>
      <Button key={`${key}-p`} plain label={t.paused !== undefined ? '▶' : '⏸'} onPress={() => pauseTimer($, idOf(t))} />
      <Button key={`${key}-r`} plain label="↻" onPress={() => restartTimer($, idOf(t))} />
      <Button key={`${key}-x`} plain label="✕" onPress={() => cancelTimer($, idOf(t))} />
    </Box>
  )
}

// Ícone em vetor com um botão em branco por cima: U+2800 não some como espaço, e a caixa absoluta de largura 100%
// cobre o ícone e o nome, então a ficha inteira é o botão. `before` vem antes do ícone (o ▾ da antena), `name`
// depois (o nome da aba aberta).
export function iconButton(ui: any, key: string, id: string, alt: string, onPress: () => void, before = '', name = '') {
  const { Box, Text, Button, Svg } = ui
  return (
    <Box key={`${key}-w`} position="relative" flexDirection="row" columnGap={name ? 1 : 0}>
      {before ? <Text>{before}</Text> : null}
      <Svg source={chipSvg(id)} alt={alt} width={22} height={22} />
      {name ? <Text bold>{name}</Text> : null}
      <Box position="absolute" top={0} left={0} width="100%">
        <Button key={key} plain label={'⠀'.repeat(Math.max(3, before.length + 3 + (name ? name.length + 1 : 0)))} onPress={onPress} />
      </Box>
    </Box>
  )
}
