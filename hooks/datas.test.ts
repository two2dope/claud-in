import { describe, expect, test } from 'claude-code/testing'

import { dayKey, dayLabel, dayStart, daysLabel, daysUntil, fmtLeft, pad2, parseDeadline, parseReminder } from './datas'

// 5 de novembro de 2026, 15h30, na hora local de quem roda o teste.
const NOW = new Date(2026, 10, 5, 15, 30).getTime()

describe('datas: dias e contagem', () => {
  test('dia, chave do dia e contagem regressiva', () => {
    expect(pad2(7)).toBe('07')
    expect(dayStart(NOW)).toBe(new Date(2026, 10, 5).getTime())
    expect(dayKey(new Date(2026, 0, 3, 23, 59))).toBe('2026-01-03')
    expect(daysUntil('2026-11-05', NOW)).toBe(0)
    expect(daysUntil('2026-11-08', NOW)).toBe(3)
    expect(daysUntil('2026-11-03', NOW)).toBe(-2)
    expect(dayLabel(0)).toBe('hoje')
    expect(dayLabel(1)).toBe('amanhã')
    expect(dayLabel(4)).toBe('D-4')
    expect(dayLabel(-2)).toBe('atrasado 2d')
  })

  test('tempo que falta em minutos e segundos, nunca negativo', () => {
    expect(fmtLeft(0)).toBe('0:00')
    expect(fmtLeft(-500)).toBe('0:00')
    expect(fmtLeft(1)).toBe('0:01')
    expect(fmtLeft(25 * 60_000)).toBe('25:00')
    expect(fmtLeft(61_000)).toBe('1:01')
  })
})

describe('datas: prazos', () => {
  test('aceita ISO, dia/mês/ano, hoje e amanhã', () => {
    expect(parseDeadline('2026-12-01 entrega', NOW)).toEqual({ date: '2026-12-01', title: 'entrega' })
    expect(parseDeadline(' 1/12/2026 entrega final ', NOW)).toEqual({ date: '2026-12-01', title: 'entrega final' })
    expect(parseDeadline('hoje revisar', NOW)).toEqual({ date: '2026-11-05', title: 'revisar' })
    expect(parseDeadline('Amanha revisar', NOW)).toEqual({ date: '2026-11-06', title: 'revisar' })
  })

  test('dia/mês sem ano vale a próxima ocorrência', () => {
    expect(parseDeadline('05/11 hoje mesmo', NOW)).toEqual({ date: '2026-11-05', title: 'hoje mesmo' })
    expect(parseDeadline('04/11 já passou', NOW)).toEqual({ date: '2027-11-04', title: 'já passou' })
  })

  test('data que não existe, sem título ou texto solto não vira prazo', () => {
    expect(parseDeadline('31/02/2026 nada', NOW)).toBeNull()
    expect(parseDeadline('2026-13-01 nada', NOW)).toBeNull()
    expect(parseDeadline('05/11', NOW)).toBeNull()
    expect(parseDeadline('qualquer coisa', NOW)).toBeNull()
  })
})

describe('datas: lembretes', () => {
  test('todo dia, dias úteis ou um dia da semana', () => {
    expect(parseReminder('09:00 água')).toEqual({ hh: 9, mm: 0, days: [0, 1, 2, 3, 4, 5, 6], title: 'água' })
    expect(parseReminder('seg-sex 18:30 fechar o dia')).toEqual({ hh: 18, mm: 30, days: [1, 2, 3, 4, 5], title: 'fechar o dia' })
    expect(parseReminder('qua 9h reunião')).toEqual({ hh: 9, mm: 0, days: [3], title: 'reunião' })
    expect(parseReminder('sáb 10h15 feira')).toEqual({ hh: 10, mm: 15, days: [6], title: 'feira' })
  })

  test('hora fora do relógio ou texto sem hora não vira lembrete', () => {
    expect(parseReminder('24:00 nada')).toBeNull()
    expect(parseReminder('10:60 nada')).toBeNull()
    expect(parseReminder('05/11 prazo')).toBeNull()
  })

  test('rótulo dos dias', () => {
    expect(daysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('todo dia')
    expect(daysLabel([1, 2, 3, 4, 5])).toBe('seg-sex')
    expect(daysLabel([3, 6])).toBe('qua,sab')
  })
})
