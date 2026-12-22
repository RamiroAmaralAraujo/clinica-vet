"""Aprova uma variação de personagem: copia para escolhidas/, apaga detalhes indesejados (letrinhas falsas) e finaliza.

Uso (com o Python do ComfyUI):
    python arte/ia/aprovar.py nina 1827994291 --apagar 550 274 578 306 --rosto 0.1 0 0.8
--apagar x0 y0 x1 y1 (px da imagem original; pode repetir) preenche a área com as cores em volta.
--rosto x0 y0 x1: recorte do rosto, guardado em ajustes.json (veja finalizar_historia.py).
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))


def apagar(im, areas):
    """Preenche cada retângulo misturando as cores das quatro bordas (bom para superfícies lisas)."""
    a = np.array(im).astype(float)
    for x0, y0, x1, y1 in areas:
        h, w = y1 - y0, x1 - x0
        v = ((np.arange(h) + 0.5) / h)[:, None, None]
        u = ((np.arange(w) + 0.5) / w)[None, :, None]
        horizontal = a[y0:y1, x0 - 1:x0, :3] * (1 - u) + a[y0:y1, x1:x1 + 1, :3] * u
        vertical = a[y0 - 1:y0, x0:x1, :3] * (1 - v) + a[y1:y1 + 1, x0:x1, :3] * v
        a[y0:y1, x0:x1, :3] = (horizontal + vertical) / 2
    return Image.fromarray(a.round().astype(np.uint8))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('nome')
    ap.add_argument('semente')
    ap.add_argument('--apagar', type=int, nargs=4, action='append', default=[])
    ap.add_argument('--rosto', type=float, nargs=3)
    a = ap.parse_args()
    for sufixo in ('', '-recorte'):
        im = Image.open(os.path.join(AQUI, 'saida', a.nome, f'{a.nome}-{a.semente}{sufixo}.png'))
        if a.apagar:
            im = apagar(im, a.apagar)
        im.save(os.path.join(AQUI, 'escolhidas', f'{a.nome}{sufixo}.png'))
    if a.rosto:
        cam = os.path.join(AQUI, 'ajustes.json')
        aj = json.load(open(cam))
        aj[f'{a.nome}_rosto'] = a.rosto
        json.dump(aj, open(cam, 'w', newline='\n'), indent=1)
    subprocess.check_call([sys.executable, os.path.join(AQUI, 'finalizar_historia.py'), a.nome])


if __name__ == '__main__':
    main()
