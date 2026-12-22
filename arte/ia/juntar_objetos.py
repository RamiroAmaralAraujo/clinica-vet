"""Junta a sala pintada com os objetos feitos no Blender (arte/blender/objetos_cena.py).

Uso: python arte/ia/juntar_objetos.py fundo-petshop   (depois: python arte/ia/cenarios.py fundo-petshop --entregar 1)
"""
import os
import sys

from PIL import Image

NOME = sys.argv[1]
AQUI = os.path.dirname(os.path.abspath(__file__))
E = os.path.join(AQUI, 'escolhidas')
sala = Image.open(os.path.join(E, f'{NOME}-sala.png')).convert('RGBA')
mesa = Image.open(os.path.join(E, f'{NOME}-mesa.png')).convert('RGBA')
pasta = os.path.join(AQUI, 'saida', NOME)
os.makedirs(pasta, exist_ok=True)
Image.alpha_composite(sala, mesa).convert('RGB').save(os.path.join(pasta, f'{NOME}-1.png'))
print('ok')
