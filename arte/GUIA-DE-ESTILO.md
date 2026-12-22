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

Personagens da história: Dra. Fabrine (normal, surpresa e pensativa), Dona Lurdes (senhora de coque e cardigã lilás), Seu Antônio (veterinário aposentado, chapéu de palha e camisa xadrez), Bia (assistente, pijama cirúrgico ciano) e Téo (menino da camiseta listrada).

Pacientes atuais: vira-lata caramelo, gato cinza e branco, coelho, hamster, salsicha e yorkshire. Os nomes vêm dos pacientes da FisioVet.

## Interface

| Elemento | Regra |
| --- | --- |
| Fundo | Cenário pintado do capítulo (rua do bairro, fachada da clínica ou recepção), escurecendo para roxo-noite atrás dos pedidos e do tabuleiro. |
| Tabuleiro | Casas encostadas em xadrez lavanda bem suave, moldura fina ciano. Itens ocupam quase a casa toda, com contorno roxo-escuro e sombra de contato. Casas bloqueadas são caixas de papelão com selo do nível. |
| Seleção e arraste | Cantoneiras amarelas pulsando na seleção; cantoneiras brancas na casa de destino; itens iguais pulsam ao levantar um item. |
| Modo construção | Cidade apagada em volta, linhas brancas da grade e borda ciano no terreno. Pegada verde onde cabe, vermelha onde não cabe, com cantoneiras amarelas. Loja em gaveta roxa embaixo. |
| Item pedido | Casa verde com visto branco embaixo do item que algum paciente quer. |
| HUD | Medalha dourada com o nível e anel ciano de experiência; pílulas claras com ícone 3D (energia com "+" verde, moedas, patinhas); botões quadrados de prêmios (rosa, com o presente), história (dourado) e casa (roxo). Alerta vermelho com "!" quando há prêmio. |
| Pedidos | Retrato grande do paciente saindo de uma bandeja creme; itens em quadradinhos brancos que ficam verdes com visto; moedas e patinhas no rodapé; pronto = bandeja verde-limão e botão verde com ✓. VIP com moldura dourada e relógio. |
| Barra de baixo | Botão ciano da maleta com a lotação; aba ciano com o nome do item e o "i" (abre a coleção); painel creme com a dica e o nome do próximo item em verde; lixeira vermelha para vender. |
| Turbo | Botão quadrado à direita da barra de baixo: roxo desligado, laranja ligado, cinza antes do nível 2. |
| Pop-ups | Cartão creme com moldura roxa, fita ciano de título com pontas dobradas e X vermelho. Comemorações (item novo, nível, capítulo) em fundo escuro com raios girando, fita roxa com título amarelo quicando. |
| Conversas | Fundo pintado em tela cheia, retrato grande de quem fala entrando pelo lado dele, caixa creme com moldura roxa e fita com o nome na cor do personagem. |
| Textos | Brancos e grossos com contorno roxo escuro; títulos de pop-up em amarelo com contorno roxo. |
| Botões | Degradê com "borda" inferior mais escura (efeito 3D). |
