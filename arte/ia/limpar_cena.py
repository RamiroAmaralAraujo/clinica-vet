"""Apaga letrinhas falsas de um cenário e guarda o resultado como semente 1, pronta para entregar.

Uso (com o Python do ComfyUI):
    python arte/ia/limpar_cena.py fundo-padaria 387524655 --apagar 275 392 318 443 --apagar ...
    python arte/ia/cenarios.py fundo-padaria --entregar 1
--apagar x0 y0 x1 y1: px da imagem original (veja aprovar.py); a borda de cada área deve estar limpa.
"""
import argparse
import os

from PIL import Image

from aprovar import AQUI, apagar

ap = argparse.ArgumentParser()
ap.add_argument('nome')
ap.add_argument('semente')
ap.add_argument('--apagar', type=int, nargs=4, action='append', required=True)
a = ap.parse_args()
pasta = os.path.join(AQUI, 'saida', a.nome)
im = Image.open(os.path.join(pasta, f'{a.nome}-{a.semente}.png')).convert('RGB')
apagar(im, a.apagar).save(os.path.join(pasta, f'{a.nome}-1.png'))
