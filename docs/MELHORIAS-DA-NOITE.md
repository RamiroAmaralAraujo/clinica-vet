# Melhorias feitas depois das 20 funcionalidades

Lista do que entrou por conta própria, para o jogo ficar mais gostoso de jogar.

| Melhoria | O que muda para quem joga | Situação |
|---|---|---|
| Tela cheia | O jogo ocupa a tela toda nos iPhones mais compridos, sem faixa vazia | No ar |
| Telhados | Sumiram os buracos pretos dos prédios da cidade | No ar |
| Festas do bairro | Natal, carnaval, Páscoa, junina, dia do veterinário e primavera: enfeites na cidade e cinco prêmios por festa | No ar |
| Música de fundo | Cada lugar tem a sua, e a cidade muda à noite. Dá para desligar no menu | No ar |
| 15 fases novas | O Combina Pet foi de 45 para 60 fases, com três cenários a mais | No ar |
| Carteirinha da doutora | Tocar no retrato da Dra. Fabrine mostra título, nível e números da carreira | No ar |
| Objetivos no Combina Pet | Fases com 3 ou 4 objetivos agora cabem no cartão do alto (antes vazavam para o tabuleiro) | No ar |
| Jogo mais leve | De 23 MB para 14 MB na primeira vez. Depois disso as imagens ficam guardadas no aparelho e cada atualização só baixa o que mudou | No ar |
| Progresso protegido | O jogo pede ao iPhone para não apagar o progresso quando faltar espaço | No ar |
| Cartas do bairro | 23 cartas dos personagens, com um presente em cada. Chegam conforme os atendimentos, e cinco delas só depois do final da história | No ar |
| Página nova no álbum | Gente do bairro: Marina, Ceci, Seu Raul, Mestre Jorge, Nina e Helena | No ar |
| A cidade segue a história | No capítulo 5 a Rede Focinho Nobre abre na esquina, no 6 ela fecha e surge a tenda de triagem, no 7 vem o apagão, no 8 aparece o reboque, no 9 as medalhas azuis e, depois do final, a Rede vira a Clínica do Duque | No ar |
| Família Fisioterapia | Quarta família de itens, com oito itens desenhados para ela e o Armário da fisioterapia, que chega no nível 12 | No ar |
| Sete objetos no modo construção | Gangorra e pipoqueira (capítulo 5), horta e som da rádio (6), barco do Zeca (8), medalhão (9) e coreto (10) | No ar |

## Fim de capítulo e memória

- **Prêmio ao terminar cada capítulo.** Moedas, energia e um extra (figurinhas, coringa, tesoura ou giros) aparecem antes da faixa do capítulo seguinte. O capítulo 10 tem um prêmio maior, no fim da história. Valores em `PREMIO_DO_CAPITULO` (`src/data/premios.ts`).
- **Menos memória no celular.** O que a reforma já tirou da cidade não é mais carregado, e o mapa do capítulo 1 sai da memória quando a cidade abre.
- **Correção.** Quem comprava a clínica sem ter passado pela cidade via um quadrado quebrado no fundo do tabuleiro; as imagens agora são carregadas antes.
