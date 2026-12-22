# Arquitetura e progressão

## Princípios

1. **Regras separadas do desenho.** `src/core/Game.ts` tem toda a lógica (tabuleiro, energia, pedidos, XP). As cenas do Phaser só chamam os métodos e redesenham. Assim a lógica é testada sem navegador e a arte pode mudar sem mexer nas regras.
2. **Conteúdo em dados.** Cadeias, geradores, pacientes, níveis e balanceamento ficam em `src/data/`. Adicionar uma cadeia, gerador ou nível é editar uma tabela.
3. **Save versionado.** `SaveData.version` + `migrate()` em `save.ts`. Toda mudança no formato do save ganha um passo de migração, para o progresso do jogador nunca se perder.

## Minigames

O jogo é um conjunto de minigames ligados pela história da Dra. Fabrine. A tela inicial é o **mini mundo**: os arredores da clínica em ilustração isométrica (2.5D), com a Fabrine e o mascote andando por ali. Cada minigame é um ícone em cima de um objeto do mapa; tocar faz a Fabrine caminhar até lá e abre o minigame.

| Tela | Arquivo | Regras | Conteúdo |
| --- | --- | --- | --- |
| Mini mundo (ícones dos minigames, moedas, ajustes, reforma acontecendo no mapa) | `src/scenes/MundoScene.ts` | `src/core/mundo.ts` | `src/data/mundo.ts`, `src/data/mundoCamadas.ts` |
| Clínica (merge) | `src/scenes/BoardScene.ts` | `src/core/Game.ts` | `src/data/chains.ts`, `generators.ts`, `patients.ts`... |
| Combina Pet (combinar 3) | `src/scenes/CombinaScene.ts` | `src/core/combina.ts` | `src/data/combina.ts` |
| Central de prêmios (abre por cima do mapa ou do tabuleiro) | `src/scenes/PremiosScene.ts` | `src/core/Premios.ts` | `src/data/premios.ts` |

- Um único `Game` (estado e save) é criado em `main.ts` e fica no `registry` do Phaser; todas as telas leem dele. As moedas são uma carteira só para todos os minigames.
- Cada minigame guarda o próprio progresso dentro do save (`SaveData.combina` para o Combina Pet).
- Para entrar num minigame a partir da história no futuro: `this.scene.start('combina', { fase: 3 })`.

### Clínica: mecânicas além do merge

- **Bolha:** em 10% dos merges, uma cópia do item novo aparece numa bolha ao lado. Dá para comprar com moedas em 60 s; depois ela estoura. Itens na bolha não mexem, não juntam e não entregam.
- **Presentes e baús** (`src/data/baus.ts`): casas do tipo `chest` que soltam um item por toque. O presente abre na hora; o baú destranca em 2 minutos (ou na hora, pagando moedas). Chegam a cada 4 pedidos, com pacientes VIP e a cada subida de nível. Sem casa livre, esperam em `SaveData.pendingCells`.
- **Pacientes VIP:** no máximo um por vez, a partir do nível 2. Têm tempo (8 min), pagam o dobro de moedas, dão presente e 2 patinhas extras. Se o tempo acaba, vão embora.
- **Patinhas e reforma** (`src/data/reforma.ts`): cada pedido dá 1 patinha por item. As 7 tarefas de reforma (terreno, banco, casinha dos pets, parquinho, piscina, jardim e fachada) são feitas em ordem e cada uma muda uma parte do mini mundo.
- **Maleta (inventário):** arrastar um item até a maleta guarda; tocar nela abre as vagas (4 no começo, até 12 compradas com moedas, preço dobrando).
- **Lanche:** sem energia (ou tocando no contador) dá para trocar moedas por energia.
- **Tesoura e coringa** (casas do tipo `tool`): a tesoura divide um item em dois do nível de baixo; o coringa junta com qualquer item. A tesoura chega nos níveis ímpares e o coringa no bônus do dia completo.
- **Livro de coleção:** tocar na aba do item na barra de baixo abre o livro; cada item descoberto paga moedas uma vez (`SaveData.colecaoResgatada`).
- **Tarefas do dia** (`src/data/diarias.ts`): três metas que zeram à meia-noite do aparelho, cada uma com prêmio, e um bônus pelas três (`SaveData.diarias`). Fazer as três em dias seguidos aumenta o bônus (10 moedas por dia de sequência, até 7).
- **Melhoria dos geradores** (`GENERATOR_UPGRADES`): com o gerador selecionado, o botão Melhorar gasta moedas e ele passa a soltar itens de nível mais alto. O nível aparece num selo verde no canto.
- **Ajudas:** casa verde com visto embaixo dos itens que algum pedido quer, cantoneiras amarelas na seleção, itens iguais pulsando ao arrastar, dica automática depois de 8 s parado e mãozinha de tutorial até o primeiro pedido.
- `Game.tick(now)` cuida de tudo que anda com o relógio (energia, bolhas, VIP); a cena chama a cada segundo.

### Prêmios

- `Game.premios` (classe `Premios`) cuida de presente diário, roleta, cofrinho, passe da semana, álbum, conquistas, amizade, corrida e moedas da ausência. O estado fica em `SaveData.premios`. Todo prêmio é um objeto `Premio` entregue por `Game.darPremio`.
- `pendentes()` diz quais quadros têm algo para pegar: é o que acende o alerta vermelho no mapa e no tabuleiro.
- `abrirPremios(cena, painel?)` abre a central e pausa a tela de baixo, que recebe `resume` quando ela fecha.
- `marcarPresenca` é chamado a cada segundo em `main.ts` com o app visível. Um intervalo grande conta como ausência e rende moedas.
- A corrida só anda com o tabuleiro aberto (`Game.tick`).
- Sons em `src/ui/som.ts`, feitos com WebAudio, sem arquivos. Os ajustes ficam no aparelho, fora do save.

### Combina Pet

- Grade 8x8 com 5 ou 6 tipos de petisco (ossinho, peixinho, patinha, cenoura, coração, folhinha).
- Trocar duas peças vizinhas que formem 3 ou mais iguais em linha. 4 em linha viram peça listrada (limpa a linha ou coluna), L ou T viram peça brilhante (estoura 3x3), 5 em linha viram o novelo arco-íris (leva todas de uma cor).
- Especiais trocadas entre si fazem combos: listrada + listrada = cruz, listrada + brilhante = 3 linhas e 3 colunas, brilhante + brilhante = 5x5, novelo + peça = todas daquela cor, novelo + novelo = tabuleiro inteiro.
- Peças que caem e combinam sozinhas (cascata) multiplicam os pontos.
- Cada fase é uma sessão de fisioterapia de um paciente, com objetivo (pontos ou coletar petiscos), limite de jogadas e 3 estrelas. Jogadas que sobram viram 250 pontos cada. Vencer dá moedas (10 + 10 por estrela) e libera a próxima fase.
- As 10 fases ficam em `src/data/combina.ts` (`FASES`). Adicionar uma fase é acrescentar uma linha.

## História

`src/data/historia.ts` tem os capítulos, os personagens e as cenas de conversa. As regras ficam em `Game.chapter()`, `chapterProgress()`, `buyClinic()` e `pendingScene()`.

| Capítulo | Onde a Fabrine está | Meta | Fundo da tela |
| --- | --- | --- | --- |
| 1. De casa em casa | Atende a domicílio | Atender 5 pacientes (`BALANCE.chapter1Orders`) | Rua do bairro |
| 2. A placa de vende-se | Acha a clínica antiga à venda | Juntar 150 moedas e comprar (`BALANCE.clinicPrice`) | Bairro e a clínica com a placa |
| 3. Mãos à obra | Reforma a clínica e os arredores | As 7 tarefas de reforma, pagas com patinhas | Clínica no estado da reforma |
| 4. Portas abertas | Clínica inaugurada | Continuar atendendo | Recepção da clínica |

- Mudou de capítulo: o jogo emite `chapterChanged`; a tela mostra a faixa do capítulo e depois a cena de conversa.
- As cenas (`CENAS`) dizem em que capítulo (e quantas tarefas de reforma) aparecem; cada fala tem quem fala, a expressão (`humor`) e pode trocar o fundo. Vistas ficam em `SaveData.seenChapters`.
- A cena de conversa (`src/ui/dialogo.ts`) mostra o fundo pintado, o retrato de quem fala entrando pelo lado dele, a fita com o nome e o texto digitado; toque completa ou avança, "Pular" fecha.
- O botão do martelo no topo abre o painel do capítulo: compra da clínica no capítulo 2 e a próxima tarefa de reforma no 3.
- Save versão 6: quem vinha da versão 5 com alguma reforma feita já é dono da clínica e pula as duas primeiras cenas.
- Save versão 7: as tarefas antigas da fachada viram as novas (pela ordem) e `mundoVisto` conta quantas reformas o mini mundo já mostrou.
- Save versão 8: entram os prêmios. Quem já passou de um capítulo não recebe as cenas novas dele de uma vez.
- No capítulo 4 o fundo do tabuleiro acompanha a história: é o lugar da última conversa vista (`lugarDoTabuleiro`).

Personagens: Dra. Fabrine (normal, surpresa e pensativa), Dona Lurdes, Seu Antônio, Bia e Téo, ilustrados no PC (`arte/ia/personagens.json`). Fundos: `fundo-bairro`, `fundo-sala`, `fundo-clinica-velha`, `fundo-clinica-dentro` e os nove de dezembro de 2026: `fundo-bairro-chuva`, `-sitio`, `-parque`, `-hidro`, `-consultorio`, `-clinica-noite`, `-fisio`, `-petshop` e `-praca-festa`. Enquanto um fundo não existe em `public/assets/cenario/`, a cena dele espera (`BoardScene.cenaPendente`). As figurinhas de lugares usam peças do mapa até lá; depois, recortes dos fundos (`arte/scripts/figurinhas.py`).

## Mini mundo

- **Camadas.** `arte/blender/mundo_camadas.py` renderiza cada peça do mapa sozinha (chão seco e verde, clínica velha e nova, casinha, parquinho, piscina, banco, van, postes, cada árvore seca e verde) com a mesma câmera, e anota os pontos do caminho e dos ícones. `arte/scripts/mundo_jogo.py` recorta tudo para `public/assets/mundo/*.webp`, monta as folhas de animação da Fabrine e do mascote (modelos do Meshy) e gera `src/data/mundoCamadas.ts`.
- **Reforma no mapa.** `REGRAS_CAMADAS` (`src/data/mundo.ts`) diz com quantas tarefas feitas cada camada entra ou sai. Ao voltar do tabuleiro depois de uma reforma, a câmera vai até a peça, sobe poeira, a peça troca e chove confete (`revelacaoPendente` / `marcarRevelado` no `Game`).
- **Ícones.** `pontosDeInteresse` escolhe os ícones de cada capítulo: Combina Pet (no lote vazio, depois no parquinho), Atendimentos (maleta no banco nos capítulos 1 e 2, maca na clínica depois), Comprar no capítulo 2 e o martelo da próxima reforma no capítulo 3. A Fabrine anda pelo grafo `CAMINHOS` (busca em largura em `caminho`).
- **Cidade em volta.** O mapa (`TAMANHO_MAPA`) é maior que a área da câmera (`AREA_CAMERA`), então a borda nunca aparece; a tela rola nos dois sentidos presa nessa área (`limitarCamera`). As camadas `cidade-*` (chão, quarteirões, casas, lojas, praça) estão sempre visíveis.
- **Trânsito.** Carros nas duas mãos da rua (`rua-a`, `rua-b`), pedestres e gente passeando com cachorro nas duas calçadas (`calcada-1`, `calcada-2`). Cada figurante tem uma folha para cada sentido (`-desce`, `-sobe`), o ponto do chão em `ORIGEM` e, nos passeios, a mão e a coleira em `GUIA` para desenhar a guia.
- **Nitidez.** O canvas tem a quantidade real de pixels do aparelho (`NITIDEZ` em `src/ui/tela.ts`, até 2,5x) e cada câmera é ampliada nessa proporção; as posições continuam em 720 x 1280. A arte do mundo vem em 2x (`ESCALA_ARTE`). Toques: use `toque(pointer)` para ter a posição lógica.
- **Animações.** Árvores e arbustos balançam, folhas caem, nuvens passam, a água da piscina brilha, borboletas aparecem com tudo pronto, a Fabrine (com contorno branco, anel no chão e setinha em cima) respira, anda e acena, e o mascote abana o rabo, corre até a porta quando a fachada fica pronta e brinca com a bola.

## Progressão por nível

```
Pedido atendido ──► moedas + XP + patinhas ──► sobe de nível ──► libera conteúdo
                                                    │
                                                    ├─ novas cadeias e geradores (unlockChains / unlockLevel)
                                                    ├─ pedidos mais difíceis (maxOrderLevel, maxItemsPerOrder)
                                                    ├─ casas do tabuleiro (LOCKED_CELLS)
                                                    └─ recompensa (moedas, energia, baú, tesoura)
```

## Próximas peças (ordem sugerida)

| Peça | Onde entra |
| --- | --- |
| Evento de tempo limitado | tabuleiro e prêmios próprios |
| Capítulo 5 em diante (hidroterapia, sala de exercícios, segundo andar) | novas tarefas de reforma e cenas em `historia.ts` |
| Mais minigames (banho e tosa, vacina...) | uma cena por minigame + um ponto em `pontosDeInteresse` (`src/core/mundo.ts`) |
| Piscina como minigame | hoje o ícone da piscina mostra "Em breve" |
