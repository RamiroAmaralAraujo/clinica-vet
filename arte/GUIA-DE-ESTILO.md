# Guia de estilo

Direção atual: **cartoon "semi-3D" brilhante**, o mesmo tipo de visual dos jogos de merge casuais do gênero (como o jogo de referência), com desenhos 100% originais. Não copiamos nem decalcamos arte, personagens ou ícones de outros jogos.

Protótipo visual: `public/visual/index.html` (publicado em `/visual/` no GitHub Pages) e captura em `arte/estilo/prototipo-visual.png`.

## O que define o estilo

| Elemento | Regra |
| --- | --- |
| Itens do tabuleiro | Volume com degradê radial (luz em cima à esquerda), brilho branco pequeno, sombra suave no chão. Sem contorno grosso. |
| Paleta | Saturada e quente. Vermelho `#ef4458`, azul `#4b9df2`, verde `#7cd23a`, âmbar `#f2a23a`, roxo `#b16cf0`, dourado `#ffc932`. |
| Tabuleiro | Moldura rosa (`#f7bfd6`) com casas claras arredondadas; casas bloqueadas são caixas de papelão com o nível de desbloqueio. |
| HUD | Pílulas creme com ícone redondo brilhante à esquerda (energia azul, moedas douradas, estrelas roxas) e botão verde "+". |
| Pedidos | Cartões creme arredondados com retrato do paciente, itens pedidos e recompensa; cartão verde com ✓ quando pode atender. |
| Personagens | Proporção "cabeça grande", olhos grandes com dois brilhos, bochechas rosadas, sombreamento suave em degradê. |
| Cena | Fundo da clínica com luz quente e personagem acima do tabuleiro, balão com o item pedido. |
| Botões e faixas | Degradê vertical com "borda" inferior mais escura (efeito 3D), texto branco grosso com sombra. |

## Produção

- Ícones e personagens em SVG com degradês, exportados para PNG 256x256 (itens) e 512x512 (personagens).
- Para um acabamento mais "renderizado", os pets podem depois ser modelados no Blender e renderizados como imagens, mantendo esta paleta.
- As 3 imagens de teste anteriores (contorno grosso, cores chapadas) ficam como estilo alternativo descartado.
