# Minigames da cidade

Cada minigame tem um ícone no mapa e uma tela própria. As moedas são as mesmas do jogo todo; fases, estrelas e recorde de cada um ficam em `SaveData.minigames`.

| Minigame | Como se joga | Estrelas | Abre |
| --- | --- | --- | --- |
| Banho e tosa | Esfregar, enxaguar, secar e pôr o laço que o bichinho pediu. A partir da fase 2 há pulgas para pegar; a partir da 4, ele se sacode. | banho pronto, laço certo, rapidez | capítulo 2 |
| Corrida do mascote | Tocar pula, tocar de novo no ar pula mais alto. Ossinhos valem pontos; três tropeços terminam. Jogo de recorde. | metas de pontos em `CORRIDA.metas` | capítulo 2 |
| Vacina na hora certa | Tocar na seringa quando o ponteiro passa no verde. O mimo do balão acalma; nervoso, o ponteiro corre e o verde encolhe. | três menos o número de sustos | capítulo 2 |
| Fisioterapia na bola | Arrastar (ou inclinar o celular) equilibra o mascote; o vento avisa antes de empurrar, e os petiscos pedem que ele se incline. | terminar, não cair, pegar 60% dos petiscos | capítulo 2 |
| Raio-X misterioso | Arrastar troca as peças da radiografia (da fase 7 em diante, tocar também gira); no fim, dizer o que o bichinho engoliu. | poucos movimentos; palpite errado custa uma | capítulo 3 |
| Ambulância no trânsito | Deslizar os carros, cada um na própria rua, até a ambulância sair. Fases criadas e conferidas por `arte/scripts/fases_ambulancia.mjs`. | movimentos perto do menor possível | capítulo 3 |
| Sala de espera | Arrastar cada paciente para uma poltrona atendendo aos pedidos (vizinhos, separados, na janela). Fases sorteadas por semente, sempre com solução. | poucas mudanças de lugar | capítulo 3 |
| Ache o bichinho | Arrastar a cena e tocar nos pacientes escondidos antes do tempo acabar. Toque errado e dica tiram segundos. Cenas montadas por semente. | tempo que sobra | capítulo 4 |
| Hora da ração | Segurar despeja, soltar para (e ainda cai um restinho). Parar na faixa verde de cada paciente. | pontos: na medida 3, bom 2, completou 1 | capítulo 4 |
| Coral dos bichos | Ouvir a música e tocar nos bichos na mesma ordem; a cada rodada entra uma nota, e nas rodadas 6 e 10, um cantor. Sem música de fundo. Jogo de recorde. | rodadas completas em `CORAL.metas` | capítulo 4 |

**Prêmio** (`PAGA` em `src/data/minigames.ts`): a primeira vitória em cada fase paga bem, repetir paga pouco. A primeira vitória do dia em cada minigame rende também patinhas e um ingresso.

## Fazer um minigame novo

1. Regras em `src/core/<jogo>.ts`, sem Phaser, com teste em `tests/`. Conteúdo e dificuldade em `src/data/<jogo>.ts`.
2. Uma entrada em `MINIGAMES` (`src/data/minigames.ts`): nome, ícone, capítulo, lugar no mapa e fundo.
3. Uma cena que estende `CenaMinigame` (`src/scenes/minigames/base.ts`) e entra em `src/scenes/minigames/index.ts`. A base cuida do fundo, do topo, dos cartões de início e fim, do prêmio e do salvamento; a cena só faz `pecas`, `montar`, `comecar`, `passo` e chama `terminar`.
4. Peças 3D em `arte/blender/minigames.py`, levadas para o jogo por `arte/scripts/minigames_jogo.py`. Fundos pintados em `arte/ia/cenarios.py`.
5. A folha do mascote de lado e as casas da rua vêm de `arte/meshy/corrida.py` (modelos da Meshy).
