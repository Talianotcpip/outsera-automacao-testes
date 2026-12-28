import type { Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  campoUsuario = () => this.page.getByLabel('Usuário');
  campoSenha = () => this.page.getByLabel('Senha');
  mensagemErro = () => this.page.getByRole('alert');

  async abrir(): Promise<void> {
    await this.page.goto('/login');
  }

  async entrar(usuario: string, senha: string): Promise<void> {
    await this.campoUsuario().fill(usuario);
    await this.campoSenha().fill(senha);
    await this.page.getByRole('button', { name: 'Entrar' }).click();
  }
}
