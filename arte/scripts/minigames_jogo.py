"""Leva as peças dos minigames (arte/renders/minigames) para public/assets/minigames, já em WebP.

    python arte/scripts/minigames_jogo.py [nomes...]

Também gera os pacientes em tamanho grande (paciente-<nome>), recortados dos originais de arte/ia/escolhidas.
"""
import os
import sys

from PIL import Image

from otimizar_contorno import contornar

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ORIGEM = os.path.join(RAIZ, 'arte', 'renders', 'minigames')
DESTINO = os.path.join(RAIZ, 'public', 'assets', 'minigames')
GRANDES = {'banheira': 1000}
SEM_CONTORNO = {'banheira'}
PACIENTES = ['cachorro', 'coelho', 'gato', 'hamster', 'salsicha', 'yorkshire']


def main():
    so = set(sys.argv[1:])
    os.makedirs(DESTINO, exist_ok=True)
    for arq in sorted(os.listdir(ORIGEM)):
        nome = arq[:-4]
        if so and nome not in so:
            continue
        im = Image.open(os.path.join(ORIGEM, arq)).convert('RGBA')
        im = im.crop(im.getbbox())
        t = GRANDES.get(nome, 256)
        if nome in SEM_CONTORNO:
            im.thumbnail((t, t), Image.LANCZOS)
        else:
            im = contornar(im, t)
        im.save(os.path.join(DESTINO, nome + '.webp'), quality=90, method=6)
    for n in PACIENTES:
        if so and f'paciente-{n}' not in so:
            continue
        im = Image.open(os.path.join(RAIZ, 'arte', 'ia', 'escolhidas', f'{n}-recorte.png')).convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
        im.thumbnail((900, 900), Image.LANCZOS)
        im.save(os.path.join(DESTINO, f'paciente-{n}.webp'), quality=88, method=6)
    print('ok')


if __name__ == '__main__':
    main()
