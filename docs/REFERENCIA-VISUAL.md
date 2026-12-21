# Padrões visuais observados no vídeo de referência

Fonte: vídeo de gameplay indicado pelo dono do projeto (jogo de merge de culinária, 9 min 27 s). Analisei quadros em vários momentos. Aqui ficam os **padrões de gênero** que vamos seguir. Toda a arte do Clínica Vet é original: não copiamos modelos, personagens, ícones nem textos do jogo de referência.

## 1. Arte e modelos

| Padrão observado | Como aplicamos no Clínica Vet |
| --- | --- |
| Itens com cara de 3D pré-renderizado (luz suave por cima, brilho, sombra no chão), em vista 3/4 levemente de cima | Cada item é um modelo 3D (three.js) renderizado em PNG transparente com luz de estúdio e sombra suave (`src/prototipo/estudio.ts`) |
| Itens de nível mais alto são mais "ricos" (mais peças, mais cor) | Cadeias de 8 níveis que crescem em detalhe: algodão → kit de sutura; comprimido → bolsa de soro; petisco → casinha |
| Geradores são móveis/equipamentos com selo de energia | Armário de curativos, Farmácia, Prateleira do pet shop, com selo ⚡ roxo |
| Personagens em busto/retrato no cartão de pedido | Pacientes (cão, gato, coelho) com duas expressões: doente e feliz |
| Cenário isométrico 3D com rua, calçada, árvores, flores, prédio com toldo | Cena da clínica (`src/prototipo/cena.ts`) com prédio, toldo listrado, placa, bancos, poste, flores |

## 2. Interface (HUD)

- Topo: selo de nível com anel de experiência, pílulas de energia, moedas e gemas com botão verde "+".
- Cartões de pedido com retrato, itens pedidos (✓ quando o item está no tabuleiro) e recompensa; o cartão fica verde e mostra "Atender" quando dá para entregar.
- Tabuleiro 7×9: casas abertas claras; casas bloqueadas são caixas de papelão com o nível que as libera.
- Barra de informação embaixo: ícone do item, nome e nível, "Junte 2 para criar: …" e botão Vender.
- Navegação entre a cena (reforma) e o tabuleiro.

## 3. Animações

| Momento | Animação |
| --- | --- |
| Tocar no gerador | Gerador "amassa" (squash), item voa em arco até a casa vazia mais próxima e quica ao pousar |
| Arrastar | Item levanta (maior, com sombra), casas com item igual brilham, a casa alvo ganha moldura amarela |
| Juntar | Os dois se sugam, flash branco, anel, estrelinhas; o novo item nasce com "pulo" exagerado e gira de leve |
| Seleção | Cantoneiras amarelas pulsando ao redor da casa |
| Pedido atendido | Itens voam até o paciente, ele troca para a cara feliz, corações, confete, moedas voam até o contador |
| Dica parado | Depois de alguns segundos, dois itens iguais balançam |
| Tutorial | Mãozinha apontando o primeiro gerador |
| Geradores e pacientes | "Respiram" devagar (escala sutil) para parecer vivos |
| Cena | Personagens balançando, vagalumes de brilho, balão de tarefa flutuando com anel de progresso |

## 4. Efeitos

- Pop-up "Item novo!" com raios girando atrás, título dourado com contorno, o modelo 3D girando ao vivo e a trilha da cadeia (níveis desconhecidos em silhueta).
- Pop-up de subida de nível com confete; caixas do tabuleiro se quebram em tábuas voando.
- Textos flutuantes ("+3 ⭐", corações).
- Reforma na cena: poeira a cada toque, entulho encolhe e some, a área nova aparece com efeito elástico e confete.

## 5. Progressão (prepara a lore futura)

O ciclo do gênero é: **tabuleiro → moedas → reformar a cena → libera mais história**. O protótipo já mostra as duas metades: os pedidos dão moedas e experiência; a cena tem tarefas de reforma. A lore poderá ser contada em cada área reformada da clínica.
