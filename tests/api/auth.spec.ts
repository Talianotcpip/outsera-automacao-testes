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
    const corpo = await resposta.json();
    expect(corpo.nome).toBe(USUARIO_VALIDO.nome);
    expect(corpo.token).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('rejeita senha incorreta com 401', async ({ request }) => {
    const resposta = await request.post('/api/auth/login', {
      data: { usuario: USUARIO_VALIDO.usuario, senha: 'senha-errada' },
    });

    expect(resposta.status()).toBe(401);
    expect(await resposta.json()).toEqual({ erro: 'Usuário ou senha inválidos.' });
  });

  test('rejeita campos obrigatórios ausentes com 400', async ({ request }) => {
    const resposta = await request.post('/api/auth/login', { data: {} });

    expect(resposta.status()).toBe(400);
    expect(await resposta.json()).toEqual({
      erro: 'Dados de login incompletos.',
      detalhes: ['Informe o usuário.', 'Informe a senha.'],
    });
  });
});
