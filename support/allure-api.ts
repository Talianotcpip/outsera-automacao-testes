// Anota o que o Allure não guarda dos testes de API, para scripts/explicar-falhas.ts usar no resumo:
// a rota verificada em cada teste que falhou e o erro de ambiente que impediu os testes de rodar.
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Reporter, TestCase, TestError, TestResult, TestStep } from '@playwright/test/reporter';

const PASTA = 'reports/allure-results';

export default class AllureApi implements Reporter {
  private rotas: Record<string, string> = {};
  private errosDeAmbiente: TestError[] = [];

  onTestEnd(teste: TestCase, resultado: TestResult): void {
    const rota = rotaVerificada(resultado.steps.flatMap(abrirPassos));
    // Mesmo formato do fullName do Allure: arquivo › grupo › teste.
    if (rota) this.rotas[teste.titlePath().filter(Boolean).join(' › ')] = rota;
  }

  // Erro fora dos testes, como a loja que não abriu.
  onError(erro: TestError): void {
    this.errosDeAmbiente.push(erro);
  }

  onEnd(): void {
    mkdirSync(PASTA, { recursive: true });
    if (Object.keys(this.rotas).length > 0) writeFileSync(`${PASTA}/rotas-api.json`, JSON.stringify(this.rotas));
    if (this.errosDeAmbiente.length === 0) return;
    // Mesmo formato que o Allure usa no E2E.
    const errors = this.errosDeAmbiente.map((e) => ({ message: e.message, trace: e.stack, status: 'broken' }));
    writeFileSync(`${PASTA}/api-globals.json`, JSON.stringify({ attachments: [], errors }));
  }
}

function abrirPassos(passo: TestStep): TestStep[] {
  return [passo, ...passo.steps.flatMap(abrirPassos)];
}

// São as chamadas feitas logo antes da verificação que falhou. Se houver mais de uma, mostra todas.
function rotaVerificada(passos: TestStep[]): string | undefined {
  let chamadas: string[] = [];
  let jaVerificou = false;
  for (const passo of passos) {
    const { method, url } = passo.params ?? {};
    if (passo.category === 'pw:api' && method && url) {
      if (jaVerificou) chamadas = [];
      jaVerificou = false;
      const chamada = `${method} ${new URL(url, 'http://loja').pathname}`; // sem a query
      if (passo.error) return chamada;
      chamadas.push(chamada);
    } else if (passo.category === 'expect') {
      if (passo.error) return chamadas.join(', depois ') || undefined;
      jaVerificou = true;
    }
  }
  return undefined;
}
