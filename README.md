# Outsera — Automação de Testes (API + E2E)

Projeto da avaliação de automação de testes da Outsera. Contém:

- **Testes de API** com o runner do Playwright (`request`), cobrindo GET, POST, PUT e DELETE.
- **Testes E2E** com Cucumber.js (Gherkin em português) e o Chromium do Playwright, usando Page Objects.
- **Loja de demonstração local** (Node.js + Express + HTML simples), usada como sistema sob teste.
- **Pipeline no GitHub Actions** que executa os testes e guarda os relatórios.

> **Importante:** a loja em `demo/` foi **criada especialmente para este desafio**, para servir de sistema sob teste. Ela **não** é uma aplicação fornecida pela Outsera nem um sistema real.
>
> **Apoio de IA:** este projeto foi desenvolvido com apoio de IA (Claude Code, da Anthropic), com revisão e execução dos testes acompanhadas pelo autor.

---

## 1. Estrutura de pastas

```
.
├── .github/workflows/testes.yml   # Pipeline: typecheck, API, E2E, resumo e upload dos relatórios
├── demo/                          # Loja de demonstração (criada para a avaliação)
│   ├── app.ts                     # API (login, produtos, pedidos) e regras de validação
│   ├── server.ts                  # Sobe a loja na porta 3333 (npm run demo)
│   └── public/                    # Páginas HTML: login, produtos, carrinho, checkout, confirmação
├── tests/api/                     # Testes de API (Playwright Test)
│   ├── helpers.ts                 # Login, criação/limpeza de produtos e dados únicos por teste
│   ├── auth.spec.ts               # Login da API
│   ├── produtos-crud.spec.ts      # Fluxo positivo: criar, consultar, atualizar, excluir
│   ├── produtos-negativos.spec.ts # Dados inválidos, 404, 401, JSON malformado, 405
│   └── pedidos.spec.ts            # Compra válida (total do servidor), cartão inválido, carrinho vazio, sem token
├── features/                      # Cenários Gherkin em português (# language: pt)
│   ├── login.feature
│   └── checkout.feature
├── steps/                         # Implementação dos passos (step definitions)
├── pages/                         # Page Objects das telas E2E
├── support/
│   ├── config.ts                  # BASE_URL, porta, usuário e dados de checkout fictícios
│   ├── loja.ts                    # Liga/desliga a loja nos testes (usado pela API e pelo E2E)
│   ├── world.ts                   # World do Cucumber: navegador e páginas de cada cenário
│   ├── hooks.ts                   # Antes/depois: liga a loja, abre/fecha navegador, tira o print
│   ├── ficha.ts                   # Ficha da falha (terminal e relatório do Cucumber)
│   ├── replay.ts                  # Replay do cenário (trace do Playwright)
│   └── ver.ts                     # Roda uma feature gravando o replay (npm run ver:login / ver:checkout)
├── scripts/
│   └── resumo-ci.ts               # Resumo em Markdown dos resultados (página da execução no GitHub Actions)
├── evidencias/                    # Cópia versionada dos relatórios
│   ├── api/, cucumber/            # Execução local (Windows 11)
│   └── pipeline/                  # Artifact baixado de uma execução do GitHub Actions
├── cucumber.js                    # Configuração do Cucumber (caminhos e relatórios)
├── playwright.config.ts           # Configuração dos testes de API (loja e relatório)
├── tsconfig.json                  # Configuração do TypeScript (usado só para verificar tipos)
├── .npmrc                         # engine-strict: o npm ci recusa Node.js menor que 24
└── package.json / package-lock.json
```

Cada execução gera os relatórios em `reports/` (ignorada pelo Git). Uma cópia fica em `evidencias/`, que é versionada: a execução local na raiz e a do pipeline em `evidencias/pipeline/`.

## 2. Versões utilizadas

| Ferramenta | Versão |
|---|---|
| Node.js | 24.18.0 (mínimo: 24) |
| npm | 11.16.0 |
| @playwright/test | 1.66.1 (Chromium Headless Shell 161) |
| @cucumber/cucumber | 13.3.0 |
| express | 5.3.0 |
| typescript | 7.1.2 |
| @types/node | 24.19.5 |
| @types/express | 5.0.6 |

As versões exatas de todas as dependências estão no `package-lock.json`.

**Como o TypeScript roda:** o Node.js 24 executa arquivos `.ts` diretamente (remoção de tipos nativa), por isso não há `ts-node` nem `tsx`. Consequências: os imports usam a extensão `.ts` e não se usam recursos que geram código (como `enum`). O `tsc` serve apenas para verificar os tipos (`npm run typecheck`).

## 3. Instalação

### 3.1 Node.js (se ainda não tiver)

1. Baixe a versão **LTS 24** em <https://nodejs.org> e instale (pode manter as opções padrão).
2. Feche e abra o VS Code e, no terminal, confira: `node -v` (deve mostrar `v24.x` ou superior) e `npm -v`.

Com Node.js menor que 24, o `npm ci` para logo no início com o erro `EBADENGINE` (configurado em `.npmrc`). Isso é de propósito: o projeto depende do Node.js 24 para executar arquivos `.ts` diretamente.

### 3.2 Dependências do projeto

No terminal do VS Code (PowerShell), dentro da pasta do projeto:

```powershell
npm ci           # instala exatamente as versões do package-lock.json
npm run setup    # baixa o Chromium usado pelo Playwright
```

No Linux, se o Chromium não abrir por falta de bibliotecas do sistema, use `npx playwright install --with-deps chromium` (o mesmo comando do pipeline). No macOS e no Windows, `npm run setup` basta.

## 4. Comandos

| Comando | O que faz |
|---|---|
| `npm test` | Executa API e, se passar, E2E |
| `npm run test:api` | Somente testes de API (sobe a loja automaticamente) |
| `npm run test:e2e` | Somente testes E2E (sobe a loja automaticamente) |
| `npm run ver:login` / `npm run ver:checkout` | Roda só aquela feature, grava o replay de cada cenário e mostra os comandos para abrir |
| `npm run typecheck` | Verifica os tipos TypeScript |
| `npm run report:api` | Abre o relatório HTML da API |
| `npm run report:resumo` | Mostra no terminal o resumo (tabela) dos últimos resultados de API e E2E |
| `npm run demo` | Sobe a loja em <http://localhost:3333> para explorar manualmente |

Não é preciso abrir vários terminais: API e E2E ligam a loja da mesma forma, pela função `ligarLoja()` de `support/loja.ts` (no `globalSetup` do Playwright e no `BeforeAll` do Cucumber). Os testes só começam depois que `GET /health` responder, e a loja é desligada no fim. Por isso, **feche o `npm run demo` antes de rodar os testes**: se a porta 3333 estiver ocupada, aparece uma mensagem pedindo isso.

Dicas:

- Ver o navegador durante os E2E:
  - PowerShell: `$env:HEADED="1"; npm run test:e2e` (para voltar ao modo oculto: `Remove-Item Env:HEADED`).
  - Linux/macOS (bash/zsh): `HEADED=1 npm run test:e2e`.
- Usar outra porta:
  - PowerShell: `$env:PORT="4000"; npm test`.
  - Linux/macOS: `PORT=4000 npm test`.
- Rodar um único arquivo de API: `npx playwright test tests/api/auth.spec.ts`.

### Onde ficam os relatórios

Para ver um relatório HTML, abra o arquivo no navegador (no VS Code: clique com o botão direito no arquivo → **Reveal in File Explorer** → dê dois cliques).

> **No site do GitHub os relatórios HTML não abrem como página**: ao clicar em `evidencias/.../*.html`, o GitHub mostra só o código-fonte. Para vê-los, clone o repositório ou baixe-o pelo botão **Code → Download ZIP**, extraia e abra o arquivo `.html` no navegador. Os relatórios funcionam offline.

| Relatório | Gerado a cada execução | Cópia versionada (última execução final) |
|---|---|---|
| API — HTML do Playwright | `reports/api/index.html` (ou `npm run report:api`) | `evidencias/api/index.html` |
| API — JSON do Playwright (usado pelo resumo) | `reports/api.json` | — |
| API — arquivos de falha | `reports/api-resultados/` (só existe se algo falhar) | — |
| E2E — HTML do Cucumber (com prints) | `reports/cucumber/relatorio.html` | `evidencias/cucumber/relatorio.html` |
| E2E — JSON do Cucumber | `reports/cucumber/relatorio.json` | `evidencias/cucumber/relatorio.json` |

Cópia de uma execução do pipeline (artifact baixado do GitHub Actions, ver seção 8): `evidencias/pipeline/api/index.html`, `evidencias/pipeline/api.json`, `evidencias/pipeline/cucumber/relatorio.html` e `evidencias/pipeline/cucumber/relatorio.json`.

Ao fim de **cada cenário** E2E, o hook `After` anexa um print da tela com o **nome do cenário**. Ele serve de evidência da validação final, inclusive das rejeições esperadas (login negado, cartão inválido, endereço incompleto). Em caso de falha, o nome do print começa com `FALHA - `.

### Ficha da falha e replay

Quando um cenário E2E falha, uma ficha aparece no terminal e no relatório do Cucumber, junto do print (clique em **2 hooks** no cenário). O que não dá para descobrir com segurança sai como `não identificado`. Exemplo, com a loja alterada de propósito para aceitar cartão inválido:

```
===== FICHA DA FALHA =====
Cenário:     Pagamento com cartão inválido é rejeitado
Tela:        http://localhost:3333/confirmacao
Elemento:    getByRole('alert')
Page Object: CheckoutPage
Campo:       mensagemErro
Esperado:    "Não foi possível concluir a compra."
Recebido:    elemento não encontrado na tela
APIs:
  1. POST /api/auth/login -> 200
  2. GET /api/produtos -> 200
  3. POST /api/pedidos -> 201
Replay:      npx playwright show-trace reports/traces/pagamento-com-cartao-invalido-e-rejeitado.zip
==========================
```

O replay mostra o cenário passo a passo no Trace Viewer do Playwright. Ele é gravado em `reports/traces/` quando o cenário falha ou ao usar `npm run ver:login` e `npm run ver:checkout`. Para abrir, copie o comando mostrado no terminal (`npx playwright show-trace ...`).

> **O replay não é publicado pelo pipeline**, porque pode conter dados sensíveis (senha, token e corpo das requisições). Ele fica só na máquina onde o teste rodou.

**Atualizar as evidências** depois de rodar os testes (PowerShell):

```powershell
Remove-Item -Recurse -Force evidencias -ErrorAction SilentlyContinue
New-Item -ItemType Directory evidencias | Out-Null
Copy-Item -Recurse reports/api, reports/cucumber evidencias/
```

## 5. Aplicação sob teste: Loja Demo

Escolhi criar uma loja local porque os ambientes públicos de demonstração mais comuns não oferecem, ao mesmo tempo, API CRUD, endereço de entrega e validação de pagamento. Características:

- Estado **em memória** (reinicia a cada execução), sem banco de dados.
- Pagamento **simulado**: nenhum processador real é chamado.
- As regras ficam explícitas em `demo/app.ts` e não dependem dos testes.

### Dados fictícios

| Item | Valor |
|---|---|
| Usuário | `ana.teste` / `Senha@123` (Ana Teste) |
| Produtos iniciais | Teclado Mecânico (R$ 249,90), Mouse Sem Fio (R$ 89,90), Monitor 24 polegadas (R$ 899,00) |
| Cartão válido | `4111 1111 1111 1111` (número de teste público, passa no algoritmo de Luhn) |
| Cartão inválido | `4111 1111 1111 1112` (falha no algoritmo de Luhn) |
| Validade usada | `12/35` — deve ser atualizada antes de dezembro de 2035 |

O endereço e o cartão válidos dos cenários E2E ficam em `support/config.ts` (`CHECKOUT_VALIDO`). Os cenários negativos usam esses dados e mudam só os campos da tabela (ex.: número do cartão; CEP e número em branco).

### Contrato da API

Todas as respostas com corpo são `application/json`. Erros têm o formato `{ "erro": "...", "detalhes": ["..."] }` (`detalhes` só aparece em erros de validação). Endpoints protegidos exigem `Authorization: Bearer <token>`.

**Login**

| Requisição | Resposta |
|---|---|
| `POST /api/auth/login` `{ usuario, senha }` | `200` `{ token, nome }` |
| campos ausentes | `400` `Dados de login incompletos.` + detalhes `Informe o usuário.` / `Informe a senha.` |
| senha errada ou usuário inexistente | `401` `Usuário ou senha inválidos.` (mesma mensagem nos dois casos, para não revelar quais usuários existem) |

**Produtos** — `{ id, nome, preco, estoque }`; regras: `nome` texto de 3 a 100 caracteres, `preco` número > 0, `estoque` inteiro ≥ 0.

| Método e rota | Auth | Sucesso | Erros |
|---|---|---|---|
| `GET /api/produtos` | não | `200` lista | — |
| `GET /api/produtos/:id` | não | `200` produto | `404` `Produto não encontrado.` |
| `POST /api/produtos` | sim | `201` produto + header `Location: /api/produtos/:id` | `400` `Dados inválidos.`, `401` |
| `PUT /api/produtos/:id` (substitui tudo) | sim | `200` produto atualizado | `400`, `401`, `404` |
| `DELETE /api/produtos/:id` | sim | `204` sem corpo | `401`, `404` |
| outro método (ex.: `PATCH /api/produtos/1`, `DELETE /api/produtos`) | — | — | `405` `Método não permitido.` + header `Allow` |

Regras gerais:

- `401` traz o header `WWW-Authenticate: Bearer` e `Token de autenticação ausente ou inválido.`
- JSON malformado → `400` `JSON malformado.` (o corpo é lido antes da autenticação).
- Rota `/api` inexistente → `404` `Rota não encontrada.`

**Pedidos** — `POST /api/pedidos` (auth) com `{ itens: [{ produtoId, quantidade }], endereco: { nome, cep, rua, numero, cidade, uf }, pagamento: { nomeCartao, numeroCartao, validade, cvv } }`

- `201` `{ numero: "PED-000001", status: "APROVADO", total, itens }` (total calculado no servidor).
- `400` `Não foi possível concluir a compra.` com todos os problemas em `detalhes`: `Informe o nome completo.`, `Informe um CEP com 8 dígitos.`, `Informe a rua.`, `Informe o número.`, `Informe a cidade.`, `Informe a UF com 2 letras.`, `Informe o nome impresso no cartão.`, `Número do cartão inválido.`, `Validade do cartão inválida ou expirada.`, `CVV inválido.`, `O carrinho está vazio.`, `O carrinho contém itens inválidos.`

`GET /health` → `200` `{ "status": "ok" }` (usado para saber se a loja está no ar).

## 6. Requisitos x cenários implementados

| Requisito da avaliação | Onde está |
|---|---|
| CRUD positivo (criar, consultar, atualizar, excluir) | `produtos-crud.spec.ts` › cria, consulta, atualiza e exclui |
| Status, headers e corpo em cada operação | mesmo teste: `201` + `Location`, `200` + `content-type`, `204` sem corpo e sem `content-type`/`content-length`; nos negativos, `404`/`401` com `content-type` JSON, `WWW-Authenticate` e mensagem |
| Dados inválidos | `produtos-negativos.spec.ts` › nome curto, preço zero/texto, estoque decimal/negativo, PUT inválido |
| Campos obrigatórios ausentes | `produtos-negativos.spec.ts` › campos obrigatórios ausentes; `auth.spec.ts` |
| Recurso inexistente | `produtos-negativos.spec.ts` › GET/PUT/DELETE de id inexistente (`404`) |
| Autenticação ausente ou inválida | `produtos-negativos.spec.ts` › POST/PUT/DELETE com token ausente e inválido (`401`) |
| JSON malformado | `produtos-negativos.spec.ts` › JSON malformado (`400`) |
| Método não permitido | `produtos-negativos.spec.ts` › PATCH e DELETE na coleção (`405` + `Allow`) |
| Pedido válido (total calculado no servidor) | `pedidos.spec.ts` › compra válida com 2 produtos (`201`, JSON, total `219.8` escrito no teste) |
| Pedido com cartão inválido / carrinho vazio | `pedidos.spec.ts` › `400` com `detalhes` `Número do cartão inválido.` / `O carrinho está vazio.` |
| Pedido sem token | `pedidos.spec.ts` › `401` + `WWW-Authenticate: Bearer` |
| Login válido + navegação (URL e elemento) | `login.feature` › Login válido e navegação até o carrinho |
| Senha incorreta | `login.feature` › Login com senha incorreta |
| Usuário inexistente | `login.feature` › Login com usuário inexistente |
| Campos em branco | `login.feature` › Login com campos obrigatórios em branco |
| Produto, quantidade e valor no carrinho | `checkout.feature` › Adicionar produto ao carrinho e conferir quantidade e valor |
| Endereço + pagamento + confirmação | `checkout.feature` › Finalizar compra com endereço e pagamento válidos (2 produtos, total do servidor `R$ 429,70`) |
| Cartão inválido | `checkout.feature` › Pagamento com cartão inválido é rejeitado |
| Endereço incompleto | `checkout.feature` › Endereço de entrega incompleto é rejeitado |
| Relatórios HTML/JSON e prints | `playwright.config.ts`, `cucumber.js`, `support/hooks.ts`; cópia em `evidencias/` |
| CI/CD | `.github/workflows/testes.yml` (resumo da execução por `scripts/resumo-ci.ts`) |

**Quantidade de testes:** 27 testes de API (`auth` 3, `produtos-crud` 2, `produtos-negativos` 18, `pedidos` 4) e 8 cenários E2E (63 passos).

Cenários negativos **passam** quando o sistema rejeita corretamente a entrada inválida.

Decisões de qualidade:

- Cada teste de API cria seus próprios dados (nomes únicos) e remove o que criou; nenhum teste depende da ordem.
- Cada cenário E2E tem contexto de navegador próprio, fechado no hook `After` mesmo após falha.
- Seletores por papel/rótulo (`getByRole`, `getByLabel`) ou `data-testid`; sem esperas fixas.
- Sem retries: uma falha real reprova a execução.

### Os testes detectam erros de verdade?

Para provar isso, cada defeito abaixo foi colocado **de propósito** na loja, um de cada vez. Em seguida, API (27 testes) e E2E (8 cenários) rodaram e a loja foi restaurada (conferida por checksum). Execução local em 28/12/2026:

| Defeito introduzido | Testes de API | Testes E2E |
|---|---|---|
| a) aceitar cartão inválido (Luhn sempre válido) | **1 falhou** (26 passaram): `POST /api/pedidos` › cartão inválido responde 400 | **1 falhou** (7 passaram): Pagamento com cartão inválido é rejeitado |
| b) permitir DELETE sem token | **2 falharam** (25 passaram): PUT e DELETE com token ausente / inválido | 8 passaram (o E2E não usa DELETE) |
| c) aceitar preço zero | **1 falhou** (26 passaram): POST rejeita preço zero com 400 | 8 passaram (o E2E não cadastra produtos) |
| d) calcular errado o total do carrinho na tela (ignorar a quantidade) | 27 passaram (cálculo feito na tela) | **1 falhou** (7 passaram): Adicionar produto ao carrinho e conferir quantidade e valor |
| e) servidor calcular errado o total do pedido (ignorar a quantidade) | **1 falhou** (26 passaram): `POST /api/pedidos` › compra válida (esperado `219.8`, recebido `169.9`) | **1 falhou** (7 passaram): Finalizar compra com endereço e pagamento válidos (esperado `R$ 429,70`, recebido `R$ 339,80`) |

Os cinco defeitos foram detectados por pelo menos uma das suítes. Com os testes de pedidos, os defeitos a) e e) passaram a ser detectados também pela API, e não só pelo E2E.

Sobre o defeito e): na primeira versão, a compra completa tinha **1 unidade de 1 produto**, e esse defeito **passava sem ser notado** (8 cenários verdes). Por isso, a compra completa agora usa 2 × Mouse Sem Fio + 1 × Teclado Mecânico, com o total esperado `R$ 429,70` escrito no `.feature`. O valor conferido na tela de confirmação é o total devolvido pelo servidor em `POST /api/pedidos`.

## 7. Escopo, opcionais e limitações

**Implementado:** todo o escopo obrigatório de API, E2E, relatórios e configuração de CI descrito acima. O pipeline roda no GitHub Actions a cada push, com todos os testes aprovados (ver seção 8).

**Opcionais não implementados:**

- **Carga:** o opcional prevê **k6 com 500 usuários simultâneos por 5 minutos**. Não foi implementado. Se for feito, deve rodar contra a loja local ou um ambiente autorizado — **nunca** contra serviços públicos sem autorização.
- **Mobile:** não implementado. O texto de CI da avaliação menciona testes mobile, mas como o mobile é opcional e não existe app mobile aqui, o pipeline **não** tem job mobile (não foi criado um job vazio). Integração futura: adicionar um job `mobile` no mesmo workflow que instale o Appium (`npm i -D appium webdriverio`), o driver (`appium driver install uiautomator2`), suba um emulador Android (ex.: action `reactivecircus/android-emulator-runner`), inicie o servidor Appium, execute os testes e publique o relatório como artifact, igual aos demais jobs.

**Limitações reais:**

- O sistema sob teste é uma loja de demonstração simples, sem banco de dados e com pagamento simulado.
- Tokens da API não expiram e não há logout.
- `npm test` usa `&&`: se a API falhar, o E2E não roda localmente (no CI os dois sempre rodam). Para rodar só o E2E, use `npm run test:e2e`.
- A validade `12/35` dos cenários deve ser atualizada antes de dezembro de 2035.
- `npm audit` aponta 2 alertas moderados no `semver`, dependência interna do Cucumber (ferramenta de desenvolvimento, não chega à loja). A "correção" sugerida rebaixaria o Cucumber para a versão 7, por isso não foi aplicada.
- Só o Chromium é usado, para manter o projeto simples.

## 8. Pipeline (GitHub Actions)

Arquivo: `.github/workflows/testes.yml`. Roda a cada **push** e **pull request**:

1. Instala o Node.js 24.18.0 (a mesma versão usada localmente) e as dependências com `npm ci` (pelo lockfile).
2. Instala o Chromium (`npx playwright install --with-deps chromium`).
3. `npm run typecheck`.
4. `npm run test:api` — o `globalSetup` liga a loja (`support/loja.ts`) e confere o `/health`.
5. `npm run test:e2e` — roda **mesmo se a API falhar**; o `BeforeAll` liga a loja pela mesma função.
6. `npm run report:resumo` — escreve em `$GITHUB_STEP_SUMMARY` uma tabela com total, aprovados, reprovados e duração de API e E2E, mais a lista de falhas (se houver). Ela aparece na página da execução, aba **Summary**. Usa só o Node.js, sem biblioteca extra.
7. Publica a pasta `reports/` (menos `reports/traces/`) como artifact **relatorios-de-teste**, mesmo com falhas. O artifact fica guardado por 90 dias.

Qualquer teste reprovado deixa a execução vermelha (o código de saída é preservado).

Os relatórios não guardam autor, commit nem diff do Git (`captureGitInfo` desligado em `playwright.config.ts`), para não expor dados pessoais nos artifacts.

**Como consultar:** no GitHub, aba **Actions** → escolha a execução → veja o resumo no topo da página e os logs de cada passo → em **Artifacts**, baixe `relatorios-de-teste`, extraia e abra `api/index.html` e `cucumber/relatorio.html`. (O relatório da API também pode ser aberto com `npx playwright show-report <pasta-extraída>/api`.) O repositório é público, mas o GitHub só permite baixar artifacts para quem estiver **logado** em uma conta GitHub. Sem login, use a cópia em `evidencias/pipeline/`.

### Execução no pipeline

Execução documentada, disparada pelo push do commit que desligou a captura de dados do Git nos relatórios:

| Item | Valor |
|---|---|
| Execução | [Actions › run 52299430638](https://github.com/Talianotcpip/outsera-automacao-testes/actions/runs/52299430638) (evento `push`, commit `935a86b`) |
| Data | 28/12/2026, 09:55 (horário de Brasília) |
| Resultado | ✅ sucesso em todos os passos: typecheck, API, E2E, resumo e publicação dos relatórios |
| Testes de API | 27 testes: 27 passaram, 0 falharam |
| Testes E2E | 8 cenários (63 passos): 8 passaram, 0 falharam |
| Relatórios | artifact **relatorios-de-teste**, no fim da página da execução (disponível até 28/03/2027; exige login no GitHub) |
| Cópia versionada | `evidencias/pipeline/` (o mesmo artifact, baixado e conferido: sem PDF e sem dados pessoais) |

O resumo dessa tabela também aparece no topo da página da execução (aba **Summary**), gerado por `scripts/resumo-ci.ts`.

Depois de 28/03/2027 o GitHub apaga o artifact (retenção de 90 dias), mas a cópia em `evidencias/pipeline/` continua no repositório. A pasta `evidencias/` (raiz) tem também a execução local em Windows 11, com o mesmo resultado: 27 testes de API e 8 cenários E2E aprovados.
