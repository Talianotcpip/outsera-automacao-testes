import type { Page } from '@playwright/test';

export class CarrinhoPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  titulo = () => this.page.getByRole('heading', { level: 1, name: 'Carrinho' });
  mensagemVazio = () => this.page.getByText('Seu carrinho está vazio.');
  linhaDoProduto = (nomeProduto: string) => this.page.getByRole('row').filter({ hasText: nomeProduto });
  celulas = (nomeProduto: string) => this.linhaDoProduto(nomeProduto).getByRole('cell');
  total = () => this.page.getByTestId('total-carrinho');

  async irParaCheckout(): Promise<void> {
    await this.page.getByRole('link', { name: 'Finalizar compra' }).click();
  }
}
