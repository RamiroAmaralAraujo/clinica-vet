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
