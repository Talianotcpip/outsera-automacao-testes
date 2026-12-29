import { expect, test } from '@playwright/test';
import { autenticado, criarProduto, esperarJson, excluirSeExistir, novoProduto, obterToken, type Produto } from './helpers.ts';

test.describe('CRUD de /api/produtos - fluxo positivo', () => {
  let token: string;
  const criados: number[] = [];

  test.beforeEach(async ({ request }) => {
    token = await obterToken(request);
  });

  test.afterEach(async ({ request }) => {
    for (const id of criados.splice(0)) await excluirSeExistir(request, token, id);
  });

  test('cria, consulta, atualiza e exclui um produto', async ({ request }) => {
    const dados = novoProduto({ preco: 129.9, estoque: 3 });
    let criado: Produto;

    await test.step('POST cria o produto', async () => {
      const resposta = await request.post('/api/produtos', { data: dados, headers: autenticado(token) });
      expect(resposta.status()).toBe(201);
      esperarJson(resposta);
      criado = await resposta.json();
      criados.push(criado.id);
      expect(criado).toEqual({ id: expect.any(Number), ...dados });
      expect(resposta.headers()['location']).toBe(`/api/produtos/${criado.id}`);
    });

    await test.step('GET por id retorna o produto criado', async () => {
      const resposta = await request.get(`/api/produtos/${criado.id}`);
      expect(resposta.status()).toBe(200);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual(criado);
    });

    await test.step('GET da coleção inclui o produto criado', async () => {
      const resposta = await request.get('/api/produtos');
      expect(resposta.status()).toBe(200);
      esperarJson(resposta);
      const lista: Produto[] = await resposta.json();
      expect(lista).toContainEqual(criado);
    });

    await test.step('PUT substitui os dados do produto', async () => {
      const novosDados = { nome: `${dados.nome} - atualizado`, preco: 99.5, estoque: 0 };
      const resposta = await request.put(`/api/produtos/${criado.id}`, { data: novosDados, headers: autenticado(token) });
      expect(resposta.status()).toBe(200);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({ id: criado.id, ...novosDados });

      const consulta = await request.get(`/api/produtos/${criado.id}`);
      expect(await consulta.json()).toEqual({ id: criado.id, ...novosDados });
    });

    await test.step('DELETE remove o produto e responde 204 sem corpo', async () => {
      const resposta = await request.delete(`/api/produtos/${criado.id}`, { headers: autenticado(token) });
      expect(resposta.status()).toBe(204);
      // 204 não tem corpo, então também não deve anunciar tipo nem tamanho de conteúdo.
      expect(resposta.headers()['content-type']).toBeUndefined();
      expect(resposta.headers()['content-length']).toBeUndefined();
      expect(await resposta.text()).toBe('');

      const consulta = await request.get(`/api/produtos/${criado.id}`);
      expect(consulta.status()).toBe(404);
    });
  });

  for (const { caso, dados } of [
    { caso: 'nome com 3 letras', dados: { nome: 'Abc' } },
    { caso: 'nome com 100 letras', dados: { nome: 'x'.repeat(100) } },
    { caso: 'preço de 1 centavo', dados: { preco: 0.01 } },
    { caso: 'estoque zero', dados: { estoque: 0 } },
  ]) {
    test(`aceita o limite: ${caso}`, async ({ request }) => {
      const enviado = novoProduto(dados);
      const produto = await criarProduto(request, token, enviado);
      criados.push(produto.id);

      expect(produto).toEqual({ id: expect.any(Number), ...enviado });
    });
  }

  test('campo desconhecido enviado pelo cliente não é gravado', async ({ request }) => {
    const enviado = novoProduto();
    const produto = await criarProduto(request, token, { ...enviado, perfil: 'admin' } as typeof enviado);
    criados.push(produto.id);

    expect(produto).toEqual({ id: expect.any(Number), ...enviado });
  });

  test('ignora espaços extras no nome ao criar', async ({ request }) => {
    const dados = novoProduto();
    const produto = await criarProduto(request, token, { ...dados, nome: `  ${dados.nome}  ` });
    criados.push(produto.id);

    expect(produto.nome).toBe(dados.nome);
  });
});
