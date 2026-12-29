// Loja de demonstração criada SOMENTE para esta avaliação.
// Não é uma aplicação fornecida pela Outsera. Estado em memória: tudo é
// perdido quando o servidor reinicia. Usuários, produtos e cartões são fictícios.
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

type Produto = { id: number; nome: string; preco: number; estoque: number };
type Usuario = { usuario: string; senha: string; nome: string };
type ItemPedido = { produtoId: number; quantidade: number };

const USUARIOS: Usuario[] = [{ usuario: 'ana.teste', senha: 'Senha@123', nome: 'Ana Teste' }];

const produtos = new Map<number, Produto>();
const tokens = new Map<string, string>(); // token -> usuário
let proximoIdProduto = 1;
let proximoNumeroPedido = 1;

function cadastrarProduto(dados: Omit<Produto, 'id'>): Produto {
  const produto = { id: proximoIdProduto++, ...dados };
  produtos.set(produto.id, produto);
  return produto;
}

cadastrarProduto({ nome: 'Teclado Mecânico', preco: 249.9, estoque: 10 });
cadastrarProduto({ nome: 'Mouse Sem Fio', preco: 89.9, estoque: 25 });
cadastrarProduto({ nome: 'Monitor 24 polegadas', preco: 899, estoque: 5 });

// ---------- Regras de validação ----------

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

function validarProduto(corpo: Record<string, unknown>): string[] {
  const erros: string[] = [];
  const { nome, preco, estoque } = corpo;
  if (nome === undefined) erros.push('O campo "nome" é obrigatório.');
  else if (typeof nome !== 'string' || nome.trim().length < 3 || nome.trim().length > 100) {
    erros.push('O campo "nome" deve ter entre 3 e 100 caracteres.');
  }
  if (preco === undefined) erros.push('O campo "preco" é obrigatório.');
  else if (typeof preco !== 'number' || !Number.isFinite(preco) || preco <= 0) {
    erros.push('O campo "preco" deve ser um número maior que zero.');
  }
  if (estoque === undefined) erros.push('O campo "estoque" é obrigatório.');
  else if (!Number.isInteger(estoque) || (estoque as number) < 0) {
    erros.push('O campo "estoque" deve ser um número inteiro maior ou igual a zero.');
  }
  return erros;
}

// Algoritmo de Luhn: detecta números de cartão digitados incorretamente.
function luhnValido(numero: string): boolean {
  let soma = 0;
  for (let i = 0; i < numero.length; i++) {
    let digito = Number(numero[numero.length - 1 - i]);
    if (i % 2 === 1) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    soma += digito;
  }
  return soma % 10 === 0;
}

function validadeValida(validade: string, hoje = new Date()): boolean {
  const partes = /^(\d{2})\/(\d{2})$/.exec(validade);
  if (!partes) return false;
  const mes = Number(partes[1]);
  const ano = 2000 + Number(partes[2]);
  if (mes < 1 || mes > 12) return false;
  // O cartão vale até o último dia do mês informado.
  return ano * 12 + mes >= hoje.getFullYear() * 12 + (hoje.getMonth() + 1);
}

function validarEndereco(endereco: Record<string, unknown>): string[] {
  const erros: string[] = [];
  if (!texto(endereco.nome)) erros.push('Informe o nome completo.');
  if (!/^\d{8}$/.test(texto(endereco.cep).replace('-', ''))) erros.push('Informe um CEP com 8 dígitos.');
  if (!texto(endereco.rua)) erros.push('Informe a rua.');
  if (!texto(endereco.numero)) erros.push('Informe o número.');
  if (!texto(endereco.cidade)) erros.push('Informe a cidade.');
  if (!/^[A-Za-z]{2}$/.test(texto(endereco.uf))) erros.push('Informe a UF com 2 letras.');
  return erros;
}

function validarPagamento(pagamento: Record<string, unknown>): string[] {
  const erros: string[] = [];
  const numero = texto(pagamento.numeroCartao).replace(/\s/g, '');
  if (!texto(pagamento.nomeCartao)) erros.push('Informe o nome impresso no cartão.');
  if (!/^\d{13,19}$/.test(numero) || !luhnValido(numero)) erros.push('Número do cartão inválido.');
  if (!validadeValida(texto(pagamento.validade))) erros.push('Validade do cartão inválida ou expirada.');
  if (!/^\d{3,4}$/.test(texto(pagamento.cvv))) erros.push('CVV inválido.');
  return erros;
}

function validarItens(itens: unknown): string[] {
  if (!Array.isArray(itens) || itens.length === 0) return ['O carrinho está vazio.'];
  const itemValido = (item: ItemPedido) =>
    produtos.has(item?.produtoId) && Number.isInteger(item?.quantidade) && item.quantidade >= 1 && item.quantidade <= 10;
  return itens.every(itemValido) ? [] : ['O carrinho contém itens inválidos.'];
}

function comoObjeto(valor: unknown): Record<string, unknown> {
  return typeof valor === 'object' && valor !== null ? (valor as Record<string, unknown>) : {};
}

// ---------- Middlewares ----------

function exigirAutenticacao(req: Request, res: Response, next: NextFunction): void {
  const [tipo, token] = (req.get('Authorization') ?? '').split(' ');
  if (tipo !== 'Bearer' || !token || !tokens.has(token)) {
    res.set('WWW-Authenticate', 'Bearer').status(401).json({ erro: 'Token de autenticação ausente ou inválido.' });
    return;
  }
  next();
}

function metodoNaoPermitido(permitidos: string) {
  return (_req: Request, res: Response) => {
    res.set('Allow', permitidos).status(405).json({ erro: 'Método não permitido.' });
  };
}

function buscarProduto(req: Request, res: Response): Produto | undefined {
  const produto = produtos.get(Number(req.params.id));
  if (!produto) res.status(404).json({ erro: 'Produto não encontrado.' });
  return produto;
}

// ---------- Aplicação ----------

export function criarApp() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/auth/login', (req, res) => {
    const corpo = comoObjeto(req.body);
    const usuario = texto(corpo.usuario);
    const senha = texto(corpo.senha);
    const detalhes: string[] = [];
    if (!usuario) detalhes.push('Informe o usuário.');
    if (!senha) detalhes.push('Informe a senha.');
    if (detalhes.length > 0) {
      res.status(400).json({ erro: 'Dados de login incompletos.', detalhes });
      return;
    }
    const encontrado = USUARIOS.find((u) => u.usuario === usuario && u.senha === senha);
    if (!encontrado) {
      // Mesma mensagem para usuário inexistente e senha errada, para não revelar quais usuários existem.
      res.status(401).json({ erro: 'Usuário ou senha inválidos.' });
      return;
    }
    const token = randomUUID();
    tokens.set(token, encontrado.usuario);
    res.json({ token, nome: encontrado.nome });
  });
  app.all('/api/auth/login', metodoNaoPermitido('POST'));

  app
    .route('/api/produtos')
    .get((_req, res) => {
      res.json([...produtos.values()]);
    })
    .post(exigirAutenticacao, (req, res) => {
      const corpo = comoObjeto(req.body);
      const detalhes = validarProduto(corpo);
      if (detalhes.length > 0) {
        res.status(400).json({ erro: 'Dados inválidos.', detalhes });
        return;
      }
      const produto = cadastrarProduto({
        nome: texto(corpo.nome),
        preco: corpo.preco as number,
        estoque: corpo.estoque as number,
      });
      res.status(201).location(`/api/produtos/${produto.id}`).json(produto);
    })
    .all(metodoNaoPermitido('GET, POST'));

  app
    .route('/api/produtos/:id')
    .get((req, res) => {
      const produto = buscarProduto(req, res);
      if (produto) res.json(produto);
    })
    .put(exigirAutenticacao, (req, res) => {
      const produto = buscarProduto(req, res);
      if (!produto) return;
      const corpo = comoObjeto(req.body);
      const detalhes = validarProduto(corpo);
      if (detalhes.length > 0) {
        res.status(400).json({ erro: 'Dados inválidos.', detalhes });
        return;
      }
      const atualizado = { id: produto.id, nome: texto(corpo.nome), preco: corpo.preco as number, estoque: corpo.estoque as number };
      produtos.set(produto.id, atualizado);
      res.json(atualizado);
    })
    .delete(exigirAutenticacao, (req, res) => {
      const produto = buscarProduto(req, res);
      if (!produto) return;
      produtos.delete(produto.id);
      res.status(204).end();
    })
    .all(metodoNaoPermitido('GET, PUT, DELETE'));

  app
    .route('/api/pedidos')
    .post(exigirAutenticacao, (req, res) => {
      const corpo = comoObjeto(req.body);
      const detalhes = [
        ...validarItens(corpo.itens),
        ...validarEndereco(comoObjeto(corpo.endereco)),
        ...validarPagamento(comoObjeto(corpo.pagamento)),
      ];
      if (detalhes.length > 0) {
        res.status(400).json({ erro: 'Não foi possível concluir a compra.', detalhes });
        return;
      }
      const itens = (corpo.itens as ItemPedido[]).map((item) => {
        const produto = produtos.get(item.produtoId) as Produto;
        return { produtoId: produto.id, nome: produto.nome, quantidade: item.quantidade, precoUnitario: produto.preco };
      });
      // Arredonda para centavos para evitar resíduos de ponto flutuante (ex.: 179.80000000000001).
      const total = Math.round(itens.reduce((soma, i) => soma + i.precoUnitario * i.quantidade, 0) * 100) / 100;
      const numero = `PED-${String(proximoNumeroPedido++).padStart(6, '0')}`;
      // Pagamento simulado: nenhum processador real é chamado.
      res.status(201).json({ numero, status: 'APROVADO', total, itens });
    })
    .all(metodoNaoPermitido('POST'));

  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
  });

  const pastaPublica = fileURLToPath(new URL('./public', import.meta.url));
  app.get('/', (_req, res) => res.redirect('/login'));
  // Sem cache: cada página recebe os arquivos completos (200), e não um 304 sem o tipo do arquivo.
  app.use(
    express.static(pastaPublica, {
      extensions: ['html'],
      cacheControl: false,
      setHeaders: (res) => res.setHeader('Cache-Control', 'no-store'),
    }),
  );

  // Erros de parse do express.json() (JSON malformado) viram 400 com mensagem clara.
  app.use((erro: { type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (erro.type === 'entity.parse.failed') {
      res.status(400).json({ erro: 'JSON malformado.' });
      return;
    }
    next(erro);
  });

  return app;
}
