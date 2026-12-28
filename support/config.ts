// Endereço da loja de demonstração. Pode ser trocado com a variável BASE_URL.
export const PORTA = Number(process.env.PORT ?? 3333);
export const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORTA}`;

// Usuário fictício cadastrado em demo/app.ts.
export const USUARIO_VALIDO = { usuario: 'ana.teste', senha: 'Senha@123', nome: 'Ana Teste' };

// Endereço e cartão fictícios aceitos pela loja. Os cenários negativos alteram só o campo testado.
// As chaves são os rótulos dos campos na tela de checkout.
export const CHECKOUT_VALIDO: Record<string, string> = {
  'Nome completo': 'Ana Teste',
  CEP: '01001-000',
  Rua: 'Praça da Sé',
  Número: '100',
  Cidade: 'São Paulo',
  UF: 'SP',
  'Nome no cartão': 'ANA TESTE',
  'Número do cartão': '4111 1111 1111 1111',
  'Validade (MM/AA)': '12/35',
  CVV: '123',
};
