import type { Page } from '@playwright/test';

export class ConfirmacaoPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  titulo = () => this.page.getByRole('heading', { level: 1, name: 'Compra confirmada!', exact: true });
  numeroPedido = () => this.page.getByTestId('numero-pedido');
  statusPagamento = () => this.page.getByTestId('status-pagamento');
  totalPedido = () => this.page.getByTestId('total-pedido');
}
