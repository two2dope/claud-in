import { describe, expect, test } from 'claude-code/testing'

import { dreamCandidates, dreamSlug, findDream, parseMemoryIndex } from './dream'

const MD = [
  '- [Frota de agentes e PR 1](claudin-frota-pr1.md) — estado do PR e validação pendente',
  '- [Decisões AR Board](claudin-cofre-skins-decisoes.md) — cofre só leitura',
  'texto solto que não é item',
  '- [Sem gancho](sem-gancho.md)',
  '- [](vazio.md) — título vazio não conta',
].join('\n')

describe('dream: índice da memória do Claude', () => {
  test('o slug troca tudo que não é letra ou número ASCII por "-", como o Claude Code', () => {
    expect(dreamSlug('C:\\Users\\Thomáz\\Projetos\\01_dev-systems\\03_plugins-antigravity\\claudin-mod')).toBe('C--Users-Thom-z-Projetos-01-dev-systems-03-plugins-antigravity-claudin-mod')
    expect(dreamSlug('C:/Users/x/app/')).toBe('C--Users-x-app')
  })

  test('candidatos: o projeto e depois as pastas acima, sem passar da raiz', () => {
    const c = dreamCandidates('C:\\Users\\u\\.claude', 'C:\\Users\\u\\app\\sub')
    expect(c[0]).toBe('C:/Users/u/.claude/projects/C--Users-u-app-sub/memory/MEMORY.md')
    expect(c[1]).toBe('C:/Users/u/.claude/projects/C--Users-u-app/memory/MEMORY.md')
    expect(c.length).toBe(4)
    expect(dreamCandidates('C:/c', 'C:/x').length).toBe(1)
  })

  test('lê só as linhas "- [Título](arquivo) — gancho", com ou sem gancho', () => {
    const items = parseMemoryIndex(MD)
    expect(items.map(i => i.title)).toEqual(['Frota de agentes e PR 1', 'Decisões AR Board', 'Sem gancho'])
    expect(items[0]!.hook).toBe('estado do PR e validação pendente')
    expect(items[2]!.hook).toBeNull()
    expect(parseMemoryIndex('')).toEqual([])
    expect(parseMemoryIndex('\uFEFF- [A](a.md) — b')[0]!.title).toBe('A')
  })

  test('findDream devolve o primeiro caminho com itens e nunca lança', async () => {
    const files: Record<string, string> = { '/b': MD, '/c': '- [C](c.md)' }
    const read = async (p: string) => {
      if (p === '/x') throw new Error('sem permissão')
      return files[p] ?? null
    }
    expect((await findDream(['/a', '/x', '/b', '/c'], read))?.path).toBe('/b')
    expect(await findDream(['/a', '/x'], read)).toBeNull()
    expect(await findDream([], read)).toBeNull()
  })
})
