// Endereço da loja de demonstração. Pode ser trocado com a variável BASE_URL.
export const PORTA = Number(process.env.PORT ?? 3333);
export const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORTA}`;

export { CHECKOUT_VALIDO, USUARIO_VALIDO } from './dados.ts';
