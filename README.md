# Outsera — Automação de Testes (API, E2E e carga)

**[Ver o relatório Allure](https://talianotcpip.github.io/outsera-automacao-testes/)**: abre no navegador, sem instalar nada.

Este é o meu projeto para a avaliação de automação de testes da Outsera. Ele tem:

- testes de API com Playwright, cobrindo GET, POST, PUT e DELETE;
- testes E2E com Cucumber.js (Gherkin em português) e Playwright, usando Page Objects;
- teste de carga com k6, de 500 usuários por 5 minutos;
- uma loja de demonstração local, que é o sistema testado;
- um pipeline no GitHub Actions que roda os testes a cada push e guarda os relatórios.

A loja em `demo/` foi criada só para este desafio. Ela não foi fornecida pela Outsera e não é um sistema real.

**Apoio de IA:** usei o Claude Code, da Anthropic, como apoio no desenvolvimento. Acompanhei a revisão e a execução dos testes.

## Estrutura de pastas

```
.
├── .github/workflows/
│   ├── testes.yml                 # Pipeline: API e E2E
│   └── carga.yml                  # Teste de carga
├── demo/                          # Loja de demonstração
│   ├── app.ts                     # API e regras de validação
│   ├── server.ts                  # Sobe a loja (npm run demo)
│   └── public/                    # Páginas: login, produtos, carrinho, checkout, confirmação
├── tests/api/                     # Testes de API
│   ├── helpers.ts                 # Login, criação e limpeza de produtos
│   ├── auth.spec.ts
│   ├── produtos-crud.spec.ts
│   ├── produtos-negativos.spec.ts
│   └── pedidos.spec.ts
├── features/                      # Cenários em Gherkin: login e checkout
├── steps/                         # Implementação dos passos
├── pages/                         # Page Objects
├── carga/
│   ├── carga.js                   # Script do k6
│   └── executar.ts                # Sobe a loja, roda o k6 e mede o servidor
├── support/
│   ├── config.ts                  # Endereço da loja
│   ├── dados.ts                   # Dados fictícios de API, E2E e carga
│   ├── loja.ts                    # Liga e desliga a loja nos testes
│   ├── world.ts                   # Navegador e páginas de cada cenário
│   ├── hooks.ts                   # Prepara e encerra cada cenário, tira o print
│   ├── ficha.ts                   # Ficha da falha
│   ├── replay.ts                  # Replay do cenário (trace do Playwright)
│   ├── allure-api.ts              # Completa os dados da API no Allure
│   └── ver.ts                     # Usado por npm run ver:login e ver:checkout
├── scripts/
│   ├── explicar-falhas.ts         # Explica as falhas do Allure em português
│   └── resumo-ci.ts               # Resumo dos resultados
├── evidencias/                    # Relatórios salvos: execução local e do pipeline
├── allurerc.mjs                   # Configuração do relatório Allure
├── cucumber.js                    # Configuração do E2E
└── playwright.config.ts           # Configuração dos testes de API
```

## Versões

| Ferramenta | Versão |
|---|---|
| Node.js | 24.18.0 (mínimo: 24) |
| npm | 11.16.0 |
| @playwright/test | 1.66.1 |
| @cucumber/cucumber | 13.3.0 |
| allure | 3.34.1 |
| allure-playwright | 3.17.0 |
| allure-cucumberjs | 3.17.0 |
| express | 5.3.0 |
| typescript | 7.1.2 |
| @types/node | 24.19.5 |
| @types/express | 5.0.6 |
| k6 (só para a carga) | 2.4.0 |

O Node.js 24 roda os arquivos `.ts` direto, sem etapa de compilação. Com uma versão menor, o `npm ci` para com o erro `EBADENGINE`.

## O que precisa ter na máquina

- [Node.js 24](https://nodejs.org) ou superior;
- o projeto, clonado com Git ou baixado em ZIP.

O `npm ci` instala as dependências e o `npm run setup` baixa o Chromium. Não precisa de Java, Docker, banco de dados nem conta.

Só para o teste de carga, que é opcional, instale também o [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/). Ele não vem no `npm ci`.

## Instalação

Na pasta do projeto:

```
npm ci
npm run setup
```

No Linux, se faltar alguma biblioteca do sistema, use `npx playwright install --with-deps chromium`.

## Como executar

| Comando | O que faz |
|---|---|
| `npm test` | Roda API e, se passar, E2E |
| `npm run test:api` | Só os testes de API |
| `npm run test:e2e` | Só os testes E2E |
| `npm run ver:login` / `npm run ver:checkout` | Roda só aquela feature e grava o replay de cada cenário |
| `npm run test:carga` | Teste de carga: 500 usuários por 5 minutos |
| `npm run typecheck` | Verifica os tipos |
| `npm run allure` | Gera e abre o relatório Allure (rode os testes antes) |
| `npm run report:api` | Abre o relatório da API |
| `npm run report:resumo` | Mostra o resumo dos últimos resultados no terminal |
| `npm run demo` | Sobe a loja em <http://localhost:3333> para explorar |

Os testes ligam e desligam a loja sozinhos. Se você estiver com o `npm run demo` aberto, feche antes, porque os dois usam a porta 3333. Se esquecer, os testes param e avisam.

Para ver o navegador durante o E2E:

- PowerShell: `$env:HEADED="1"; npm run test:e2e` (para desfazer: `Remove-Item Env:HEADED`)
- Linux/macOS: `HEADED=1 npm run test:e2e`

### Carga

O comando sobe a loja, roda o k6 e grava tudo em `reports/carga/`. Para uma execução curta, mude `VUS` (usuários), `DURACAO` e `SUBIDA`:

- PowerShell: `$env:VUS="1"; $env:DURACAO="15s"; $env:SUBIDA="1s"; npm run test:carga`
- Linux/macOS: `VUS=1 DURACAO=15s SUBIDA=1s npm run test:carga`

Se o k6 não estiver no PATH, informe o caminho do executável em `K6_BIN`.

## Relatórios

O [Allure](https://talianotcpip.github.io/outsera-automacao-testes/) junta API e E2E em um relatório só, com os prints e a ficha da falha como anexos. O link mostra a última execução do pipeline na `main`. Para gerar o seu, rode `npm test` e depois `npm run allure`.

Os outros relatórios são gerados a cada execução, na pasta `reports/`:

| Relatório | Gerado em | Cópia salva |
|---|---|---|
| API (HTML) | `reports/api/index.html` | `evidencias/api/index.html` |
| API (JSON) | `reports/api.json` | `evidencias/pipeline/api.json` |
| E2E (HTML) | `reports/cucumber/relatorio.html` | `evidencias/cucumber/relatorio.html` |
| E2E (JSON) | `reports/cucumber/relatorio.json` | `evidencias/cucumber/relatorio.json` |
| Carga (HTML) | `reports/carga/relatorio.html` | `evidencias/carga/rodada-1/` e `rodada-2/` |
| Carga (JSON) | `reports/carga/k6.json` | `evidencias/carga/rodada-1/` e `rodada-2/` |

Os relatórios da execução no pipeline estão em `evidencias/pipeline/`.

O GitHub mostra só o código dos arquivos HTML. Para ver os relatórios, clone ou baixe o repositório e abra os arquivos no navegador.

Todo cenário E2E termina com um print da tela, inclusive os negativos. No relatório, clique em "2 hooks" no cenário para ver.

### Ficha da falha e replay

Quando um cenário E2E falha, uma ficha aparece no terminal e no relatório, junto do print. O que não dá para descobrir com segurança sai como `não identificado`. Este exemplo é da loja alterada de propósito para aceitar cartão inválido:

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

O replay mostra o cenário passo a passo no Trace Viewer do Playwright. Ele é gravado quando um cenário falha ou quando você usa `npm run ver:login` e `npm run ver:checkout`. Para abrir, copie o comando que aparece no terminal.

O pipeline não publica o replay, porque ele pode conter dados sensíveis, como senha e token.

## A loja de demonstração

Mantive uma loja local para controlar todos os cenários, não depender de um serviço externo e poder quebrar o sistema de propósito para conferir os testes. Os dados ficam em memória e o pagamento é simulado.

| Dado fictício | Valor |
|---|---|
| Usuário | `ana.teste` / `Senha@123` |
| Produtos | Teclado Mecânico (R$ 249,90), Mouse Sem Fio (R$ 89,90), Monitor 24 polegadas (R$ 899,00) |
| Cartão válido | `4111 1111 1111 1111` |
| Cartão inválido | `4111 1111 1111 1112` |

Rotas da API:

| Rota | Precisa de token | Sucesso | Erros |
|---|---|---|---|
| `POST /api/auth/login` | não | `200` | `400`, `401` |
| `GET /api/produtos` | não | `200` | — |
| `GET /api/produtos/:id` | não | `200` | `404` |
| `POST /api/produtos` | sim | `201` | `400`, `401` |
| `PUT /api/produtos/:id` | sim | `200` | `400`, `401`, `404` |
| `DELETE /api/produtos/:id` | sim | `204` | `401`, `404` |
| `POST /api/pedidos` | sim | `201` | `400`, `401` |

Um método não permitido responde `405`. As regras de validação e as mensagens estão em `demo/app.ts`.

## Requisitos e testes

São 57 testes de API e 14 cenários E2E. Um cenário negativo passa quando o sistema rejeita a entrada inválida.

| Requisito da avaliação | Onde está |
|---|---|
| CRUD positivo | `produtos-crud.spec.ts` › cria, consulta, atualiza e exclui |
| Limites aceitos | `produtos-crud.spec.ts` › nome com 3 e com 100 letras, preço de 1 centavo, estoque zero |
| Status, headers e corpo em cada operação | `produtos-crud.spec.ts` e, nos erros, `produtos-negativos.spec.ts` |
| Dados inválidos | `produtos-negativos.spec.ts` › nome curto, longo ou numérico, preço zero ou texto, estoque decimal ou negativo, PUT inválido |
| Campos obrigatórios ausentes | `produtos-negativos.spec.ts` e `auth.spec.ts` |
| Recurso inexistente | `produtos-negativos.spec.ts` › GET, PUT e DELETE de id inexistente (`404`) |
| Autenticação ausente ou inválida | `produtos-negativos.spec.ts` › POST, PUT e DELETE (`401`) |
| JSON malformado | `produtos-negativos.spec.ts` › JSON malformado (`400`) |
| Método não permitido | `produtos-negativos.spec.ts` › PATCH no produto e DELETE na coleção; `auth.spec.ts` e `pedidos.spec.ts` › GET (`405`) |
| Pedido válido | `pedidos.spec.ts` › compra válida, com o total calculado no servidor |
| Pedido com pagamento, endereço ou itens inválidos | `pedidos.spec.ts` › um campo errado por vez, `400` com o motivo |
| Pedido com token ausente ou inválido | `pedidos.spec.ts` › `401` |
| Login válido e navegação | `login.feature` › Login válido e navegação até o carrinho |
| Senha incorreta | `login.feature` › Login com senha incorreta |
| Usuário inexistente | `login.feature` › Login com usuário inexistente |
| Campos em branco | `login.feature` › Login com campos obrigatórios em branco e Login sem a senha cobra só a senha |
| Acesso sem login | `login.feature` › Página interna sem login volta para a tela de login |
| Produto, quantidade e valor no carrinho | `checkout.feature` › Adicionar produto ao carrinho e conferir quantidade e valor |
| Endereço, pagamento e confirmação | `checkout.feature` › Finalizar compra com endereço e pagamento válidos |
| Cartão inválido | `checkout.feature` › Pagamento com cartão inválido é rejeitado |
| Cartão vencido e CVV incompleto | `checkout.feature` › Pagamento com cartão vencido e CVV incompleto é rejeitado |
| Endereço incompleto | `checkout.feature` › Endereço de entrega incompleto é rejeitado |
| Relatórios e prints | `playwright.config.ts`, `cucumber.js` e `support/hooks.ts`; cópia em `evidencias/` |
| CI/CD | `.github/workflows/testes.yml` |
| Carga (opcional) | `carga/carga.js`, com a análise em `evidencias/carga/analise.md` |

Cuidados que os testes seguem:

- Cada teste de API cria os próprios dados e apaga no fim. Nenhum depende da ordem.
- Cada cenário E2E usa um contexto de navegador próprio.
- Não há esperas fixas nem novas tentativas automáticas: se falhou, a execução é reprovada.

## Os testes pegam erros de verdade?

Para conferir, cinco defeitos foram colocados na loja de propósito, um de cada vez, com os 27 testes de API e os 8 cenários E2E que existiam na época rodando em cada caso. Depois, a loja voltou ao original. Resultado de 28/12/2026:

| Defeito | API | E2E |
|---|---|---|
| a) Aceitar cartão inválido | 1 falhou: cartão inválido responde 400 | 1 falhou: Pagamento com cartão inválido é rejeitado |
| b) Permitir DELETE sem token | 2 falharam: PUT e DELETE com token ausente e inválido | passou (não usa DELETE) |
| c) Aceitar preço zero | 1 falhou: POST rejeita preço zero | passou (não cadastra produtos) |
| d) Total errado na tela do carrinho | passou (o cálculo é da tela) | 1 falhou: Adicionar produto ao carrinho e conferir quantidade e valor |
| e) Total do pedido errado no servidor | 1 falhou: esperado `219.8`, recebido `169.9` | 1 falhou: esperado `R$ 429,70`, recebido `R$ 339,80` |

Todos foram detectados por pelo menos uma das suítes.

O defeito e) mudou um teste. Na primeira versão, a compra completa tinha 1 unidade de 1 produto, e esse erro passava sem ser notado. Agora ela usa 2 mouses e 1 teclado, com o total esperado escrito no cenário.

Ao quebrar um cenário para estudar, percebi que a falha do aviso de carrinho vazio só dizia que o texto não foi encontrado. O passo passou a ler o próprio aviso, e agora a falha mostra o esperado e o recebido.

## Teste de carga

A pergunta é: a loja aguenta 500 clientes comprando ao mesmo tempo por 5 minutos? **Aguentou, nas duas rodadas**, feitas em 29/12/2026. A loja e o k6 rodaram no mesmo computador.

| Medida | Meta | Rodada 1 | Rodada 2 |
|---|---|---|---|
| Requisições com falha | menos de 1% | 0% de 83.290 | 0% de 82.993 |
| Compras com total errado | nenhuma | 0 de 27.763 | 0 de 27.664 |
| Listar produtos, p95 | até 500 ms | 1,8 ms | 1,8 ms |
| Ver um produto, p95 | até 500 ms | 1,8 ms | 1,8 ms |
| Comprar, p95 | até 800 ms | 2,2 ms | 2,2 ms |

O p95 é o tempo que 95 de cada 100 requisições não passaram. O enunciado não define o que é aceitável, então as metas são uma proposta deste projeto.

**O que este resultado prova e o que não prova**

O teste mostra que esta loja de demonstração atendeu 500 usuários simultâneos sem erro e com os totais corretos. Ele não garante o mesmo em produção: a loja não tem banco de dados, o pagamento é simulado, e a loja e o k6 rodaram no mesmo computador, sem rede real. O teste também não procurou o limite da loja.

Para avaliar a capacidade de verdade, o teste precisaria rodar em um ambiente parecido com o de produção, com banco de dados, rede e integrações, com autorização e com metas combinadas com o negócio.

Nenhum gargalo apareceu: a loja usou no máximo 9,7% de um núcleo do processador. A [análise completa](evidencias/carga/analise.md) tem o cenário, o ambiente, as hipóteses de gargalo e os limites do teste.

Se uma meta não é cumprida, o comando termina com erro. Ele também reprova uma meta que não recebeu nenhum dado, porque o k6 a aprovaria sem avisar.

## Pipeline

O arquivo é `.github/workflows/testes.yml`. Ele roda a cada push e pull request, e também pelo botão "Run workflow", na aba Actions. O botão não publica o Allure. Em cada execução, ele:

1. instala o Node.js, as dependências e o Chromium;
2. verifica os tipos;
3. roda os testes de API;
4. roda os testes E2E, mesmo se a API falhar;
5. mostra um resumo dos resultados na página da execução;
6. gera o Allure, mesmo se algum teste falhar;
7. publica os relatórios no artifact `relatorios-de-teste`, guardado por 90 dias.

Na `main`, outro job publica o Allure no GitHub Pages. Se algum teste falhar, o relatório é publicado mesmo assim, mas a execução fica vermelha.

O teste de carga fica em outro arquivo, `.github/workflows/carga.yml`. A carga completa só roda pelo botão "Run workflow", na aba Actions, porque é lenta. No push que muda a carga ou a API da loja, roda uma fumaça com 1 usuário.

Execução documentada:

| Item | Valor |
|---|---|
| Execução | [52425200885](https://github.com/Talianotcpip/outsera-automacao-testes/actions/runs/52425200885), commit `3a30dc5`, em 28/12/2026 |
| Resultado | sucesso em todos os passos |
| API | 57 testes, 57 passaram |
| E2E | 14 cenários (112 passos), 14 passaram |
| Relatórios | `evidencias/pipeline/` |

Para ver outras execuções, abra a aba Actions do repositório. O GitHub pede login para baixar os artifacts.

## Limitações

- Mobile (opcional): não implementei, e por isso o pipeline não tem essa etapa. Não há um app neste projeto. Se houver, o caminho é um job com Appium e um emulador Android no mesmo workflow.
- A loja é simples: não tem banco de dados, os tokens não expiram e não há logout.
- No `npm test`, se a API falhar, o E2E não roda. Nesse caso, use `npm run test:e2e`.
- O E2E roda só no Chromium.
- Os testes usam um cartão com validade `12/35`, que precisa ser trocada antes de dezembro de 2035.
- O `npm audit` aponta 3 alertas moderados, todos por causa do `semver` que vem com o Cucumber. Ele não chega à loja e ainda não há correção disponível.
