// Forma única de ligar a loja nos testes: usada pela API (globalSetup do
// Playwright) e pelo E2E (BeforeAll do Cucumber).
import type { Server } from 'node:http';
import { criarApp } from '../demo/app.ts';
import { BASE_URL, PORTA } from './config.ts';

export async function ligarLoja(): Promise<() => Promise<void>> {
  const servidor = await new Promise<Server>((resolve, reject) => {
    // O Express 5 chama esta função também quando não consegue abrir a porta, passando o erro.
    const s = criarApp().listen(PORTA, (erro?: NodeJS.ErrnoException) => {
      if (!erro) resolve(s);
      else if (erro.code === 'EADDRINUSE') {
        reject(new Error(`A loja dos testes não abriu: a porta ${PORTA} já está em uso. Feche o npm run demo e rode os testes de novo.`));
      } else reject(new Error(`A loja dos testes não abriu na porta ${PORTA}: ${erro.message}`));
    });
  });

  // Confirma que a loja responde antes de liberar os testes.
  const resposta = await fetch(`${BASE_URL}/health`);
  if (!resposta.ok) throw new Error(`A loja não respondeu em ${BASE_URL}/health`);

  return () => new Promise<void>((resolve) => servidor.close(() => resolve()));
}

// O Playwright chama o export default antes dos testes e a função devolvida depois deles.
export default ligarLoja;
