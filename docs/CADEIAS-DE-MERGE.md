# Cadeias de merge

Dois itens iguais do nível N viram um item do nível N+1. Para criar um item de nível N a partir do nível 1 são necessários 2^(N-1) itens de nível 1 (o nível 8 custa 128 toques de gerador, ou menos com a chance de 15% de vir nível 2).

Fonte da verdade no código: `src/data/chains.ts`.

## Curativos (gerador: Armário de curativos, nível 1 do jogador)

| Nível | Item | Venda |
| --- | --- | --- |
| 1 | Algodão | 1 |
| 2 | Gaze | 2 |
| 3 | Esparadrapo | 4 |
| 4 | Curativo adesivo | 8 |
| 5 | Atadura | 16 |
| 6 | Tala | 32 |
| 7 | Colar elizabetano (o "cone") | 64 |
| 8 | Kit de sutura | 128 |

## Remédios (gerador: Farmácia, nível 2 do jogador)

| Nível | Item | Venda |
| --- | --- | --- |
| 1 | Comprimido | 1 |
| 2 | Cartela de comprimidos | 2 |
| 3 | Gotas | 4 |
| 4 | Xarope | 8 |
| 5 | Pomada | 16 |
| 6 | Seringa | 32 |
| 7 | Vacina | 64 |
| 8 | Bolsa de soro | 128 |

## Pet shop (gerador: Prateleira do pet shop, nível 3 do jogador)

| Nível | Item | Venda |
| --- | --- | --- |
| 1 | Petisco | 1 |
| 2 | Saquinho de ração | 2 |
| 3 | Pote de ração | 4 |
| 4 | Bolinha | 8 |
| 5 | Coleira | 16 |
| 6 | Caminha | 32 |
| 7 | Arranhador | 64 |
| 8 | Casinha | 128 |

## Fisioterapia (gerador: Armário da fisioterapia, nível 12 do jogador)

| Nível | Item | Venda |
| --- | --- | --- |
| 1 | Elásticos | 1 |
| 2 | Bola de massagem | 2 |
| 3 | Faixa elástica | 4 |
| 4 | Disco de equilíbrio | 8 |
| 5 | Cones com barra | 16 |
| 6 | Bola amendoim | 32 |
| 7 | Laser terapêutico | 64 |
| 8 | Esteira aquática | 128 |

## Ganchos para depois

- **Vacina (Remédios 7)** dispara o minigame "Vacina na hora certa" quando o paciente pede vacinação.
- **Pet shop** alimenta os pedidos de banho e tosa (minigame "Banho e tosa").
- **Kit de sutura (Curativos 8)** é o item do minigame de cirurgia (versão completa).
