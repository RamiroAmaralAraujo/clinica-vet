"""Junta a sala pintada do consultório com a mesa de exame feita no Blender.

Uso: python arte/ia/consultorio.py   (depois: python arte/ia/cenarios.py fundo-consultorio --entregar 1)
"""
import os

from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
E = os.path.join(AQUI, 'escolhidas')
sala = Image.open(os.path.join(E, 'fundo-consultorio-sala.png')).convert('RGBA')
mesa = Image.open(os.path.join(E, 'fundo-consultorio-mesa.png')).convert('RGBA')
pasta = os.path.join(AQUI, 'saida', 'fundo-consultorio')
os.makedirs(pasta, exist_ok=True)
Image.alpha_composite(sala, mesa).convert('RGB').save(os.path.join(pasta, 'fundo-consultorio-1.png'))
print('ok')
