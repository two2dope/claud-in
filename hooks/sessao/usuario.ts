// A pasta de dados da pessoa (fora da pasta do plugin, que uma atualização substitui) e as preferências guardadas
// por sessão.
// Lê sprites/<pose>.svg|png da pasta do mod; PNG vira <image> dentro de um SVG.
// Onde moram os dados do usuário: fora da pasta do plugin, que uma atualização substitui. É <config>/claudin,
// com <config> = CLAUDE_CONFIG_DIR ou, sem ele, ~/.claude. Arquivo ali vence o que o plugin traz.
export const trimEnd = (p: string) => p.split(String.fromCharCode(92)).join('/').replace(/\/+$/, '')
export async function userDir($: any): Promise<string | null> {
  try {
    const cfg = await $.env.get('CLAUDE_CONFIG_DIR')
    if (cfg) return `${trimEnd(cfg)}/claudin`
    const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
    return home ? `${trimEnd(home)}/.claude/claudin` : null
  } catch {
    return null
  }
}
export async function dataRoots($: any): Promise<string[]> {
  const user = await userDir($)
  return user ? [user, $.plugin.root] : [$.plugin.root]
}

// Preferência guardada por sessão (`chave@id`) e também como padrão para sessões novas. Assim cada sessão volta com o
// seu Claudin (a cor que a pessoa escolheu para se situar) e uma sessão nova começa com a última escolha.
async function sessionKey($: any, key: string): Promise<string | null> {
  try {
    const id = await $.session.id()
    return typeof id === 'string' && id ? `${key}@${id}` : null
  } catch {
    return null
  }
}

export async function prefGet($: any, key: string): Promise<unknown> {
  try {
    const sk = await sessionKey($, key)
    const own = sk ? await $.store.get(sk) : undefined
    return own !== undefined && own !== null ? own : await $.store.get(key)
  } catch {
    return undefined
  }
}

export async function prefSet($: any, key: string, value: unknown) {
  try {
    const sk = await sessionKey($, key)
    if (sk) await $.store.set(sk, value)
    await $.store.set(key, value)
  } catch {
    // guardar é conforto; falhar não muda o que está na tela
  }
}
