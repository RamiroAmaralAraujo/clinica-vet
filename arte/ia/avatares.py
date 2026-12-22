"""Rostos redondos do jogo (public/assets/personagens/<id>-rosto.png), cortados dos retratos grandes.

O corte já é um círculo: cabelo e ombros vão até a borda, sem lado reto nem canto sobrando. A moldura e o fundo são
desenhados pelo jogo (src/ui/avatar.ts), com o mesmo diâmetro. CORTES: centro do rosto na largura, topo do quadro na
altura e lado do quadro, em frações da largura do retrato.

Uso: python arte/ia/avatares.py            # todos
     python arte/ia/avatares.py --previa folha.png
"""
import os
import sys

from PIL import Image, ImageDraw

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PASTA = os.path.join(RAIZ, 'public', 'assets', 'personagens')
LADO = 256
CORTES = {
    'antonio': (0.5, -0.06, 0.88),
    'bia': (0.5, -0.075, 1.1),
    'ceci': (0.5, -0.057, 0.836),
    'fabrine-pensativa': (0.5, -0.063, 0.924),
    'fabrine': (0.5, -0.063, 0.924),
    'fabrine-surpresa': (0.5, -0.063, 0.924),
    'helena': (0.51, -0.065, 0.946),
    'jorge': (0.5, -0.075, 1.1),
    'lurdes': (0.5, -0.075, 1.1),
    'marina': (0.48, -0.06, 0.88),
    'nina': (0.465, -0.058, 0.847),
    'otavia': (0.51, -0.061, 0.902),
    'ramiro': (0.5, -0.07, 1.04),
    'raul': (0.48, -0.054, 0.792),
    'teo': (0.5, -0.067, 0.99),
    'vitor': (0.48, -0.051, 0.748),
    'zeca': (0.54, -0.066, 0.968),
}


def cortar(nome):
    im = Image.open(os.path.join(PASTA, f'{nome}.png')).convert('RGBA')
    cx, topo, lado = CORTES[nome]
    l = lado * im.width
    x0, y0 = cx * im.width - l / 2, topo * im.width
    n = LADO * 4
    q = im.transform((n, n), Image.AFFINE, (l / n, 0, x0, 0, l / n, y0), Image.BICUBIC)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).ellipse((0, 0, n - 1, n - 1), fill=255)
    vazio = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    return Image.composite(q, vazio, m).resize((LADO, LADO), Image.LANCZOS)


def main():
    fs = []
    for nome in CORTES:
        r = cortar(nome)
        r.save(os.path.join(PASTA, f'{nome}-rosto.png'), optimize=True)
        fs.append((nome, r))
    if '--previa' in sys.argv:
        f = Image.new('RGB', (8 * 210, 2 * 240), '#fff8ec')
        d = ImageDraw.Draw(f)
        for i, (nome, r) in enumerate(fs):
            x, y = (i % 8) * 210 + 10, (i // 8) * 240 + 10
            d.ellipse((x - 6, y - 6, x + 196, y + 196), fill='#5b2f86')
            d.ellipse((x, y, x + 190, y + 190), fill='#f3e7fe')
            f.paste(r.resize((190, 190)), (x, y), r.resize((190, 190)))
            d.text((x, y + 205), nome, fill='black')
        f.save(sys.argv[sys.argv.index('--previa') + 1])


if __name__ == '__main__':
    main()
