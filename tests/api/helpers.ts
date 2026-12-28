import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { USUARIO_VALIDO } from '../../support/config.ts';

export type Produto = { id: number; nome: string; preco: number; estoque: number };
export type DadosProduto = Omit<Produto, 'id'>;

// Nome único evita colisão entre testes que rodam em paralelo.
export function novoProduto(dados: Partial<DadosProduto> = {}): DadosProduto {
  const sufixo = `${Date.now()}-${Math.floor(Math.random() * 100_000)}`;
  return { nome: `Produto Teste ${sufixo}`, preco: 59.9, estoque: 7, ...dados };
}

export async function obterToken(request: APIRequestContext): Promise<string> {
  const resposta = await request.post('/api/auth/login', {
    data: { usuario: USUARIO_VALIDO.usuario, senha: USUARIO_VALIDO.senha },
  });
  expect(resposta.status()).toBe(200);
  const corpo = await resposta.json();
  return corpo.token as string;
}

export function autenticado(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function criarProduto(request: APIRequestContext, token: string, dados: DadosProduto): Promise<Produto> {
  const resposta = await request.post('/api/produtos', { data: dados, headers: autenticado(token) });
  expect(resposta.status()).toBe(201);
  return (await resposta.json()) as Produto;
}

// Limpeza: o produto pode já ter sido excluído pelo próprio teste (404 é aceitável aqui).
export async function excluirSeExistir(request: APIRequestContext, token: string, id: number): Promise<void> {
  const resposta = await request.delete(`/api/produtos/${id}`, { headers: autenticado(token) });
  expect([204, 404]).toContain(resposta.status());
}

export function esperarJson(resposta: APIResponse): void {
  expect(resposta.headers()['content-type']).toContain('application/json');
}
