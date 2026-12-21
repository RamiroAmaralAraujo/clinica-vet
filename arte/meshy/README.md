# Modelos 3D feitos na Meshy AI

Modelos do mini mundo 2.5D gerados na Meshy (conta do Ramiro, plano Pro) a partir das nossas imagens. Todos em GLB, com textura, esqueleto e animações. As animações vêm da biblioteca da Meshy.

Créditos: 1120 antes, 1019 depois (101 gastos).

## Fabrine (`fabrine/`)

Origem: `arte/ia/mundo/fabrine-mini-frente.png`. Geometria `meshy-t2.5` em T-pose (até 20 mil faces) e textura `meshy-n1`. Esqueleto bípede no padrão Mixamo.

| Arquivo | O que é |
| --- | --- |
| `fabrine-modelo.glb` | Modelo em T-pose, sem esqueleto |
| `fabrine-rig.glb` | Modelo com esqueleto, sem animação |
| `fabrine-parada.glb` | Parada respirando (animação "Idle 3", id 243) |
| `fabrine-andando.glb` | Andando no lugar ("Walking Woman", id 1) |
| `fabrine-acenando.glb` | Acenando com o braço ("Big Wave Hello", id 28) |

Créditos: 15 (modelo) + 1 (checagem do esqueleto) + 5 (esqueleto) + 12 (4 animações; a primeira, "Idle", foi trocada porque olhava para os lados demais) = 33.

## Mascote (`mascote/`)

Origem: `arte/referencias/mascote-original.png` (a salsicha com a bola de fisioterapia).

| Arquivo | O que é |
| --- | --- |
| `mascote-com-bola.glb` | A pose da foto, com as patas na bola. Fica parado: a Meshy não põe esqueleto nessa pose, porque as patas encostam na bola |
| `referencia-em-pe.png` | A mesma salsicha redesenhada pela Meshy em pé nas 4 patas, sem a bola, para poder ser animada |
| `mascote-em-pe-modelo.glb` | Modelo feito a partir dessa imagem, sem esqueleto |
| `mascote-rig.glb` | Com esqueleto de quadrúpede, sem animação |
| `mascote-parado.glb` | Parado ("Dog-Idle03", id 1104) |
| `mascote-abanando.glb` | Feliz, abanando o rabo ("Dog-Wag Tail", id 1108) |
| `mascote-andando.glb` | Andando no lugar ("Dog-Walk", id 1107) |

Geometria `meshy-smart-topology-latest` com triângulos (até 20 mil faces) e textura `meshy-n1`.
Prompt da imagem em pé (image-to-image): "The same cartoon brown dachshund dog, same colors, face, ears and style, but without the ball: standing on all four legs on the ground, legs straight and clearly separated from each other and from the body, tail up, three-quarter side view, full body visible, plain white background, soft cartoon 3D style."

Créditos: 20 (com bola) + 1 (checagem) + 12 (imagem em pé) + 20 (modelo em pé) + 1 (checagem) + 5 (esqueleto) + 9 (3 animações) = 68.

## Prévias (`previas/`)

Renderizadas no Blender 5.3 com `render_iso.py`, no ângulo do mapa: câmera ortográfica, elevação 30°, giro -35°, fundo transparente, 1024 px. O personagem fica no centro do quadro e a escala é a mesma em todos os quadros (1,4 m de quadro), então a Fabrine e o mascote saem do mesmo tamanho relativo e os quadros não pulam.

- `fabrine-parada.png`, `mascote-parado.png`, `mascote-com-bola.png`: uma imagem cada.
- `fabrine-andando-01..08`, `fabrine-acenando-01..08`, `mascote-andando-01..08`, `mascote-abanando-01..08`: 8 quadros espaçados de cada animação. Andar e abanar fecham o ciclo; o aceno é uma animação só, do começo ao fim.
- `resumo.png`: Fabrine parada, mascote e Fabrine acenando, lado a lado.

Para refazer uma prévia:

```
blender -b --gpu-backend opengl -P render_iso.py -- fabrine/fabrine-andando.glb previas/fabrine-andando 8 1.4
```

O `--gpu-backend opengl` é obrigatório neste PC: sem ele o EEVEE trava sem janela.

## Objetos do mapa (`mapa/`) — rodada 2

Créditos: 1019 antes, 721 depois (298 gastos, teto era 450).

Como foram feitos: `text_to_3d_preview` com geometria `meshy-smart-topology-latest` em triângulos (10 créditos) e depois `text_to_3d_refine` com textura `meshy-7`, sem PBR (10 créditos). Ao fim de todo prompt de forma vai o estilo: "Stylized cartoon, casual mobile game, soft rounded shapes, vibrant colors, clean, no text, no logos. Isolated model centered on the ground."

Dois saíram fracos e foram refeitos por outro caminho: primeiro uma imagem (`text_to_image` com nano-banana-3, 4 créditos) e depois `image_to_3d` (smart topology + textura `meshy-n1`, 20 créditos). Os GLB desta pasta são as versões refeitas.

| Arquivo | Prompt da forma (resumo) | Textura (resumo) | Créditos |
| --- | --- | --- | --- |
| `clinica-reformada.glb` | Clínica térrea, paredes lilás e brancas, platibanda roxa, 2 vitrines, porta roxa, toldo listrado roxo e branco, vasos de flores, placa branca lisa | Lilás/branco, platibanda #6E4592, toldo roxo e branco | 20 |
| `clinica-abandonada.glb` | Refeita a partir de imagem: prédio de tijolo aparente com telhado plano, tábuas pregadas nas janelas, porta marrom velha, placa em branco suja, caixas e lixeira | (vem da imagem) | 20 + 4 + 20 |
| `arvore-redonda.glb` | Árvore de copa esférica fofa, tronco curto | Verde vivo, tronco marrom | 20 |
| `arvore-alta.glb` | Árvore alta e fina, copa em bolinhas empilhadas | Verde escuro, tronco marrom | 20 |
| `arbusto-flores.glb` | Arbusto redondo com florzinhas rosa, roxas e brancas | idem | 20 |
| `casinha-cachorro.glb` | Casinha de madeira, telhado roxo, paredes creme, porta em arco, potinho de ração | Telhado #8859B1 | 20 |
| `parquinho-pet.glb` | Refeito a partir de imagem: cercado de areia com borda de madeira, arco roxo e branco, rampa amarela, 3 cones, túnel azul | (vem da imagem) | 20 + 4 + 20 |
| `piscina-hidroterapia.glb` | Piscina retangular, deque de madeira, boia rosa, guarda-sol azul | Água turquesa, madeira clara | 20 |
| `van-clinica.glb` | Van branca, faixa roxa, cruz ciano | Faixa #8859B1, cruz #42C9E0 | 20 |
| `banco-praca.glb` | Banco de ripas de madeira com pés de metal curvos | Madeira mel, metal grafite | 20 |
| `poste-luz.glb` | Poste clássico com lanterna redonda acesa | Metal grafite, vidro amarelo quente | 20 |
| `maca-vet.glb` | Maca de exame com tampo acolchoado ciano e pés de metal | Tampo #42C9E0, metal prata | 20 |

A primeira versão do parquinho (só areia com um arco, sem rampa) e a da clínica abandonada (sem telhado, dava para ver dentro de cima) custaram 20 cada e foram descartadas.

Para montar o mapa:
- **Escala:** a Meshy entrega todo modelo com o maior lado em torno de 1 unidade. A árvore, o banco e a clínica chegam do mesmo tamanho, então cada um precisa de escala própria na montagem.
- **Fachadas:** a fachada da `clinica-reformada` aponta para -X e a da `clinica-abandonada` para -Y (na prévia, uma aparece à esquerda e a outra à direita). Gire a reformada 90° em Z para as duas ficarem iguais na troca antes/depois.
- **Texto falso:** a platibanda da `clinica-reformada` tem uns rabiscos que lembram letras, mesmo com o "no text" no prompt. Dá para cobrir com o letreiro do jogo.

Prévias: `previas/mapa/<nome>.png` (mesmo `render_iso.py`, elevação 30°, giro -35°, 1024 px, fundo transparente, cada objeto enquadrado sozinho) e o resumo dos 12 em `previas/mapa-resumo.png`.

### Fabrine sorridente (tentativa)

Mandei o `fabrine-modelo.glb` para a Meshy e pedi uma nova textura (`texture_model`, `meshy-7`, 10 créditos) com o prompt: "Cute chibi cartoon veterinarian girl with a big happy smile: mouth smiling with corners turned up, cheerful friendly face, relaxed eyebrows...". Ela continuou séria, porque a boca está esculpida na forma do modelo e não só pintada, e o pijama saiu rosa em vez de vinho. Por isso não usei: a Fabrine continua a da rodada 1. Não salvei o resultado.
