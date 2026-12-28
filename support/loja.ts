// Forma única de ligar a loja nos testes: usada pela API (globalSetup do
// Playwright) e pelo E2E (BeforeAll do Cucumber).
import type { Server } from 'node:http';
import { criarApp } from '../demo/app.ts';
import { BASE_URL, PORTA } from './config.ts';

export async function ligarLoja(): Promise<() => Promise<void>> {
  const servidor = await new Promise<Server>((resolve, reject) => {
    const s = criarApp().listen(PORTA, () => resolve(s));
    s.on('error', (erro) =>
      reject(new Error(`Não foi possível ligar a loja na porta ${PORTA}. Ela está em uso (ex.: npm run demo)? ${erro.message}`)),
    );
  });

  // Confirma que a loja responde antes de liberar os testes.
  const resposta = await fetch(`${BASE_URL}/health`);
  if (!resposta.ok) throw new Error(`A loja não respondeu em ${BASE_URL}/health`);

  return () => new Promise<void>((resolve) => servidor.close(() => resolve()));
}

// O Playwright chama o export default antes dos testes e a função devolvida depois deles.
export default ligarLoja;
