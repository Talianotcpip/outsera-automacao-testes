import { expect, test } from '@playwright/test';
import { USUARIO_VALIDO } from '../../support/config.ts';
import { esperarJson } from './helpers.ts';

test.describe('POST /api/auth/login', () => {
  test('retorna token para credenciais válidas', async ({ request }) => {
    const resposta = await request.post('/api/auth/login', {
      data: { usuario: USUARIO_VALIDO.usuario, senha: USUARIO_VALIDO.senha },
    });

    expect(resposta.status()).toBe(200);
    esperarJson(resposta);
    // toEqual reprova campo a mais, como a senha voltando na resposta.
    expect(await resposta.json()).toEqual({
      token: expect.stringMatching(/^[0-9a-f-]{36}$/),
      nome: USUARIO_VALIDO.nome,
    });
  });

  test('rejeita senha incorreta com 401', async ({ request }) => {
    const resposta = await request.post('/api/auth/login', {
      data: { usuario: USUARIO_VALIDO.usuario, senha: 'senha-errada' },
    });

    expect(resposta.status()).toBe(401);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Usuário ou senha inválidos.' });
  });

  test('rejeita campos obrigatórios ausentes com 400', async ({ request }) => {
    const resposta = await request.post('/api/auth/login', { data: {} });

    expect(resposta.status()).toBe(400);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({
      erro: 'Dados de login incompletos.',
      detalhes: ['Informe o usuário.', 'Informe a senha.'],
    });
  });

  for (const { falta, data, detalhe } of [
    { falta: 'a senha', data: { usuario: USUARIO_VALIDO.usuario }, detalhe: 'Informe a senha.' },
    { falta: 'o usuário', data: { senha: USUARIO_VALIDO.senha }, detalhe: 'Informe o usuário.' },
  ]) {
    test(`rejeita login sem ${falta} com 400`, async ({ request }) => {
      const resposta = await request.post('/api/auth/login', { data });

      expect(resposta.status()).toBe(400);
      esperarJson(resposta);
      expect(await resposta.json()).toEqual({ erro: 'Dados de login incompletos.', detalhes: [detalhe] });
    });
  }

  test('usuário inexistente recebe a mesma mensagem da senha incorreta', async ({ request }) => {
    const resposta = await request.post('/api/auth/login', { data: { usuario: 'nao.existe', senha: 'Senha@123' } });

    expect(resposta.status()).toBe(401);
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Usuário ou senha inválidos.' });
  });

  test('GET no login responde 405 com header Allow', async ({ request }) => {
    const resposta = await request.get('/api/auth/login');

    expect(resposta.status()).toBe(405);
    expect(resposta.headers()['allow']).toBe('POST');
    esperarJson(resposta);
    expect(await resposta.json()).toEqual({ erro: 'Método não permitido.' });
  });
});
