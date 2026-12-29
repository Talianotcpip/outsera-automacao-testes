## Teste de carga: 500 usuários simultâneos por 5m

Pico de 500 usuários, 82.993 requisições (225,8 por segundo).

| Medida | Meta | Obtido | Amostras | Passou? |
|---|---|---|---|---|
| `http_req_duration{name:listar}` | `p(95)<500` | 1,8 ms | 27.664 | ✅ |
| `http_req_duration{name:ver}` | `p(95)<500` | 1,8 ms | 27.664 | ✅ |
| `checks` | `rate>0.99` | 100% | 82.992 | ✅ |
| `http_req_failed` | `rate<0.01` | 0% | 82.993 | ✅ |
| `http_req_duration{name:comprar}` | `p(95)<800` | 2,2 ms | 27.664 | ✅ |
| `compra_errada` | `rate==0` | 0% | 27.664 | ✅ |

| Ação | Mediana (ms) | p95 (ms) | p99 (ms) | Máximo (ms) |
|---|---|---|---|---|
| listar | 0,8 | 1,8 | 3,3 | 78,6 |
| ver | 0,7 | 1,8 | 3,3 | 78,6 |
| comprar | 1 | 2,2 | 3,6 | 116,1 |

| Computador | Média | Pico |
|---|---|---|
| Processador usado pela loja (100% = 1 núcleo) | 4,8% | 7,8% |
| Processador da máquina inteira (loja, k6 e o resto) | 10% | 78% |
| Memória da loja | 97,5 MB | 105,9 MB |
| Atraso do event loop, p99 | 22 ms | 25 ms |
