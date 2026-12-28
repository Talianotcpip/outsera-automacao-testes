// Gera um resumo em Markdown dos resultados de API e E2E, a partir dos relatórios JSON.
// No GitHub Actions, grava em $GITHUB_STEP_SUMMARY (aparece na página da execução).
// Localmente, só imprime no terminal: npm run report:resumo
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const API_JSON = 'reports/api.json';
const E2E_JSON = 'reports/cucumber/relatorio.json';

type Linha = { suite: string; total: number; passaram: number; falharam: number; duracaoMs: number; falhas: string[] };

type SpecPw = { title: string; ok: boolean; tests: { status: string }[] };
type SuitePw = { title: string; specs?: SpecPw[]; suites?: SuitePw[] };
type RelatorioPw = { stats: { duration: number }; suites: SuitePw[] };

type PassoCucumber = { result: { status: string; duration?: number } };
type CenarioCucumber = { name: string; type: string; steps: PassoCucumber[] };
type FeatureCucumber = { name: string; elements?: CenarioCucumber[] };

function lerJson<T>(caminho: string): T | undefined {
  return existsSync(caminho) ? (JSON.parse(readFileSync(caminho, 'utf8')) as T) : undefined;
}

function resumoApi(relatorio: RelatorioPw): Linha {
  const linha: Linha = { suite: 'API (Playwright)', total: 0, passaram: 0, falharam: 0, duracaoMs: relatorio.stats.duration, falhas: [] };
  const percorrer = (suite: SuitePw, caminho: string[]) => {
    for (const spec of suite.specs ?? []) {
      linha.total++;
      if (spec.ok) linha.passaram++;
      else {
        linha.falharam++;
        linha.falhas.push([...caminho, spec.title].join(' › '));
      }
    }
    for (const filha of suite.suites ?? []) percorrer(filha, [...caminho, filha.title]);
  };
  for (const arquivo of relatorio.suites) percorrer(arquivo, [arquivo.title]);
  return linha;
}

function resumoE2e(features: FeatureCucumber[]): Linha {
  const linha: Linha = { suite: 'E2E (Cucumber)', total: 0, passaram: 0, falharam: 0, duracaoMs: 0, falhas: [] };
  for (const feature of features) {
    for (const cenario of (feature.elements ?? []).filter((e) => e.type === 'scenario')) {
      linha.total++;
      // A duração do Cucumber vem em nanossegundos.
      linha.duracaoMs += cenario.steps.reduce((soma, p) => soma + (p.result.duration ?? 0), 0) / 1e6;
      if (cenario.steps.every((p) => p.result.status === 'passed')) linha.passaram++;
      else {
        linha.falharam++;
        linha.falhas.push(`${feature.name} › ${cenario.name}`);
      }
    }
  }
  return linha;
}

const linhas: Linha[] = [];
const ausentes: string[] = [];

const api = lerJson<RelatorioPw>(API_JSON);
if (api) linhas.push(resumoApi(api));
else ausentes.push(`API: \`${API_JSON}\` não encontrado (os testes de API não chegaram a rodar?).`);

const e2e = lerJson<FeatureCucumber[]>(E2E_JSON);
if (e2e) linhas.push(resumoE2e(e2e));
else ausentes.push(`E2E: \`${E2E_JSON}\` não encontrado (os testes E2E não chegaram a rodar?).`);

const segundos = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
const situacao = (l: Linha) => (l.falharam === 0 ? '✅' : '❌');

const md: string[] = [
  '## Resultado dos testes',
  '',
  '| | Suíte | Total | Passaram | Falharam | Duração |',
  '|---|---|---|---|---|---|',
  ...linhas.map((l) => `| ${situacao(l)} | ${l.suite} | ${l.total} | ${l.passaram} | ${l.falharam} | ${segundos(l.duracaoMs)} |`),
  '',
];

const falhas = linhas.flatMap((l) => l.falhas.map((f) => `- **${l.suite}:** ${f}`));
if (falhas.length > 0) md.push('### Falhas', '', ...falhas, '');
if (ausentes.length > 0) md.push('### Relatórios ausentes', '', ...ausentes.map((a) => `- ${a}`), '');
md.push('Relatórios completos (HTML com prints): artifact **relatorios-de-teste**, no fim desta página.', '');

const texto = md.join('\n');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
console.log(texto);
