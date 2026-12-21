"""Gera as texturas de efeitos 2D (brilho, faísca, raios de luz, fumacinha). Uso: python arte/scripts/efeitos.py"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter

PASTA = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'efeitos')
os.makedirs(PASTA, exist_ok=True)


def brilho(n=256):
    im = Image.new('RGBA', (n, n))
    px = im.load()
    c = n / 2
    for y in range(n):
        for x in range(n):
            d = math.hypot(x - c, y - c) / c
            a = max(0.0, 1 - d) ** 2.2
            px[x, y] = (255, 255, 255, int(255 * a))
    im.save(os.path.join(PASTA, 'brilho.png'))


def faisca(n=128):
    """Estrela de 4 pontas com halo (o 'brilhinho' dos jogos casuais)."""
    big = n * 4
    im = Image.new('RGBA', (big, big))
    d = ImageDraw.Draw(im)
    c = big / 2
    pts = []
    for i in range(8):
        a = i * math.pi / 4
        r = c * 0.95 if i % 2 == 0 else c * 0.16
        pts.append((c + math.cos(a) * r, c + math.sin(a) * r))
    d.polygon(pts, fill=(255, 255, 255, 255))
    halo = Image.new('RGBA', (big, big))
    ImageDraw.Draw(halo).ellipse([c * 0.55, c * 0.55, c * 1.45, c * 1.45], fill=(255, 250, 210, 170))
    halo = halo.filter(ImageFilter.GaussianBlur(big * 0.06))
    halo.alpha_composite(im)
    halo.resize((n, n), Image.LANCZOS).save(os.path.join(PASTA, 'faisca.png'))


def raios(n=512, qtd=14):
    big = n * 2
    im = Image.new('RGBA', (big, big))
    d = ImageDraw.Draw(im)
    c = big / 2
    for i in range(qtd):
        a0 = i * 2 * math.pi / qtd
        a1 = a0 + math.pi / qtd * 0.75
        d.polygon([(c, c), (c + math.cos(a0) * c, c + math.sin(a0) * c), (c + math.cos(a1) * c, c + math.sin(a1) * c)], fill=(255, 245, 200, 255))
    # some na borda
    mask = Image.new('L', (big, big))
    pm = mask.load()
    for y in range(big):
        for x in range(big):
            dd = math.hypot(x - c, y - c) / c
            pm[x, y] = int(255 * max(0.0, 1 - dd) ** 1.2)
    r, g, b, a = im.split()
    a = Image.composite(a, Image.new('L', (big, big)), mask).point(lambda v: v)
    from PIL import ImageChops
    a = ImageChops.multiply(im.split()[3], mask)
    im.putalpha(a)
    im.filter(ImageFilter.GaussianBlur(3)).resize((n, n), Image.LANCZOS).save(os.path.join(PASTA, 'raios.png'))


def fumaca(n=128):
    im = Image.new('RGBA', (n, n))
    d = ImageDraw.Draw(im)
    for (x, y, r) in [(64, 70, 34), (40, 60, 24), (88, 58, 26), (60, 44, 22)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 230))
    im.filter(ImageFilter.GaussianBlur(4)).save(os.path.join(PASTA, 'fumaca.png'))


if __name__ == '__main__':
    brilho()
    faisca()
    raios()
    fumaca()
    print('ok')
