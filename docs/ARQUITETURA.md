# Arquitetura e progressão

## Princípios

1. **Regras separadas do desenho.** `src/core/Game.ts` tem toda a lógica (tabuleiro, energia, pedidos, XP). As cenas do Phaser só chamam os métodos e redesenham. Assim a lógica é testada sem navegador e a arte pode mudar sem mexer nas regras.
2. **Conteúdo em dados.** Cadeias, geradores, pacientes, níveis e balanceamento ficam em `src/data/`. Adicionar uma cadeia, gerador ou nível é editar uma tabela.
3. **Save versionado.** `SaveData.version` + `migrate()` em `save.ts`. Toda mudança no formato do save ganha um passo de migração, para o progresso do jogador nunca se perder.

## Minigames

O jogo é um conjunto de minigames ligados pela história da Dra. Fabrine. A tela inicial é o **mini mundo**: os arredores da clínica em ilustração isométrica (2.5D), com a Fabrine e o mascote andando por ali. Cada minigame é um ícone em cima de um objeto do mapa; tocar faz a Fabrine caminhar até lá e abre o minigame.

| Tela | Arquivo | Regras | Conteúdo |
| --- | --- | --- | --- |
| Modo construção (abre dentro do mini mundo) | `src/scenes/EdicaoTerreno.ts` | `src/core/construcao.ts` | `src/data/construcao.ts` |
| Mini mundo (ícones dos minigames, moedas, ajustes, reforma acontecendo no mapa) | `src/scenes/MundoScene.ts` | `src/core/mundo.ts` | `src/data/mundo.ts`, `src/data/mundoCamadas.ts` |
| Visitas a domicílio (tela inicial do capítulo 1) | `src/scenes/DomicilioScene.ts` | `src/core/mundo.ts` (`telaInicial`, `caminhoDoCarro`) | `src/data/domicilio.ts` (gerado) |
| Clínica (merge) | `src/scenes/BoardScene.ts` | `src/core/Game.ts` | `src/data/chains.ts`, `generators.ts`, `patients.ts`... |
| Combina Pet (combinar 3) | `src/scenes/CombinaScene.ts` | `src/core/combina.ts` | `src/data/combina.ts` |
| Central de prêmios (abre por cima do mapa ou do tabuleiro) | `src/scenes/PremiosScene.ts` | `src/core/Premios.ts` | `src/data/premios.ts` |
| Central de diversão: jogos com ingresso, desafios, lojinha, passeio | `src/scenes/DiversaoScene.ts` | `src/core/Diversao.ts` | `src/data/diversao.ts` |
| Festas do bairro (Natal, carnaval, junina...): entram sozinhas pela data | `src/scenes/MundoScene.ts` e painel em `DiversaoScene.ts` | `src/core/Festas.ts` | `src/data/festas.ts` |
| Música: a principal é `public/assets/som/musica.mp3` em volta contínua; a do Combina Pet é composta na hora | `src/ui/musica.ts` | `src/core/musica.ts` | — |
| Carteirinha da doutora | painel em `DiversaoScene.ts` (abre pelo retrato na cidade) | `src/core/carreira.ts` | `src/data/carreira.ts` |
| Cartas do bairro | painel em `DiversaoScene.ts` (abre pelo envelope na cidade) | `src/core/Cartas.ts` | `src/data/cartas.ts` |
| Peças da história na cidade (Rede, tenda, reboque, medalhas, apagão) | `src/scenes/MundoScene.ts` (`momentoDaHistoria`) | `cidadeDaHistoria` em `src/core/mundo.ts` | `src/data/historiaCidade.ts`, gerado por `arte/scripts/historia_cidade.py` |

- Um único `Game` (estado e save) é criado em `main.ts` e fica no `registry` do Phaser; todas as telas leem dele. As moedas são uma carteira só para todos os minigames.
- Cada minigame guarda o próprio progresso dentro do save (`SaveData.combina` para o Combina Pet).
- Para entrar num minigame a partir da história no futuro: `this.scene.start('combina', { fase: 3 })`.

### Clínica: mecânicas além do merge

- **Bolha:** em 10% dos merges, uma cópia do item novo aparece numa bolha ao lado. Dá para comprar com moedas em 60 s; depois ela estoura. Itens na bolha não mexem, não juntam e não entregam.
- **Presentes e baús** (`src/data/baus.ts`): casas do tipo `chest` que soltam um item por toque. O presente abre na hora; o baú destranca em 2 minutos (ou na hora, pagando moedas). Chegam a cada 4 pedidos, com pacientes VIP e a cada subida de nível. Sem casa livre, esperam em `SaveData.pendingCells`.
- **Pacientes VIP:** no máximo um por vez, a partir do nível 2. Têm tempo (8 min), pagam o dobro de moedas, dão presente e 2 patinhas extras. Se o tempo acaba, vão embora.
- **Patinhas e reforma** (`src/data/reforma.ts`): cada pedido dá 1 patinha por item. As 7 tarefas de reforma, que também custam moedas e devolvem energia (terreno, banco, casinha dos pets, parquinho, piscina, jardim e fachada) são feitas em ordem e cada uma muda uma parte do mini mundo.
- **Maleta (inventário):** arrastar um item até a maleta guarda; tocar nela abre as vagas (4 no começo, até 12 compradas com moedas, preço dobrando).
- **Energia:** volta 1 a cada 2 minutos e ninguém guarda mais de 100 (`BALANCE`). Todo prêmio passa por `Game.ganharEnergia`: o que não cabe vira 1 moeda por ponto, e a tela avisa (evento `energyOverflow`, em `src/main.ts`). A Dona Lurdes, se for ajudante, traz café uma vez por dia quando a energia acaba.
- **Lanche:** sem energia (ou tocando no contador) dá para trocar moedas por energia, até 3 vezes por dia, cada uma pelo dobro da anterior.
- **Grande Apagão** (`src/core/apagao.ts`, `src/data/apagao.ts`): a rede cai no capítulo 4 e a bateria passa a guardar 20; cada um dos quatro postes consertados com pacientes atendidos e minigames vencidos devolve 20. Quem jogava antes da versão 1.1.0 passa pela virada (`src/core/viradaDaEnergia.ts`, na migração do save 20 para o 21): a energia guardada vai a zero e cada ponto vira 8 moedas; o resto do progresso não muda.
- **Pulguinhas** (`PULGAS`): a partir do nível 5, às vezes uma pulga prende um item. Juntar dois itens numa casa vizinha espanta.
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
- Cada fase é uma sessão de fisioterapia de um paciente, com objetivo (pontos ou coletar petiscos), limite de jogadas e 3 estrelas. Jogadas que sobram viram 250 pontos cada. A primeira vitória paga bem (`moedasDaFase`, `patinhasDaFase`), repetir paga pouco, e uma em cada cinco fases é difícil e paga em dobro.
- As 75 fases da primeira volta ficam em `src/data/combina.ts` (`BASES`); as 76 a 135 são as de 16 a 75 no espelho, com menos jogadas (`noEspelho`). O limite de jogadas e os pontos das estrelas ficam em `combinaRitmo.ts`, gerado por `npm run calibrar` (um jogador simulado joga cada fase muitas vezes). Mudou uma fase ou uma regra? Rode de novo.
- **Pulguinhas** (`Peca.pulga`, letra `p` no mapa): somem junto com a peça combinada; as que sobram pulam para uma vizinha depois de cada jogada.

## História

`src/data/historia.ts` tem os capítulos, os personagens e as cenas de conversa. As regras ficam em `Game.chapter()`, `chapterProgress()`, `buyClinic()` e `pendingScene()`.

São 10 capítulos; a trama e a lista de casos estão em [HISTORIA.md](HISTORIA.md). Os capítulos 1, 4 e seguintes andam por atendimentos; o 2 termina com a compra e o 3 com a reforma.

- **Casos especiais** (`src/data/casos.ts`): o paciente que fecha cada etapa. Entra no primeiro cartão, pede itens difíceis, paga mais e dá um prêmio. Enquanto espera, só ele faz a história andar (`casoPendente`, `contarNaHistoria`).
- O capítulo 1 acontece na tela das visitas, só com os atendimentos. A cidade abre no 2 e o Combina Pet, com a compra da clínica (3).
- Mudou de capítulo: o jogo emite `chapterChanged`; a tela mostra a faixa do capítulo e depois a cena de conversa.
- As cenas (`CENAS`) dizem em que capítulo (e quantas tarefas de reforma) aparecem; cada fala tem quem fala, a expressão (`humor`) e pode trocar o fundo. Vistas ficam em `SaveData.seenChapters`.
- A cena de conversa (`src/ui/dialogo.ts`) mostra o fundo pintado, o retrato de quem fala entrando pelo lado dele, a fita com o nome e o texto digitado; toque completa ou avança, "Pular" fecha.
- O botão do martelo no topo abre o painel do capítulo: compra da clínica no capítulo 2 e a próxima tarefa de reforma no 3; nos outros, o próximo caso especial.
- Save versão 6: quem vinha da versão 5 com alguma reforma feita já é dono da clínica e pula as duas primeiras cenas.
- Save versão 7: as tarefas antigas da fachada viram as novas (pela ordem) e `mundoVisto` conta quantas reformas o mini mundo já mostrou.
- Save versão 8: entram os prêmios. Quem já passou de um capítulo não recebe as cenas novas dele de uma vez.
- Save versão 10: entra `historia` (capítulo, atendimentos e casos). O nível antigo vira o equivalente na escala nova (`NIVEL_ANTIGO`).
- Do capítulo 4 em diante o fundo do tabuleiro acompanha a história: é o lugar da última conversa vista (`lugarDoTabuleiro`).

Personagens: Dra. Fabrine (normal, surpresa e pensativa), Dona Lurdes, Seu Antônio, Bia e Téo, ilustrados no PC (`arte/ia/personagens.json`). Fundos: `fundo-bairro`, `fundo-sala`, `fundo-clinica-velha`, `fundo-clinica-dentro` e os nove de dezembro de 2026: `fundo-bairro-chuva`, `-sitio`, `-parque`, `-hidro`, `-consultorio`, `-clinica-noite`, `-fisio`, `-petshop` e `-praca-festa`. Fundo que não carregou dá lugar a outro parecido (`fundoReserva`). As figurinhas de lugares são recortes dos fundos (`arte/scripts/figurinhas.py`).

## Mini mundo

- **Camadas.** `arte/blender/mundo_camadas.py` renderiza a van com a câmera do mapa e anota os pontos dele. `arte/scripts/mundo_jogo.py` monta as folhas de pedestres, cães e carros e gera `src/data/mundoCamadas.ts`. O que fica no terreno da clínica é do modo construção (abaixo).
- **Reforma no mapa.** Ao voltar do tabuleiro depois de uma reforma, a câmera vai até o lugar, sobe poeira, o objeto da tarefa entra no terreno e chove confete (`revelacaoPendente` / `marcarRevelado` no `Game`). `REGRAS_CAMADAS` (`src/data/mundo.ts`) cuida só do chão, do mato alto (`src/data/mato.ts`) e da van.
- **Ícones.** `pontosDeInteresse` escolhe os ícones de cada capítulo. Um ícone com `objeto` acompanha esse objeto pelo terreno (Combina Pet no parquinho, Atendimentos na clínica); sem ele, usa o ponto fixo `ancora`.
- **Cidade em volta.** O mapa (`MAPA`) é maior que a área da câmera (`AREA_CAMERA`), então a borda nunca aparece; a tela rola nos dois sentidos presa nessa área (`limitarCamera`) e desliza um pouco ao soltar o dedo. O chão vem em 16 pedaços (`arte/blender/chao_cidade.py`) e cada prédio, enfeite ou árvore é uma imagem solta (`arte/blender/cidade_pecas.py`, com os modelos de `marcos.py` e `praca_natal.py`); `arte/scripts/cidade_jogo.py` leva tudo para o jogo e gera `src/data/cidadeArte.ts`.
- **O que fica onde.** `src/data/cidadeLugares.ts` tem o lugar do prédio de cada minigame (`MARCOS`), a praça, os postes, os cordões e os esconderijos. `src/core/cidadePredios.ts` enche o resto dos quarteirões com casas e árvores, sempre do mesmo jeito. O ícone do minigame fica em cima do prédio dele (`lugarDoMinigame`). `MundoScene` só liga as peças que estão na tela.
- **Praça.** Fica na frente da clínica, com o chafariz e o palco da festa (`PALCO_DA_FESTA`): árvore de Natal, fogueira ou, fora das festas, um canteiro. `NATAL_NA_PRACA` só aparece no Natal.
- **A clínica nas conversas.** As cenas na frente da clínica usam a mesma clínica da cidade, vista da rua: `arte/blender/cenas_clinica.py` monta e renderiza cada momento (vende-se, obra, inauguração, triagem, tempestade, reboque, a Rede, o mutirão) e `arte/scripts/cenas_clinica.py` põe o céu e grava `public/assets/cenario/fundo-*.jpg`.
- **Retratos redondos.** Todo rosto dentro de círculo passa por `avatar()` (`src/ui/avatar.ts`), com os recortes de `arte/ia/avatares.py`. Retrato grande fora das conversas, só por `retratoGrande()`, que carrega a imagem antes de mostrar.
- **Ruas e calçadas.** `src/data/cidadeMapa.json` é o mapa de ladrilhos da cidade e a única fonte: `arte/blender/cidade.py` desenha o chão a partir dele e `src/core/cidade.ts` tira dele as faixas dos carros nas 3 avenidas, os dois sentidos de cada calçada, as voltas de quem passeia pelos quarteirões e as vagas. Mudou o mapa? Rode `chao_cidade.py` de novo. `tests/cidade.test.ts` confere que carro só passa na faixa dele e pedestre só na calçada e na faixa de pedestres.
- **Trânsito.** Cada figurante anda por um `Percurso` (`src/core/percurso.ts`), tem uma folha para cada sentido (`-desce`, `-sobe`), o ponto do chão em `ORIGEM` e, nos passeios, a mão e a coleira em `GUIA` para desenhar a guia. `ajusteDaFaixa` acerta quem fica na frente. As cores de roupas, cabelos, cães, carros e casas são trocadas por `arte/scripts/variar.py`; `sortearElenco` escolhe quem aparece a cada abertura do jogo, com gorro só no Natal.
- **Mascote e Toninho.** Cada um tem rotina própria no terreno: passeia, deita, dorme e brinca com a bola, só por casas livres da grade. O Toninho, o corgi do Ramiro, passa a morar ali depois da `cena_ramiro` (capítulo 3), e de tempos em tempos um chama o outro para pega-pega, bola a dois, carinho ou soneca juntos. As regras ficam em `src/core/mascote.ts` e o desenho em `src/ui/caesDaCidade.ts`.
- **Fuga surpresa.** De tempos em tempos (2 a 6 horas; a primeira, logo depois de conhecer a cidade) um dos dois escapa do quarteirão e se esconde longe. A plaquinha no topo mostra quem fugiu e o termômetro de quente e frio; tocar nela mostra de que lado vem o latido. Tocado, ele ainda escapa uma ou duas vezes antes de voltar para casa com prêmio. Regras em `src/core/fuga.ts` (salvas em `SaveData.fuga`), esconderijos, falas e tempos em `src/data/fuga.ts`, tela em `src/ui/fujao.ts`.
- **Ramiro.** Depois da `cena_ramiro`, ele passeia na calçada da clínica e responde ao toque (`FALAS_DO_RAMIRO`).
- **Nitidez.** O canvas tem a quantidade real de pixels do aparelho (`NITIDEZ` em `src/ui/tela.ts`, até 2,5x) e cada câmera é ampliada nessa proporção; as posições continuam em 720 x 1280. A arte do mundo vem em 2x (`ESCALA_ARTE`). Toques: use `toque(pointer)` para ter a posição lógica. O zoom normal da câmera é `NITIDEZ`, não 1: só `tela.ts` mexe nele (`tranco()` faz o empurrão dos combos), e `tests/camera.test.ts` garante isso. Ao conferir telas, use também um aparelho com densidade 2 ou mais: no computador comum esse zoom é 1 e o erro não aparece.
- **Animações.** Árvores e arbustos balançam, folhas caem, nuvens passam, a água da piscina brilha, borboletas aparecem com tudo pronto, o mato alto balança com o vento, a Fabrine respira, anda e acena, e o mascote corre até a porta quando a fachada fica pronta. As folhas dos dois saem de `arte/scripts/personagens_folhas.py`; o mato e a árvore de Natal, de `arte/scripts/enfeites_cidade.py`.

## Modo construção

O terreno da clínica é uma grade de 18 x 16 casas que começa vazia. O botão Construir abre a edição depois da primeira tarefa de reforma.

| Parte | Arquivo |
| --- | --- |
| Catálogo: pegada, giros, preço e quando a história libera | `src/data/construcao.ts` |
| Regras: caber, comprar, mover, girar, guardar, vender, desfazer, profundidade, caminho | `src/core/construcao.ts` (`Game.construcao`) |
| Desenho dos objetos no mapa | `src/ui/terreno.ts` |
| Tela de edição: grade, loja, toques | `src/scenes/EdicaoTerreno.ts` |
| Imagens e projeção do chão (gerado) | `src/data/construcaoArte.ts` |

- **Pegada.** `largura` x `fundo` em casas, no giro 0; giros ímpares trocam os dois. `(x, y)` é a casa da frente à esquerda. Pisos (`piso`) ficam numa camada própria, embaixo dos objetos.
- **Projeção.** `telaDaGrade` e `gradeDaTela` convertem casas em px do mapa. A câmera é girada (-35°), então a casa não é o losango 2:1 comum: sempre use essas funções.
- **Profundidade.** `profundidades` compara pegadas inteiras, para um objeto grande não cobrir o pequeno da frente. Quem anda usa `profundidadeDeQuemAnda`.
- **Caminho.** A Fabrine anda de casa em casa (`Construcao.caminho`), prefere pisos e, se o lugar estiver cercado, para na casa livre mais perto. A calçada é a linha -1 e está sempre livre.
- **Reforma.** `OBRA_DA_TAREFA` põe o objeto da tarefa no terreno e `BRINDE_DA_TAREFA` deixa presentes nos guardados. Parquinho e piscina são únicos: não estão à venda.
- **Edição.** `MundoScene` reinicia com `{ editar: true }`: só terreno e cidade, sem gente nem ícones. Cada ação confirmada é salva na hora.
- **Objeto novo:** uma função em `arte/blender/construcao_sprites.py` (roda também sem o Blender instalado, com `pip install bpy`), `python3 arte/scripts/construcao_jogo.py` e uma linha em `OBJETOS`.
- Save versão 9: entra `construcao`. Quem já tinha reformado mantém no terreno o que o mapa antigo mostrava.

## Atalhos de teste

- `DINHEIRO_DE_TESTE` em `src/core/teste.ts` está desligado: quem recebeu devolve o que sobrou ao abrir o jogo.
- **Ferramentas de teste** (`src/ui/ferramentasDeTeste.ts`): só aparecem no menu com `npm run dev`; a versão publicada nem carrega o arquivo. São: +50 de energia; "Pular para este capítulo" (`pularParaCapitulo`), que avança a história como se os capítulos anteriores tivessem sido jogados e não volta; e "Fazer um cachorro fugir agora", que abre a cidade com a fuga marcada para dali a instantes.
- **Versão do jogo:** fica em `package.json`, aparece no fim do menu e ganha uma etiqueta no git (`v1.0.0`). É diferente do número do cache em `public/sw.js`, que sobe a cada publicação.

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
| Mais minigames | uma cena por minigame em `src/scenes/minigames/` (veja [MINIGAMES.md](MINIGAMES.md)) |
| Piscina como minigame | hoje o ícone da piscina mostra "Em breve" |


## Tamanho da tela

As posições usam 720 x 1280 (`W` e `H` em `src/ui/tela.ts`). Celular mais alto ganha `FOLGA` em cima e embaixo: a área de 1280 fica no meio e os fundos cobrem `ALTURA`. A cidade é a exceção e usa a altura toda, com o topo em 0.

## Imagens na publicação

`vite.config.ts` converte os PNG e JPG de `public/assets` para WebP e põe um carimbo do conteúdo em cada endereço (`src/ui/arquivos.ts` faz o Phaser usar essa lista). No repositório continue salvando em PNG ou JPG. O `public/sw.js` guarda as imagens com carimbo de uma versão para a outra e só baixa as que mudaram.
