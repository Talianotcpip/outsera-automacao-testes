## Teste de carga: 500 usuários simultâneos por 5m

Pico de 500 usuários, 83.290 requisições (226,5 por segundo).

| Medida | Meta | Obtido | Amostras | Passou? |
|---|---|---|---|---|
| `http_req_duration{name:listar}` | `p(95)<500` | 1,8 ms | 27.763 | ✅ |
| `http_req_failed` | `rate<0.01` | 0% | 83.290 | ✅ |
| `http_req_duration{name:ver}` | `p(95)<500` | 1,8 ms | 27.763 | ✅ |
| `checks` | `rate>0.99` | 100% | 83.289 | ✅ |
| `http_req_duration{name:comprar}` | `p(95)<800` | 2,2 ms | 27.763 | ✅ |
| `compra_errada` | `rate==0` | 0% | 27.763 | ✅ |

| Ação | Mediana (ms) | p95 (ms) | p99 (ms) | Máximo (ms) |
|---|---|---|---|---|
| listar | 0,8 | 1,8 | 4,1 | 60 |
| ver | 0,8 | 1,8 | 4 | 118,6 |
| comprar | 1,1 | 2,2 | 4,4 | 64,1 |

| Computador | Média | Pico |
|---|---|---|
| Processador usado pela loja (100% = 1 núcleo) | 5,4% | 9,7% |
| Processador da máquina inteira (loja, k6 e o resto) | 9,7% | 68,6% |
| Memória da loja | 98 MB | 106,2 MB |
| Atraso do event loop, p99 | 22,2 ms | 28,4 ms |
