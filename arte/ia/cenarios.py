"""Gera os fundos pintados das telas (sem personagens) com o ComfyUI rodando no PC.

Uso (com o Python do ComfyUI):
    python arte/ia/cenarios.py                        # todos, 4 variações cada
    python arte/ia/cenarios.py fundo-sala -n 6
    python arte/ia/cenarios.py fundo-sala --sementes 11 42

Saída (fora do git): arte/ia/saida/<nome>/<nome>-<semente>.png e folha em arte/ia/folhas/<nome>.jpg.
Para entregar a escolhida: python arte/ia/cenarios.py fundo-sala --entregar 42
(gera public/assets/cenario/<nome>.jpg, 720x1280, e guarda o original em arte/ia/escolhidas/).
"""
import argparse
import os
import random
import shutil
import time

from PIL import Image

from gerar import AQUI, RAIZ_JOGO, folha, fluxo, gerar_uma

LARGURA, ALTURA = 768, 1344
ESTILO = ('(stylized 3d cartoon environment:1.3), painted mobile game background, (pixar disney animation movie style:1.2), '
          'soft warm light, vibrant saturated colors, cozy, charming, clean render, high quality, vertical composition')
NEGATIVO = ('(photo, photograph, photorealistic, realistic, hyperrealistic:1.5), dslr, film grain, (people, person, character, human, '
            'animal, dog, puppy, cat, pet, creature:1.7), (text, letters, words, sign, signage, logo, watermark, signature:1.5), frame, border, blurry, '
            'low quality, jpeg artifacts, deformed, scary, horror, dark gloomy')
CENARIOS = {
    'fundo-bairro': 'cozy residential street of a small brazilian town at late afternoon, colorful little houses with red clay tile roofs, '
                    'green trees, sidewalk, warm orange and lilac sunset sky, the lower third calm, simple and darker, empty street',
    'fundo-sala': 'cozy living room of a family home, comfortable sofa with cushions, round rug, (an empty round cushion on the floor:1.2), potted plants, '
                  'window with warm golden sunlight, wooden floor, homey and welcoming',
    'fundo-clinica-dentro': 'reception of a renovated veterinary clinic, clean and cheerful, (lavender walls:1.3) with cyan accents, '
                            'reception counter, potted plants, light clean floor, bright and welcoming, empty waiting chairs',
    'fundo-clinica-velha': 'the reception of an old abandoned small veterinary clinic, peeling lavender wall paint, cobwebs in the corners, '
                           'stacked cardboard boxes, stained floor, dusty window with soft light beams coming in, sad but cute and cozy, not scary',
}


def entregar(nome, semente):
    origem = os.path.join(AQUI, 'saida', nome, f'{nome}-{semente}.png')
    os.makedirs(os.path.join(AQUI, 'escolhidas'), exist_ok=True)
    shutil.copy(origem, os.path.join(AQUI, 'escolhidas', f'{nome}.png'))
    im = Image.open(origem).convert('RGB')
    escala = 1280 / im.height
    im = im.resize((round(im.width * escala), 1280), Image.LANCZOS)
    x = (im.width - 720) // 2
    im = im.crop((x, 0, x + 720, 1280))
    destino = os.path.join(RAIZ_JOGO, 'public', 'assets', 'cenario', f'{nome}.jpg')
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    im.save(destino, quality=85, optimize=True, progressive=True)
    print('entregue:', destino, flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('nomes', nargs='*')
    ap.add_argument('-n', type=int, default=4)
    ap.add_argument('--sementes', type=int, nargs='*')
    ap.add_argument('--passos', type=int, default=7)
    ap.add_argument('--cfg', type=float, default=2.5)
    ap.add_argument('--entregar', type=int, help='semente escolhida (entrega em vez de gerar)')
    a = ap.parse_args()
    nomes = a.nomes or list(CENARIOS)
    if a.entregar:
        for nome in nomes:
            entregar(nome, a.entregar)
        return
    for nome in nomes:
        pos = ESTILO + ', ' + CENARIOS[nome]
        sementes = a.sementes or [random.randint(1, 2**31) for _ in range(a.n)]
        pasta = os.path.join(AQUI, 'saida', nome)
        os.makedirs(pasta, exist_ok=True)
        feitos = []
        for s in sementes:
            t = time.time()
            img = gerar_uma(fluxo(pos, NEGATIVO, s, LARGURA, ALTURA, a.passos, a.cfg, f'clinica/{nome}'))
            cam = os.path.join(pasta, f'{nome}-{s}.png')
            img.save(cam)
            feitos.append((s, cam))
            print(f'{nome} {s}: {time.time() - t:.0f}s', flush=True)
        print('folha:', folha(nome, feitos), flush=True)


if __name__ == '__main__':
    main()
