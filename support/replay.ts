// Replay do cenário no Trace Viewer do Playwright, guardado quando o cenário falha ou com TRACE=1.
// Atenção: diferente da ficha, o trace guarda tudo o que passou pelo navegador, inclusive
// corpo das requisições, senha digitada e token. Use somente com dados fictícios.
import type { BrowserContext } from '@playwright/test';

const PASTA = 'reports/traces';
const comandos = new Map<string, string>(); // nome do arquivo -> comando para abrir

// O trim aceita o "set TRACE=1 && ..." do Prompt de Comando, que inclui o espaço no valor.
export const gravarSempre = process.env.TRACE?.trim() === '1';

// "Login válido e navegação" -> "login-valido-e-navegacao" (com -2, -3... se o nome se repetir na execução).
function nomeDoArquivo(cenario: string): string {
  const base = cenario
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  let nome = base;
  for (let i = 2; comandos.has(nome); i++) nome = `${base}-${i}`;
  return nome;
}

// Um problema no replay não pode mudar o resultado do teste: só avisa no terminal.
export async function iniciarReplay(context: BrowserContext): Promise<void> {
  await context.tracing.start({ screenshots: true, snapshots: true }).catch(avisar);
}

// Salva o replay e devolve o comando para abrir (undefined se não foi possível salvar).
export async function salvarReplay(context: BrowserContext, cenario: string): Promise<string | undefined> {
  const nome = nomeDoArquivo(cenario);
  const arquivo = `${PASTA}/${nome}.zip`;
  try {
    await context.tracing.stop({ path: arquivo });
  } catch (erro) {
    avisar(erro);
    return undefined;
  }
  const comando = `npx playwright show-trace ${arquivo}`;
  comandos.set(nome, comando);
  return comando;
}

export function mostrarReplays(): void {
  if (comandos.size > 0) console.log(['\n\nPara abrir os replays:', ...comandos.values()].join('\n  '));
}

function avisar(erro: unknown): void {
  console.warn(`\nReplay não gravado: ${erro instanceof Error ? erro.message : String(erro)}`);
}
