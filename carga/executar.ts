// Sobe a loja, roda o k6 e mede o servidor durante a carga: npm run test:carga
// O k6 roda em outro processo. Por isso, a CPU e a memória medidas aqui são só da loja.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { BASE_URL } from '../support/config.ts';
import { ligarLoja } from '../support/loja.ts';

const PASTA = 'reports/carga';
const INTERVALO_MS = 5_000;
const K6 = process.env.K6_BIN ?? 'k6';
const USUARIOS = process.env.VUS || '500';
const DURACAO = process.env.DURACAO || '5m';

type Amostra = { segundo: number; cpuLoja: number; cpuMaquina: number; memoriaMb: number; atrasoP99Ms: number };
type Metrica = { values: Record<string, number>; thresholds?: Record<string, { ok: boolean }> };
type ResumoK6 = { metrics: Record<string, Metrica> };

if (spawnSync(K6, ['version'], { stdio: 'ignore' }).error) {
  console.error('O k6 não foi encontrado. Instale (https://grafana.com/docs/k6/latest/set-up/install-k6/) ou informe o caminho em K6_BIN.');
  process.exit(1);
}

rmSync(PASTA, { recursive: true, force: true });
mkdirSync(PASTA, { recursive: true });

const desligarLoja = await ligarLoja();
const amostras: Amostra[] = [];
const medidor = medirServidor(amostras);
let codigo = await rodarK6();
clearInterval(medidor);
await desligarLoja();

writeFileSync(`${PASTA}/servidor.json`, JSON.stringify(amostras, null, 2));
if (existsSync(`${PASTA}/k6.json`)) {
  const k6 = JSON.parse(readFileSync(`${PASTA}/k6.json`, 'utf8')) as ResumoK6;
  const semAmostra = limitesSemAmostra(k6);
  if (semAmostra.length > 0) {
    // O k6 aprova um limite que não recebeu nenhum dado (ex.: nome da rota escrito errado).
    console.error(`Limites sem nenhuma amostra: ${semAmostra.join(', ')}`);
    codigo ||= 1;
  }
  const resumo = montarResumo(k6);
  writeFileSync(`${PASTA}/resumo.md`, resumo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo);
  console.log(`\n${resumo}`);
}
// O k6 termina com erro quando um limite (threshold) é ultrapassado. A execução é reprovada junto.
process.exit(codigo);

function rodarK6(): Promise<number> {
  const env = {
    ...process.env,
    BASE_URL,
    VUS: USUARIOS,
    DURACAO,
    K6_NO_USAGE_REPORT: 'true',
    K6_WEB_DASHBOARD: 'true',
    K6_WEB_DASHBOARD_PORT: '-1', // só gera o arquivo, sem abrir uma porta
    K6_WEB_DASHBOARD_PERIOD: DURACAO.includes('m') ? '10s' : '1s',
    K6_WEB_DASHBOARD_EXPORT: `${PASTA}/relatorio.html`,
  };
  return new Promise((resolve, reject) => {
    spawn(K6, ['run', '--quiet', 'carga/carga.js'], { env, stdio: 'inherit' })
      .on('error', reject)
      .on('exit', (saida) => resolve(saida ?? 1));
  });
}

function medirServidor(destino: Amostra[]): NodeJS.Timeout {
  const atraso = monitorEventLoopDelay({ resolution: 10 });
  atraso.enable();
  const inicio = Date.now();
  let instante = inicio;
  let cpu = process.cpuUsage();
  let maquina = tempoDaMaquina();
  return setInterval(() => {
    const agora = Date.now();
    const uso = process.cpuUsage(cpu);
    const atual = tempoDaMaquina();
    destino.push({
      segundo: Math.round((agora - inicio) / 1000),
      cpuLoja: arredondar(((uso.user + uso.system) / 1000 / (agora - instante)) * 100), // 100% = 1 núcleo inteiro
      cpuMaquina: arredondar((1 - (atual.livre - maquina.livre) / (atual.total - maquina.total)) * 100), // todos os núcleos
      memoriaMb: arredondar(process.memoryUsage().rss / 1024 / 1024),
      atrasoP99Ms: arredondar(atraso.percentile(99) / 1e6),
    });
    atraso.reset();
    instante = agora;
    cpu = process.cpuUsage();
    maquina = atual;
  }, INTERVALO_MS);
}

function tempoDaMaquina(): { livre: number; total: number } {
  const tempos = cpus().map((c) => c.times);
  const livre = tempos.reduce((soma, t) => soma + t.idle, 0);
  return { livre, total: tempos.reduce((soma, t) => soma + t.user + t.nice + t.sys + t.irq + t.idle, 0) };
}

function arredondar(valor: number): number {
  return Math.round(valor * 10) / 10;
}

function amostrasDe({ values: v }: Metrica): number {
  return v.count ?? (v.passes ?? 0) + (v.fails ?? 0);
}

function limitesSemAmostra({ metrics }: ResumoK6): string[] {
  return Object.entries(metrics).flatMap(([nome, m]) => (m.thresholds && amostrasDe(m) === 0 ? [nome] : []));
}

function montarResumo({ metrics }: ResumoK6): string {
  const n = (valor = 0, casas = 1) => valor.toLocaleString('pt-BR', { maximumFractionDigits: casas });
  const nomeDaRota = (metrica: string) => /\{name:(.+)\}/.exec(metrica)?.[1];
  const limites = Object.entries(metrics).flatMap(([metrica, m]) =>
    Object.entries(m.thresholds ?? {}).map(([regra, { ok }]) => {
      const valor = m.values[/^[^<>=]+/.exec(regra)?.[0].trim() ?? ''];
      const obtido = regra.startsWith('rate') ? `${n(valor * 100, 2)}%` : `${n(valor)} ms`;
      return `| \`${metrica}\` | \`${regra}\` | ${obtido} | ${n(amostrasDe(m), 0)} | ${ok && amostrasDe(m) > 0 ? '✅' : '❌'} |`;
    }),
  );
  const rotas = Object.entries(metrics).flatMap(([metrica, { values: v }]) => {
    const rota = nomeDaRota(metrica);
    return rota ? [`| ${rota} | ${n(v.med)} | ${n(v['p(95)'])} | ${n(v['p(99)'])} | ${n(v.max)} |`] : [];
  });
  const media = (campo: keyof Amostra) => amostras.reduce((soma, a) => soma + a[campo], 0) / (amostras.length || 1);
  const pico = (campo: keyof Amostra) => Math.max(0, ...amostras.map((a) => a[campo]));

  return [
    USUARIOS === '1'
      ? `## Fumaça: 1 usuário por ${DURACAO} (só confere se o teste funciona)`
      : `## Teste de carga: ${USUARIOS} usuário(s) por ${DURACAO}`,
    '',
    `Pico de ${n(metrics.vus?.values.max, 0)} usuário(s) ativo(s), ${n(metrics.http_reqs?.values.count, 0)} requisições (${n(metrics.http_reqs?.values.rate)} por segundo).`,
    '',
    '| Medida | Meta | Obtido | Amostras | Passou? |',
    '|---|---|---|---|---|',
    ...limites,
    '',
    '| Ação | Mediana (ms) | p95 (ms) | p99 (ms) | Máximo (ms) |',
    '|---|---|---|---|---|',
    ...rotas,
    '',
    '| Computador | Média | Pico |',
    '|---|---|---|',
    `| Processador usado pela loja (100% = 1 núcleo) | ${n(media('cpuLoja'))}% | ${n(pico('cpuLoja'))}% |`,
    `| Processador da máquina inteira (loja, k6 e o resto) | ${n(media('cpuMaquina'))}% | ${n(pico('cpuMaquina'))}% |`,
    `| Memória da loja | ${n(media('memoriaMb'))} MB | ${n(pico('memoriaMb'))} MB |`,
    `| Atraso do event loop, p99 | ${n(media('atrasoP99Ms'))} ms | ${n(pico('atrasoP99Ms'))} ms |`,
    '',
  ].join('\n');
}
