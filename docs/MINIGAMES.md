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
| Esteira aquática | Segurar acelera, soltar desacelera: ficar na faixa do programa e pegar os patinhos. A partir da fase 3, encher ou escoar a água quando ela pede. | parte da sessão no ritmo: `ESTEIRA.metas` | capítulo 2 |
| Trilha de voltagem | Montar o fio do aparelho até o paciente com peças que somam ou tiram volts, até o valor exato. Tocar gira. Fases por semente, sempre com solução. | movimentos perto do necessário; a dica custa 3 | capítulo 2 |
| Pontos de acupuntura | Passar o dedo por todos os caminhos num traço só; linha dupla passa duas vezes e seta é mão única. Fases por semente, sempre com solução. | poucos passos desfeitos: `GASTOS` | capítulo 3 |
| Laser que alivia | Tocar nos espelhos para virar e levar a luz a todos os pontos doloridos ao mesmo tempo; o cristal divide a luz. Fases por semente, com o mínimo de toques conferido. | toques perto do mínimo; a dica custa 3 | capítulo 3 |
| Pista de cavaletes | Ritmo: levantar as patas da frente (toque à direita) e as de trás (à esquerda) quando cada barra passa. A pista acelera e as barras vêm em dupla nas fases altas. | parte dos passos no tempo certo: `CAVALETES.metas` | capítulo 3 |
| Bandagem colorida | Puxar cada faixa entre as pontas da mesma cor, sem cruzar, até cobrir a pata inteira. Fases por semente, sempre com solução. | gestos além de um por faixa: `BANDAGEM.folga` | capítulo 4 |
| Desfaz-nó | Arrastar os pontos do músculo até nenhum fio cruzar com outro; ponto com parafuso não anda. Fases por semente, sempre com solução. | movimentos perto do número de pontos; a dica custa 3 | capítulo 4 |
| Onda certa | Ultrassom: arrastar altura, largura e (fase 6 em diante) posição até a onda encaixar na do paciente e segurar um instante. Nas fases altas a onda respira. | tempo por área: `ONDA.tempo` | capítulo 4 |
| Quente e frio | Virar gel de um pote no outro até separar as cores; só junta com a mesma cor. Em algumas fases as camadas de baixo começam escondidas. Fases por semente, sempre com solução. | viradas perto da solução achada; a dica custa 3 | capítulo 5 |
| Cadeirinha sob medida | Soltar os parafusos à vista e encher as caixas da mesma cor; sem caixa, vão para os furos. Chapa solta cai e descobre outras. A cadeirinha do mascote ganha peças. | menos furos ocupados ao mesmo tempo: `CADEIRINHA.metas` | capítulo 5 |

**Prêmio** (`PAGA` em `src/data/minigames.ts`): a primeira vitória em cada fase paga bem, repetir paga pouco. A primeira vitória do dia em cada minigame rende também patinhas e um ingresso.

## Fazer um minigame novo

1. Regras em `src/core/<jogo>.ts`, sem Phaser, com teste em `tests/`. Conteúdo e dificuldade em `src/data/<jogo>.ts`.
2. Uma entrada em `MINIGAMES` (`src/data/minigames.ts`): nome, ícone, capítulo, lugar no mapa e fundo.
3. Uma cena que estende `CenaMinigame` (`src/scenes/minigames/base.ts`) e entra em `src/scenes/minigames/index.ts`. A base cuida do fundo, do topo, dos cartões de início e fim, do prêmio e do salvamento; a cena só faz `pecas`, `montar`, `comecar`, `passo` e chama `terminar`.
4. Peças 3D em `arte/blender/minigames.py`, levadas para o jogo por `arte/scripts/minigames_jogo.py`. Fundos pintados em `arte/ia/cenarios.py`.
5. A folha do mascote de lado e as casas da rua vêm de `arte/meshy/corrida.py` (modelos da Meshy).

## Os dez de fisioterapia animal

Aprovados e publicados em 22/12/2026; ficam na aba Fisioterapia da lista de minigames (`fisio: true`). A mecânica pode lembrar jogos conhecidos; arte, nomes e fases são nossos.

1. **Trilha de voltagem** (eletroterapia): montar a trilha do aparelho até o músculo com peças que somam ou tiram volts, até o valor exato.
2. **Esteira aquática**: velocidade e nível da água para o paciente andar no ritmo certo, sem cansar.
3. **Pontos de acupuntura**: ligar todos os pontos num traço só, sem repetir caminho.
4. **Laser que alivia** (laserterapia): girar espelhos para levar a luz aos pontos doloridos.
5. **Pista de cavaletes**: ritmo; tocar quando cada pata passa por cima da barra.
6. **Bandagem colorida**: ligar as cores iguais com fitas que cobrem a pata inteira sem se cruzar.
7. **Desfaz-nó** (massagem): arrastar os pontos do músculo até nenhuma linha ficar cruzada.
8. **Onda certa** (ultrassom): ajustar altura e largura da onda até encaixar no desenho pedido.
9. **Quente e frio** (compressas): separar os géis por cor nos potes.
10. **Cadeirinha sob medida**: soltar os parafusos na ordem certa para montar a cadeirinha de rodas.
