import type { Page } from '@playwright/test';

export class ProdutosPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  titulo = () => this.page.getByRole('heading', { level: 1, name: 'Produtos' });
  saudacao = () => this.page.locator('#saudacao');
  linkCarrinho = () => this.page.getByRole('link', { name: /^Carrinho/ });

  async adicionarAoCarrinho(nomeProduto: string): Promise<void> {
    await this.page.getByRole('button', { name: `Adicionar ${nomeProduto} ao carrinho` }).click();
  }

  async abrirCarrinho(): Promise<void> {
    await this.linkCarrinho().click();
  }
}
