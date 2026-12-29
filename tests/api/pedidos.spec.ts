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

  // Um campo errado por vez, para saber exatamente qual regra falhou.
  for (const { caso, endereco = {}, pagamento = {}, detalhe } of [
    { caso: 'cartão vencido', pagamento: { validade: '01/20' }, detalhe: 'Validade do cartão inválida ou expirada.' },
    { caso: 'CVV vazio', pagamento: { cvv: '' }, detalhe: 'CVV inválido.' },
    { caso: 'nome do cartão vazio', pagamento: { nomeCartao: '' }, detalhe: 'Informe o nome impresso no cartão.' },
    { caso: 'nome do cliente vazio', endereco: { nome: '' }, detalhe: 'Informe o nome completo.' },
    { caso: 'CEP vazio', endereco: { cep: '' }, detalhe: 'Informe um CEP com 8 dígitos.' },
    { caso: 'rua vazia', endereco: { rua: '' }, detalhe: 'Informe a rua.' },
    { caso: 'número vazio', endereco: { numero: '' }, detalhe: 'Informe o número.' },
    { caso: 'cidade vazia', endereco: { cidade: '' }, detalhe: 'Informe a cidade.' },
    { caso: 'UF vazia', endereco: { uf: '' }, detalhe: 'Informe a UF com 2 letras.' },
  ]) {
    test(`${caso} responde 400 com o motivo`, async ({ request }) => {
      const resposta = await request.post('/api/pedidos', {
        data: {
          itens: [{ produtoId: caneta.id, quantidade: 1 }],
          endereco: { ...ENDERECO_VALIDO, ...endereco },
          pagamento: { ...PAGAMENTO_VALIDO, ...pagamento },
        },
        headers: autenticado(token),
      });

      expect(resposta.status()).toBe(400);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({ erro: 'Não foi possível concluir a compra.', detalhes: [detalhe] });
    });
  }

  for (const { caso, item } of [
    { caso: 'quantidade zero', item: { quantidade: 0 } },
    { caso: 'quantidade negativa', item: { quantidade: -1 } },
    { caso: 'quantidade decimal', item: { quantidade: 1.5 } },
    { caso: 'quantidade 11', item: { quantidade: 11 } },
    { caso: 'produto inexistente', item: { produtoId: 999_999 } },
  ]) {
    test(`${caso} responde 400 com o motivo`, async ({ request }) => {
      const resposta = await request.post('/api/pedidos', {
        data: {
          itens: [{ produtoId: caneta.id, quantidade: 1, ...item }],
          endereco: ENDERECO_VALIDO,
          pagamento: PAGAMENTO_VALIDO,
        },
        headers: autenticado(token),
      });

      expect(resposta.status()).toBe(400);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({ erro: 'Não foi possível concluir a compra.', detalhes: ['O carrinho contém itens inválidos.'] });
    });
  }

  test('aceita 10 unidades, cartão que vence neste mês, ignora preço do cliente e não repete o número', async ({ request }) => {
    const hoje = new Date();
    const validade = `${String(hoje.getMonth() + 1).padStart(2, '0')}/${String(hoje.getFullYear()).slice(-2)}`;
    const comprar = () =>
      request.post('/api/pedidos', {
        data: {
          itens: [{ produtoId: caneta.id, quantidade: 10, preco: 0.01 }],
          endereco: ENDERECO_VALIDO,
          pagamento: { ...PAGAMENTO_VALIDO, validade },
        },
        headers: autenticado(token),
      });

    const primeira = await comprar();
    expect(primeira.status()).toBe(201);
    const pedido1 = await primeira.json();
    expect(pedido1.total).toBe(499);

    const pedido2 = await (await comprar()).json();
    expect(pedido2.numero).not.toBe(pedido1.numero);
  });

  test('token inválido responde 401', async ({ request }) => {
    const resposta = await request.post('/api/pedidos', {
      data: { itens: [{ produtoId: caneta.id, quantidade: 1 }], endereco: ENDERECO_VALIDO, pagamento: PAGAMENTO_VALIDO },
      headers: { Authorization: 'Bearer token-que-nao-existe' },
    });

    expect(resposta.status()).toBe(401);
    expect(resposta.headers()['www-authenticate']).toBe('Bearer');
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Token de autenticação ausente ou inválido.' });
  });

  test('GET em /api/pedidos responde 405 com header Allow', async ({ request }) => {
    const resposta = await request.get('/api/pedidos');

    expect(resposta.status()).toBe(405);
    expect(resposta.headers()['allow']).toBe('POST');
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Método não permitido.' });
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
