"""Monta os ícones do menu de minigames a partir dos renders (fundo arredondado nas cores da FisioVet).

Uso: python arte/scripts/icones_minigames.py  (depois rode otimizar.py)
"""
import os

from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
REN = os.path.join(RAIZ, 'arte', 'renders')
LADO = 512


def fundo(cor_cima, cor_baixo):
    """Quadrado arredondado com degradê vertical, brilho em cima e borda clara."""
    grad = Image.new('RGBA', (LADO, LADO))
    d = ImageDraw.Draw(grad)
    for y in range(LADO):
        t = y / (LADO - 1)
        cor = tuple(int(a + (b - a) * t) for a, b in zip(cor_cima, cor_baixo)) + (255,)
        d.line([(0, y), (LADO, y)], fill=cor)
    mascara = Image.new('L', (LADO, LADO), 0)
    ImageDraw.Draw(mascara).rounded_rectangle([8, 8, LADO - 8, LADO - 8], radius=96, fill=255)
    out = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
    out.paste(grad, (0, 0), mascara)
    brilho = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
    ImageDraw.Draw(brilho).rounded_rectangle([40, 28, LADO - 40, 150], radius=60, fill=(255, 255, 255, 60))
    out.alpha_composite(brilho)
    borda = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
    ImageDraw.Draw(borda).rounded_rectangle([8, 8, LADO - 8, LADO - 8], radius=96, outline=(255, 255, 255, 200), width=10)
    out.alpha_composite(borda)
    return out


def colar(base, caminho, centro, tamanho, sombra=True):
    im = Image.open(caminho).convert('RGBA')
    caixa = im.getchannel('A').getbbox()
    im = im.crop(caixa)
    im.thumbnail((tamanho, tamanho), Image.LANCZOS)
    x, y = int(centro[0] - im.width / 2), int(centro[1] - im.height / 2)
    if sombra:
        s = Image.new('RGBA', base.size, (0, 0, 0, 0))
        a = im.getchannel('A').point(lambda v: int(v * 0.35))
        s.paste((40, 20, 60, 255), (x + 6, y + 12), a)
        base.alpha_composite(s.filter(ImageFilter.GaussianBlur(8)))
    base.alpha_composite(im, (x, y))


def clinica():
    b = fundo((66, 201, 224), (136, 89, 177))  # ciano -> roxo
    cena = Image.open(os.path.join(REN, 'cenario', 'cena-clinica-depois.png')).convert('RGBA')
    w, h = cena.size
    predio = cena.crop((int(w * 0.18), int(h * 0.17), int(w * 0.8), int(h * 0.68)))
    tmp = os.path.join('/tmp', '_predio.png')
    predio.save(tmp)
    colar(b, tmp, (LADO / 2, LADO / 2 + 10), 430)
    return b


def combina():
    b = fundo((154, 99, 214), (110, 69, 146))  # roxo claro -> roxo escuro
    c = os.path.join(REN, 'combina')
    colar(b, os.path.join(c, 'combina-coracao.png'), (150, 160), 190)
    colar(b, os.path.join(c, 'combina-osso.png'), (362, 160), 200)
    colar(b, os.path.join(c, 'combina-patinha.png'), (150, 362), 190)
    colar(b, os.path.join(c, 'combina-novelo.png'), (362, 362), 200)
    return b


if __name__ == '__main__':
    os.makedirs(os.path.join(REN, 'menu'), exist_ok=True)
    clinica().save(os.path.join(REN, 'menu', 'icone-clinica.png'))
    combina().save(os.path.join(REN, 'menu', 'icone-combina.png'))
    print('ok')
