# Análise do teste de carga

Pense em uma loja com 500 clientes ao mesmo tempo, cada um olhando os produtos e comprando sem parar por 5 minutos. O teste faz isso com usuários simulados pelo k6.

## 1. Conclusão

**Aguentou.** Nas duas rodadas, os 500 usuários ficaram 5 minutos comprando sem nenhum erro, com todos os totais corretos. O tempo de resposta ficou muito abaixo da meta.

Isso vale para este computador e para esta loja de demonstração, que não tem banco de dados. Não é uma promessa de capacidade em produção.

## 2. Cenário

- **Usuários:** subida de 0 a 500 em 30 segundos, 500 por 5 minutos e descida em 30 segundos.
- **O que cada um repete:** lista os produtos, abre um produto e compra 2 mouses e 1 teclado.
- **Pausa:** de 1 a 3 segundos depois de cada ação, como quem lê a tela.
- **Conferência:** o status de cada resposta e o total de cada compra, R$ 429,70, escrito à mão no script.
- **Login:** um só, antes da carga. O login não foi o alvo do teste.

500 usuários não são 500 requisições por segundo: com as pausas, foram cerca de 226 por segundo, na média da execução inteira.

## 3. Ambiente

| Item | Valor |
|---|---|
| Onde rodou | **a loja e o k6 no mesmo computador**, sem rede real entre eles |
| Computador | Intel Core i7-7500U (2 núcleos, 4 threads), 8 GB de memória |
| Sistema | Windows 11 Pro |
| Versões | k6 2.4.0 e Node.js 24.18.0 |
| Data | 29/12/2026, duas rodadas seguidas |

## 4. Resultado

O enunciado define os 500 usuários e os 5 minutos, mas não o que é aceitável. **As metas abaixo são uma proposta deste projeto.**

| Medida | Meta | Rodada 1 | Rodada 2 | Passou? |
|---|---|---|---|---|
| Requisições com falha | menos de 1% | 0% de 83.290 | 0% de 82.993 | sim |
| Respostas corretas | mais de 99% | 100% de 83.289 | 100% de 82.992 | sim |
| Compras com total errado | nenhuma | 0 de 27.763 | 0 de 27.664 | sim |
| Listar produtos, p95 | até 500 ms | 1,8 ms | 1,8 ms | sim |
| Ver um produto, p95 | até 500 ms | 1,8 ms | 1,8 ms | sim |
| Comprar, p95 | até 800 ms | 2,2 ms | 2,2 ms | sim |

O p95 é o tempo que 95 de cada 100 requisições não passaram. Outros números:

| Medida | Rodada 1 | Rodada 2 |
|---|---|---|
| Requisições por segundo | 226,5 | 225,8 |
| Comprar, p99 | 4,4 ms | 3,6 ms |
| Requisição mais lenta | 118,6 ms | 116,1 ms |
| Processador usado pela loja, média / pico (100% = 1 núcleo) | 5,4% / 9,7% | 4,8% / 7,8% |
| Processador da máquina inteira, média / pico | 9,7% / 68,6% | 10% / 78% |
| Memória da loja, pico | 106,2 MB | 105,9 MB |

## 5. Gargalos

**Nenhum gargalo apareceu com 500 usuários.** O teste não chegou ao limite da loja, então não mostra qual parte cederia primeiro.

| Fato medido | Hipótese (não confirmada) | Como confirmar |
|---|---|---|
| A loja usou no máximo 9,7% de um núcleo. | O JavaScript da loja roda em uma thread só. Com muito mais carga, o primeiro limite seria um núcleo cheio, mesmo com os outros livres. | Aumentar os usuários em degraus até o tempo subir e ver se a loja chega perto de 100%. |
| A memória da loja subiu de 78 para 106 MB nos primeiros 3 minutos e meio, e depois ficou entre 104 e 106 MB, nas duas rodadas. | É o Node.js reservando memória para trabalhar, e não um vazamento. | Repetir por 1 hora ou mais e ver se continua estável. |
| Algumas requisições passaram de 100 ms, contra uma mediana perto de 1 ms. | Pausa de limpeza de memória do Node.js ou outro programa do Windows. | Registrar as pausas do Node.js (`--trace-gc`) e comparar os horários. |
| O processador da máquina teve picos de 68,6% e 78%, sem aumento no uso da loja. | Outro programa do computador. | Repetir em uma máquina dedicada. |

O atraso do event loop, em `servidor.json`, ficou perto de 22 ms com 500 usuários e de 26 ms com 1 usuário. Como não cresceu com a carga, não indica sobrecarga.

## 6. Limites deste teste

- A loja e o k6 dividiram a mesma máquina, e não havia rede real. O resultado serve para comparar versões da loja neste computador.
- A loja guarda tudo em memória e o pagamento é simulado. Em um sistema real, banco de dados e pagamento costumam ser as partes mais lentas, e elas não existem aqui.
- Todos os usuários usaram o mesmo login e compraram os mesmos produtos.
- Cada usuário espera a resposta antes de continuar. Se a loja ficasse lenta, a carga diminuiria junto.
- Cinco minutos não mostram problemas que só aparecem depois de horas.

## 7. Próximo passo

Descobrir o limite: subir em degraus acima de 500 usuários até uma meta ser ultrapassada, com o k6 em outro computador. Antes disso, combinar com o time quais metas o negócio precisa.

## Arquivos

Cada rodada tem `relatorio.html` (gráficos), `k6.json` (números do k6), `servidor.json` (processador e memória a cada 5 segundos) e `resumo.md`, em `rodada-1/` e `rodada-2/`.
