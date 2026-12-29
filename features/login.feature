# language: pt
Funcionalidade: Login e navegação
  Como cliente da loja de demonstração
  Quero entrar com meu usuário e senha
  Para navegar pelas páginas da loja

  Contexto:
    Dado que estou na página de login

  Cenário: Login válido e navegação até o carrinho
    Quando entro com o usuário "ana.teste" e a senha "Senha@123"
    Então devo ver a página de produtos com a saudação "Olá, Ana Teste"
    Quando acesso o carrinho pelo menu
    Então devo estar na página "/carrinho" com o título "Carrinho"
    E devo ver o aviso de carrinho vazio "Seu carrinho está vazio."
    E não devo ver a tabela de produtos nem o link para finalizar a compra

  Cenário: Login com senha incorreta
    Quando entro com o usuário "ana.teste" e a senha "senha-errada"
    Então devo ver a mensagem de erro "Usuário ou senha inválidos."
    E o campo de senha deve esconder o que foi digitado
    E devo continuar na página de login

  Cenário: Login com usuário inexistente
    Quando entro com o usuário "usuario.inexistente" e a senha "Senha@123"
    Então devo ver a mensagem de erro "Usuário ou senha inválidos."
    E devo continuar na página de login

  Cenário: Login com campos obrigatórios em branco
    Quando entro com o usuário "" e a senha ""
    Então devo ver a mensagem de erro "Dados de login incompletos."
    E devo ver a mensagem de erro "Informe o usuário."
    E devo ver a mensagem de erro "Informe a senha."
    E devo continuar na página de login

  Cenário: Login sem a senha cobra só a senha
    Quando entro com o usuário "ana.teste" e a senha ""
    Então devo ver a mensagem de erro "Dados de login incompletos."
    E devo ver a mensagem de erro "Informe a senha."
    E a lista de erros do login deve ter 1 item
    E devo continuar na página de login

  Esquema do Cenário: Página interna sem login volta para a tela de login
    Quando abro a página "<página>" sem entrar na loja
    Então devo continuar na página de login

    Exemplos:
      | página       |
      | /produtos    |
      | /carrinho    |
      | /checkout    |
      | /confirmacao |
