// Ficha da falha: resumo que aparece no terminal e no relatório quando um cenário E2E falha.
// O que não dá para descobrir com segurança fica como "não identificado".
// Nunca guarda corpo de requisição, cabeçalhos, senha ou token.
import { stripVTControlCharacters } from 'node:util';
import type { BrowserContext, Request } from '@playwright/test';
import { USUARIO_VALIDO } from './config.ts';

export const NAO_IDENTIFICADO = 'não identificado';

export type ChamadaApi = { metodo: string; rota: string; status?: number };
export type CampoUsado = { pageObject: string; campo: string; locator: string };

// Anota método, rota (sem a query) e status das chamadas a /api, na ordem em que saíram.
export function anotarApis(context: BrowserContext, chamadas: ChamadaApi[]): void {
  const porRequisicao = new Map<Request, ChamadaApi>();
  context.on('request', (requisicao) => {
    const rota = new URL(requisicao.url()).pathname;
    if (!rota.startsWith('/api/')) return;
    const chamada: ChamadaApi = { metodo: requisicao.method(), rota };
    porRequisicao.set(requisicao, chamada);
    chamadas.push(chamada);
  });
  context.on('response', (resposta) => {
    const chamada = porRequisicao.get(resposta.request());
    if (chamada) chamada.status = resposta.status();
  });
}

// Anota os campos dos Page Objects usados pelo passo, sem alterar as classes em pages/.
// É preciso saber qual foi usado porque telas diferentes têm locators iguais (ex.: mensagemErro).
export function anotarCampos(pageObjects: object[], usados: CampoUsado[]): void {
  for (const pageObject of pageObjects) {
    const campos = pageObject as Record<string, unknown>;
    for (const [campo, original] of Object.entries(campos)) {
      if (typeof original !== 'function') continue;
      campos[campo] = (...args: unknown[]) => {
        const locator: unknown = original(...args);
        usados.push({ pageObject: pageObject.constructor.name, campo, locator: String(locator) });
        return locator;
      };
    }
  }
}

export function ocultarSegredos(texto: string): string {
  return texto
    .replaceAll(USUARIO_VALIDO.senha, '***')
    .replace(/((?:senha|password|token)"?\s*[:=]?\s*)"[^"]*"/gi, '$1"***"') // senha "x" ou "token": "x"
    .replace(/Bearer\s+[^\s"',]+/g, 'Bearer ***')
    .replace(/([?&][^=&\s"]+=)[^&\s"]*/g, '$1***') // valores na query de uma URL
    .replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, '***'); // formato do token da loja
}

// Lê elemento, esperado e recebido da mensagem de erro do Playwright.
export function lerErro(mensagem: string): { elemento?: string; esperado?: string; recebido?: string } {
  const [resumo, log = ''] = stripVTControlCharacters(mensagem).split('Call log:');
  const elemento =
    /^\s*Locator:\s*(.+)$/m.exec(resumo)?.[1] ?? /waiting for ((?:getBy|locator|frameLocator)\w*\(.+)$/m.exec(log)?.[1];

  // Listas e textos longos vêm como diff: "-" é só do esperado, "+" é só do recebido.
  const diff = /^\s*- Expected\s+- \d+\n\s*\+ Received\s+\+ \d+\n([\s\S]+)/m.exec(resumo)?.[1];
  if (diff) {
    const lado = (outro: string) =>
      diff.split('\n').filter((l) => !l.trimStart().startsWith(outro)).map((l) => l.replace(/^\s*[-+]?\s*/, '')).join(' ').trim();
    return { elemento, esperado: lado('+'), recebido: lado('-') };
  }

  const esperado = /^\s*Expected(?: \w+)?:\s*(.+)$/m.exec(resumo)?.[1];
  const recebido =
    /^\s*Received(?: \w+)?:\s*(.+)$/m.exec(resumo)?.[1] ??
    (/element\(s\) not found/.test(resumo) ? 'elemento não encontrado na tela' : undefined);
  return { elemento, esperado, recebido };
}

export function montarFicha(dados: {
  cenario: string;
  url?: string;
  erro: string;
  campos: CampoUsado[];
  apis: ChamadaApi[];
  replay?: string;
}): string {
  const { elemento, esperado, recebido } = lerErro(dados.erro);
  // Vale o último uso no passo; o elemento pode ser o próprio campo ou uma parte dele (ex.: um item da lista de erros).
  const campo =
    dados.campos.findLast((c) => c.locator === elemento) ?? dados.campos.findLast((c) => elemento?.startsWith(`${c.locator}.`));
  const url = dados.url?.startsWith('http') ? new URL(dados.url) : undefined;
  const mostrar = (valor?: string) => (valor ? ocultarSegredos(valor) : NAO_IDENTIFICADO);
  // Esperado e recebido de um campo de senha nunca aparecem, seja qual for a senha digitada.
  const mostrarValor = (valor?: string) => (valor && /senha|password/i.test(elemento ?? '') ? '***' : mostrar(valor));

  return [
    '===== FICHA DA FALHA =====',
    `Cenário:     ${dados.cenario}`,
    `Tela:        ${mostrar(url && url.origin + url.pathname)}`,
    `Elemento:    ${mostrar(elemento)}`,
    `Page Object: ${mostrar(campo?.pageObject)}`,
    `Campo:       ${mostrar(campo?.campo)}`,
    `Esperado:    ${mostrarValor(esperado)}`,
    `Recebido:    ${mostrarValor(recebido)}`,
    `APIs:        ${dados.apis.length === 0 ? 'nenhuma chamada' : ''}`.trimEnd(),
    ...dados.apis.map((a, i) => `  ${i + 1}. ${a.metodo} ${a.rota} -> ${a.status ?? 'sem resposta'}`),
    `Replay:      ${dados.replay ?? 'não gravado'}`,
    '==========================',
  ].join('\n');
}
