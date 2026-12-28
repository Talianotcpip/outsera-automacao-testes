import { expect, test } from '@playwright/test';
import { CHECKOUT_VALIDO } from '../../support/config.ts';
import { autenticado, criarProduto, esperarJson, excluirSeExistir, novoProduto, obterToken, type Produto } from './helpers.ts';

// Mesmo endereço e cartão fictícios dos cenários E2E (support/config.ts).
const ENDERECO_VALIDO = {
  nome: CHECKOUT_VALIDO['Nome completo'],
  cep: CHECKOUT_VALIDO.CEP,
  rua: CHECKOUT_VALIDO.Rua,
  numero: CHECKOUT_VALIDO['Número'],
  cidade: CHECKOUT_VALIDO.Cidade,
  uf: CHECKOUT_VALIDO.UF,
};
const PAGAMENTO_VALIDO = {
  nomeCartao: CHECKOUT_VALIDO['Nome no cartão'],
  numeroCartao: CHECKOUT_VALIDO['Número do cartão'],
  validade: CHECKOUT_VALIDO['Validade (MM/AA)'],
  cvv: CHECKOUT_VALIDO.CVV,
};

test.describe('POST /api/pedidos', () => {
  let token: string;
  let caneta: Produto;
  let caderno: Produto;

  // Cada teste cria os próprios produtos, com preços conhecidos, e os remove no fim.
  test.beforeEach(async ({ request }) => {
    token = await obterToken(request);
    caneta = await criarProduto(request, token, novoProduto({ preco: 49.9 }));
    caderno = await criarProduto(request, token, novoProduto({ preco: 120 }));
  });

  test.afterEach(async ({ request }) => {
    await excluirSeExistir(request, token, caneta.id);
    await excluirSeExistir(request, token, caderno.id);
  });

  test('compra válida com 2 produtos responde 201 com o total calculado no servidor', async ({ request }) => {
    const resposta = await request.post('/api/pedidos', {
      data: {
        itens: [
          { produtoId: caneta.id, quantidade: 2 },
          { produtoId: caderno.id, quantidade: 1 },
        ],
        endereco: ENDERECO_VALIDO,
        pagamento: PAGAMENTO_VALIDO,
      },
      headers: autenticado(token),
    });

    expect(resposta.status()).toBe(201);
    esperarJson(resposta);
    // 2 x 49,90 + 1 x 120,00 = 219,80
    expect(await resposta.json()).toEqual({
      numero: expect.stringMatching(/^PED-\d{6}$/),
      status: 'APROVADO',
      total: 219.8,
      itens: [
        { produtoId: caneta.id, nome: caneta.nome, quantidade: 2, precoUnitario: 49.9 },
        { produtoId: caderno.id, nome: caderno.nome, quantidade: 1, precoUnitario: 120 },
      ],
    });
  });

  test('cartão inválido responde 400 com o motivo', async ({ request }) => {
    const resposta = await request.post('/api/pedidos', {
      data: {
        itens: [{ produtoId: caneta.id, quantidade: 1 }],
        endereco: ENDERECO_VALIDO,
        pagamento: { ...PAGAMENTO_VALIDO, numeroCartao: '4111 1111 1111 1112' },
      },
      headers: autenticado(token),
    });

    expect(resposta.status()).toBe(400);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({
      erro: 'Não foi possível concluir a compra.',
      detalhes: ['Número do cartão inválido.'],
    });
  });

  test('carrinho vazio responde 400 com o motivo', async ({ request }) => {
    const resposta = await request.post('/api/pedidos', {
      data: { itens: [], endereco: ENDERECO_VALIDO, pagamento: PAGAMENTO_VALIDO },
      headers: autenticado(token),
    });

    expect(resposta.status()).toBe(400);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({
      erro: 'Não foi possível concluir a compra.',
      detalhes: ['O carrinho está vazio.'],
    });
  });

  test('sem token responde 401', async ({ request }) => {
    const resposta = await request.post('/api/pedidos', {
      data: {
        itens: [{ produtoId: caneta.id, quantidade: 1 }],
        endereco: ENDERECO_VALIDO,
        pagamento: PAGAMENTO_VALIDO,
      },
    });

    expect(resposta.status()).toBe(401);
    expect(resposta.headers()['www-authenticate']).toBe('Bearer');
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Token de autenticação ausente ou inválido.' });
  });
});
