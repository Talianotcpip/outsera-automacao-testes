// Teste de carga da loja de demonstração (k6). Rode com: npm run test:carga
// Responde: a loja aguenta 500 clientes comprando ao mesmo tempo por 5 minutos?
import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { CHECKOUT_VALIDO, USUARIO_VALIDO } from '../support/dados.ts';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const VUS = Number(__ENV.VUS || 500);
const DURACAO = __ENV.DURACAO || '5m';
const SUBIDA = __ENV.SUBIDA || '30s';

const compraErrada = new Rate('compra_errada');

export const options = {
  scenarios: {
    clientes: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: SUBIDA, target: VUS }, // sobe aos poucos
        { duration: DURACAO, target: VUS }, // carga cheia pelo tempo pedido
        { duration: SUBIDA, target: 0 }, // desce
      ],
    },
  },
  // Quem reprova a execução são estes limites. O check sozinho só conta.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:listar}': ['p(95)<500'],
    'http_req_duration{name:ver}': ['p(95)<500'],
    'http_req_duration{name:comprar}': ['p(95)<800'],
    compra_errada: ['rate==0'],
  },
  // O count mostra se cada limite recebeu dados: sem amostra, o k6 aprova sem avisar.
  summaryTrendStats: ['count', 'avg', 'med', 'p(95)', 'p(99)', 'max'],
};

const json = { 'Content-Type': 'application/json' };

// 2 x Mouse Sem Fio (R$ 89,90) + 1 x Teclado Mecânico (R$ 249,90). Total escrito à mão, como no E2E.
const TOTAL_ESPERADO = 429.7;
const PEDIDO = JSON.stringify({
  itens: [
    { produtoId: 2, quantidade: 2 },
    { produtoId: 1, quantidade: 1 },
  ],
  endereco: {
    nome: CHECKOUT_VALIDO['Nome completo'],
    cep: CHECKOUT_VALIDO.CEP,
    rua: CHECKOUT_VALIDO.Rua,
    numero: CHECKOUT_VALIDO['Número'],
    cidade: CHECKOUT_VALIDO.Cidade,
    uf: CHECKOUT_VALIDO.UF,
  },
  pagamento: {
    nomeCartao: CHECKOUT_VALIDO['Nome no cartão'],
    numeroCartao: CHECKOUT_VALIDO['Número do cartão'],
    validade: CHECKOUT_VALIDO['Validade (MM/AA)'],
    cvv: CHECKOUT_VALIDO.CVV,
  },
});

// O cliente lê a tela antes da próxima ação: de 1 a 3 segundos, para não andarem em bloco.
const lerTela = () => sleep(1 + Math.random() * 2);

// Roda uma vez, antes da carga. O login não é o alvo do teste.
export function setup() {
  const login = http.post(`${BASE}/api/auth/login`, JSON.stringify({ usuario: USUARIO_VALIDO.usuario, senha: USUARIO_VALIDO.senha }), {
    headers: json,
    tags: { name: 'login' },
  });
  if (login.status !== 200) fail(`Login falhou com status ${login.status}. A loja está no ar em ${BASE}?`);
  return { token: login.json('token') };
}

// O que cada cliente repete: lista os produtos, abre um e compra.
export default function ({ token }) {
  const lista = http.get(`${BASE}/api/produtos`, { tags: { name: 'listar' } });
  check(lista, { 'lista responde 200': (r) => r.status === 200 });
  lerTela();

  const produto = http.get(`${BASE}/api/produtos/2`, { tags: { name: 'ver' } });
  check(produto, { 'produto responde 200': (r) => r.status === 200 });
  lerTela();

  const compra = http.post(`${BASE}/api/pedidos`, PEDIDO, {
    headers: { ...json, Authorization: `Bearer ${token}` },
    tags: { name: 'comprar' },
  });
  check(compra, { 'compra responde 201': (r) => r.status === 201 });
  if (compra.status === 201) compraErrada.add(compra.json('total') !== TOTAL_ESPERADO);
  lerTela();
}

// Lido por carga/executar.ts para montar o resumo.
export function handleSummary(dados) {
  return { 'reports/carga/k6.json': JSON.stringify(dados, null, 2) };
}
