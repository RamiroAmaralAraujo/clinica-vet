# Guia de estilo

Direção atual: **cartoon 3D de animação**, o mesmo tipo de visual dos jogos de merge casuais do gênero (como o jogo de referência), com desenhos 100% originais. Não copiamos nem decalcamos arte, personagens ou ícones de outros jogos.

A clínica do jogo é inspirada na FisioVet, da Dra. Fabrine Slaibi (fisioterapia veterinária). A personagem principal se chama **Fabrine** e a paleta do jogo vem do site dela.

Padrões observados no vídeo de referência: `docs/REFERENCIA-VISUAL.md`.

## Paleta FisioVet

| Uso | Cor |
| --- | --- |
| Roxo principal (moldura do tabuleiro, botões, letreiro) | `#8859B1` |
| Roxo escuro (contornos de texto, bordas, telhado) | `#6E4592` |
| Ciano (destaques, seleção, barra de XP, botão Vender) | `#42C9E0` |
| Degradê da marca | roxo `#8859B1` → ciano `#42C9E0` |
| Lavanda (fundos, casas do tabuleiro, cartões) | `#F3E7FE` |
| Branco do fundo | `#FCFCFD` |
| Borda suave | `#E6E2E9` |
| Texto | `#2B1E38` (principal) e `#6B5E78` (secundário) |
| Verde (pedido pronto, botão ✓) | `#25D366` |
| Vinho (pijama cirúrgico da Fabrine) | `#7A1832` |

As cores ficam no código em `src/ui/paleta.ts`. Moedas continuam douradas e a energia continua com o raio amarelo.

## Modelos 3D (Blender)

- Todos os modelos são **feitos por código** em `arte/blender/` (detalhes em `arte/blender/README.md`). Cada um vira um `.blend` editável e um PNG com fundo transparente.
- `itens.py`: as 24 peças das 3 cadeias. `extras.py`: geradores, tabuleiro, cenário e ícones do HUD.
- A Fabrine e os pacientes **não** são modelos 3D: são ilustrações no estilo de filme de animação, geradas no PC (veja abaixo).
- Luz de estúdio: principal quente no alto à esquerda, preenchimento frio e contraluz. Câmera ortográfica em 3/4.

## Combina Pet (peças e ícones)

| Elemento | Regra |
| --- | --- |
| Peças | Petiscos e mimos dos pacientes, em 3D do Blender como os itens: ossinho amarelo, peixinho azul, patinha roxa, cenoura laranja, coração vermelho, folhinha verde. Cada uma com cor e silhueta diferentes. |
| Peça listrada | Fundo com listras na cor da peça e setinhas brancas nas pontas mostrando a direção. |
| Peça brilhante | Brilho dourado atrás e anel de estrelinhas douradas girando. |
| Novelo arco-íris | Bola de lã com fios de todas as cores, girando devagar. |
| Grade | Moldura roxa, casas claras alternando branco e lavanda (igual ao tabuleiro da clínica). |
| Ícones do menu | Quadrado arredondado de 512 px com degradê da marca, brilho no alto e a arte do minigame no centro. |

## Personagens e pets

Ilustrações no estilo de filme de animação 3D, pintadas, como os personagens dos jogos casuais de merge: geradas no PC com o ComfyUI (`arte/ia/`). Cada personagem tem a descrição em `arte/ia/personagens.json`; a imagem escolhida fica em `arte/ia/escolhidas/` e `arte/ia/finalizar.py` recorta e prepara para o jogo.

| Elemento | Regra |
| --- | --- |
| Proporção | Cabeça grande, corpo curto, formas macias e arredondadas. |
| Olhos | Grandes, íris quase cobrindo a frente, dois brilhos brancos (um grande em cima, um pequeno embaixo). |
| Expressão | Sempre simpática: sorriso aberto, bochechas rosadas. Cachorros com a linguinha de fora. |
| Pelo | Macio e fofo, com brilho suave. |
| Cabelo (Fabrine) | Liso e comprido, repartido de lado; raiz castanho-escura e pontas cor de mel. |
| Roupa (Fabrine) | Pijama cirúrgico vinho com decote em V, estetoscópio e brincos dourados. |
| Acessórios dos pets | Coleiras e laços nas cores da marca (roxo ou ciano). |

Pacientes atuais: vira-lata caramelo, gato cinza e branco, coelho, hamster, salsicha e yorkshire. Os nomes vêm dos pacientes da FisioVet.

## Interface

| Elemento | Regra |
| --- | --- |
| Fundo | Céu ciano claro passando para lavanda. |
| Tabuleiro | Moldura roxa com casas claras alternando branco e lavanda; casas bloqueadas são caixas de papelão com o nível de desbloqueio. |
| HUD | Pílulas brancas com borda lavanda e ícone 3D à esquerda (estrela, energia, moedas). |
| Pedidos | Cartões brancos com borda lavanda; ficam verdes com ✓ quando o pedido pode ser entregue. |
| Textos | Brancos e grossos com contorno roxo escuro; títulos de popup em amarelo com contorno roxo. |
| Botões | Degradê com "borda" inferior mais escura (efeito 3D). |
