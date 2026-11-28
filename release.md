# Receita de release — Claudin

## Frase de publicação
`Publicar vX.Y.Z`

## Pré-voo
- Branch `release/X.Y.Z` a partir de `origin/main` (rode `git fetch` antes).
- Testes: `claude plugin test .`
- Validação: `claude plugin validate .`
- Falhas conhecidas do ambiente local: nenhuma.
- CI: não se aplica (o repositório não tem workflows).

## O que muda a cada versão
- `.claude-plugin/plugin.json`, campo `version`: é o que faz a atualização chegar a quem instalou.
- `hooks/tela/itens.ts`, constante `VERSION` (o texto da aba Sobre).
- `CHANGELOG.md` (entrada no topo) e `README.md` (o que a pessoa passa a ver).

## Evidência
- Conferência no app desktop com uma cópia local do código: o app instalado carrega a versão do GitHub.

## Publicação
1. Enviar a branch, abrir o PR e fazer merge por squash.
2. `gh release create vX.Y.Z --target <commit do merge> --title "Claudin X.Y.Z" --notes-file <notas>` (cria a tag).

## Pós-publicação
- `claude plugin marketplace update claud-in` e `claude plugin update claudin@claud-in`.
- Conferir a versão em `claude plugin list` e abrir uma sessão nova.

## Nunca
- Publicar sem subir o `version`.
- Incluir pastas de teste descartáveis, como `projeto/spike-monitores/`.
