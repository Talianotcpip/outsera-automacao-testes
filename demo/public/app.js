// Funções compartilhadas pelas páginas da loja de demonstração.
// Sessão e carrinho ficam no sessionStorage de cada aba do navegador.

const Loja = {
  token: () => sessionStorage.getItem('token'),
  nome: () => sessionStorage.getItem('nome'),

  salvarSessao(token, nome) {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('nome', nome);
  },

  exigirLogin() {
    if (!Loja.token()) window.location.href = '/login';
  },

  carrinho() {
    return JSON.parse(sessionStorage.getItem('carrinho') ?? '[]');
  },

  salvarCarrinho(itens) {
    sessionStorage.setItem('carrinho', JSON.stringify(itens));
  },

  adicionarAoCarrinho(produto) {
    const itens = Loja.carrinho();
    const existente = itens.find((item) => item.produtoId === produto.id);
    if (existente) existente.quantidade += 1;
    else itens.push({ produtoId: produto.id, nome: produto.nome, preco: produto.preco, quantidade: 1 });
    Loja.salvarCarrinho(itens);
  },

  quantidadeNoCarrinho() {
    return Loja.carrinho().reduce((soma, item) => soma + item.quantidade, 0);
  },

  formatarPreco(valor) {
    return 'R$ ' + valor.toFixed(2).replace('.', ',');
  },

  async api(caminho, opcoes = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (Loja.token()) headers.Authorization = 'Bearer ' + Loja.token();
    const resposta = await fetch(caminho, { ...opcoes, headers });
    const corpo = resposta.status === 204 ? null : await resposta.json();
    return { ok: resposta.ok, status: resposta.status, corpo };
  },

  mostrarErros(elemento, corpo) {
    elemento.innerHTML = '';
    const titulo = document.createElement('p');
    titulo.textContent = corpo.erro;
    elemento.append(titulo);
    if (corpo.detalhes) {
      const lista = document.createElement('ul');
      for (const detalhe of corpo.detalhes) {
        const item = document.createElement('li');
        item.textContent = detalhe;
        lista.append(item);
      }
      elemento.append(lista);
    }
    elemento.hidden = false;
  },

  montarCabecalho() {
    document.getElementById('saudacao').textContent = 'Olá, ' + Loja.nome();
    document.getElementById('link-carrinho').textContent = 'Carrinho (' + Loja.quantidadeNoCarrinho() + ')';
  },
};
