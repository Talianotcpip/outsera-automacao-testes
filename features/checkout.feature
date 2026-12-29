# language: pt
Funcionalidade: Carrinho e checkout
  Como cliente autenticado da loja de demonstração
  Quero colocar produtos no carrinho e pagar com cartão fictício
  Para concluir uma compra com entrega no meu endereço

  Os dados válidos de endereço e cartão estão em support/config.ts (CHECKOUT_VALIDO).
  Os cenários negativos mudam apenas os campos indicados na tabela.

  Contexto:
    Dado que estou autenticado na loja

  Cenário: Adicionar produto ao carrinho e conferir quantidade e valor
    Então o produto "Teclado Mecânico" deve aparecer na lista com o preço "R$ 249,90"
    E o produto "Mouse Sem Fio" deve aparecer na lista com o preço "R$ 89,90"
    E o produto "Monitor 24 polegadas" deve aparecer na lista com o preço "R$ 899,00"
    Quando adiciono o produto "Mouse Sem Fio" ao carrinho 2 vezes
    E abro o carrinho
    Então o carrinho deve conter o produto "Mouse Sem Fio" com quantidade 2, preço unitário "R$ 89,90" e subtotal "R$ 179,80"
    E o total do carrinho deve ser "R$ 179,80"

  # Total esperado: 2 x R$ 89,90 + 1 x R$ 249,90 = R$ 429,70.
  # O valor exibido na confirmação é o total calculado pelo servidor (POST /api/pedidos).
  Cenário: Finalizar compra com endereço e pagamento válidos
    Quando adiciono o produto "Mouse Sem Fio" ao carrinho 2 vezes
    E adiciono o produto "Teclado Mecânico" ao carrinho 1 vez
    E abro o carrinho
    Então o carrinho deve conter o produto "Mouse Sem Fio" com quantidade 2, preço unitário "R$ 89,90" e subtotal "R$ 179,80"
    E o carrinho deve conter o produto "Teclado Mecânico" com quantidade 1, preço unitário "R$ 249,90" e subtotal "R$ 249,90"
    E o total do carrinho deve ser "R$ 429,70"
    Quando sigo do carrinho para o checkout
    E preencho o checkout com dados válidos
    E confirmo o pagamento
    Então devo ver a confirmação da compra com status "APROVADO" e total "R$ 429,70"
    E o pedido enviado deve ter o endereço e o cartão preenchidos
    E o carrinho deve ficar vazio

  Cenário: Pagamento com cartão inválido é rejeitado
    Dado que tenho o produto "Teclado Mecânico" no carrinho e estou no checkout
    Quando preencho o checkout com dados válidos, exceto:
      | Número do cartão | 4111 1111 1111 1112 |
    E confirmo o pagamento
    Então devo ver o erro de checkout "Número do cartão inválido."
    E a lista de erros deve ter 1 item
    E a compra não deve ser concluída

  Cenário: Pagamento com cartão vencido e CVV incompleto é rejeitado
    Dado que tenho o produto "Teclado Mecânico" no carrinho e estou no checkout
    Quando preencho o checkout com dados válidos, exceto:
      | Validade (MM/AA) | 01/20 |
      | CVV              | 12    |
    E confirmo o pagamento
    Então devo ver o erro de checkout "Validade do cartão inválida ou expirada."
    E devo ver o erro de checkout "CVV inválido."
    E a lista de erros deve ter 2 itens
    E a compra não deve ser concluída

  Cenário: Endereço de entrega incompleto é rejeitado
    Dado que tenho o produto "Teclado Mecânico" no carrinho e estou no checkout
    Quando preencho o checkout com dados válidos, exceto:
      | CEP    |  |
      | Número |  |
    E confirmo o pagamento
    Então devo ver o erro de checkout "Informe um CEP com 8 dígitos."
    E devo ver o erro de checkout "Informe o número."
    E a lista de erros deve ter 2 itens
    E a compra não deve ser concluída
