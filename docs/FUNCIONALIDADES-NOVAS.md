# 20 funcionalidades dos jogos de referência

Pesquisa feita em dezembro de 2026 no Foodstars e em outros jogos de juntar itens, de combinar 3 e de clínica ou loja que rende sozinha. A lista tem só o que ainda não existia no Clínica Vet. Tudo foi feito com regras, nomes, textos e arte próprios.

A coluna "De onde veio" diz onde a mecânica foi vista. "Comum no gênero" quer dizer que ela é conhecida nesse tipo de jogo, mas não saiu de uma página consultada nesta pesquisa. A página do Foodstars na loja conta pouco (pedidos, reforma e desafios), então a maior parte veio dos outros jogos.

## Jogabilidade

| # | Funcionalidade | Como funciona no Clínica Vet | De onde veio |
| --- | --- | --- | --- |
| 1 | Turbo | Botão na barra de baixo, do nível 2 em diante: cada toque no gerador gasta 2 de energia e o item sai um nível acima | Travel Town [1] |
| 2 | Moedas que se juntam | Pedidos às vezes deixam uma moeda no tabuleiro. Juntar iguais forma pilhas que valem mais (5, 12, 28, 65 e 150) | Merge Mansion [2] |
| 3 | Cesta de doações | Solta itens de qualquer cadeia sem gastar energia; ganha um item a cada 4 minutos, até 6 | Travel Town [1] |
| 4 | Presente-relâmpago | Um pedido ganha um presente com relógio de 10 minutos: atendido a tempo, dá energia e moedas extras | Travel Town [1] |
| 5 | Mural de elogios | Pedidos com estrela rendem um elogio; o mural cheio dá moedas, presente e figurinhas | Just Desserts e Gossip Harbor [3] |
| 6 | Corrida do bairro | Atender 8 pacientes antes da Bia, do Téo e da Dona Lurdes, do nível 3 em diante; todo lugar tem prêmio | Gossip Harbor [4] e Royal Match [5] |
| 7 | Sequência de vitórias | Vencer fases seguidas do Combina Pet coloca petiscos especiais de graça na próxima. Perder ou sair no meio zera | Royal Match [5] |

## Recompensas

| # | Funcionalidade | Como funciona no Clínica Vet | De onde veio |
| --- | --- | --- | --- |
| 8 | Presente diário | Sete dias de presentes, cada um melhor que o outro. Faltar um dia não zera | Comum no gênero |
| 9 | Roleta da sorte | Um giro grátis por dia, mais as fichas ganhas nos outros prêmios | Gossip Harbor [4] |
| 10 | Cofrinho | O cachorrinho guarda moedas a cada junção e pedido. Cheio, rende um quarto a mais. Não usa dinheiro de verdade | Merge Mansion [2] |
| 11 | Passe da semana | Dez etapas com prêmio, pontos por pedido, fase e corrida; recomeça toda semana. Todo ele é grátis | Merge Mansion [6] e Just Desserts [3] |
| 12 | Álbum de figurinhas | 24 figurinhas em 4 páginas; as repetidas viram cola para trocar por uma que falta | Travel Town [1], Gossip Harbor [4] |
| 13 | Conquistas | 12 conquistas com 3 estrelas cada | Comum no gênero |
| 14 | Pacientes amigos | Cada paciente tem 5 corações e um caderno com a história dele, que abre conforme é atendido | Comum no gênero |
| 15 | A clínica rende sozinha | Voltou depois de um tempo: as moedas esperam. Rende mais a cada parte da reforma, até 8 horas | Jogos de clínica e loja que rendem sozinhos [7] |

## Facilidade de uso

| # | Funcionalidade | Como funciona no Clínica Vet | De onde veio |
| --- | --- | --- | --- |
| 16 | Organizar | Um toque deixa os itens iguais lado a lado | Comum no gênero |
| 17 | Desfazer venda | Depois de vender, o botão vira Desfazer até a próxima jogada | Travel Town [8] |
| 18 | Segurar o gerador | Dedo parado solta um item atrás do outro e para antes de lotar o tabuleiro | Comum no gênero |
| 19 | Ficha do item | Tocar no item de um pedido mostra a trilha até ele, de qual gerador sai e quantas peças faltam | Comum no gênero |
| 20 | Sons e vibração | Sons feitos no próprio aparelho, com liga e desliga no menu. A vibração só aparece onde funciona (o Safari do iPhone não tem) | Comum no gênero |

## Páginas consultadas

1. Travel Town: [análise da PocketGamer.biz](https://www.pocketgamer.biz/deconstructing-magmatic-games-travel-town/) e [guia da FRVR](https://frvr.com/blog/travel-town-guide-diamonds-and-auto-orders)
2. Merge Mansion: [dicas da comunidade](https://merge-mansion.fandom.com/wiki/Tips)
3. Just Desserts e Gossip Harbor: [comparação da Deconstructor of Fun](https://www.deconstructoroffun.com/blog/just-dessert-vs-gossip-harbour-who-merged-it-better)
4. Gossip Harbor: [eventos, por AppMagic](https://appmagic.rocks/research/gossip-harbor-liveops) e [análise da Naavik](https://naavik.co/digest/gossip-harbors-meteoric-rise-in-merge/)
5. Royal Match: [análise da Naavik](https://naavik.co/deep-dives/royal-match/)
6. Merge Mansion: [ajuda oficial do passe](https://support.metacoregames.com/hc/en/merge-mansion/articles/season-pass-how-does-it-work-459)
7. [Lista de jogos parados da Mistplay](https://www.mistplay.com/blog/best-mobile-idle-games)
8. Travel Town: [ajuda oficial sobre vender itens](https://support.traveltowngame.com/hc/en-us/articles/4833675472786-How-to-Sell-Items)
9. Foodstars: [página na Google Play](https://play.google.com/store/apps/details?id=com.merge.game.foodstars)

## Onde mexer

Números e prêmios ficam em `src/data/premios.ts`; as regras em `src/core/Premios.ts` e `src/core/Game.ts`; a tela em `src/scenes/PremiosScene.ts`.
