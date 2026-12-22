"""Recepção da clínica à noite, feita por código a partir da recepção do jogo
(public/assets/cenario/fundo-clinica-dentro.jpg): é a mesma clínica, no plantão da noite.

Azula e escurece a sala, troca o dia da janela por noite com lua e gotas de chuva só no vidro, e acende as
luminárias. (Com img2img no ComfyUI a chuva caía dentro da sala.)

Uso: python arte/ia/clinica_noite.py    depois: python arte/ia/cenarios.py fundo-clinica-noite --entregar 1
"""
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ_JOGO = os.path.abspath(os.path.join(AQUI, '..', '..'))
W, H = 768, 1344
VIDRO = [(80, 262), (236, 304), (236, 728), (80, 736)]  # área envidraçada (o caixilho fica dentro e é preservado)
LAMPADAS = [(452, 399, 33, 9), (631, 339, 40, 9), (558, 112, 66, 25)]  # x, y, raio x, raio y


def mascara(forma, borra=0):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(forma, fill=255)
    return m.filter(ImageFilter.GaussianBlur(borra)) if borra else m


def main():
    dia = Image.open(os.path.join(RAIZ_JOGO, 'public', 'assets', 'cenario', 'fundo-clinica-dentro.jpg')).convert('RGB').resize((W, H), Image.LANCZOS)
    noite = ImageChops.multiply(dia, Image.new('RGB', (W, H), (128, 112, 190)))

    # vidro: céu da noite, lua e gotas. O caixilho branco (pouca saturação) continua por cima.
    vidro = mascara(VIDRO, 1)
    sat = dia.convert('HSV').getchannel('S').point(lambda v: max(0, min(255, (v - 45) * 6))).filter(ImageFilter.GaussianBlur(0.8))
    vidro = ImageChops.multiply(vidro, sat)
    ceu = ImageChops.multiply(dia, Image.new('RGB', (W, H), (24, 38, 112)))
    luar = Image.new('RGB', (W, H), (0, 0, 0))
    d = ImageDraw.Draw(luar)
    d.ellipse((60, 300, 260, 500), fill=(34, 48, 84))
    luar = luar.filter(ImageFilter.GaussianBlur(45))
    lua = Image.new('RGB', (W, H), (0, 0, 0))
    ImageDraw.Draw(lua).ellipse((158, 392, 198, 432), fill=(255, 244, 205))
    ceu = ImageChops.screen(ImageChops.screen(ceu, luar), lua.filter(ImageFilter.GaussianBlur(1)))
    gotas = Image.new('RGB', (W * 2, H * 2), (0, 0, 0))
    d = ImageDraw.Draw(gotas)
    random.seed(8)
    for _ in range(120):
        x, y, r = random.uniform(80, 236) * 2, random.uniform(262, 730) * 2, random.uniform(1.6, 4.2)
        if random.random() < 0.45:
            d.line((x, y - random.uniform(18, 60), x, y), fill=(66, 96, 150), width=2)
        d.ellipse((x - r, y - r * 1.4, x + r, y + r * 1.4), fill=(150, 185, 235))
    ceu = ImageChops.screen(ceu, gotas.resize((W, H), Image.LANCZOS))
    # as nuvens claras têm pouca saturação: a lua garante o próprio recorte
    vidro = ImageChops.lighter(vidro, lua.convert('L').filter(ImageFilter.GaussianBlur(1)).point(lambda v: 255 if v > 90 else 0))
    noite = Image.composite(ceu, noite, vidro)

    # luz quente das luminárias, espalhada pela parede e pelo balcão
    halo = Image.new('RGB', (W, H), (0, 0, 0))
    d = ImageDraw.Draw(halo)
    for x, y, rx, _ in LAMPADAS:
        d.polygon([(x - rx, y), (x + rx, y), (x + rx * 4.2, y + 430), (x - rx * 4.2, y + 430)], fill=(105, 66, 26))
    noite = ImageChops.screen(noite, halo.filter(ImageFilter.GaussianBlur(70)))
    perto = Image.new('RGB', (W, H), (0, 0, 0))
    d = ImageDraw.Draw(perto)
    for x, y, rx, ry in LAMPADAS:
        d.ellipse((x - rx * 1.3, y - ry, x + rx * 1.3, y + ry + 26), fill=(190, 130, 60))
    noite = ImageChops.screen(noite, perto.filter(ImageFilter.GaussianBlur(20)))
    bulbo = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(bulbo)
    for x, y, rx, ry in LAMPADAS:
        d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=235)
    noite = Image.composite(Image.new('RGB', (W, H), (255, 236, 178)), noite, bulbo.filter(ImageFilter.GaussianBlur(1.5)))

    noite = ImageEnhance.Color(ImageEnhance.Contrast(noite).enhance(1.14)).enhance(1.18)
    pasta = os.path.join(AQUI, 'saida', 'fundo-clinica-noite')
    os.makedirs(pasta, exist_ok=True)
    noite.save(os.path.join(pasta, 'fundo-clinica-noite-1.png'))
    print('ok')


if __name__ == '__main__':
    main()
