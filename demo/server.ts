import { criarApp } from './app.ts';

const porta = Number(process.env.PORT ?? 3333);

criarApp().listen(porta, () => {
  console.log(`Loja de demonstração em http://localhost:${porta}`);
});
