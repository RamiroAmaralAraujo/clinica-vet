# Guia de estilo

Direção atual: **cartoon "semi-3D" brilhante**, o mesmo tipo de visual dos jogos de merge casuais do gênero (como o jogo de referência), com desenhos 100% originais. Não copiamos nem decalcamos arte, personagens ou ícones de outros jogos.

Protótipo visual atual (2.5D, com animações): `prototipo/index.html`, publicado em `/prototipo/` no GitHub Pages. Padrões observados no vídeo de referência: `docs/REFERENCIA-VISUAL.md`.

O primeiro protótipo estático (`public/visual/`, captura em `arte/estilo/prototipo-visual.png`) fica como histórico.

## Modelos 3D (2.5D)

- Todos os itens, geradores, personagens, peças do cenário e ícones da interface são **modelos 3D feitos por código** em `src/prototipo/modelos/` (um arquivo por grupo, uma função por entidade).
- No jogo, os itens aparecem como **imagens pré-renderizadas** dos modelos (vista 3/4, luz de cima à esquerda, sombra suave no chão). A cena da clínica é 3D ao vivo, em vista isométrica.
- Luz e acabamento ficam no "estúdio" (`src/prototipo/estudio.ts`): luz de ambiente suave, uma luz principal com sombra e uma contraluz azulada.
- Formas sempre arredondadas (caixas com canto, cápsulas, tornos); plástico com verniz brilhante; vidro translúcido; tecidos foscos.
- PNGs de cada entidade (512x512, fundo transparente): `arte/entidades/`. Para gerar de novo: `npm run dev` e, em outro terminal, `npm run arte:exportar`.
- Quando o Blender estiver instalado, os mesmos modelos podem ser refeitos no Blender (com mais detalhe e render melhor) mantendo esta paleta e este enquadramento.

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
