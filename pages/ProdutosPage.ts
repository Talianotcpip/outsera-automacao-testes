import type { Page } from '@playwright/test';

export class ProdutosPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  titulo = () => this.page.getByRole('heading', { level: 1, name: 'Produtos', exact: true });
  saudacao = () => this.page.locator('#saudacao');
  linkCarrinho = () => this.page.getByRole('link', { name: /^Carrinho/ });

  cartao = (nomeProduto: string) => this.page.getByRole('article', { name: nomeProduto, exact: true });
  nomeNaLista = (nomeProduto: string) => this.cartao(nomeProduto).getByRole('heading');
  precoNaLista = (nomeProduto: string) => this.cartao(nomeProduto).getByRole('paragraph');

  async adicionarAoCarrinho(nomeProduto: string): Promise<void> {
    await this.page.getByRole('button', { name: `Adicionar ${nomeProduto} ao carrinho` }).click();
  }

  async abrirCarrinho(): Promise<void> {
    await this.linkCarrinho().click();
  }
}
