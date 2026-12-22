"""Leva as peças dos minigames (arte/renders/minigames) para public/assets/minigames, já em WebP.

    python arte/scripts/minigames_jogo.py [nomes...]

Também gera os pacientes em tamanho grande (paciente-<nome>), recortados dos originais de arte/ia/escolhidas.
"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw

from otimizar_contorno import contornar

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ORIGEM = os.path.join(RAIZ, 'arte', 'renders', 'minigames')
DESTINO = os.path.join(RAIZ, 'public', 'assets', 'minigames')
GRANDES = {'banheira': 1000, 'bola-fisio': 640, 'saco-racao': 420}
SEM_CONTORNO = {'banheira', 'bola-fisio'}
PREVIAS = os.path.join(RAIZ, 'arte', 'meshy', 'previas', 'corrida')  # de arte/meshy/corrida.py
PACIENTES = ['cachorro', 'coelho', 'gato', 'hamster', 'salsicha', 'yorkshire']


def mascote_de_lado():
    """Folha do salsicha de lado: 10 quadros de galope, 2 de pulo e 8 parado; o último recorte vira o ícone da corrida."""
    ims = [Image.open(os.path.join(PREVIAS, f'corre-{i:02d}.png')).convert('RGBA') for i in range(1, 21)]
    caixas = [im.getbbox() for im in ims]
    x0, y0, x1, y1 = min(c[0] for c in caixas) - 1, min(c[1] for c in caixas) - 1, max(c[2] for c in caixas) + 1, max(c[3] for c in caixas) + 1
    w, h = x1 - x0, y1 - y0
    folha = Image.new('RGBA', (w * 5, h * 4))
    for i, im in enumerate(ims):
        folha.alpha_composite(im.crop((x0, y0, x1, y1)), (i % 5 * w, i // 5 * h))
    folha.save(os.path.join(DESTINO, 'mascote-lado.webp'), quality=88, method=6)
    pe = max(c[3] for c in caixas[12:]) - y0
    print('mascote-lado: quadro', w, h, 'pé', pe, 'px por metro', 512 / 1.7)
    contornar(ims[0].crop(ims[0].getbbox()), 256).save(os.path.join(DESTINO, 'corrida.webp'), quality=90, method=6)


def mascote_na_bola():
    ims = [Image.open(os.path.join(PREVIAS, f'bola-{i:02d}.png')).convert('RGBA') for i in range(1, 10)]
    caixas = [im.getbbox() for im in ims]
    x0, y0, x1, y1 = min(c[0] for c in caixas) - 1, min(c[1] for c in caixas) - 1, max(c[2] for c in caixas) + 1, max(c[3] for c in caixas) + 1
    w, h = x1 - x0, y1 - y0
    folha = Image.new('RGBA', (w * 3, h * 3))
    for i, im in enumerate(ims):
        folha.alpha_composite(im.crop((x0, y0, x1, y1)), (i % 3 * w, i // 3 * h))
    folha.save(os.path.join(DESTINO, 'mascote-equilibrio.webp'), quality=90, method=6)
    print('mascote-equilibrio: quadro', w, h, 'pe', max(c[3] for c in caixas[:8]) - y0, 'meio', 320 - x0)
    # icone: ele em cima da bola
    bola = Image.open(os.path.join(ORIGEM, 'bola-fisio.png')).convert('RGBA')
    bola = bola.crop(bola.getbbox()).resize((420, 420), Image.LANCZOS)
    q = Image.new('RGBA', (560, 800))
    cao = ims[0].crop(ims[0].getbbox())
    q.alpha_composite(bola, (70, cao.height - 34))
    q.alpha_composite(cao, ((560 - cao.width) // 2, 0))
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'fisio.webp'), quality=90, method=6)


def _outra_cor(im, giro, sat=1.0):
    """Gira a matiz da lataria: rende carros de outras cores sem outro render."""
    h, s, v = im.convert('RGB').convert('HSV').split()
    r = Image.merge('HSV', (h.point(lambda x: (x + giro) % 256), s.point(lambda x: min(255, int(x * sat))), v)).convert('RGB')
    r.putalpha(im.getchannel('A'))
    return r


def carros_do_transito():
    """Recortes simétricos em volta do meio do quadro: o centro da imagem é o centro das casas do carro."""
    pasta = os.path.join(RAIZ, 'arte', 'meshy', 'previas', 'transito')
    for f in sorted(os.listdir(pasta)):
        im = Image.open(os.path.join(pasta, f)).convert('RGBA')
        b, m = im.getbbox(), im.width // 2
        dx, dy = max(m - b[0], b[2] - m) + 2, max(m - b[1], b[3] - m) + 2
        im = im.crop((m - dx, m - dy, m + dx, m + dy))
        nome = f[:-4]
        saidas = [(nome, im)]
        if nome.startswith('carro-vermelho'):
            saidas.append((nome.replace('vermelho', 'roxo'), _outra_cor(im, 196, 0.75)))
        if nome.startswith('carro-turquesa'):
            saidas.append((nome.replace('turquesa', 'azul'), _outra_cor(im, 26, 1.1)))
        for n, i in saidas:
            i.save(os.path.join(DESTINO, f'transito-{n}.webp'), quality=90, method=6)
    a = Image.open(os.path.join(pasta, 'ambulancia-deitado.png')).convert('RGBA')
    contornar(a.crop(a.getbbox()), 256).save(os.path.join(DESTINO, 'ambulancia.webp'), quality=90, method=6)
    c = Image.open(os.path.join(RAIZ, 'public', 'assets', 'figurinhas', 'fig-clinica-nova.webp')).convert('RGBA')
    c.crop(c.getbbox()).save(os.path.join(DESTINO, 'clinica-chegada.webp'), quality=90, method=6)


def icone_da_sala():
    q = Image.new('RGBA', (620, 520))
    pol = Image.open(os.path.join(ORIGEM, 'poltrona.png')).convert('RGBA')
    pol = pol.crop(pol.getbbox()).resize((470, 490), Image.LANCZOS)
    q.alpha_composite(pol, (75, 30))
    g = Image.open(os.path.join(DESTINO, 'paciente-gato.webp')).convert('RGBA').resize((302, 390), Image.LANCZOS)
    q.alpha_composite(g, (165, 0))
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'sala.webp'), quality=90, method=6)


def icone_do_ache():
    """O coelho espiando de trás do arbusto."""
    q = Image.new('RGBA', (560, 620))
    c = Image.open(os.path.join(DESTINO, 'paciente-coelho.webp')).convert('RGBA').resize((398, 540), Image.LANCZOS)
    q.alpha_composite(c, (80, 0))
    a = Image.open(os.path.join(DESTINO, 'rua-arbusto.webp')).convert('RGBA').resize((540, 330), Image.LANCZOS)
    q.alpha_composite(a, (10, 290))
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'ache.webp'), quality=90, method=6)


def icone_da_racao():
    q = Image.new('RGBA', (560, 560))
    a = Image.open(os.path.join(ORIGEM, 'saco-racao.png')).convert('RGBA')
    a = a.crop(a.getbbox()).resize((330, 520), Image.LANCZOS)
    q.alpha_composite(a, (200, 10))
    h = Image.open(os.path.join(DESTINO, 'paciente-hamster.webp')).convert('RGBA').resize((240, 350), Image.LANCZOS)
    q.alpha_composite(h, (20, 190))
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'racao.webp'), quality=90, method=6)


def icone_do_coral():
    """Gato e cachorro cantando, com uma nota musical."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    for n, x, h in [('gato', 10, 440), ('cachorro', 270, 470)]:
        a = Image.open(os.path.join(DESTINO, f'paciente-{n}.webp')).convert('RGBA')
        a = a.resize((round(a.width * h / a.height), h), Image.LANCZOS)
        q.alpha_composite(a, (x, 600 - h))
    roxo = '#8859b1'
    d.ellipse((205, 118, 268, 166), fill=roxo)
    d.ellipse((325, 92, 388, 140), fill=roxo)
    d.rectangle((250, 22, 268, 146), fill=roxo)
    d.rectangle((370, 0, 388, 120), fill=roxo)
    d.polygon([(250, 22), (388, 0), (388, 36), (250, 58)], fill=roxo)
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'coral.webp'), quality=90, method=6)


def mascote_andando():
    """Folha do salsicha andando de lado (8 quadros): esteira aquática e cavaletes."""
    ims = [Image.open(os.path.join(PREVIAS, f'anda-{i:02d}.png')).convert('RGBA') for i in range(1, 9)]
    caixas = [im.getbbox() for im in ims]
    x0, y0, x1, y1 = min(c[0] for c in caixas) - 1, min(c[1] for c in caixas) - 1, max(c[2] for c in caixas) + 1, max(c[3] for c in caixas) + 1
    w, h = x1 - x0, y1 - y0
    folha = Image.new('RGBA', (w * 4, h * 2))
    for i, im in enumerate(ims):
        folha.alpha_composite(im.crop((x0, y0, x1, y1)), (i % 4 * w, i // 4 * h))
    folha.save(os.path.join(DESTINO, 'mascote-anda.webp'), quality=90, method=6)
    print('mascote-anda: quadro', w, h)


def icone_da_esteira():
    """O salsicha andando com água pela canela, atrás do vidro."""
    q = Image.new('RGBA', (640, 560))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    d.rounded_rectangle((10, 60, 630, 550), 60, fill=esc)
    d.rounded_rectangle((32, 82, 608, 528), 42, fill='#dff6fb')
    a = Image.open(os.path.join(PREVIAS, 'anda-01.png')).convert('RGBA')
    a = a.crop(a.getbbox())
    a = a.resize((540, round(a.height * 540 / a.width)), Image.LANCZOS)
    q.alpha_composite(a, (50, 478 - a.height))
    agua = Image.new('RGBA', q.size)
    e = ImageDraw.Draw(agua)
    pontos = [(32 + k * 12, 330 + round(12 * math.sin(k * 0.55))) for k in range(49)]
    e.polygon(pontos + [(608, 470), (32, 470)], fill=(66, 201, 224, 165))
    e.line(pontos, fill=(255, 255, 255, 235), width=12, joint='curve')
    q.alpha_composite(agua)
    d.rectangle((32, 470, 608, 500), fill='#55357a')
    for k in range(9):
        d.rounded_rectangle((48 + k * 62, 478, 84 + k * 62, 492), 6, fill='#cdb8e6')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'esteira.webp'), quality=90, method=6)


def icone_da_acupuntura():
    """Pontos ligados num traço dourado, com uma agulha."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    ps = [(90, 480), (150, 220), (330, 330), (430, 520), (500, 270)]
    for w, c in ((58, esc), (36, '#ffd23f')):
        d.line(ps, fill=c, width=w, joint='curve')
    for x, y in ps:
        d.ellipse((x - 62, y - 62, x + 62, y + 62), fill=esc)
        d.ellipse((x - 46, y - 46, x + 46, y + 46), fill='#ffffff')
        d.ellipse((x - 21, y - 21, x + 21, y + 21), fill='#b98be6')
    d.line([(330, 330), (430, 60)], fill=esc, width=36)
    d.line([(330, 330), (430, 60)], fill='#e8eef6', width=16)
    d.line([(385, 182), (436, 44)], fill=esc, width=62)
    d.line([(390, 168), (431, 58)], fill='#ff7aa8', width=40)
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'acupuntura.webp'), quality=90, method=6)


def icone_do_laser():
    """Feixe rosa batendo num espelho e chegando num ponto verde."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    feixe = [(120, 420), (400, 420), (400, 130)]
    for w, c in ((66, esc), (44, '#ff4d8d'), (16, '#ffffff')):
        d.line(feixe, fill=c, width=w, joint='curve')
    d.rounded_rectangle((20, 330, 220, 510), 48, fill=esc)
    d.rounded_rectangle((42, 352, 198, 488), 34, fill='#f3e7fe')
    d.rounded_rectangle((76, 396, 150, 446), 18, fill='#ff7aa8')
    d.line([(310, 520), (510, 320)], fill=esc, width=84)
    d.line([(318, 512), (502, 328)], fill='#42c9e0', width=50)
    d.line([(326, 492), (484, 334)], fill='#ffffff', width=12)
    d.ellipse((304, 20, 496, 212), fill=esc)
    d.ellipse((326, 42, 474, 190), fill='#25d366')
    d.line([(360, 118), (390, 150), (442, 84)], fill='#ffffff', width=26, joint='curve')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'laser.webp'), quality=90, method=6)


def icone_dos_cavaletes():
    """Dois cones com a vara listrada e uma patinha passando por cima."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    for x in (120, 480):
        d.rounded_rectangle((x - 100, 500, x + 100, 556), 22, fill=esc)
        d.polygon([(x - 78, 520), (x + 78, 520), (x, 262)], fill=esc)
        d.rounded_rectangle((x - 80, 514, x + 80, 540), 12, fill='#ff8a2a')
        d.polygon([(x - 54, 512), (x + 54, 512), (x, 310)], fill='#ff8a2a')
    d.rounded_rectangle((30, 352, 570, 436), 40, fill=esc)
    d.rounded_rectangle((48, 370, 552, 418), 24, fill='#ffffff')
    for x in range(90, 540, 144):
        d.rectangle((x, 370, x + 72, 418), fill='#ff5a8a')
    for c, k in ((esc, 18), ('#ffc42e', 0)):
        d.ellipse((216 - k, 168 - k, 384 + k, 306 + k), fill=c)
        for x, y in ((182, 142), (250, 82), (350, 82), (418, 142)):
            d.ellipse((x - 36 - k, y - 44 - k, x + 36 + k, y + 44 + k), fill=c)
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'cavaletes.webp'), quality=90, method=6)


def icone_da_bandagem():
    """Rolo de bandagem rosa e azul com um coração."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    for cor, y in (('#2f9bff', 440), ('#ff4d78', 300)):
        d.rounded_rectangle((230, y - 72, 580, y + 72), 40, fill=esc)
        d.rounded_rectangle((230, y - 52, 560, y + 52), 26, fill=cor)
        for x in range(330, 540, 62):
            d.line([(x, y - 34), (x + 24, y + 34)], fill='#ffffff', width=9)
    d.ellipse((20, 130, 420, 530), fill=esc)
    d.ellipse((44, 154, 396, 506), fill='#ffffff')
    d.arc((86, 196, 354, 464), 0, 360, fill='#d9c9ef', width=14)
    d.ellipse((140, 250, 226, 336), fill='#ff4d78')
    d.ellipse((214, 250, 300, 336), fill='#ff4d78')
    d.polygon([(147, 316), (293, 316), (220, 412)], fill='#ff4d78')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'bandagem.webp'), quality=90, method=6)


def icone_do_desfazno():
    """Pontos ligados por fios verdes e um par de fios vermelhos cruzados."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    a, b, c, e = (90, 110), (510, 110), (510, 500), (90, 500)
    for cor, fios in (('#35c95c', ((a, b), (e, c))), ('#ff4d5e', ((a, c), (b, e)))):
        for p, r in fios:
            d.line([p, r], fill=esc, width=62)
            d.line([p, r], fill=cor, width=38)
            d.line([p, r], fill='#ffffff', width=8)
    for x, y in (a, b, c, e):
        d.ellipse((x - 84, y - 84, x + 84, y + 84), fill=esc)
        d.ellipse((x - 66, y - 66, x + 66, y + 66), fill='#ff8fb3')
        d.ellipse((x - 26, y - 6, x + 26, y + 36), fill='#ffffff')
        for dx, dy in ((-32, -12), (-12, -28), (12, -28), (32, -12)):
            d.ellipse((x + dx - 11, y + dy - 11, x + dx + 11, y + dy + 11), fill='#ffffff')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'desfazno.webp'), quality=90, method=6)


def icone_da_onda():
    """Monitor com a onda verde em cima da onda branca."""
    from math import pi, sin
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    d.rounded_rectangle((250, 470, 350, 560), 10, fill=esc)
    d.rounded_rectangle((170, 520, 430, 580), 28, fill=esc)
    d.rounded_rectangle((20, 60, 580, 490), 74, fill=esc)
    d.rounded_rectangle((42, 82, 558, 468), 56, fill='#f3e7fe')
    d.rounded_rectangle((68, 108, 532, 442), 40, fill='#0f2a3d')
    onda = [(90 + k * 4.2, 275 - sin(k / 100 * 4 * pi) * 112) for k in range(101)]
    d.line(onda, fill='#ffffff', width=58, joint='curve')
    d.line(onda, fill='#25d366', width=34, joint='curve')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'onda.webp'), quality=90, method=6)


def icone_do_gel():
    """Dois potes de gel: um quente, outro frio."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    for x, cor, clara in ((40, '#f0384f', '#ff8a97'), (320, '#2f8bff', '#93c4ff')):
        d.rounded_rectangle((x, 90, x + 240, 560), 66, fill=esc)
        d.rounded_rectangle((x + 22, 112, x + 218, 538), 48, fill='#eaf6ff')
        d.rounded_rectangle((x + 22, 230, x + 218, 538), 48, fill=cor)
        d.rectangle((x + 22, 230, x + 218, 300), fill=cor)
        d.ellipse((x + 22, 208, x + 218, 254), fill=clara)
        d.rounded_rectangle((x - 18, 50, x + 258, 130), 30, fill=esc)
        d.rounded_rectangle((x, 68, x + 240, 112), 18, fill='#ffffff')
    # chama e floco
    d.ellipse((104, 360, 216, 480), fill='#ffffff')
    d.polygon([(108, 402), (212, 402), (170, 288)], fill='#ffffff')
    for a, b in (((440, 310), (440, 480)), ((366, 352), (514, 438)), ((514, 352), (366, 438))):
        d.line([a, b], fill='#ffffff', width=24)
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'gel.webp'), quality=90, method=6)


def icone_da_cadeirinha():
    """Roda grande, haste rosa e um parafuso amarelo."""
    from math import cos, pi, sin
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    haste = [(210, 390), (210, 130), (540, 130), (540, 300)]
    for w, c in ((76, esc), (46, '#ff5a8a')):
        d.line(haste, fill=c, width=w, joint='curve')
        for x, y in haste:
            d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=c)
    d.ellipse((20, 200, 400, 580), fill=esc)
    d.ellipse((74, 254, 346, 526), fill='#ffffff')
    for k in range(4):
        a = k * pi / 4
        d.line([(210 - cos(a) * 130, 390 - sin(a) * 130), (210 + cos(a) * 130, 390 + sin(a) * 130)], fill='#b9a8cf', width=18)
    d.ellipse((156, 336, 264, 444), fill=esc)
    d.ellipse((176, 356, 244, 424), fill='#42c9e0')
    d.ellipse((390, 330, 590, 530), fill=esc)
    d.ellipse((412, 352, 568, 508), fill='#ffc42e')
    d.rounded_rectangle((440, 412, 540, 448), 12, fill='#ffffff')
    d.rounded_rectangle((472, 380, 508, 480), 12, fill='#ffffff')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'cadeirinha.webp'), quality=90, method=6)


def icone_da_trilha():
    """Aparelho de eletroterapia com um raio e o fio colorido."""
    q = Image.new('RGBA', (600, 600))
    d = ImageDraw.Draw(q)
    esc = '#4a2a6a'
    d.line([(300, 380), (300, 520), (470, 520), (470, 300), (560, 300)], fill=esc, width=64, joint='curve')
    d.line([(300, 380), (300, 520), (470, 520), (470, 300), (560, 300)], fill='#ffb52e', width=40, joint='curve')
    d.ellipse((430, 480, 510, 560), fill='#4cc3f0', outline=esc, width=12)
    d.rounded_rectangle((60, 40, 400, 420), 70, fill=esc)
    d.rounded_rectangle((80, 60, 380, 400), 54, fill='#e3d0f7')
    d.rounded_rectangle((112, 92, 348, 290), 34, fill='#2b1e38')
    d.polygon([(250, 100), (165, 205), (222, 205), (200, 282), (292, 172), (234, 172)], fill='#ffe14d')
    d.ellipse((130, 318, 186, 374), fill='#25d366')
    d.ellipse((272, 318, 328, 374), fill='#ff5a6e')
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'trilha.webp'), quality=90, method=6)


def _peca(nome, altura):
    a = Image.open(os.path.join(ORIGEM, nome + '.png')).convert('RGBA')
    a = a.crop(a.getbbox())
    return a.resize((round(a.width * altura / a.height), altura), Image.LANCZOS)


def _janela(linhas=True):
    """Janela de computador escura, com linhas de código coloridas: a base dos ícones de tecnologia."""
    q = Image.new('RGBA', (640, 600))
    d = ImageDraw.Draw(q)
    d.rounded_rectangle((30, 50, 610, 520), 60, fill='#6e4592')
    d.rounded_rectangle((30, 40, 610, 505), 60, fill='#8859b1')
    d.rounded_rectangle((60, 118, 580, 475), 34, fill='#2a2350')
    for k, c in enumerate(('#ff5f6d', '#ffc42e', '#3ddc84')):
        d.ellipse((76 + k * 44, 64, 106 + k * 44, 94), fill=c)
    if linhas:
        for k, partes in enumerate([[('#ff7ab8', 90), ('#7fd6ff', 150)], [('#7fd6ff', 70), ('#ffe19a', 210)], [('#a2ecb8', 160), ('#ff7ab8', 80)], [('#ffe19a', 110), ('#7fd6ff', 90)]]):
            x = 92 + (k % 2) * 40
            for cor, w in partes:
                d.rounded_rectangle((x, 152 + k * 76, x + w, 178 + k * 76), 13, fill=cor)
                x += w + 22
    return q


def _salvar_icone(q, nome):
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, nome + '.webp'), quality=90, method=6)


def icones_de_tecnologia():
    q = _janela()
    b = _peca('bug-comum', 340)
    q.alpha_composite(b, (640 - b.width, 250))
    _salvar_icone(q, 'bugs')

    q = _janela()
    t = Image.open(os.path.join(RAIZ, 'arte', 'ia', 'escolhidas', 'toninho-recorte.png')).convert('RGBA')
    t = t.crop((round(t.width * 0.34), 0, round(t.width * 0.82), round(t.height * 0.58)))
    t = t.crop(t.getbbox())
    t = t.resize((round(t.width * 500 / t.height), 500), Image.LANCZOS)
    m = Image.new('L', t.size, 0)  # o busto termina na beira de baixo da janela
    ImageDraw.Draw(m).rounded_rectangle((0, -80, t.width - 1, t.height - 1), 60, fill=255)
    q.paste(t, ((640 - t.width) // 2 + 70, 85), Image.composite(t.getchannel('A'), Image.new('L', t.size, 0), m))
    _salvar_icone(q, 'codigo')

    q = _janela(False)
    d = ImageDraw.Draw(q)
    L = 82
    for x, y, c, claro in [(0, 3, '#2f8bff', '#8fc3ff'), (1, 3, '#2f8bff', '#8fc3ff'), (2, 3, '#ffb41f', '#ffdf8c'), (3, 3, '#2fbf5b', '#96e8b0'), (5, 3, '#f0384f', '#ff96a4'),
                           (0, 2, '#2f8bff', '#8fc3ff'), (2, 2, '#ffb41f', '#ffdf8c'), (3, 2, '#2fbf5b', '#96e8b0'), (5, 2, '#f0384f', '#ff96a4'), (2, 1, '#ffb41f', '#ffdf8c'), (5, 1, '#f0384f', '#ff96a4')]:
        x0, y0 = 74 + x * L, 136 + y * L
        d.rounded_rectangle((x0, y0, x0 + L - 5, y0 + L - 5), 16, fill=c)
        d.rounded_rectangle((x0 + 10, y0 + 9, x0 + L - 15, y0 + 28), 9, fill=claro)
    p = _peca('pasta', 250)
    q.alpha_composite(p, (640 - p.width, 330))
    _salvar_icone(q, 'blocos')

    q = Image.new('RGBA', (640, 600))
    a = _peca('servidor', 520)
    q.alpha_composite(a, (10, 20))
    b = _peca('pacote', 270)
    cor = ImageChops.multiply(b.convert('RGB'), Image.new('RGB', b.size, '#ffb8dc'))  # no jogo, cada pacote tem a cor do servidor dele
    cor.putalpha(b.getchannel('A'))
    b = cor
    q.alpha_composite(b, (min(640 - b.width, a.width - 40), 320))
    _salvar_icone(q, 'rota')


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
    for arq in sorted(os.listdir(PREVIAS)) if os.path.isdir(PREVIAS) else []:
        nome = arq[:-4]
        if not nome.startswith('rua-') or (so and nome not in so):
            continue
        im = Image.open(os.path.join(PREVIAS, arq)).convert('RGBA')
        im = im.crop(im.getbbox())
        im.thumbnail((560, 640), Image.LANCZOS)
        im.save(os.path.join(DESTINO, arq[:-4] + '.webp'), quality=86, method=6)
    if os.path.isdir(PREVIAS) and (not so or 'mascote-lado' in so):
        mascote_de_lado()
    if os.path.isdir(PREVIAS) and (not so or 'mascote-equilibrio' in so):
        mascote_na_bola()
    if not so or 'transito' in so:
        carros_do_transito()
    if not so or 'sala' in so:
        icone_da_sala()
    if not so or 'ache' in so:
        icone_do_ache()
    if not so or 'racao' in so:
        icone_da_racao()
    if not so or 'coral' in so:
        icone_do_coral()
    if not so or 'trilha' in so:
        icone_da_trilha()
    if not so or 'esteira' in so:
        mascote_andando()
        icone_da_esteira()
    if not so or 'acupuntura' in so:
        icone_da_acupuntura()
    if not so or 'laser' in so:
        icone_do_laser()
    if not so or 'cavaletes' in so:
        icone_dos_cavaletes()
    if not so or 'bandagem' in so:
        icone_da_bandagem()
    if not so or 'desfazno' in so:
        icone_do_desfazno()
    if not so or 'onda' in so:
        icone_da_onda()
    if not so or 'gel' in so:
        icone_do_gel()
    if not so or 'cadeirinha' in so:
        icone_da_cadeirinha()
    if not so or 'tecnologia' in so:
        icones_de_tecnologia()
    print('ok')


if __name__ == '__main__':
    main()
