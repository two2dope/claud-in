import { describe, expect, test } from 'claude-code/testing'

import { DEFAULT_PROFILE, PROFILES, RESET_TEXT, nextProfile, profileAction, profileById } from './perfil'

describe('perfil cognitivo', () => {
  test('três perfis, o padrão primeiro e sem texto', () => {
    expect(PROFILES.map(p => p.id)).toEqual(['padrao', 'adhd', 'pts'])
    expect(PROFILES[0]!.text).toBe('')
    expect(PROFILES.slice(1).every(p => p.text.split(/\s+/).length <= 40)).toBe(true) // diretriz curta
    expect(DEFAULT_PROFILE).toBe('padrao')
  })

  test('profileById cai no padrão para id desconhecido, vazio ou que não é texto', () => {
    expect(profileById('adhd').label).toBe('ADHD')
    expect(profileById('x').id).toBe('padrao')
    expect(profileById(undefined).id).toBe('padrao')
    expect(profileById(3).id).toBe('padrao')
  })

  test('o botão de Ajustes percorre padrão, ADHD, PTS-STE e volta', () => {
    expect(nextProfile('padrao').id).toBe('adhd')
    expect(nextProfile('adhd').id).toBe('pts')
    expect(nextProfile('pts').id).toBe('padrao')
    expect(nextProfile('lixo').id).toBe('adhd')
  })

  test('no padrão e sem nada enviado antes, a aba Ações não oferece nada (silêncio total)', () => {
    expect(profileAction('padrao', null)).toBeNull()
    expect(profileAction('padrao', undefined)).toBeNull()
    expect(profileAction('padrao', 'padrao')).toBeNull()
  })

  test('fora do padrão oferece a diretriz uma vez; depois de enviada, cala', () => {
    const a = profileAction('adhd', null)
    expect(a?.label).toBe('aplicar perfil ADHD')
    expect(a?.text).toBe(PROFILES[1]!.text)
    expect(profileAction('adhd', 'adhd')).toBeNull()
    expect(profileAction('pts', 'adhd')?.label).toBe('aplicar perfil PTS-STE') // troca de perfil
  })

  test('voltar ao padrão oferece um único reset, e só depois de um perfil ter sido enviado', () => {
    const r = profileAction('padrao', 'adhd')
    expect(r?.label).toBe('voltar ao padrão')
    expect(r?.text).toBe(RESET_TEXT)
    expect(profileAction('padrao', 'padrao')).toBeNull()
  })
})
