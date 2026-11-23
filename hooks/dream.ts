// Memória do Claude (Dream): o Claudin só LÊ o índice MEMORY.md que o Claude Code mantém por projeto em
// <config>/projects/<slug>/memory/MEMORY.md. Nunca escreve nem apaga nada ali. Sem arquivo, o recurso fica calado.

const BS = String.fromCharCode(92)
const slashes = (p: string) => p.split(BS).join('/').replace(/\/+$/, '')

// O Claude Code nomeia a pasta do projeto trocando por "-" tudo que não é letra ou número do ASCII:
// "C:\Users\Thomáz\Projetos\app" vira "C--Users-Thom-z-Projetos-app".
export const dreamSlug = (cwd: string): string => slashes(cwd).replace(/[^A-Za-z0-9]/g, '-')

export const MEMORY_FILE = 'MEMORY.md'

// O índice do projeto aberto e, se não houver, o das pastas acima (o projeto pode estar numa subpasta do que o Claude
// abriu). Do mais específico para o mais geral, no máximo `levels` caminhos.
export function dreamCandidates(configDir: string, cwd: string, levels = 4): string[] {
  const base = `${slashes(configDir)}/projects`
  const out: string[] = []
  let cur = slashes(cwd)
  for (let i = 0; i < levels && cur; i++) {
    out.push(`${base}/${dreamSlug(cur)}/memory/${MEMORY_FILE}`)
    const cut = cur.lastIndexOf('/')
    if (cut <= 2) break // "C:" ou raiz: não vale procurar acima
    cur = cur.slice(0, cut)
  }
  return out
}

export type DreamItem = { title: string; hook: string | null }

const ITEM = /^\s*[-*]\s+\[([^\]]+)\]\([^)]*\)\s*(?:[—–-]+\s*(.*))?$/
const ITEMS_MAX = 60

// Linhas do índice no formato "- [Título](arquivo.md) — gancho". Qualquer outra linha é ignorada, nunca quebra.
export function parseMemoryIndex(text: string): DreamItem[] {
  const out: DreamItem[] = []
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = ITEM.exec(line)
    if (!m) continue
    const title = (m[1] ?? '').trim()
    if (!title) continue
    out.push({ title, hook: m[2]?.trim() || null })
    if (out.length >= ITEMS_MAX) break
  }
  return out
}

// Primeiro candidato que existe e tem itens, lido por `read` (que devolve null quando não há arquivo). Nunca lança.
export async function findDream(candidates: string[], read: (path: string) => Promise<string | null>): Promise<{ path: string; items: DreamItem[] } | null> {
  for (const path of candidates) {
    try {
      const text = await read(path)
      if (text === null) continue
      const items = parseMemoryIndex(text)
      if (items.length) return { path, items }
    } catch {
      // próximo candidato
    }
  }
  return null
}
