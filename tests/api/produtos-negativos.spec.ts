import { expect, test } from '@playwright/test';
import { autenticado, criarProduto, esperarJson, excluirSeExistir, novoProduto, obterToken } from './helpers.ts';

const ID_INEXISTENTE = 999_999;

test.describe('/api/produtos - dados inválidos', () => {
  let token: string;

  test.beforeEach(async ({ request }) => {
    token = await obterToken(request);
  });

  const casosInvalidos = [
    { caso: 'nome curto', dados: { nome: 'AB', preco: 10, estoque: 1 }, erro: 'O campo "nome" deve ter entre 3 e 100 caracteres.' },
    { caso: 'nome com 101 letras', dados: { nome: 'x'.repeat(101), preco: 10, estoque: 1 }, erro: 'O campo "nome" deve ter entre 3 e 100 caracteres.' },
    { caso: 'nome como número', dados: { nome: 12345, preco: 10, estoque: 1 }, erro: 'O campo "nome" deve ter entre 3 e 100 caracteres.' },
    { caso: 'preço zero', dados: { nome: 'Produto X', preco: 0, estoque: 1 }, erro: 'O campo "preco" deve ser um número maior que zero.' },
    { caso: 'preço como texto', dados: { nome: 'Produto X', preco: '10', estoque: 1 }, erro: 'O campo "preco" deve ser um número maior que zero.' },
    { caso: 'estoque decimal', dados: { nome: 'Produto X', preco: 10, estoque: 1.5 }, erro: 'O campo "estoque" deve ser um número inteiro maior ou igual a zero.' },
    { caso: 'estoque negativo', dados: { nome: 'Produto X', preco: 10, estoque: -1 }, erro: 'O campo "estoque" deve ser um número inteiro maior ou igual a zero.' },
  ];

  for (const { caso, dados, erro } of casosInvalidos) {
    test(`POST rejeita ${caso} com 400`, async ({ request }) => {
      const resposta = await request.post('/api/produtos', { data: dados, headers: autenticado(token) });

      expect(resposta.status()).toBe(400);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({ erro: 'Dados inválidos.', detalhes: [erro] });
    });
  }

  test('PUT rejeita valores inválidos e mantém o produto original', async ({ request }) => {
    const produto = await criarProduto(request, token, novoProduto());
    try {
      const resposta = await request.put(`/api/produtos/${produto.id}`, {
        data: { nome: 'AB', preco: 0, estoque: -1 },
        headers: autenticado(token),
      });

      expect(resposta.status()).toBe(400);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({
        erro: 'Dados inválidos.',
        detalhes: [
          'O campo "nome" deve ter entre 3 e 100 caracteres.',
          'O campo "preco" deve ser um número maior que zero.',
          'O campo "estoque" deve ser um número inteiro maior ou igual a zero.',
        ],
      });
      expect(await (await request.get(`/api/produtos/${produto.id}`)).json()).toEqual(produto);
    } finally {
      await excluirSeExistir(request, token, produto.id);
    }
  });

  test('POST rejeita campos obrigatórios ausentes com 400', async ({ request }) => {
    const resposta = await request.post('/api/produtos', { data: {}, headers: autenticado(token) });

    expect(resposta.status()).toBe(400);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({
      erro: 'Dados inválidos.',
      detalhes: ['O campo "nome" é obrigatório.', 'O campo "preco" é obrigatório.', 'O campo "estoque" é obrigatório.'],
    });
  });

  test('POST com dados inválidos não cria produto', async ({ request }) => {
    const nome = novoProduto().nome;
    const resposta = await request.post('/api/produtos', { data: { nome, preco: -5, estoque: 1 }, headers: autenticado(token) });
    expect(resposta.status()).toBe(400);

    const lista: { nome: string }[] = await (await request.get('/api/produtos')).json();
    expect(lista.map((p) => p.nome)).not.toContain(nome);
  });

  test('PUT rejeita dados inválidos e mantém o produto original', async ({ request }) => {
    const produto = await criarProduto(request, token, novoProduto());
    try {
      const resposta = await request.put(`/api/produtos/${produto.id}`, {
        data: { nome: produto.nome },
        headers: autenticado(token),
      });

      expect(resposta.status()).toBe(400);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({
        erro: 'Dados inválidos.',
        detalhes: ['O campo "preco" é obrigatório.', 'O campo "estoque" é obrigatório.'],
      });
      expect(await (await request.get(`/api/produtos/${produto.id}`)).json()).toEqual(produto);
    } finally {
      await excluirSeExistir(request, token, produto.id);
    }
  });

  test('POST com JSON malformado responde 400', async ({ request }) => {
    const resposta = await request.post('/api/produtos', {
      data: '{"nome": "Produto", "preco": ',
      headers: { ...autenticado(token), 'Content-Type': 'application/json' },
    });

    expect(resposta.status()).toBe(400);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'JSON malformado.' });
  });
});

test.describe('/api/produtos - recurso inexistente', () => {
  let token: string;

  test.beforeEach(async ({ request }) => {
    token = await obterToken(request);
  });

  test('GET de id inexistente responde 404', async ({ request }) => {
    const resposta = await request.get(`/api/produtos/${ID_INEXISTENTE}`);

    expect(resposta.status()).toBe(404);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Produto não encontrado.' });
  });

  test('PUT de id inexistente responde 404', async ({ request }) => {
    const resposta = await request.put(`/api/produtos/${ID_INEXISTENTE}`, {
      data: novoProduto(),
      headers: autenticado(token),
    });

    expect(resposta.status()).toBe(404);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Produto não encontrado.' });
  });

  test('DELETE de id inexistente responde 404', async ({ request }) => {
    const resposta = await request.delete(`/api/produtos/${ID_INEXISTENTE}`, { headers: autenticado(token) });

    expect(resposta.status()).toBe(404);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Produto não encontrado.' });
  });
});

test.describe('/api/produtos - autenticação', () => {
  const semToken = {};
  const tokenInvalido = { Authorization: 'Bearer token-que-nao-existe' };

  for (const [descricao, headers] of [['ausente', semToken], ['inválido', tokenInvalido]] as const) {
    test(`POST com token ${descricao} responde 401 e não cria produto`, async ({ request }) => {
      const dados = novoProduto();
      const resposta = await request.post('/api/produtos', { data: dados, headers });

      expect(resposta.status()).toBe(401);
      expect(resposta.headers()['www-authenticate']).toBe('Bearer');
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({ erro: 'Token de autenticação ausente ou inválido.' });

      const lista: { nome: string }[] = await (await request.get('/api/produtos')).json();
      expect(lista.map((p) => p.nome)).not.toContain(dados.nome);
    });

    test(`PUT e DELETE com token ${descricao} respondem 401 e não alteram o produto`, async ({ request }) => {
      const token = await obterToken(request);
      const produto = await criarProduto(request, token, novoProduto());
      try {
        const put = await request.put(`/api/produtos/${produto.id}`, { data: novoProduto(), headers });
        expect(put.status()).toBe(401);
        expect(put.headers()['www-authenticate']).toBe('Bearer');
        esperarJson(put);
        expect(await put.json()).toEqual({ erro: 'Token de autenticação ausente ou inválido.' });

        const del = await request.delete(`/api/produtos/${produto.id}`, { headers });
        expect(del.status()).toBe(401);
        expect(del.headers()['www-authenticate']).toBe('Bearer');
        esperarJson(del);
        expect(await del.json()).toEqual({ erro: 'Token de autenticação ausente ou inválido.' });

        expect(await (await request.get(`/api/produtos/${produto.id}`)).json()).toEqual(produto);
      } finally {
        await excluirSeExistir(request, token, produto.id);
      }
    });
  }
});

test.describe('/api/produtos - método não permitido', () => {
  test('PATCH em /api/produtos/:id responde 405 com header Allow', async ({ request }) => {
    const resposta = await request.patch('/api/produtos/1', { data: { preco: 1 } });

    expect(resposta.status()).toBe(405);
    expect(resposta.headers()['allow']).toBe('GET, PUT, DELETE');
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Método não permitido.' });
  });

  test('rota inexistente da API responde 404', async ({ request }) => {
    const resposta = await request.get('/api/nao-existe');

    expect(resposta.status()).toBe(404);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Rota não encontrada.' });
  });

  test('DELETE na coleção /api/produtos responde 405 com header Allow', async ({ request }) => {
    const resposta = await request.delete('/api/produtos');

    expect(resposta.status()).toBe(405);
    expect(resposta.headers()['allow']).toBe('GET, POST');
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Método não permitido.' });
  });
});
