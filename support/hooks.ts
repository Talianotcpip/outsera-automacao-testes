import { After, AfterAll, Before, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, type Browser } from '@playwright/test';
import { BASE_URL } from './config.ts';
import { ligarLoja } from './loja.ts';
import type { LojaWorld } from './world.ts';

setDefaultTimeout(30_000);

let browser: Browser;
let desligarLoja: (() => Promise<void>) | undefined;

BeforeAll(async function () {
  desligarLoja = await ligarLoja();
  browser = await chromium.launch({ headless: process.env.HEADED !== '1' });
});

Before(async function (this: LojaWorld) {
  this.context = await browser.newContext({ baseURL: BASE_URL, locale: 'pt-BR' });
  this.criarPaginas(await this.context.newPage());
});

// Print da tela final de todo cenário, com o nome do cenário: serve de evidência
// nas validações finais, nas rejeições esperadas e nas falhas.
After(async function (this: LojaWorld, { result, pickle }) {
  try {
    if (this.page) {
      const prefixo = result?.status === Status.FAILED ? 'FALHA - ' : '';
      const imagem = await this.page.screenshot({ fullPage: true });
      await this.attach(imagem, { mediaType: 'image/png', fileName: `${prefixo}${pickle.name}.png` });
    }
  } finally {
    await this.context?.close();
  }
});

AfterAll(async function () {
  await browser?.close();
  await desligarLoja?.();
});
