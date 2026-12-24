# Minigames da cidade

Cada minigame tem um ícone no mapa e uma tela própria. As moedas são as mesmas do jogo todo; fases, estrelas e recorde de cada um ficam em `SaveData.minigames`.

| Minigame | Como se joga | Estrelas | Abre |
| --- | --- | --- | --- |
| Banho e tosa | Esfregar, enxaguar, secar e pôr o laço que o bichinho pediu, que só aparece por um instante no começo. A água tem relógio. A partir da fase 2 há pulgas, que sujam de novo o que já estava limpo; a partir da 4, ele se sacode. | banho pronto, laço certo, rapidez; a água acabou, perdeu | capítulo 5 |
| Corrida do mascote | Tocar pula, tocar de novo no ar pula mais alto. Ossinhos em sequência valem o dobro e o triplo; do passarinho não se pula. Dois tropeços terminam. Jogo de recorde. | metas de pontos em `CORRIDA.metas` | capítulo 6 |
| Vacina na hora certa | Tocar na seringa quando o ponteiro passa no verde. O mimo do balão acalma; nervoso, o ponteiro corre e o verde encolhe. O vermelho-escuro, colado no verde, vale dois sustos; três aplicações perfeitas devolvem um coração. | três menos o número de sustos | capítulo 3 |
| Fisioterapia na bola | Arrastar (ou inclinar o celular) equilibra o mascote; o vento avisa antes de empurrar, a bola às vezes murcha, e os petiscos pedem que ele se incline. | terminar com ao menos metade dos petiscos, não cair, pegar 75% deles | capítulo 2 |
| Raio-X misterioso | Arrastar troca as peças da radiografia (da fase 7 em diante, tocar também gira); peça queimada só aparece depois de mexida. No fim, dizer o que o bichinho engoliu. | limite de movimentos; palpite errado custa uma | capítulo 2 |
| Ambulância no trânsito | Deslizar os carros, cada um na própria rua, até a ambulância sair. Três "Desfazer" por partida. Fases criadas e conferidas por `arte/scripts/fases_ambulancia.mjs`. | limite de movimentos, contado do menor possível | capítulo 8 |
| Sala de espera | Arrastar cada paciente para uma poltrona atendendo aos pedidos (vizinhos, separados, na janela, num canto, na mesma fileira). Fases sorteadas por semente, sempre com solução. | limite de movimentos | capítulo 4 |
| Ache o bichinho | Arrastar a cena e tocar nos pacientes da lista antes do tempo acabar. Toque errado e dica tiram segundos; há intrusos parecidos e fujões que trocam de esconderijo. Cenas montadas por semente. | tempo que sobra | capítulo 7 |
| Hora da ração | Segurar despeja, soltar para (e ainda cai um restinho). Parar na faixa verde de cada paciente. A faixa pode balançar, o pote pode ter furo e a marca pode sumir. Três potes errados terminam. | pontos: na medida 3, bom 2, completou 1 | capítulo 5 |
| Coral dos bichos | Ouvir a música e tocar nos bichos na mesma ordem, com tempo limite; em algumas rodadas, de trás para a frente. A cada rodada entra uma nota, e nas rodadas 6 e 10, um cantor. Sem música de fundo. Jogo de recorde. | rodadas completas em `CORAL.metas` | capítulo 10 |
| Esteira aquática | Segurar acelera, soltar desacelera: ficar na faixa do programa e pegar os patinhos. Fora da faixa o fôlego acaba, e sem fôlego ele para. A partir da fase 3, encher ou escoar a água quando ela pede; a correnteza avisa e empurra a velocidade. | parte da sessão no ritmo: `ESTEIRA.metas` | capítulo 3 |
| Trilha de voltagem | Montar o fio do aparelho até o paciente com peças que somam ou tiram volts, até o valor exato. Da fase 3 em diante, a soma não pode passar do limite de choque em nenhum ponto do fio. Girar é de graça. Fases por semente, sempre com solução. | limite de movimentos; a dica custa 3 | capítulo 2 |
| Pontos de acupuntura | Passar o dedo por todos os caminhos num traço só; linha dupla passa duas vezes, seta é mão única e, da fase 4 em diante, o traço termina na bandeira. Voltar, limpar e pedir dica gastam agulhas. Fases por semente, sempre com solução. | agulhas gastas: `GASTOS` | capítulo 2 |
| Laser que alivia | Tocar nos espelhos para virar e levar a luz a todos os pontos doloridos ao mesmo tempo, sem encostar na pele sensível (escudo azul); o cristal divide a luz. Fases por semente, com o mínimo de toques conferido. | limite de toques; a dica custa 3 | capítulo 10 |
| Pista de cavaletes | Ritmo: levantar as patas da frente (toque à direita) e as de trás (à esquerda) quando cada barra passa. Tropeço gasta fôlego, dez acertos seguidos devolvem um pouco, e no meio a pista acelera. | parte dos passos no tempo certo: `CAVALETES.metas` | capítulo 7 |
| Bandagem colorida | Puxar cada faixa entre as pontas da mesma cor, sem cruzar, até cobrir a pata inteira. Limpar não devolve os gestos. Fases por semente, sempre com solução. | limite de gestos | capítulo 4 |
| Desfaz-nó | Arrastar os pontos do músculo até nenhum fio cruzar com outro; ponto com parafuso não anda e, da fase 4 em diante, fio esticado demais (laranja) também conta como nó. Fases por semente, sempre com solução. | limite de movimentos; a dica custa 3 | capítulo 9 |
| Onda certa | Ultrassom: arrastar altura, largura e (fase 4 em diante) posição até a onda encaixar na do paciente e segurar. Nas fases altas a onda respira na altura e na largura e precisa ficar encaixada por mais tempo. Tem relógio. | tempo por área: `ONDA.tempo` | capítulo 8 |
| Quente e frio | Virar gel de um pote no outro até separar as cores; só junta com a mesma cor. Em algumas fases, desde a 4, as camadas de baixo começam escondidas. Fases por semente, sempre com solução. | limite de viradas; a dica custa 3 | capítulo 6 |
| Cadeirinha sob medida | Soltar os parafusos à vista e encher as caixas da mesma cor; sem caixa, vão para os furos (quatro, e três da fase 6 em diante). Chapa solta cai e descobre outras. Três dicas por partida. A cadeirinha do mascote ganha peças. | menos furos ocupados ao mesmo tempo: `CADEIRINHA.metas` | capítulo 3 |
| Caça-bugs | Tocar nos bugs que comem o código do Ramiro antes que cheguem ao começo da linha. O de casca pede dois toques, o duplo vira dois; borboleta não é bug. A caneca de café, cheia, congela todos. | três linhas estragadas terminam; estrelas pelo que sobrou | capítulo 4 |
| Toninho no código | Montar a lista de comandos e apertar Rodar: o Toninho obedece ao pé da letra e precisa pegar todos os ossos. Nas fases altas há poças para pular e o "truque", uma lista guardada para repetir. Fases por semente, sempre com solução. | tentativas usadas | capítulo 5 |
| Memória cheia | Encaixar os arquivos na memória: linha ou coluna completa se apaga. Soltar todas as pastas presas antes de acabarem as peças. Fases por semente. | peças usadas | capítulo 7 |
| Rota dos dados | Tocar nas chaves da rede para mandar cada pacote ao servidor da cor dele, com cada vez mais pacotes ao mesmo tempo e alguns urgentes. Três entregas erradas derrubam a internet. | entregas certas | capítulo 9 |

**Prêmio** (`PAGA` em `src/data/minigames.ts`): a primeira vitória em cada fase paga bem, repetir paga pouco. A primeira vitória do dia em cada minigame rende também patinhas e um ingresso.

## Capítulos

`desdeCapitulo` em `MINIGAMES` (`src/data/minigames.ts`). A divisão é escolha do dono do projeto e está fixada em `tests/minigames.test.ts`: a cidade abre no capítulo 2, com quatro jogos, e cada capítulo seguinte abre de um a três. No mapa, os do próximo capítulo aparecem trancados; ao entrar num capítulo novo, a cidade anuncia os que abriram. Quem já jogou um que agora abre mais tarde não perde nada: fases e estrelas ficam no save até o capítulo chegar.

## Energia e desafio

Números em `src/data/desafio.ts`, contas em `src/core/minigames.ts`, telas em `src/scenes/minigames/base.ts` e `src/ui/energia.ts`.

- **Energia**: é a mesma da clínica. Cada partida custa 10; a primeira de cada jogo é grátis, e três estrelas devolvem 3. Acabou: esperar recarregar (1 a cada 2 minutos, até 100) ou comprar um lanche com moedas (até 3 por dia, cada um pelo dobro do anterior). O Combina Pet segue a mesma regra, com a fase do dia grátis.
- **Dificuldade**: `dureza(fase)` é o número passado para a tabela de cada jogo. Sobe mais depressa que a fase, salta na fase difícil (a cada cinco, moedas em dobro) e alivia na seguinte. A semente continua sendo o número da fase.
- **Limites**: jogos de quebra-cabeça usam `Limite` (`src/core/limite.ts`), contado da melhor solução conhecida, para toda fase continuar possível.
- **Recompensas**: sequência de vitórias em qualquer minigame (3, 5 e 7) paga moedas a mais; baú a cada 15 estrelas somadas; uma segunda chance por partida, com moedas.
- Nada disso usa dinheiro de verdade.

## Fazer um minigame novo

1. Regras em `src/core/<jogo>.ts`, sem Phaser, com teste em `tests/`. Conteúdo e dificuldade em `src/data/<jogo>.ts`.
2. Uma entrada em `MINIGAMES` (`src/data/minigames.ts`): nome, ícone, capítulo e fundo. O prédio dele na cidade é modelado em `arte/blender/marcos.py` e posto no mapa em `MARCOS` (`src/data/cidadeLugares.ts`).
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

## Os quatro de tecnologia

A Fabrine ajuda o Ramiro, que é programador, quando tem uma folga. Ficam na aba Tecnologia da lista de minigames (`tech: true`) e cada um é apresentado por uma cena da história: `cena_bugs`, `cena_codigo`, `cena_memoria` e `cena_site`. As telas usam a janela de computador de `src/ui/monitor.ts`. Regras em `src/core/{bugs,codigo,blocos,rota}.ts`, números em `src/data/`, testes em `tests/tecnologia.test.ts`.
