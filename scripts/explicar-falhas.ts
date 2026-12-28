// Deixa as falhas do Allure fáceis de entender: troca o erro técnico por um resumo em português
// e guarda o erro original no anexo "Detalhe técnico". Só mexe em reports/allure-results.
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';
import { lerErro, NAO_IDENTIFICADO, ocultarSegredos } from '../support/ficha.ts';

const PASTA = 'reports/allure-results';
const DETALHE = 'Detalhe técnico';

type Anexo = { name: string; source: string; type: string };
type Passo = {
  name: string;
  status?: string;
  statusDetails?: { message?: string; trace?: string };
  steps?: Passo[];
  attachments?: Anexo[];
};
type Resultado = Passo & { uuid: string; fullName: string; labels: { name: string; value: string }[] };
type Linha = [titulo: string, valor: string | undefined];
type Container = { children: string[]; afters?: Passo[] };

const SITUACAO: Record<string, string> = {
  '200': 'sucesso',
  '201': 'aceito e criado',
  '204': 'sucesso, sem conteúdo',
  '400': 'recusado: dados inválidos',
  '401': 'recusado: sem autenticação válida',
  '404': 'não encontrado',
  '405': 'método não permitido',
  '500': 'erro interno do servidor',
};
const VISIBILIDADE: Record<string, string> = { visible: 'visível na tela', hidden: 'oculto na tela' };

const lerJson = <T>(arquivo: string) => JSON.parse(readFileSync(`${PASTA}/${arquivo}`, 'utf8')) as T;
const falhou = (passo: Passo) => passo.status === 'failed' || passo.status === 'broken';
const todosOsPassos = (passo: Passo): Passo[] => [passo, ...(passo.steps ?? []).flatMap(todosOsPassos)];

const arquivos = existsSync(PASTA) ? readdirSync(PASTA) : [];
const rotas = arquivos.includes('rotas-api.json') ? lerJson<Record<string, string>>('rotas-api.json') : {};
const fichas = lerFichas();
let ajustados = 0;

for (const arquivo of arquivos.filter((a) => a.endsWith('-result.json'))) {
  try {
    const resultado = lerJson<Resultado>(arquivo);
    const jaAjustado = resultado.attachments?.some((a) => a.name === DETALHE);
    if (!falhou(resultado) || jaAjustado) continue;
    explicar(resultado);
    writeFileSync(`${PASTA}/${arquivo}`, JSON.stringify(resultado));
    ajustados++;
  } catch (erro) {
    // Um arquivo com problema não pode impedir o relatório: ele fica com o erro original.
    console.warn(`Falha não explicada em ${arquivo}: ${String(erro)}`);
  }
}
for (const arquivo of arquivos.filter((a) => a.endsWith('-globals.json'))) mostrarErroDeAmbiente(arquivo);
console.log(`Falhas explicadas em português: ${ajustados}`);

function explicar(resultado: Resultado): void {
  const { message = '', trace = '' } = resultado.statusDetails ?? {};
  const e2e = resultado.labels.some((l) => l.name === 'framework' && l.value === 'cucumberjs');

  // No E2E o Allure marca tudo como Broken. Verificação que não bateu é Failed; erro de ambiente continua Broken.
  const verificacao = /^(Error: )?expect\(/.test(message) && !/has been closed|net::ERR_|ECONNREFUSED/.test(message);
  if (e2e && verificacao) for (const passo of todosOsPassos(resultado)) if (passo.status === 'broken') passo.status = 'failed';

  for (const passo of todosOsPassos(resultado)) {
    const detalhes = passo.statusDetails;
    if (detalhes?.message) detalhes.message = ocultarSegredos(detalhes.message);
    if (detalhes?.trace) detalhes.trace = ocultarSegredos(detalhes.trace);
    for (const anexo of (passo.attachments ?? []).filter((a) => a.type.startsWith('text/'))) {
      const caminho = `${PASTA}/${anexo.source}`;
      writeFileSync(caminho, ocultarSegredos(readFileSync(caminho, 'utf8')));
    }
  }

  resultado.attachments = [anexarDetalhe(message, trace), ...(resultado.attachments ?? [])];
  resultado.statusDetails = { message: escrever(e2e ? resumoE2e(resultado, message) : resumoApi(resultado, message, trace)) };
}

// Se o navegador ou a loja não abre, nenhum teste roda e o relatório pareceria todo verde.
// Por isso o erro geral vira um item Broken na lista.
function mostrarErroDeAmbiente(arquivo: string): void {
  const { errors = [] } = lerJson<{ errors?: { message?: string; trace?: string }[] }>(arquivo);
  errors.forEach(({ message = '', trace = '' }, i) => {
    const uuid = arquivo.replace('-globals.json', `-${i}`);
    if (arquivos.includes(`${uuid}-result.json`)) return;
    const oQue = /browserType\.launch/.test(message) ? 'navegador' : /a loja|fetch failed|ECONNREFUSED/i.test(message) ? 'loja' : undefined;
    const resultado = {
      uuid,
      name: `Erro de ambiente (${arquivo.startsWith('api-') ? 'API' : 'E2E'})`,
      fullName: `Erro de ambiente ${uuid}`,
      status: 'broken',
      stage: 'finished',
      start: Date.now(),
      stop: Date.now(),
      labels: [{ name: 'suite', value: 'Ambiente' }],
      steps: [],
      attachments: [anexarDetalhe(message, trace)],
      statusDetails: {
        message: escrever([
          ['O QUE FALHOU', oQue ? `${oQue} não abriu, e os testes não rodaram` : 'preparação ou encerramento dos testes'],
          ['ONDE', 'fora dos testes, no ambiente'],
          ['ESPERADO', oQue && `${oQue} no ar`],
          ['RECEBIDO', oQue && `${oQue} não abriu`],
        ]),
      },
    };
    writeFileSync(`${PASTA}/${uuid}-result.json`, JSON.stringify(resultado));
    ajustados++;
  });
}

function anexarDetalhe(message: string, trace: string): Anexo {
  const source = `${randomUUID()}-attachment.txt`;
  const original = trace.includes(message) ? trace : `${message}\n\n${trace}`;
  writeFileSync(`${PASTA}/${source}`, ocultarSegredos(stripVTControlCharacters(original)));
  return { name: DETALHE, source, type: 'text/plain' };
}

function escrever(linhas: Linha[]): string {
  return linhas.map(([titulo, valor]) => `${titulo}: ${ocultarSegredos(valor || NAO_IDENTIFICADO)}`).join('\n');
}

function resumoE2e(resultado: Resultado, erro: string): Linha[] {
  const ficha = fichas.get(resultado.uuid);
  const campo = (nome: string) => new RegExp(`^${nome}: +(.+)$`, 'm').exec(ficha ?? '')?.[1];
  const valor = (texto?: string) => (texto && VISIBILIDADE[texto]) ?? texto;
  const apis = [...(ficha ?? '').matchAll(/^ +\d+\. (.+)$/gm)].map((a) => a[1]).join('; ');
  const lido = ficha ? { esperado: campo('Esperado'), recebido: campo('Recebido') } : lerErro(erro);
  return [
    ['O QUE FALHOU', resultado.steps?.find(falhou)?.name ?? resultado.name],
    ['ONDE', campo('Tela')?.replace(/^http/, 'tela http')],
    ['ESPERADO', valor(lido.esperado)],
    ['RECEBIDO', valor(lido.recebido)],
    ['APIs', apis || campo('APIs')],
  ];
}

function resumoApi(resultado: Resultado, erro: string, trace: string): Linha[] {
  const { esperado, recebido } = lerErro(erro);
  // Só explica o número quando a linha que falhou confere o status da resposta.
  const confereStatus = /^>.*expect\(\w+\.status\(\)\)/m.test(trace);
  const valor = (texto?: string) =>
    confereStatus && texto && SITUACAO[texto] ? `status ${texto} (${SITUACAO[texto]})` : texto;
  return [
    ['O QUE FALHOU', resultado.name],
    ['ONDE', rotas[resultado.fullName]],
    ['ESPERADO', valor(esperado)],
    ['RECEBIDO', valor(recebido)],
  ];
}

// A ficha é anexada pelo hook do cenário, que o Allure guarda em um arquivo à parte.
function lerFichas(): Map<string, string> {
  const encontradas = new Map<string, string>();
  for (const arquivo of arquivos.filter((a) => a.endsWith('-container.json'))) {
    const { children, afters = [] } = lerJson<Container>(arquivo);
    const anexo = afters.flatMap(todosOsPassos).flatMap((p) => p.attachments ?? []).find((a) => a.name.startsWith('FICHA - '));
    if (!anexo) continue;
    for (const uuid of children) encontradas.set(uuid, readFileSync(`${PASTA}/${anexo.source}`, 'utf8'));
  }
  return encontradas;
}
