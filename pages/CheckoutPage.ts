import type { Page } from '@playwright/test';

export class CheckoutPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  titulo = () => this.page.getByRole('heading', { level: 1, name: 'Checkout', exact: true });
  mensagemErro = () => this.page.getByRole('alert');

  // Recebe pares "rótulo do campo" -> "valor", como na tabela do .feature.
  async preencherCampos(campos: Record<string, string>): Promise<void> {
    for (const [rotulo, valor] of Object.entries(campos)) {
      await this.page.getByLabel(rotulo, { exact: true }).fill(valor);
    }
  }

  async confirmarPagamento(): Promise<void> {
    await this.page.getByRole('button', { name: 'Confirmar pagamento' }).click();
  }
}
