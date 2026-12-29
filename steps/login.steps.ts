import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { LojaWorld } from '../support/world.ts';

Given('que estou na página de login', async function (this: LojaWorld) {
  await this.login.abrir();
});

When('entro com o usuário {string} e a senha {string}', async function (this: LojaWorld, usuario: string, senha: string) {
  await this.login.entrar(usuario, senha);
});

Then('devo ver a página de produtos com a saudação {string}', async function (this: LojaWorld, saudacao: string) {
  await expect(this.page).toHaveURL(/\/produtos$/);
  await expect(this.produtos.titulo()).toBeVisible();
  await expect(this.produtos.saudacao()).toBeVisible();
  await expect(this.produtos.saudacao()).toHaveText(saudacao);
});

When('acesso o carrinho pelo menu', async function (this: LojaWorld) {
  await this.produtos.abrirCarrinho();
});

Then('devo estar na página {string} com o título {string}', async function (this: LojaWorld, caminho: string, titulo: string) {
  await expect(this.page).toHaveURL(new RegExp(`${caminho}$`));
  await expect(this.page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
});

Then('devo ver o aviso de carrinho vazio {string}', async function (this: LojaWorld, mensagem: string) {
  await expect(this.carrinho.mensagemVazio()).toBeVisible();
  await expect(this.carrinho.mensagemVazio()).toHaveText(mensagem);
});

Then('não devo ver a tabela de produtos nem o link para finalizar a compra', async function (this: LojaWorld) {
  await expect(this.carrinho.tabela()).toBeHidden();
  await expect(this.carrinho.linkFinalizar()).toBeHidden();
});

Then('devo ver a mensagem de erro {string}', async function (this: LojaWorld, mensagem: string) {
  await expect(this.login.mensagemErro()).toContainText(mensagem);
  // A frase precisa aparecer inteira, sem texto a mais junto.
  await expect(this.login.mensagemErro().getByText(mensagem, { exact: true })).toBeVisible();
});

Then('a lista de erros do login deve ter {int} item/itens', async function (this: LojaWorld, quantidade: number) {
  await expect(this.login.mensagemErro().getByRole('listitem')).toHaveCount(quantidade);
});

Then('o campo de senha deve esconder o que foi digitado', async function (this: LojaWorld) {
  await expect(this.login.campoSenha()).toHaveAttribute('type', 'password');
});

When('abro a página {string} sem entrar na loja', async function (this: LojaWorld, caminho: string) {
  await this.page.goto(caminho);
});

Then('devo continuar na página de login', async function (this: LojaWorld) {
  await expect(this.page).toHaveURL(/\/login$/);
  await expect(this.login.campoUsuario()).toBeVisible();
});
