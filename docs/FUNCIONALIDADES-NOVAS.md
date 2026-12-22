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

# Segunda lista: mais 20 funcionalidades (dezembro de 2026)

Nova rodada de pesquisa em jogos de juntar, combinar e cuidar. Abre no capítulo 2, pelo botão **Diversão** da cidade. "Ideia própria" quer dizer que não saiu de uma página consultada.

| # | Funcionalidade | Como funciona no Clínica Vet | De onde veio |
| --- | --- | --- | --- |
| 1 | Escavação | Cada ingresso cava uma casa do canteiro até achar os brinquedos que o mascote enterrou | Royal Match, Hidden Temple [10] |
| 2 | Receita secreta | Descobrir os ingredientes e a ordem, com cores que dizem o que está certo | Royal Match, Magic Cauldron [10] |
| 3 | Memória do dia | Oito pares, uma vez por dia; menos erros, prêmio maior | Island Hoppers [10] |
| 4 | Pescaria | Parar a mira no meio da barra e completar a coleção de oito achados. Abre com a piscina | Hay Day [11] |
| 5 | Pergunta do dia | Uma pergunta sobre cuidado com bichos, com a explicação da Dra. Fabrine | Ideia própria |
| 6 | Desafio da ladeira | Sete vitórias seguidas em fases novas; perder volta ao pé | Royal Match, Lava Quest [12] |
| 7 | Fase do dia | Uma fase escolhida para o dia, sem mexer no mapa | Comum no gênero |
| 8 | Ajuda do mascote | Os petiscos juntados na fase enchem a barra; cheia, ele leva oito de uma vez | Poder de mascote que carrega [10] |
| 9 | Bingo da clínica | Cartela da semana: entregar itens do tabuleiro e fechar linhas | Merge Mansion [13] |
| 10 | Van de doações | Cinco caixas para o abrigo; cheia, a van parte e volta depois | Hay Day, caminhão e barco [11] |
| 11 | Lojinha do Téo | Quatro ofertas por dia, em moedas do jogo | Hay Day, loja da estrada [11] |
| 12 | Dia especial | Cada dia da semana tem um bônus | Comum no gênero |
| 13 | Tabuleiros | Seis temas de cor para o tabuleiro | Comum no gênero |
| 14 | Charme da clínica | Enfeites do terreno viram estrelas, e cada estrela dá 2% a mais de moedas | Hay Day, decoração [11] |
| 15 | Dia, noite e chuva | A cidade acompanha o relógio do aparelho, com postes acesos à noite | Ideia própria |
| 16 | Bichinho perdido | Um paciente se esconde num canto da cidade por dia | Comum no gênero |
| 17 | Foto da clínica | Foto com moldura para compartilhar ou guardar | Comum no gênero |
| 18 | Mutirão da semana | O bairro junta doações com você. Os vizinhos são personagens do jogo, não pessoas | Gossip Harbor [14] e Hay Day [11] |
| 19 | Passeio do mascote | Ele sai por 30 minutos, 2 ou 8 horas e volta com presente | Comum em jogos parados |
| 20 | Caderno de histórias | Rever as cenas já vistas | Comum no gênero |

10. [Minijogos em jogos de celular, GameRefinery](https://www.gamerefinery.com/minigames-revisited-how-developers-are-continuing-to-tap-into-trends-and-drive-engagement/)
11. [Hay Day na App Store](https://apps.apple.com/app/id506627515)
12. [Lava Quest do Royal Match, This Week in LiveOps](https://thisweekinliveops.substack.com/p/this-week-in-liveops-royal-matchs)
13. [Eventos do Merge Mansion, wiki da comunidade](https://merge-mansion.fandom.com/wiki/Events)
14. [Eventos do Gossip Harbor, Mobidictum](https://mobidictum.com/gossip-harbors-liveops/)

Números e prêmios em `src/data/diversao.ts`; regras em `src/core/Diversao.ts`; telas em `src/scenes/DiversaoScene.ts`. A luz e a chuva da cidade ficam em `luzDaHora` e `choveAgora`, em `src/core/mundo.ts`.
