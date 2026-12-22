"""Acabamento dos cenários da frente da clínica: põe o céu atrás do render, a chuva na tempestade e a cor viva do jogo.

Entrada: arte/renders/cenas/<nome>.png (arte/blender/cenas_clinica.py). Saída: public/assets/cenario/fundo-*.jpg (720x1280).
Uso: python arte/scripts/cenas_clinica.py [nomes]
"""
import os
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CENAS = {
    'venda': ('fundo-clinica-venda', ((108, 120, 205), (255, 190, 150), (255, 226, 178))),
    'obra': ('fundo-clinica-obra', ((88, 170, 238), (170, 220, 250), (240, 246, 240))),
    'festa': ('fundo-clinica-festa', ((70, 150, 235), (150, 212, 252), (255, 236, 214))),
    'triagem': ('fundo-clinica-triagem', ((120, 160, 215), (190, 212, 236), (238, 238, 232))),
    'tempestade': ('fundo-clinica-tempestade', ((24, 26, 62), (52, 58, 112), (92, 92, 146))),
    'reboque': ('fundo-clinica-reboque', ((84, 164, 236), (168, 220, 250), (250, 244, 224))),
    'rede': ('fundo-rede-rua', ((90, 140, 220), (176, 206, 244), (255, 232, 206))),
    'mutirao': ('fundo-rua-mutirao', ((74, 156, 236), (158, 216, 250), (255, 240, 214))),
}


def ceu(w, h, cores, semente, noite):
    im = Image.new('RGB', (1, h))
    fim = h * 0.42  # o horizonte
    for y in range(h):
        t = min(1, y / fim) * 2
        a, b = (cores[0], cores[1]) if t < 1 else (cores[1], cores[2])
        t = t if t < 1 else t - 1
        im.putpixel((0, y), tuple(round(a[k] + (b[k] - a[k]) * t) for k in range(3)))
    im = im.resize((w, h))
    rnd = random.Random(semente)
    for k in range(9 if noite else 6):  # nuvens fofas, com a barriga mais escura
        cx, cy, e = rnd.uniform(-0.05, 1.05) * w, rnd.uniform(0.03, 0.3) * h, rnd.uniform(0.6, 1.25) * w / 720 * (1.7 if noite else 1)
        m = Image.new('L', (w, h), 0)
        d = ImageDraw.Draw(m)
        for j in range(9):
            x, r = cx + (j - 4) * 26 * e, (46 - abs(j - 4) * 7) * e * rnd.uniform(0.85, 1.15)
            d.ellipse((x - r, cy - r, x + r, cy + r * 0.62), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(2.5 * e))
        clara, escura = ((86, 88, 138), (44, 46, 92)) if noite else ((255, 255, 255), tuple(round(c * 0.45 + 255 * 0.5) for c in cores[1]))
        faixa = Image.linear_gradient('L').resize((w, max(2, round(100 * e))))
        corpo = Image.new('RGB', (w, h), clara)
        sombra = Image.new('L', (w, h), 0)
        sombra.paste(faixa, (0, round(cy - 40 * e)))
        ImageDraw.Draw(sombra).rectangle((0, round(cy + 60 * e), w, h), fill=255)
        corpo.paste(Image.new('RGB', (w, h), escura), (0, 0), sombra)
        im.paste(corpo, (0, 0), m.point(lambda v: round(v * 0.93)))
    return im


def pronta(nome):
    destino, cores = CENAS[nome]
    fr = Image.open(os.path.join(RAIZ, 'arte', 'renders', 'cenas', nome + '.png')).convert('RGBA')
    noite = nome == 'tempestade'
    a = fr.getchannel('A')
    cor = ImageEnhance.Contrast(ImageEnhance.Color(fr.convert('RGB')).enhance(1.14)).enhance(1.05)
    im = ceu(*fr.size, cores, sum(map(ord, nome)), noite)
    im.paste(cor, (0, 0), a)
    # luz que vaza dos claros: a mesma maciez das pinturas do jogo
    luz = im.point(lambda v: max(0, v - 190) * 2).filter(ImageFilter.GaussianBlur(fr.width / 40))
    im = ImageChops.screen(im, luz.point(lambda v: round(v * (0.5 if noite else 0.28))))
    if noite:
        d = ImageDraw.Draw(im, 'RGBA')
        rnd = random.Random(5)
        for _ in range(230):
            x, y, c = rnd.uniform(0, im.width * 1.1), rnd.uniform(-60, im.height), rnd.uniform(26, 62) * im.width / 720
            d.line((x, y, x - c * 0.22, y + c), fill=(190, 210, 255, rnd.randint(40, 95)), width=max(1, round(im.width / 420)))
        x, y = im.width * 0.8, 0
        pts = [(x, y)]
        while y < im.height * 0.25:
            y += rnd.uniform(30, 60) * im.width / 720
            x += rnd.uniform(-34, 26) * im.width / 720
            pts.append((x, y))
        raio = Image.new('RGB', im.size)
        ImageDraw.Draw(raio).line(pts, fill=(255, 250, 220), width=round(im.width / 130), joint='curve')
        im = ImageChops.screen(ImageChops.screen(im, raio.filter(ImageFilter.GaussianBlur(im.width / 45)).point(lambda v: min(255, v * 4))), raio.filter(ImageFilter.GaussianBlur(1)))
    im = im.resize((720, 1280), Image.LANCZOS)
    im.save(os.path.join(RAIZ, 'public', 'assets', 'cenario', destino + '.jpg'), quality=87, optimize=True, progressive=True)
    print('pronto', destino)


if __name__ == '__main__':
    for n in sys.argv[1:] or CENAS:
        pronta(n)
