import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CHECKOUT_VALIDO, USUARIO_VALIDO } from '../support/config.ts';
import type { LojaWorld } from '../support/world.ts';

Given('que estou autenticado na loja', async function (this: LojaWorld) {
  await this.login.abrir();
  await this.login.entrar(USUARIO_VALIDO.usuario, USUARIO_VALIDO.senha);
  await expect(this.produtos.titulo()).toBeVisible();
});

When('adiciono o produto {string} ao carrinho {int} vez(es)', async function (this: LojaWorld, produto: string, vezes: number) {
  // O carrinho pode já ter itens de um passo anterior: o contador parte do valor atual.
  const textoInicial = (await this.produtos.linkCarrinho().textContent()) ?? '';
  const inicial = Number(/\((\d+)\)/.exec(textoInicial)?.[1] ?? 0);
  for (let i = 1; i <= vezes; i++) {
    await this.produtos.adicionarAoCarrinho(produto);
    // Espera o contador atualizar antes do próximo clique (sem espera fixa).
    await expect(this.produtos.linkCarrinho()).toHaveText(`Carrinho (${inicial + i})`);
  }
});

When('abro o carrinho', async function (this: LojaWorld) {
  await this.produtos.abrirCarrinho();
  await expect(this.carrinho.titulo()).toBeVisible();
});

When('sigo do carrinho para o checkout', async function (this: LojaWorld) {
  await this.carrinho.irParaCheckout();
  await expect(this.checkout.titulo()).toBeVisible();
});

Then(
  'o carrinho deve conter o produto {string} com quantidade {int}, preço unitário {string} e subtotal {string}',
  async function (this: LojaWorld, produto: string, quantidade: number, precoUnitario: string, subtotal: string) {
    await expect(this.carrinho.celulas(produto)).toHaveText([produto, String(quantidade), precoUnitario, subtotal]);
  },
);

Then('o produto {string} deve aparecer na lista com o preço {string}', async function (this: LojaWorld, produto: string, preco: string) {
  await expect(this.produtos.nomeNaLista(produto)).toHaveText(produto);
  await expect(this.produtos.precoNaLista(produto)).toHaveText(preco);
});

Then('o total do carrinho deve ser {string}', async function (this: LojaWorld, total: string) {
  await expect(this.carrinho.total()).toBeVisible();
  await expect(this.carrinho.total()).toHaveText(`Total: ${total}`);
});

Given('que tenho o produto {string} no carrinho e estou no checkout', async function (this: LojaWorld, produto: string) {
  await this.produtos.adicionarAoCarrinho(produto);
  await expect(this.produtos.linkCarrinho()).toHaveText('Carrinho (1)');
  await this.produtos.abrirCarrinho();
  await expect(this.carrinho.linhaDoProduto(produto)).toBeVisible();
  await this.carrinho.irParaCheckout();
  await expect(this.checkout.titulo()).toBeVisible();
});

When('preencho o checkout com dados válidos', async function (this: LojaWorld) {
  await this.checkout.preencherCampos(CHECKOUT_VALIDO);
});

// A tabela traz só os campos que mudam em relação aos dados válidos (célula vazia = campo em branco).
When('preencho o checkout com dados válidos, exceto:', async function (this: LojaWorld, tabela: DataTable) {
  await this.checkout.preencherCampos({ ...CHECKOUT_VALIDO, ...tabela.rowsHash() });
});

When('confirmo o pagamento', async function (this: LojaWorld) {
  const envio = this.page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/pedidos'));
  await this.checkout.confirmarPagamento();
  this.pedidoEnviado = (await envio).postDataJSON();
});

Then(
  'devo ver a confirmação da compra com status {string} e total {string}',
  async function (this: LojaWorld, status: string, total: string) {
    await expect(this.page).toHaveURL(/\/confirmacao$/);
    await expect(this.confirmacao.titulo()).toBeVisible();
    await expect(this.confirmacao.numeroPedido()).toBeVisible();
    await expect(this.confirmacao.numeroPedido()).toHaveText(/^PED-\d{6}$/);
    await expect(this.confirmacao.statusPagamento()).toBeVisible();
    await expect(this.confirmacao.statusPagamento()).toHaveText(status);
    await expect(this.confirmacao.totalPedido()).toBeVisible();
    await expect(this.confirmacao.totalPedido()).toHaveText(total);
  },
);

Then('o pedido enviado deve ter o endereço e o cartão preenchidos', function (this: LojaWorld) {
  expect(this.pedidoEnviado).toMatchObject({
    endereco: { nome: 'Ana Teste', cep: '01001-000', rua: 'Praça da Sé', numero: '100', cidade: 'São Paulo', uf: 'SP' },
    pagamento: { nomeCartao: 'ANA TESTE', numeroCartao: '4111 1111 1111 1111', validade: '12/35', cvv: '123' },
  });
});

Then('o carrinho deve ficar vazio', async function (this: LojaWorld) {
  await expect(this.produtos.linkCarrinho()).toHaveText('Carrinho (0)');
});

Then('devo ver o erro de checkout {string}', async function (this: LojaWorld, mensagem: string) {
  await expect(this.checkout.mensagemErro()).toContainText('Não foi possível concluir a compra.');
  await expect(this.checkout.mensagemErro().getByRole('listitem').filter({ hasText: mensagem })).toBeVisible();
});

Then('a lista de erros deve ter {int} item/itens', async function (this: LojaWorld, quantidade: number) {
  await expect(this.checkout.mensagemErro().getByRole('listitem')).toHaveCount(quantidade);
});

Then('a compra não deve ser concluída', async function (this: LojaWorld) {
  await expect(this.page).toHaveURL(/\/checkout$/);
  await expect(this.confirmacao.titulo()).toHaveCount(0);
  // Abre o carrinho de novo: o contador do checkout não se atualiza sozinho.
  await this.produtos.abrirCarrinho();
  await expect(this.carrinho.titulo()).toBeVisible();
  await expect(this.produtos.linkCarrinho()).toHaveText('Carrinho (1)');
});
