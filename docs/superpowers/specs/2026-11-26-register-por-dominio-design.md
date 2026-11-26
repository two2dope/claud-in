# register.tsx por domínio: desenho do refactor

Data: 2026-11-26 · Branch: `feat/monitores-faixas-cache-raiox` · Estado: aprovado em 2026-11-26

## Intenção

`hooks/register.tsx` tem 2056 linhas: estado, efeitos de nove assuntos, o desenho da tela e os hooks do motor num arquivo só. É a última frente do porte do Brainiact (onda 4 do relatório, só a parte de modularização). Depois dela vêm versão e CHANGELOG.

Ganho esperado: cada assunto num arquivo que se lê sozinho, leitura de datas da agenda testável por unidade, e `register.tsx` mostrando de relance quais eventos o mod escuta.

## Objetivos

- `register.tsx` só com o registro dos hooks e o corpo curto de cada um (meta: até 300 linhas).
- Um arquivo por domínio; meta de até 350 linhas por arquivo novo.
- Leitura de datas e lembretes em módulo puro, com testes novos.
- Comportamento idêntico: mesmas falas, mesma ordem de gravações, mesmas chaves de estado e de `$.store`.

## Fora do escopo

- Subir versão e escrever CHANGELOG.
- As outras blindagens do relatório (escrita atômica, contraste AA, `bug_lock`).
- Mexer nos módulos puros que já existem (`cenario.ts`, `cofre.ts`, `frota.ts` etc.).
- Editar testes existentes.
- Push e PR.

## Seria um fracasso se

- O painel redesenhasse mais vezes que hoje (a 0.8.2 reduziu isso).
- Surgisse um arquivo "utils" que só troca um monolito por outro.
- A mesma chave de estado ficasse declarada em dois arquivos, com padrões que podem divergir.

## Restrições do motor

Conferidas em 2026-11-26 com módulos descartáveis e `claude plugin validate` (Claude Code 2.1.332). Não conferidas no app desktop.

| Construção | Aceita |
|---|---|
| Função que recebe `$` importada de outro arquivo, declarada com `function` | sim |
| `const f = ($) => …` recebendo `$` através de um import | não |
| `$` guardado em objeto (`{ $, ui }`) | não |
| `atom` importado de outro arquivo em `read`/`update` | não |
| Função de acesso no arquivo dono do `atom`, chamada de outro | sim |
| Mesmo `atom` redeclarado em dois arquivos | sim (não vamos usar) |
| Handler de hook importado (`on('ui.render', …, draw)`) | sim |
| Callbacks (`onPress`, `$.clock.every`) chamando função importada | sim |
| Subpastas, cadeia de três arquivos, ciclo de imports | sim (ciclo não vamos usar) |

## Caminhos considerados

1. **Por domínio (escolhido pelo Thomáz).** Arquivos de efeito por assunto, tela separada. Custa cerca de vinte arquivos e funções de acesso para o estado. Ganha leitura isolada e teste da agenda.
2. **Por aba, como no Brainiact.** Encaixa mal: timers e lembretes disparam fora da aba e várias abas dividem estado.
3. **Só o mínimo** (lógica pura e desenho da caixa). Risco baixo, mas sobra um arquivo de mais de mil linhas.

## Desenho

### Mapa de arquivos

Puros (sem `$`), na raiz de `hooks/`:

| Arquivo | Conteúdo |
|---|---|
| `datas.ts` | tipos `Reminder` e `Deadline`; `pad2`, `dayStart`, `daysUntil`, `dayLabel`, `parseDeadline`, `DAY_NAMES`, `dayKey`, `parseReminder`, `daysLabel`, `fmtLeft` |
| `datas.test.ts` | testes novos dessas funções |
| `texto.ts` | `short`, `base`, `baseName` |

Efeitos, em `hooks/sessao/` (a coluna "Estado" lista os `atom` de que o arquivo é dono):

| Arquivo | Estado | Funções |
|---|---|---|
| `usuario.ts` | nenhum | `trimEnd`, `userDir`, `dataRoots`, `sessionKey`, `prefGet`, `prefSet` |
| `fala.ts` | `say`, `log`, `mode`, `action` | `speak`, `setMode` |
| `lugar.ts` | `isHidden`, `isSide`, `isQuiet`, `isLogOpen` | `paneIsUp`, `placeClaudin` |
| `tempo.ts` | `timers`, `tick` | carregar, salvar, iniciar, cancelar, reiniciar, pausar e conferir timers; `playChime` |
| `cofre.ts` | `cofre`, `cofreView`, `cofreDeadlines`, `noteText` | `loadCofre`, `readCofreFiles`, `loadCofreDeadlines`, `loadDream`, `loadCofreView`, `captureNote`, `cofreHotLine` |
| `agenda.ts` | `deadlines`, `reminders`, `ddText` | carregar, salvar, adicionar, remover e conferir; `addEntry`, `greetToday` |
| `aparencia.ts` | `sprites`, `skin`, `skinArt`, `skinNames`, `miniArt`, `fleetMap`, `sizeIdx` | sprites, skins, miniaturas e tamanho; `SIZES`, `skinLabel` |
| `comandos.ts` | `cmds`, `query`, `favs`, `extraShortcuts`, `cola`, `colaView`, `colaQuery`, `colaOpen`, `colaGroup` | cola, atalhos, comandos e favoritos |
| `contexto.ts` | `ctxPct`, `ctxLevel`, `ctxPreset`, `profile`, `profileTold` | ocupação, faixas e perfil |
| `frota.ts` | `fleet` | `commitFleet`, `syncFleet` e os três eventos de subagente (nasce, usa ferramenta, termina); guarda `told` e `lastSpawnSayAt` |
| `qg.ts` | `cenario`, `lightsOff`, `neonOn`, `panelInfo` | carregar e alternar QG, luz e neon; `refreshPanel`, `readPanel` |
| `passeio.ts` | `walk` | `stroll`, `stepToward`, `andarAte`; guarda `restLeft`; constantes `MAX_X`, `SCENE_*` |
| `turno.ts` | `turn`, `lastCmd`, `lastFile` | contagem do turno, fala de ferramenta e de risco, `settle`, `sayTurnEnd` |
| `menu.ts` | `boxOpen`, `boxPage`, `boxCat` | abrir aba (`pick`), `openSpot`, nomes das categorias |

Tela, em `hooks/tela/`:

| Arquivo | Conteúdo |
|---|---|
| `tela.tsx` | `draw` (orquestra), balão, mascote, miniaturas ao lado, `hideRow` |
| `caixa.tsx` | moldura da caixa: abas, campos de busca e entrada, linhas, paginação |
| `itens.ts` | uma função por aba que devolve a lista de itens; textos fixos (`SHORTCUTS`, `PETS`, `MODE_LABEL`, `VERSION`, `REPO_URL`) |
| `qg.tsx` | faixa do QG, `ICON_COLS`, `rowFrac`, zonas clicáveis |
| `pecas.tsx` | tomate, linha de timer, botão com ícone, `chipSvg`, cores |

`register.tsx` fica com `export const register` e a chamada de cada hook. `hooks/hooks.json` não muda.

### Regras de dependência

- Cada `atom` é declarado num único arquivo. Quem precisa ler ou escrever chama uma função dele.
- Nada em `sessao/` importa de `tela/`. Sem ciclos de import.
- Toda função que recebe `$` é declarada com `function`, e o parâmetro se chama `$`. `$` nunca entra em objeto.
- Sentido das dependências: `usuario`, `fala`, `lugar`, `contexto` são base; `tempo`, `frota`, `cofre`, `aparencia`, `comandos`, `qg` usam a base; `agenda` usa `tempo` e `cofre`; `passeio`, `turno` e `menu` ficam no topo.
- A contagem de agentes do turno é chamada pelo hook `agent.spawn`, em `register.tsx`, antes de chamar a frota. `frota.ts` não importa `turno.ts`.
- Vários arquivos de `sessao/` têm o mesmo nome do módulo puro do assunto (`cofre`, `contexto`, `frota`): o puro fica na raiz, o que usa `$` fica em `sessao/`.

### Redesenho

Ler um `atom` dentro do desenho assina o redesenho. As leituras condicionais de hoje continuam condicionais: `panelInfo`, `turn`, `lightsOff` e `neonOn` só com o QG na tela; o relógio só é pedido quando há prazo, frota, timer ou QG. As funções de acesso respeitam esses recortes, sem um "leia tudo" por domínio.

## Ordem de execução

Depois de cada passo: `claude plugin test .` e `claude plugin validate .`. Um commit por passo, sem push. Ao mover um domínio, o `draw` passa no mesmo passo a usar as funções de acesso dele.

0. Commit dos três arquivos já corrigidos (teste de acento). Declarar `profile` e `profileTold` em `types/index.d.ts` (hoje a validação falha por isso) e commitar. Guardar a saída da validação como linha de base.
1. `datas.ts`, `texto.ts` e os testes novos.
2. `usuario`, `fala`, `lugar`.
3. `tempo`, `cofre`, `agenda`.
4. `aparencia`, `comandos`, `contexto`.
5. `frota`, `qg`, `passeio`, `turno`, `menu`.
6. `tela/`.
7. Tabela de arquivos do README.

## Pronto quando

- Os 365 testes atuais passam sem edição, mais os novos de `datas`.
- `claude plugin validate .` passa.
- Contra a linha de base, são iguais os conjuntos de hooks, chamadas ao motor, variáveis de ambiente lidas e chaves de estado lidas e escritas (os nomes de função em "via …" podem mudar).
- `register.tsx` com até 300 linhas.
- Pendente com Thomáz, no app desktop: balão, abas da caixa, QG com cliques, um timer até o fim.

## Decisões deixadas a quem constrói

- Assinatura das funções de acesso e dos itens de cada aba.
- Dividir um arquivo que passar muito da meta de linhas.
- Apagar `chunk`, que não tem uso.
- Os comentários de `assets/build-*.mjs` que citam `register.tsx` podem ser corrigidos no passo 7.

## Achado fora do escopo

O comentário de `VERSION` diz que um teste confere o valor contra o `plugin.json`. O teste que encontrei só confere o formato `Claudin x.y.z`. Vale olhar na rodada de versão.
