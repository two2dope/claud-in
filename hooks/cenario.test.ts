import { describe, expect, test } from 'claude-code/testing'

import { QG_ART } from './cenario-arte'
import { LEVEL_COLORS, toneOf, NEON_DESK, QG_LIMIT, iconsSvg, MONITORS, ambientSvg, fleetPulse, neonSvg, SPOTS, kTokens, modelShort, panelSvg, STATIONS, composeQg, pct, pomodoroOf, skyAt, stationCol, withHalo, withOutline, moreBadge, BENCH_SPOTS, benchSize, DISPLAY_LOW, standAt } from './cenario'

const HORA = (h: number, m = 0) => h * 60 + m

describe('QG: a arte', () => {
  test('é uma faixa 360x76 num único SVG, com a folga que a luz precisa', () => {
    expect(QG_ART.w).toBe(360)
    expect(QG_ART.h).toBe(76)
    expect(QG_ART.svg.length).toBeLessThanOrEqual(QG_LIMIT - 12_000)
    expect(QG_ART.svg.startsWith('<svg ')).toBe(true)
    expect(QG_ART.svg.endsWith('</svg>')).toBe(true)
    expect(QG_ART.svg.match(/<svg /g)?.length).toBe(1)
  })

  test('só tem elementos que o app desenha: caminhos, sem <image>, script ou estilo', () => {
    expect(QG_ART.svg).not.toMatch(/<image|<script|<style|<foreignObject/)
    expect(QG_ART.svg).toContain('<path ')
  })
})

describe('QG: pontos clicáveis e bancadas', () => {
  test('onze pontos, cada um com a aba que abre, dentro da imagem', () => {
    expect(SPOTS.map(s => [s.id, s.tab])).toEqual([['sobre', 'sobre'], ['ajustes', 'ajustes'], ['cola', 'comandos'], ['neon', ''], ['luz', ''], ['cofre', 'cofre'], ['prompts', 'prompts'], ['agenda', 'prazos'], ['servidor', 'acoes'], ['tempo', 'tempo'], ['skin', '']])
    for (const s of SPOTS) {
      expect(s.x0).toBeGreaterThanOrEqual(0)
      expect(s.x1).toBeLessThanOrEqual(1)
      expect(s.y0).toBeGreaterThanOrEqual(0)
      expect(s.y1).toBeLessThanOrEqual(1)
      expect(s.x0).toBeLessThan(s.x1)
      expect(s.y0).toBeLessThan(s.y1)
    }
  })

  test('as quatro bancadas ficam em ordem e dentro da imagem; a zona vira porcentagem CSS', () => {
    expect(STATIONS.length).toBe(4)
    expect([...STATIONS].sort((a, b) => a - b)).toEqual([...STATIONS])
    for (const x of STATIONS) expect(x > 0 && x < 1).toBe(true)
    expect(pct(0.16)).toBe('16%')
    expect(pct(0.1234)).toBe('12%')
    expect(pct(-1)).toBe('0%')
    expect(pct(2)).toBe('100%')
    expect(stationCol(0, 100)).toBe(Math.round(STATIONS[0]! * 100) - 1)
  })
})

describe('QG: a luz muda com a hora do relógio', () => {
  test('meio-dia é dia: sem escuridão e lâmpadas apagadas', () => {
    expect(skyAt(HORA(12))).toMatchObject({ dark: 0, lamps: false })
  })

  test('meia-noite é noite: escuro, lâmpadas acesas, tom azul', () => {
    const noite = skyAt(HORA(0))
    expect(noite.dark).toBeGreaterThanOrEqual(0.55)
    expect(noite.lamps).toBe(true)
    expect(noite.warm).toBe(false)
  })

  test('o fim da tarde escurece aos poucos, com tom quente no começo e as lâmpadas acendendo no meio', () => {
    const horas = [16, 17, 18, 19, 20].map(h => skyAt(HORA(h)).dark)
    for (let i = 1; i < horas.length; i++) expect(horas[i]!).toBeGreaterThan(horas[i - 1]!)
    expect(skyAt(HORA(17, 30)).warm).toBe(true)
    expect(skyAt(HORA(17, 30)).lamps).toBe(false)
    expect(skyAt(HORA(19, 30)).lamps).toBe(true)
  })

  test('a manhã clareia aos poucos e o amanhecer é quente', () => {
    const horas = [5, 6, 7, 8].map(h => skyAt(HORA(h)).dark)
    for (let i = 1; i < horas.length; i++) expect(horas[i]!).toBeLessThan(horas[i - 1]!)
    expect(skyAt(HORA(6, 30)).warm).toBe(true)
    expect(skyAt(HORA(9)).dark).toBe(0)
  })

  test('minutos fora de 0 a 1439 dão a volta, e lixo vira dia', () => {
    expect(skyAt(HORA(24)).dark).toBe(skyAt(0).dark)
    expect(skyAt(-60).dark).toBe(skyAt(HORA(23)).dark)
    expect(skyAt(Number.NaN)).toMatchObject({ dark: 0, lamps: false })
  })
})

describe('QG: o relógio de parede só mostra o pomodoro', () => {
  const timer = (label: string, endsAt: number, paused?: number) => ({ label, endsAt, ...(paused !== undefined ? { paused } : {}) })
  const MIN = 60_000

  test('sem pomodoro não há leitura', () => {
    expect(pomodoroOf([], 0)).toBeNull()
    expect(pomodoroOf([timer('timer 5 min', 5 * MIN)], 0)).toBeNull()
  })

  test('a fração que falta, a partir do rótulo (minutos) e do fim', () => {
    expect(pomodoroOf([timer('pomodoro 25 min', 5 * MIN)], 0)).toEqual({ fraction: 0.2 })
    expect(pomodoroOf([timer('pausa 5 min', 5 * MIN), timer('pomodoro 50 min', 25 * MIN)], 0)).toEqual({ fraction: 0.5 })
  })

  test('pausado usa o que sobrou; vencido ou além do total fica entre 0 e 1', () => {
    expect(pomodoroOf([timer('pomodoro 25 min', 0, 10 * MIN)], 99 * MIN)).toEqual({ fraction: 0.4 })
    expect(pomodoroOf([timer('pomodoro 25 min', 0)], 10 * MIN)).toEqual({ fraction: 0 })
    expect(pomodoroOf([timer('pomodoro 25 min', 90 * MIN)], 0)).toEqual({ fraction: 1 })
  })

  test('rótulo sem minutos vale 25', () => {
    expect(pomodoroOf([timer('pomodoro', 5 * MIN)], 0)).toEqual({ fraction: 0.2 })
  })
})

describe('QG: a imagem com luz e relógio, tudo dentro do mesmo SVG', () => {
  const base = QG_ART.svg
  const dia = { w: QG_ART.w, h: QG_ART.h, minutes: HORA(12), pomo: null }

  test('de dia e sem pomodoro entram só o véu leve e os ponteiros da hora', () => {
    const d = composeQg(base, dia)
    expect(d).toContain('class="hands"')
    expect(d).not.toContain('<mask id="lit">')
    expect(d.match(/<svg /g)?.length).toBe(1)
  })

  test('os ponteiros marcam a hora: meio-dia aponta para cima, e com pomodoro eles saem', () => {
    const d = composeQg(base, dia)
    const lines = [...d.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)]
    expect(lines.length).toBe(2)
    for (const l of lines) {
      expect(Math.abs(Number(l[3]) - Number(l[1]))).toBeLessThan(0.05) // x igual: vertical
      expect(Number(l[4])).toBeLessThan(Number(l[2])) // para cima
    }
    expect(composeQg(base, { ...dia, pomo: { fraction: 0.5 } })).not.toContain('class="hands"')
  })

  test('à noite entram a escuridão com máscara de luz, o brilho das lâmpadas e o das telas', () => {
    const noite = composeQg(base, { ...dia, minutes: HORA(22) })
    expect(noite).toContain('<mask id="lit">')
    expect(noite).toContain('url(#warm)')
    expect(noite).toContain('#7cc8ff')
    expect(noite.startsWith('<svg ')).toBe(true)
    expect(noite.endsWith('</svg>')).toBe(true)
    expect(noite.match(/<svg /g)?.length).toBe(1)
  })

  test('o pomodoro desenha a fatia vermelha que falta no mostrador, e sem pomodoro ela não existe', () => {
    const com = composeQg(base, { ...dia, pomo: { fraction: 0.25 } })
    expect(com).toContain('class="pomo"')
    expect(com.length).toBeGreaterThan(base.length)
    expect(composeQg(base, dia)).not.toContain('class="pomo"')
    expect(composeQg(base, { ...dia, pomo: { fraction: 0 } })).not.toContain('class="pomo"')
  })

  test('fração cheia vira um disco inteiro, sem arco quebrado', () => {
    const cheio = composeQg(base, { ...dia, pomo: { fraction: 1 } })
    expect(cheio).toMatch(/class="pomo"[^>]*<circle|<circle[^>]*class="pomo"/)
  })

  test('a máscara abre a escuridão no centro da lanterna (preto no meio, branco na borda)', () => {
    const noite = composeQg(base, { ...dia, minutes: HORA(22) })
    expect(noite).toContain('<radialGradient id="hole"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/>')
  })

  test('arte grande demais ou sem fechamento não quebra o limite nem o SVG', () => {
    const grande = base.replace('</svg>', `<!--${'x'.repeat(QG_LIMIT - base.length - 10)}--></svg>`)
    const out = composeQg(grande, { ...dia, minutes: HORA(22), pomo: { fraction: 0.4 } })
    expect(out.length).toBeLessThanOrEqual(QG_LIMIT)
    expect(composeQg('<svg>', dia)).toBe('<svg>')
  })

  test('o pior caso (noite, lâmpadas e pomodoro) cabe no limite do motor', () => {
    for (let m = 0; m < 1440; m += 30) {
      for (const pomo of [null, { fraction: 0.37 }, { fraction: 1 }]) {
        const svg = composeQg(base, { ...dia, minutes: m, pomo })
        expect(svg.length).toBeLessThanOrEqual(QG_LIMIT)
      }
    }
  })
})

describe('QG: o total do pomodoro vem do timer quando ele o grava', () => {
  test('ms do timer vence o número do rótulo', () => {
    expect(pomodoroOf([{ label: 'pomodoro 25 min', endsAt: 10 * 60_000, ms: 50 * 60_000 }], 0)).toEqual({ fraction: 0.2 })
  })
})

describe('QG: contorno dos personagens', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 12" shape-rendering="crispEdges"><rect width="2" height="2"/></svg>'

  test('o contorno embrulha o desenho num filtro e abre margem no viewBox', () => {
    const o = withOutline(svg)
    expect(o).toContain('<filter id="ol"')
    expect(o).toContain('<g filter="url(#ol)"><rect width="2" height="2"/></g>')
    expect(o).not.toContain('viewBox="0 0 16 12"')
    expect(o.match(/<svg /g)?.length).toBe(1)
    expect(o.endsWith('</svg>')).toBe(true)
  })

  test('sem viewBox, vazio ou já contornado volta igual', () => {
    expect(withOutline('')).toBe('')
    expect(withOutline('<svg></svg>')).toBe('<svg></svg>')
    expect(withOutline(withOutline(svg))).toBe(withOutline(svg))
  })
})

describe('QG: zonas sem sobreposição e painel dos monitores', () => {

  test('o nome do modelo fica curto', () => {
    expect(modelShort('claude-opus-5-5')).toBe('OPUS 5.5')
    expect(modelShort('claude-sonnet-4-20250514')).toBe('SONNET 4')
    expect(modelShort('claude-haiku-5-5')).toBe('HAIKU 5.5')
    expect(modelShort(undefined)).toBe('')
  })

  test('tokens em k e M', () => {
    expect(kTokens(950)).toBe('950')
    expect(kTokens(142_300)).toBe('142k')
    expect(kTokens(1_200_000)).toBe('1.2M')
  })

  test('o painel escreve só o que tem, dentro das telas, e pisca trabalhando', () => {
    const vazio = panelSvg({})
    expect(vazio).not.toContain('<text')
    const cheio = panelSvg({ model: 'claude-opus-5-5', ctx: 42, tokens: 84_000, window: 200_000, usd: 1.75, limit5h: 30, limit7d: 12, agents: 2, tools: 7 }, true)
    for (const t of ['OPUS 5.5', 'CTX 42%', 'TOK 84k', '$1.75', '5H 30%', '7D 12%', 'AGT 2', 'CMD 7']) expect(cheio).toContain(t)
    expect(cheio.match(/<text /g)?.length).toBe(5) // dois em cima, dois no meio, um embaixo // quatro páginas que se revezam
    expect(cheio).toContain('<animate')
    expect(MONITORS.every(([x0, y0, x1, y1]) => x0 < x1 && y0 < y1 && x1 <= 1 && y1 <= 1)).toBe(true)
  })

  test('sem leitura de contexto (logo após o /compact) as linhas ficam, com "--", e a letra não muda', () => {
    const base = { model: 'claude-opus-5-5', usd: 54.31, limit5h: 46, limit7d: 68, agents: 0, tools: 0 }
    const sem = panelSvg({ ...base, ctx: null })
    expect(sem).toContain('CTX --')
    expect(sem).toContain('TOK --')
    const com = panelSvg({ ...base, ctx: 70, tokens: 140_000 })
    const letra = (svg: string, texto: string) => new RegExp(`font-size="([\\d.]+)"[^>]*>(?:<tspan[^>]*>)?${texto}`).exec(svg)?.[1]
    expect(letra(com, 'OPUS 5.5')).toBeDefined()
    expect(letra(sem, 'OPUS 5.5')).toBe(letra(com, 'OPUS 5.5'))
    expect(sem).not.toContain('height="0.5"') // sem número não há barra de contexto
    // sem modelo não há sessão lida: nada de "--" solto
    expect(panelSvg({})).not.toContain('--')
  })

  test('as cores do painel seguem a faixa dos Ajustes: verde, amarelo, laranja e vermelho com "!"', () => {
    const [verde, amarelo, laranja, vermelho] = LEVEL_COLORS
    const cedo = [50, 70, 85]
    expect([10, 50, 70, 85].map(v => toneOf(v, cedo))).toEqual([0, 1, 2, 3])
    expect(toneOf(95, [])).toBe(0) // desligado: verde fixo
    expect(toneOf(undefined, cedo)).toBe(0)
    expect(toneOf(60)).toBe(1) // sem faixa vale a padrão (50/70/85)
    const cor = (svg: string, texto: string) => new RegExp(`fill="(#[0-9a-f]{6})">${texto}</tspan>`).exec(svg)?.[1]
    const at = (ctx: number, l5: number, l7: number, levels = cedo) => panelSvg({ ctx, limit5h: l5, limit7d: l7, levels })
    const a = at(10, 55, 72)
    expect(cor(a, '5H 55%')).toBe(amarelo)
    expect(cor(a, '7D 72%')).toBe(laranja)
    expect(cor(a, 'CTX 10%')).toBe(verde)
    const b = at(90, 5, 5)
    expect(b).toContain('!CTX 90%')
    expect(cor(b, '!CTX 90%')).toBe(vermelho)
    expect(b).not.toContain('!5H')
    // a faixa mais folgada muda a cor do mesmo número
    expect(cor(at(60, 5, 5, [70, 85, 95]), 'CTX 60%')).toBe(verde)
    expect(cor(at(60, 5, 5, cedo), 'CTX 60%')).toBe(amarelo)
    // a linha de limites com 100% nos dois cabe nas 16 colunas
    expect(at(10, 100, 100)).toContain('!5H 100%')
  })

  test('cache hit reveza com os limites no meio e o raio-x rola embaixo; sem eles nada muda', () => {
    const base = { model: 'claude-opus-5-5', ctx: 42, limit5h: 30, limit7d: 12, agents: 1, tools: 2 }
    const sem = panelSvg(base)
    expect(sem).not.toContain('CACHE')
    expect(sem).not.toContain('<style>')
    const com = panelSvg({ ...base, cache: 87, raiox: 'MSG 45k · SYS 12k · TOOLS 8k · SKILL 3k · MEM 2k' })
    expect(com).toContain('CACHE HIT 87%')
    expect(com).toContain('class="pga"')
    expect(com).toContain('class="pgb"')
    expect(com).toContain('5H 30%')
    expect(com).toContain('clip-path="url(#ctk369)"') // o letreiro é recortado pela tela
    expect(com).toMatch(/@keyframes tk369\{0%,22%\{transform:translateX\(0\)\}78%,100%\{transform:translateX\(-[\d.]+px\)\}\}/)
    expect(com.match(/<style>/g)?.length).toBe(1)
    // letreiro curto cabe: fica parado, sem animação nem recorte
    const curto = panelSvg({ ...base, raiox: 'MSG 4k' })
    expect(curto).toContain('MSG 4k')
    expect(curto).not.toContain('clip-path')
    // só o cache, sem limites: aparece sem revezar
    const soCache = panelSvg({ ctx: 10, cache: 50 })
    expect(soCache).toContain('CACHE HIT 50%')
    expect(soCache).not.toContain('pga')
  })

  test('luz apagada à noite: sem brilho das lanternas', () => {
    const base = QG_ART.svg
    const noite = { w: QG_ART.w, h: QG_ART.h, minutes: HORA(22), pomo: null }
    expect(composeQg(base, noite)).toContain('url(#warm)')
    expect(composeQg(base, { ...noite, lightsOff: true })).not.toContain('url(#warm)')
  })
})

describe('QG: a vida do cenário', () => {
  test('telas, LEDs, lua e bichinhos animados, e tudo cabe no limite', () => {
    const v = ambientSvg(360, 76, true)
    expect(v).toContain('animateMotion')
    expect(v).toContain('<style>')
    expect(v.match(/class="b\d"/g)!.length).toBeGreaterThan(12) // a gaveta de baixo do rack fica sem LED
    const noite = composeQg(QG_ART.svg, { w: QG_ART.w, h: QG_ART.h, minutes: HORA(22), pomo: { fraction: 0.5 }, panel: { model: 'claude-opus-5-5', ctx: 99, tokens: 999_999, window: 1_000_000, usd: 999.99, limit5h: 99, limit7d: 99, agents: 9, tools: 99 }, working: true })
    expect(noite.length).toBeLessThanOrEqual(QG_LIMIT)
    expect(noite).toContain('class="vida"')
  })
})

describe('QG: ícones nos pontos marcados', () => {
  test('o centro marcado de cada ícone fica dentro do objeto', () => {
    for (const sp of SPOTS) expect(sp.cx > sp.x0 && sp.cx < sp.x1 && sp.cy > sp.y0 && sp.cy < sp.y1).toBe(true)
  })

  test('o monitor do caranguejo pulsa só com agentes', () => {
    expect(fleetPulse(0)).toBe('')
    expect(fleetPulse(2)).toContain('<animate')
  })
})

describe('QG 0.7.7: neon, vaga-lumes e lua', () => {
  test('neon tem as tiras e cabe no limite junto com tudo', () => {
    expect(neonSvg()).toContain('#00f0ff')
    const tudo = composeQg(QG_ART.svg, { w: QG_ART.w, h: QG_ART.h, minutes: HORA(23), pomo: { fraction: 0.3 }, lightsOff: true, neon: true, panel: { model: 'claude-opus-5-5', ctx: 99, tokens: 999_999, window: 1_000_000, usd: 999.99, limit5h: 99, limit7d: 99, agents: 9, tools: 99 }, working: true })
    expect(tudo.length).toBeLessThanOrEqual(QG_LIMIT)
    expect(tudo).toContain('class="neon"')
  })

  test('vaga-lumes verdes sempre; a lua saiu por ora', () => {
    expect(ambientSvg(360, 76, false)).toContain('#7dff4a')
    expect(ambientSvg(360, 76, true)).not.toContain('class="lua"')
  })

  test('o neon das bancadas não passa pelas cadeiras', () => {
    const chairs: [number, number][] = [[0.364, 0.406], [0.447, 0.489], [0.541, 0.581], [0.638, 0.68]]
    for (const [a, b] of NEON_DESK) for (const [c0, c1] of chairs) expect(b <= c0 || a >= c1).toBe(true)
  })

  test('a vida fica por cima da escuridão', () => {
    const noite = composeQg(QG_ART.svg, { w: QG_ART.w, h: QG_ART.h, minutes: HORA(22), pomo: null })
    expect(noite.indexOf('class="vida"')).toBeGreaterThan(noite.indexOf('<mask id="lit">'))
  })
})

describe('QG 0.8.0: ícones próprios dentro da faixa', () => {
  test('cada ponto com arte vira um grupo na faixa; o raio brilha sempre e a lua só com a luz apagada', () => {
    const acesa = iconsSvg(360, 76, false)
    const apagada = iconsSvg(360, 76, true)
    expect(acesa.match(/transform="translate/g)!.length).toBe(10)
    expect(acesa.match(/<use /g)!.length).toBe(1)
    expect(apagada.match(/<use /g)!.length).toBe(2)
    expect(apagada).toContain('href="#i-luz"')
  })

  test('o pior caso cabe no limite com ícones, painel, neon e vaga-lumes', () => {
    const tudo = composeQg(QG_ART.svg, { w: QG_ART.w, h: QG_ART.h, minutes: HORA(23), pomo: { fraction: 0.4 }, lightsOff: true, neon: true, panel: { model: 'claude-opus-5-5', ctx: 99, tokens: 999_999, window: 1_000_000, usd: 999.99, limit5h: 99, limit7d: 99, agents: 9, tools: 99 }, working: true })
    expect(tudo.length).toBeLessThanOrEqual(QG_LIMIT)
    expect(tudo).toContain('class="icones"')
    expect(tudo).toContain('class="vida"')
  })
})

describe('QG: destaque dos agentes na bancada', () => {
  test('cada bancada é um ponto que abre a frota, no lugar onde a miniatura fica', () => {
    expect(BENCH_SPOTS.map(s => [s.id, s.tab, s.cx])).toEqual(STATIONS.map((cx, i) => [`bancada-${i}`, 'frota', cx]))
  })

  const mini = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><g id="corpo"/></svg>'

  test('o halo na cor da criatura fica atrás dela e pulsa enquanto ela trabalha', () => {
    const out = withHalo(mini, '#5b8def', true)
    expect(out).toContain('class="halo"')
    expect(out).toContain('#5b8def')
    expect(out).toContain('repeatCount="indefinite"')
    expect(out.indexOf('class="halo"')).toBeLessThan(out.indexOf('id="corpo"'))
  })

  test('esperando, o halo fica parado', () => {
    const out = withHalo(mini, '#5b8def', false)
    expect(out).toContain('class="halo"')
    expect(out).not.toContain('<animate')
  })

  test('fica fora do contorno', () => {
    const out = withHalo(withOutline(mini), '#5b8def', true)
    expect(out.indexOf('class="halo"')).toBeLessThan(out.indexOf('filter="url(#ol)"'))
  })

  test('o clarão segue a silhueta e ganha folga no viewBox para não ser cortado', () => {
    const out = withHalo(mini, '#5b8def', true)
    expect(out).toContain('href="#bicho"')
    expect(out).toContain('<g id="bicho"><g id="corpo"/></g>')
    expect(out).toContain('operator="dilate"')
    const [x, y, w, h] = /viewBox="([^"]+)"/.exec(out)![1]!.split(' ').map(Number) as [number, number, number, number]
    expect(x).toBeLessThan(0)
    expect(y).toBeLessThan(0)
    expect(w).toBeGreaterThan(12)
    expect(h).toBeGreaterThan(12)
  })

  test('arte do usuário sem viewBox passa intacta', () => {
    expect(withHalo('<svg id="meu"/>', '#5b8def', true)).toBe('<svg id="meu"/>')
  })

  test('a coluna da bancada centra miniaturas de qualquer largura', () => {
    expect(stationCol(0, 60, 6)).toBe(Math.round(STATIONS[0]! * 60 - 3))
    expect(stationCol(0, 60)).toBe(Math.round(STATIONS[0]! * 60) - 1)
  })

  test('a placa de quem ficou sem bancada mostra a contagem', () => {
    expect(moreBadge(3)).toContain('>+3</text>')
    expect(moreBadge(3).startsWith('<svg ')).toBe(true)
  })
})

describe('QG: nada em cima do que se lê ou clica', () => {
  test('o topo do bicho mais alto fica abaixo do monitor de baixo, em painel largo ou estreito', () => {
    for (const cols of [45, 60, 80, 120]) {
      const faixa = (cols * 8 * 76) / 360 // altura da faixa em px, com célula de 8 px
      const sobra = (1 - DISPLAY_LOW[3]) * faixa
      expect(benchSize(48, cols) * 0.872).toBeLessThanOrEqual(sobra)
    }
  })

  test('o bicho não passa do tamanho do Claudin escolhido nem some no painel estreito', () => {
    expect(benchSize(48, 200)).toBe(41)
    expect(benchSize(48, 20)).toBe(22)
  })

  test('o Claudin não para em cima do caranguejo da porta', () => {
    const porta = SPOTS.find(s => s.id === 'skin')!.cx
    for (const cx of [0.8, 0.84, 0.841, porta, 0.89]) expect(standAt(cx) - porta).toBeGreaterThanOrEqual(0.065)
    for (const cx of [0.27, 0.44, 0.6, 0.776]) expect(standAt(cx)).toBe(cx)
  })
})
