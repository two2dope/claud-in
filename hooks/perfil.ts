// Perfil cognitivo: um jeito de o Claude responder (ADHD ou PTS-STE). O Claudin nunca injeta nada sozinho: o perfil
// vive em Ajustes e, fora do padrão, a aba Ações oferece um botão que só preenche o prompt com a diretriz; quem envia
// é a pessoa. No padrão não há botão, texto nem custo. Voltar ao padrão oferece um único texto de reset.
import type { Action } from '../types'

export type Profile = { id: string; label: string; text: string }

export const PROFILES: Profile[] = [
  { id: 'padrao', label: 'padrão', text: '' },
  {
    id: 'adhd',
    label: 'ADHD',
    text: 'A partir daqui, responda com uma única próxima ação clara no topo. Use listas curtas (no máximo 5 itens) e destaque os termos-chave em negrito.',
  },
  {
    id: 'pts',
    label: 'PTS-STE',
    text: 'A partir daqui, responda em Português Técnico Simplificado: uma ideia por frase, ordem direta (sujeito, verbo, objeto), voz ativa e zero prolixidade.',
  },
]
export const DEFAULT_PROFILE = 'padrao'

export const RESET_TEXT = 'Volte ao jeito padrão de responder e desconsidere a diretriz anterior de perfil.'

// O perfil pelo id guardado; desconhecido, vazio ou que não é texto cai no padrão.
export const profileById = (id: unknown): Profile => PROFILES.find(p => p.id === id) ?? (PROFILES.find(p => p.id === DEFAULT_PROFILE) as Profile)

export const nextProfile = (id: unknown): Profile => {
  const i = PROFILES.findIndex(p => p.id === profileById(id).id)
  return PROFILES[(i + 1) % PROFILES.length] as Profile
}

// A ação que a aba Ações oferece, ou null quando não há o que dizer. `told` é o perfil que a pessoa já mandou ao Claude
// nesta conversa (null: nenhum): só oferece quando o perfil escolhido difere do último enviado, e o reset só depois de
// um perfil ter sido enviado.
export function profileAction(current: unknown, told: unknown): Action | null {
  const cur = profileById(current)
  const last = told === null || told === undefined ? DEFAULT_PROFILE : profileById(told).id
  if (cur.id === last) return null
  if (cur.id === DEFAULT_PROFILE) return { label: 'voltar ao padrão', text: RESET_TEXT }
  return { label: `aplicar perfil ${cur.label}`, text: cur.text }
}
