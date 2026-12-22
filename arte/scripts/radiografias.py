"""Radiografias do minigame Raio-X misterioso, desenhadas por cima da silhueta de cada paciente.

    python arte/scripts/radiografias.py

Sai uma chapa por paciente (rx-<nome>.webp, 600x800) e a versão "de raio-X" de cada objeto (engoliu-<nome>-rx.webp).
As medidas de cada bicho são partes da largura e da altura do desenho dele (paciente-<nome>.webp).
"""
import glob
import math
import os

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from otimizar_contorno import contornar

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
DESTINO = os.path.join(RAIZ, 'public', 'assets', 'minigames')
W, H, Z = 600, 800, 2  # Z: desenha no dobro e reduz

# cabeca (x, y, raio x, raio y), olhos (x1, x2, y, raio), boca y, pescoco y, bacia y, meio (x do corpo), costela (raio), pernas (x1, x2), pes y, rabo
BICHOS = {
    'cachorro': dict(cab=(.55, .27, .24, .19), olhos=(.41, .69, .25, .062), boca=.40, pesc=.50, bacia=.83, meio=.57, cost=.19, pernas=(.42, .76), pes=.955, coxas=(.30, .86), rabo=[(.42, .88), (.2, .9), (.08, .83), (.06, .74)]),
    'coelho': dict(cab=(.57, .47, .25, .16), olhos=(.44, .72, .47, .066), boca=.59, pesc=.67, bacia=.88, meio=.58, cost=.15, pernas=(.47, .70), pes=.955, coxas=(.38, .80), orelhas=[[(.42, .35), (.30, .2), (.12, .06)], [(.66, .33), (.78, .17), (.92, .06)]]),
    'gato': dict(cab=(.58, .36, .28, .19), olhos=(.45, .73, .36, .068), boca=.485, pesc=.57, bacia=.87, meio=.62, cost=.17, pernas=(.52, .74), pes=.95, coxas=(.38, .86), rabo=[(.45, .88), (.24, .89), (.11, .82), (.09, .72)]),
    'hamster': dict(cab=(.51, .33, .31, .21), olhos=(.35, .66, .31, .06), boca=.46, pesc=.57, bacia=.88, meio=.51, cost=.22, pernas=(.35, .68), pes=.955, coxas=(.24, .78), bracos=True),
    'salsicha': dict(cab=(.51, .20, .235, .165), olhos=(.37, .64, .16, .058), boca=.36, pesc=.50, bacia=.86, meio=.51, cost=.18, pernas=(.33, .73), pes=.95, coxas=(.24, .84), rabo=[(.35, .9), (.2, .9), (.13, .84), (.11, .79)]),
    'yorkshire': dict(cab=(.52, .32, .30, .16), olhos=(.35, .70, .32, .062), boca=.44, pesc=.52, bacia=.86, meio=.52, cost=.19, pernas=(.36, .72), pes=.95, coxas=(.27, .82)),
}


def curva(pts, n=24):
    """Catmull-Rom pelos pontos."""
    p = [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * p[i][j] + (p[i + 1][j] - p[i - 1][j]) * t + (2 * p[i - 1][j] - 5 * p[i][j] + 4 * p[i + 1][j] - p[i + 2][j]) * t * t + (3 * p[i][j] - p[i - 1][j] - 3 * p[i + 1][j] + p[i + 2][j]) * t ** 3) for j in (0, 1)))
    return [*out, pts[-1]]


def chapa(nome, b):
    im = Image.open(os.path.join(DESTINO, f'paciente-{nome}.webp')).convert('RGBA')
    esc = min(W * Z * 0.86 / im.width, H * Z * 0.86 / im.height)
    im = im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
    w, h = im.size
    ox, oy = (W * Z - w) // 2, (H * Z - h) // 2
    P = lambda x, y: (ox + x * w, oy + y * h)
    corpo = Image.new('L', (W * Z, H * Z))
    corpo.paste(im.getchannel('A'), (ox, oy))
    ossos = Image.new('L', corpo.size)
    d = ImageDraw.Draw(ossos)

    def bola(x, y, rx, ry=None, cor=255):
        ry = ry or rx
        d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=cor)

    def osso(a, c, g, cor=235):
        """Osso de desenho animado: haste com duas bolinhas em cada ponta."""
        d.line((*a, *c), fill=cor, width=round(g))
        ang = math.atan2(c[1] - a[1], c[0] - a[0]) + math.pi / 2
        for x, y in (a, c):
            for s in (-1, 1):
                bola(x + math.cos(ang) * g * 0.45 * s, y + math.sin(ang) * g * 0.45 * s, g * 0.62, cor=cor)

    def fila(pts, r0, r1, passo, cor=225):
        c = curva([P(*q) for q in pts])
        total = sum(math.dist(c[i], c[i + 1]) for i in range(len(c) - 1))
        n = max(3, round(total / passo))
        acum, i = 0.0, 0
        for k in range(n + 1):
            alvo = total * k / n
            while i < len(c) - 2 and acum + math.dist(c[i], c[i + 1]) < alvo:
                acum += math.dist(c[i], c[i + 1])
                i += 1
            r = r0 + (r1 - r0) * k / n
            d.rounded_rectangle((c[i][0] - r, c[i][1] - r * 0.72, c[i][0] + r, c[i][1] + r * 0.72), r * 0.5, fill=cor)

    cx, cy, rx, ry = b['cab']
    g = w * 0.052
    for o in b.get('orelhas', []):
        d.line([P(*q) for q in o], fill=95, width=round(g * 0.7), joint='curve')
    # coxas, bacia e pernas
    by = b['bacia']
    for lado, x in zip((-1, 1), b['coxas']):
        osso(P(b['meio'] + lado * 0.09, by), P(x, by - 0.045), g * 0.95)
        osso(P(x, by - 0.04), P(x, b['pes'] - 0.012), g * 0.8, 215)
    x, y = P(b['meio'], by)
    for s in (-1, 1):
        d.ellipse((x + s * w * 0.085 - w * 0.085, y - h * 0.036, x + s * w * 0.085 + w * 0.085, y + h * 0.03), fill=240)
    for s in (-1, 1):
        bola(x + s * w * 0.085, y, w * 0.035, h * 0.013, 60)
    if b.get('rabo'):
        fila(b['rabo'], w * 0.03, w * 0.014, w * 0.055, 205)
    fila([(cx, b['boca']), (b['meio'], b['pesc']), (b['meio'], (b['pesc'] + by) / 2), (b['meio'], by - 0.02)], w * 0.034, w * 0.038, h * 0.031, 235)
    # costelas: arcos que descem dos dois lados da coluna
    y0, y1 = b['pesc'] + 0.03, b['pesc'] + (by - b['pesc']) * 0.52
    for k in range(5):
        t = k / 4
        r = b['cost'] * (0.72 + 0.28 * math.sin(math.pi * (0.25 + t * 0.6)))
        yy = y0 + (y1 - y0) * t
        for s in (-1, 1):
            arco = curva([P(b['meio'], yy), P(b['meio'] + s * r * 0.6, yy - 0.012), P(b['meio'] + s * r, yy + 0.018), P(b['meio'] + s * r * 0.86, yy + 0.052)])
            d.line(arco, fill=200, width=round(g * 0.42), joint='curve')
            bola(*arco[-1], g * 0.21, cor=200)
    ombro = b['pesc'] + 0.045
    for lado, x in zip((-1, 1), b['pernas']):
        a = P(b['meio'] + lado * b['cost'] * 0.98, ombro)
        if b.get('bracos'):
            osso(a, P(x, ombro + 0.1), g * 0.85)
            osso(P(x, ombro + 0.1), P(b['meio'] + lado * 0.09, ombro + 0.13), g * 0.7)
            continue
        joelho = P(x, (ombro + b['pes']) / 2 + 0.02)
        osso(a, joelho, g * 0.95)
        osso(joelho, P(x, b['pes'] - 0.02), g * 0.85)
        for t in (-1, 0, 1):
            fx, fy = P(x + t * 0.032, b['pes'])
            bola(fx, fy, w * 0.016, h * 0.012, 225)
    # crânio, com focinho, olhos, nariz e dentinhos
    x, y = P(cx, cy)
    cr = Image.new('L', ossos.size)
    dc = ImageDraw.Draw(cr)
    dc.ellipse((x - rx * w, y - ry * h, x + rx * w, y + ry * h * 0.86), fill=215)
    fy = oy + b['boca'] * h
    dc.rounded_rectangle((x - rx * w * 0.52, y + ry * h * 0.2, x + rx * w * 0.52, fy + h * 0.012), w * 0.07, fill=215)
    x1, x2, ey, er = b['olhos']
    for q in (x1, x2):
        px, py = P(q, ey)
        dc.ellipse((px - er * w, py - er * w, px + er * w, py + er * w), fill=45)
    nx, ny = P((x1 + x2) / 2, ey + (b['boca'] - ey) * 0.52)
    dc.polygon([(nx - w * 0.032, ny - h * 0.008), (nx + w * 0.032, ny - h * 0.008), (nx, ny + h * 0.022)], fill=45)
    # sorriso com dois dentinhos
    mr = rx * w * 0.36
    dc.arc((nx - mr, fy - h * 0.055, nx + mr, fy - h * 0.004), 20, 160, fill=55, width=round(h * 0.006))
    for s in (-1, 1):
        dc.rounded_rectangle((nx + s * w * 0.018 - w * 0.015, fy - h * 0.009, nx + s * w * 0.018 + w * 0.015, fy + h * 0.012), w * 0.006, fill=250, outline=70, width=2)
    ossos = Image.composite(cr, ossos, cr.point(lambda v: 255 if v else 0))

    # filme: fundo azul com luz torta, corpo translúcido e ossos com brilho
    luz = Image.radial_gradient('L').resize((W * Z * 2, H * Z * 2)).crop((round(W * Z * 0.35), round(H * Z * 0.3), round(W * Z * 1.35), round(H * Z * 1.3)))
    filme = Image.composite(Image.new('RGB', corpo.size, '#071a35'), Image.new('RGB', corpo.size, '#1d5588'), luz)
    # anéis de mira bem fracos: dão a cada pedaço do fundo uma curva só dele
    da = ImageDraw.Draw(filme)
    for k in range(1, 9):
        r = k * 66 * Z
        da.ellipse((W * Z / 2 - r, H * Z * 0.46 - r, W * Z / 2 + r, H * Z * 0.46 + r), outline='#2f6fa6', width=2 * Z)
    da.line((0, H * Z * 0.46, W * Z, H * Z * 0.46), fill='#2f6fa6', width=2 * Z)
    da.line((W * Z / 2, 0, W * Z / 2, H * Z), fill='#2f6fa6', width=2 * Z)
    borda = ImageChops.subtract(corpo, corpo.filter(ImageFilter.GaussianBlur(16 * Z)).point(lambda v: min(255, int(v * 0.85))))
    carne = ImageChops.add(corpo.point(lambda v: int(v * 0.27)), ImageChops.multiply(borda, corpo).point(lambda v: int(v * 0.6)))
    carne = carne.filter(ImageFilter.GaussianBlur(2 * Z))
    filme.paste('#5fb7ea', (0, 0), carne)
    halo = ossos.filter(ImageFilter.GaussianBlur(9 * Z)).point(lambda v: int(v * 0.5))
    filme.paste('#8fdcff', (0, 0), halo)
    macio = ossos.filter(ImageFilter.GaussianBlur(1.2 * Z))
    fundo = ossos.filter(ImageFilter.GaussianBlur(7 * Z))
    volume = ImageChops.subtract(macio, fundo.point(lambda v: int(v * 0.22)))
    filme.paste('#eefaff', (0, 0), volume)
    # marcas do filme: régua, cantos e letreiro, para nenhum pedaço ficar igual a outro
    d = ImageDraw.Draw(filme)
    c = '#4d9ccb'
    for k in range(1, 40):
        y = k * H * Z / 40
        d.line((10 * Z, y, (34 if k % 5 == 0 else 22) * Z, y), fill=c, width=2 * Z)
    fonte = ImageFont.truetype('arialbd.ttf', 30 * Z)
    d.text((W * Z - 26 * Z, 22 * Z), 'E', font=fonte, fill='#cdeeff', anchor='rt')
    d.text((W * Z - 22 * Z, H * Z - 44 * Z), nome.upper(), font=ImageFont.truetype('arialbd.ttf', 19 * Z), fill=c, anchor='rs')
    d.ellipse((W * Z - 62 * Z, 82 * Z, W * Z - 34 * Z, 110 * Z), outline=c, width=3 * Z)
    d.line((52 * Z, H * Z - 40 * Z, 172 * Z, H * Z - 40 * Z), fill=c, width=3 * Z)
    for k in range(5):
        d.line(((52 + k * 30) * Z, H * Z - 50 * Z, (52 + k * 30) * Z, H * Z - 40 * Z), fill=c, width=3 * Z)
    filme.resize((W, H), Image.LANCZOS).save(os.path.join(DESTINO, f'rx-{nome}.webp'), quality=88, method=6)
    ey = b['pesc'] + (by - b['pesc']) * 0.68
    x, y = P(b['meio'], ey)
    print(f"  {nome}: {{ x: {x / Z:.0f}, y: {y / Z:.0f} }},")


def objeto(caminho):
    im = Image.open(caminho).convert('RGBA')
    im = im.crop(im.getbbox())
    im.thumbnail((190, 190), Image.LANCZOS)
    q = Image.new('RGBA', (220, 220))
    q.alpha_composite(im, ((220 - im.width) // 2, (220 - im.height) // 2))
    a = q.getchannel('A')
    cinza = q.convert('L').point(lambda v: 150 + int(v * 0.4))
    rx = Image.merge('RGBA', (cinza.point(lambda v: int(v * 0.96)), cinza, cinza, a.point(lambda v: int(v * 0.96))))
    halo = Image.new('RGBA', q.size, '#9fe4ff')
    halo.putalpha(a.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * 0.6)))
    halo.alpha_composite(rx)
    halo.save(os.path.join(DESTINO, os.path.basename(caminho)[:-4] + '-rx.webp'), quality=90, method=6)


def icone():
    """Chapa do gatinho com moldura, torta, para o mapa e a lista de minigames."""
    c = Image.open(os.path.join(DESTINO, 'rx-gato.webp')).convert('RGBA').crop((60, 40, 590, 760)).resize((400, 543), Image.LANCZOS)
    c.alpha_composite(Image.open(os.path.join(DESTINO, 'engoliu-patinho-rx.webp')).convert('RGBA').resize((130, 130)), (165, 345))
    q = Image.new('RGBA', (440, 583))
    d = ImageDraw.Draw(q)
    d.rounded_rectangle((0, 0, 439, 582), 46, fill='#ffffff')
    m = Image.new('L', c.size)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, 399, 542), 32, fill=255)
    q.paste(c, (20, 20), m)
    q = q.rotate(-8, Image.BICUBIC, expand=True)
    contornar(q.crop(q.getbbox()), 256).save(os.path.join(DESTINO, 'raiox.webp'), quality=90, method=6)


if __name__ == '__main__':
    for n, b in BICHOS.items():
        chapa(n, b)
    for f in glob.glob(os.path.join(RAIZ, 'arte', 'renders', 'minigames', 'engoliu-*.png')):
        objeto(f)
    icone()
