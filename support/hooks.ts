import { After, AfterAll, Before, BeforeAll, BeforeStep, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, type Browser } from '@playwright/test';
import { BASE_URL } from './config.ts';
import { anotarApis, montarFicha } from './ficha.ts';
import { ligarLoja } from './loja.ts';
import { gravarSempre, iniciarReplay, mostrarReplays, salvarReplay } from './replay.ts';
import type { LojaWorld } from './world.ts';

setDefaultTimeout(30_000);

let browser: Browser;
let desligarLoja: (() => Promise<void>) | undefined;

BeforeAll(async function () {
  desligarLoja = await ligarLoja();
  browser = await chromium.launch({ headless: process.env.HEADED !== '1' });
});

Before({ name: 'Abrir o navegador' }, async function (this: LojaWorld) {
  this.context = await browser.newContext({ baseURL: BASE_URL, locale: 'pt-BR' });
  anotarApis(this.context, this.apis);
  await iniciarReplay(this.context);
  this.criarPaginas(await this.context.newPage());
});

// A ficha considera só os campos usados no passo que falhou.
BeforeStep(function (this: LojaWorld) {
  this.campos.length = 0;
});

// Print da tela final de todo cenário, com o nome do cenário: serve de evidência
// nas validações finais, nas rejeições esperadas e nas falhas. Na falha, anexa também a ficha.
After({ name: 'Print e ficha da falha' }, async function (this: LojaWorld, { result, pickle }) {
  const falhou = result?.status === Status.FAILED;
  const url = this.page?.url(); // antes do print, para ser a tela do momento da falha
  try {
    if (this.page) {
      const prefixo = falhou ? 'FALHA - ' : '';
      const imagem = await this.page.screenshot({ fullPage: true });
      await this.attach(imagem, { mediaType: 'image/png', fileName: `${prefixo}${pickle.name}.png` });
    }
    const replay = this.context && (falhou || gravarSempre) ? await salvarReplay(this.context, pickle.name) : undefined;
    if (falhou) {
      const erro = result?.message ?? '';
      const ficha = montarFicha({ cenario: pickle.name, url, erro, campos: this.campos, apis: this.apis, replay });
      console.log(`\n${ficha}`);
      await this.attach(ficha, { mediaType: 'text/plain', fileName: `FICHA - ${pickle.name}.txt` });
    }
  } finally {
    await this.context?.close();
  }
});

AfterAll(async function () {
  await browser?.close();
  await desligarLoja?.();
  if (gravarSempre) mostrarReplays();
});
