import { setWorldConstructor, World } from '@cucumber/cucumber';
import type { BrowserContext, Page } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.ts';
import { ProdutosPage } from '../pages/ProdutosPage.ts';
import { CarrinhoPage } from '../pages/CarrinhoPage.ts';
import { CheckoutPage } from '../pages/CheckoutPage.ts';
import { ConfirmacaoPage } from '../pages/ConfirmacaoPage.ts';

// Cada cenário recebe um World novo, com contexto de navegador e páginas próprios.
export class LojaWorld extends World {
  context!: BrowserContext;
  page!: Page;
  login!: LoginPage;
  produtos!: ProdutosPage;
  carrinho!: CarrinhoPage;
  checkout!: CheckoutPage;
  confirmacao!: ConfirmacaoPage;

  criarPaginas(page: Page): void {
    this.page = page;
    this.login = new LoginPage(page);
    this.produtos = new ProdutosPage(page);
    this.carrinho = new CarrinhoPage(page);
    this.checkout = new CheckoutPage(page);
    this.confirmacao = new ConfirmacaoPage(page);
  }
}

setWorldConstructor(LojaWorld);
