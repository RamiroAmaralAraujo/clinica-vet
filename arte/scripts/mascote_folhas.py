"""Monta as folhas de animação do mascote para o jogo e as prévias em GIF.

Entrada: arte/renders/mascote/quadros/<anim>/####.png (gerados por arte/blender/mascote.py).
Saída: public/assets/mascote/mascote-<anim>.png (quadros de 256 px, 8 colunas, fundo transparente)
       arte/renders/mascote/mascote-<anim>.gif (prévia com fundo lavanda, 16 quadros por segundo).

Uso: python arte/scripts/mascote_folhas.py
"""
import glob
import os

from PIL import Image

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
RENDERS = os.path.join(RAIZ, 'arte', 'renders', 'mascote')
JOGO = os.path.join(RAIZ, 'public', 'assets', 'mascote')
FUNDO = (243, 231, 254, 255)  # lavanda da paleta, só na prévia
FPS = 16
COLUNAS = 8

os.makedirs(JOGO, exist_ok=True)
for anim in ('parado', 'feliz'):
    qs = [Image.open(a).convert('RGBA') for a in sorted(glob.glob(os.path.join(RENDERS, 'quadros', anim, '*.png')))]
    w, h = qs[0].size
    folha = Image.new('RGBA', (w * COLUNAS, h * ((len(qs) + COLUNAS - 1) // COLUNAS)), (0, 0, 0, 0))
    for i, q in enumerate(qs):
        folha.paste(q, ((i % COLUNAS) * w, (i // COLUNAS) * h))
    folha.save(os.path.join(JOGO, f'mascote-{anim}.png'), optimize=True)
    gif = []
    for q in qs:
        f = Image.new('RGBA', q.size, FUNDO)
        f.alpha_composite(q)
        gif.append(f.convert('RGB').convert('P', palette=Image.ADAPTIVE, colors=255))
    gif[0].save(os.path.join(RENDERS, f'mascote-{anim}.gif'), save_all=True, append_images=gif[1:], duration=1000 // FPS, loop=0, disposal=2)
    print(anim, len(qs), 'quadros', folha.size)
