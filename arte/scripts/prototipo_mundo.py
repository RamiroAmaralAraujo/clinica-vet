"""Monta as imagens do protótipo do mini mundo 2.5D (telas de celular e visão geral).

Uso: python3 arte/scripts/prototipo_mundo.py [pasta_saida]
Entradas: arte/renders/mundo/*.png (Blender, mundo.py), ícones de public/assets e a Fabrine mini de arte/ia/mundo/.
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
REND = os.path.join(RAIZ, 'arte', 'renders', 'mundo')
ASSETS = os.path.join(RAIZ, 'public', 'assets')
MINI = os.path.join(RAIZ, 'arte', 'ia', 'mundo')
SAIDA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'arte', 'renders', 'mundo', 'prototipo')
FONTE = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'

W, H = 720, 1280
ROXO = (110, 69, 146)
ROXO_ESC = (74, 40, 104)
CIANO = (66, 201, 224)
CREME = (255, 248, 236)


def fonte(t):
    return ImageFont.truetype(FONTE, t)


def asset(*p):
    return Image.open(os.path.join(ASSETS, *p)).convert('RGBA')


def caber(img, lado):
    img = img.copy()
    img.thumbnail((lado, lado), Image.LANCZOS)
    return img


def texto_contorno(d, xy, txt, tam, cor=(255, 255, 255), contorno=ROXO_ESC, anchor='mm', borda=5):
    d.text(xy, txt, font=fonte(tam), fill=cor, anchor=anchor, stroke_width=borda, stroke_fill=contorno)


def ceu(cinza=False):
    topo, base = ((150, 205, 245), (222, 242, 255)) if not cinza else ((168, 186, 204), (226, 232, 238))
    img = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=tuple(int(topo[i] + (base[i] - topo[i]) * t) for i in range(3)) + (255,))
    # nuvens fofas (desenhadas em 1/4 e ampliadas)
    q = Image.new('RGBA', (W // 4, H // 4), (0, 0, 0, 0))
    dq = ImageDraw.Draw(q)
    rnd = random.Random(3)
    for cx, cy, s in [(30, 70, 1.0), (150, 40, 0.8), (120, 270, 1.2), (20, 300, 0.9), (165, 200, 0.7)]:
        for k in range(5):
            r = (9 + rnd.uniform(0, 7)) * s
            x = cx + (k - 2) * 9 * s
            y = cy - (6 if k in (1, 2, 3) else 0) * s
            dq.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 190))
    q = q.filter(ImageFilter.GaussianBlur(1.6)).resize((W, H), Image.BICUBIC)
    img.alpha_composite(q)
    return img


def sombra(img, raio=10, alfa=90, dx=0, dy=8):
    a = img.split()[3].point(lambda v: v * alfa // 255)
    s = Image.new('RGBA', img.size, (40, 20, 60, 0))
    s.putalpha(a)
    pad = raio * 3
    base = Image.new('RGBA', (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
    base.alpha_composite(s, (pad + dx, pad + dy))
    return base.filter(ImageFilter.GaussianBlur(raio)), pad


def colar(fundo, img, x, y, com_sombra=True):
    """Cola centralizado em x e com a base em y."""
    px, py = int(x - img.width / 2), int(y - img.height)
    if com_sombra:
        s, pad = sombra(img, 8, 80)
        fundo.alpha_composite(s, (px - pad, py - pad))
    fundo.alpha_composite(img, (px, py))


def balao(icone, rotulo, cor_rotulo=CIANO, trancado=False, alerta=False):
    """Ícone de minigame flutuando: círculo creme com borda roxa, ponta para baixo e fita com o nome."""
    L = 132
    img = Image.new('RGBA', (220, 230), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = 110, 70
    d.polygon([(cx - 20, cy + 50), (cx + 20, cy + 50), (cx, cy + 82)], fill=ROXO)
    d.ellipse([cx - 66, cy - 66, cx + 66, cy + 66], fill=ROXO)
    d.ellipse([cx - 57, cy - 57, cx + 57, cy + 57], fill=CREME if not trancado else (225, 220, 232))
    d.ellipse([cx - 45, cy - 52, cx + 30, cy - 30], fill=(255, 255, 255, 150))
    ic = caber(icone, 92)
    if trancado:
        alfa = ic.split()[3]
        ic = Image.merge('RGBA', (*ic.convert('L').point(lambda v: 90 + v // 2).convert('RGB').split(), alfa))
    img.alpha_composite(ic, (cx - ic.width // 2, cy - ic.height // 2 + 2))
    if trancado:
        cad = cadeado()
        img.alpha_composite(cad, (cx + 18, cy + 8))
    if alerta:
        d.ellipse([cx + 34, cy - 66, cx + 70, cy - 30], fill=(226, 70, 63), outline=(255, 255, 255), width=4)
        d.text((cx + 52, cy - 48), '!', font=fonte(28), fill=(255, 255, 255), anchor='mm')
    # fita com o nome
    f = fonte(24)
    tw = d.textlength(rotulo, font=f)
    x0, x1, y0, y1 = cx - tw / 2 - 18, cx + tw / 2 + 18, cy + 92, cy + 132
    d.rounded_rectangle([x0, y0, x1, y1], 14, fill=cor_rotulo, outline=(255, 255, 255), width=4)
    texto_contorno(d, (cx, (y0 + y1) / 2), rotulo, 24, borda=4, contorno=tuple(int(c * 0.55) for c in cor_rotulo))
    return img.resize((int(img.width * 0.8), int(img.height * 0.8)), Image.LANCZOS)


def cadeado():
    img = Image.new('RGBA', (48, 56), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([12, 2, 36, 34], 12, outline=(120, 110, 130), width=7)
    d.rounded_rectangle([4, 22, 44, 54], 9, fill=(255, 200, 60), outline=(160, 110, 20), width=3)
    d.ellipse([20, 32, 28, 40], fill=(160, 110, 20))
    return img


def marcador_reforma():
    """Martelinho dourado pulando em cima do que dá para reformar."""
    img = Image.new('RGBA', (84, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(30, 64), (54, 64), (42, 88)], fill=(255, 255, 255))
    d.ellipse([4, 4, 80, 80], fill=(255, 255, 255))
    d.ellipse([10, 10, 74, 74], fill=(255, 210, 63))
    ic = caber(asset('hud', 'hud-martelo.png'), 50)
    img.alpha_composite(ic, (42 - ic.width // 2, 42 - ic.height // 2))
    return img


def hud(img, cap_txt):
    d = ImageDraw.Draw(img)
    # faixa superior
    d.rounded_rectangle([12, 24, 708, 120], 30, fill=(255, 255, 255, 120))
    # nível
    d.ellipse([22, 30, 106, 114], fill=ROXO, outline=(255, 255, 255), width=5)
    texto_contorno(d, (64, 72), '7', 40, borda=4)
    x = 120
    for nome, valor in (('hud-energia.png', '86'), ('hud-moeda.png', '1.240'), ('hud-estrela.png', '38')):
        d.rounded_rectangle([x, 46, x + 170, 98], 26, fill=(74, 40, 104, 215))
        ic = caber(asset('hud', nome), 58)
        img.alpha_composite(ic, (x - 12, 72 - ic.height // 2))
        texto_contorno(d, (x + 102, 72), valor, 28, borda=4)
        d.ellipse([x + 146, 52, x + 186, 92], fill=(124, 207, 90), outline=(255, 255, 255), width=3)
        texto_contorno(d, (x + 166, 71), '+', 30, borda=3, contorno=(40, 110, 40))
        x += 196
    # fita do capítulo
    f = fonte(26)
    tw = d.textlength(cap_txt, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 24, 136, W / 2 + tw / 2 + 24, 182], 16, fill=CIANO, outline=(255, 255, 255), width=4)
    texto_contorno(d, (W / 2, 159), cap_txt, 26, borda=4, contorno=(20, 110, 130))


def barra_inferior(img, alerta_reforma=False):
    d = ImageDraw.Draw(img)
    botoes = [('Diárias', asset('hud', 'hud-estrela.png'), (255, 159, 67)),
              ('Reforma', asset('hud', 'hud-martelo.png'), (255, 210, 63)),
              ('Maleta', asset('hud', 'hud-maleta.png'), (136, 89, 177))]
    for i, (nome, ic, cor) in enumerate(botoes):
        cx = 130 + i * 230
        d.rounded_rectangle([cx - 66, 1140, cx + 66, 1262], 30, fill=(255, 255, 255), outline=ROXO, width=6)
        d.rounded_rectangle([cx - 56, 1150, cx + 56, 1222], 22, fill=cor)
        icc = caber(ic, 70)
        img.alpha_composite(icc, (cx - icc.width // 2, 1186 - icc.height // 2))
        texto_contorno(d, (cx, 1240), nome, 24, cor=ROXO_ESC, contorno=(255, 255, 255), borda=3)
        if nome == 'Reforma' and alerta_reforma:
            d.ellipse([cx + 40, 1128, cx + 76, 1164], fill=(226, 70, 63), outline=(255, 255, 255), width=4)
            d.text((cx + 58, 1146), '!', font=fonte(26), fill=(255, 255, 255), anchor='mm')


def fabrine_mini(pose='frente', altura=150, espelhar=False):
    p = os.path.join(MINI, f'fabrine-mini-{pose}.png')
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert('RGBA')
    bb = im.getbbox()
    im = im.crop(bb)
    im = im.resize((int(im.width * altura / im.height), altura), Image.LANCZOS)
    if espelhar:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im


def chao_sombra(img, x, y, rx=34, ry=11):
    s = Image.new('RGBA', (rx * 4, ry * 4), (0, 0, 0, 0))
    ImageDraw.Draw(s).ellipse([rx, ry, rx * 3, ry * 3], fill=(40, 30, 50, 110))
    s = s.filter(ImageFilter.GaussianBlur(4))
    img.alpha_composite(s, (int(x - rx * 2), int(y - ry * 2)))


def sprite(nome, tam, largura=False):
    im = Image.open(os.path.join(MESHY, nome)).convert('RGBA')
    im = im.crop(im.getbbox())
    if largura:
        return im.resize((tam, int(im.height * tam / im.width)), Image.LANCZOS)
    return im.resize((int(im.width * tam / im.height), tam), Image.LANCZOS)


def personagem(img, xy, nome, altura):
    fx, fy = xy
    im = sprite(nome, altura)
    chao_sombra(img, fx, fy, rx=max(18, im.width // 3), ry=8)
    colar(img, im, fx, fy + 3, com_sombra=False)


MARTELOS = [(900, 700), (1110, 690)]


# Posições no render inteiro (1800 x 1500) do mundo
MESHY = os.path.join(RAIZ, 'arte', 'meshy', 'previas')
TELHADO = (790, 650)
BANCO = (790, 930)
PARQUINHO = (520, 610)
PISCINA = (880, 380)
CENTRO_X = 900
ESCALA = 0.7


def tela(estado):
    cinza = estado == 'antes'
    img = ceu(cinza)
    mundo = Image.open(os.path.join(REND, f'meshy-{estado}.png')).convert('RGBA')
    mundo = mundo.resize((int(mundo.width * ESCALA), int(mundo.height * ESCALA)), Image.LANCZOS)
    ox = int(W / 2 - CENTRO_X * ESCALA)
    oy = 150
    s, pad = sombra(mundo, 18, 70, 0, 26)
    img.alpha_composite(s, (ox - pad, oy - pad))
    img.alpha_composite(mundo, (ox, oy))

    def tela_xy(p, dy=0):
        return ox + p[0] * ESCALA, oy + p[1] * ESCALA + dy

    if estado == 'depois':
        x, y = tela_xy(TELHADO, -40)
        colar(img, balao(sprite('mapa/maca-vet.png', 100, largura=True), 'Atendimentos', alerta=True), x, y + 112)
        x, y = tela_xy(PARQUINHO, -60)
        colar(img, balao(asset('combina', 'combina-novelo.png'), 'Combina Pet', cor_rotulo=(255, 122, 168)), x, y + 112)
        x, y = tela_xy(PISCINA, -30)
        colar(img, balao(asset('combina', 'combina-peixe.png'), 'Em breve', cor_rotulo=(170, 160, 185), trancado=True), x, y + 112)
        personagem(img, tela_xy((1110, 880)), 'mascote-com-bola.png', 62)
        personagem(img, tela_xy((930, 915)), 'fabrine-acenando-03.png', 100)
        hud(img, 'Capítulo 4: Portas abertas')
        barra_inferior(img)
    else:
        for p in MARTELOS:
            x, y = tela_xy(p, -10)
            colar(img, marcador_reforma(), x, y, com_sombra=True)
        x, y = tela_xy(PARQUINHO, -60)
        colar(img, balao(asset('combina', 'combina-novelo.png'), 'Combina Pet', cor_rotulo=(255, 122, 168)), x, y + 112)
        # sem clínica, a Fabrine atende de casa em casa: o ponto dos atendimentos é a maleta, no banco da calçada
        x, y = tela_xy(BANCO, -30)
        colar(img, balao(asset('hud', 'hud-maleta.png'), 'Atendimentos'), x, y + 112)
        personagem(img, tela_xy((640, 905)), 'fabrine-andando-03.png', 100)
        personagem(img, tela_xy((560, 950)), 'mascote-andando-03.png', 50)
        hud(img, 'Capítulo 3: Mãos à obra')
        barra_inferior(img, alerta_reforma=True)
    return img.convert('RGB')


def celular(tela_img, legenda):
    """Moldura de celular com legenda embaixo."""
    m = 28
    img = Image.new('RGBA', (W + m * 2, H + m * 2 + 90), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, W + m * 2, H + m * 2], 70, fill=(34, 26, 44))
    masc = Image.new('L', (W, H), 0)
    ImageDraw.Draw(masc).rounded_rectangle([0, 0, W, H], 46, fill=255)
    img.paste(tela_img, (m, m), masc)
    d.rounded_rectangle([W / 2 + m - 90, m + 8, W / 2 + m + 90, m + 40], 16, fill=(34, 26, 44))
    texto_contorno(d, ((W + m * 2) / 2, H + m * 2 + 45), legenda, 34, cor=ROXO_ESC, contorno=(255, 255, 255), borda=0)
    return img


def main():
    os.makedirs(SAIDA, exist_ok=True)
    telas = {}
    for estado in ('antes', 'depois'):
        t = tela(estado)
        t.save(os.path.join(SAIDA, f'tela-mundo-{estado}.png'))
        telas[estado] = t
    # prancha: os dois celulares lado a lado
    a = celular(telas['antes'], 'Durante a reforma')
    b = celular(telas['depois'], 'Clínica pronta')
    pr = Image.new('RGBA', (a.width * 2 + 120, a.height + 170), (246, 240, 252, 255))
    d = ImageDraw.Draw(pr)
    texto_contorno(d, (pr.width / 2, 70), 'Mini mundo da Clínica Vet (protótipo)', 52, cor=(255, 255, 255), contorno=ROXO, borda=6)
    pr.alpha_composite(a, (40, 150))
    pr.alpha_composite(b, (a.width + 80, 150))
    pr.convert('RGB').save(os.path.join(SAIDA, 'prototipo-mundo.png'))
    # visão geral: o mundo antes e depois
    ma = Image.open(os.path.join(REND, 'meshy-antes.png')).convert('RGBA')
    md = Image.open(os.path.join(REND, 'meshy-depois.png')).convert('RGBA')
    s = 0.5
    ma = ma.resize((int(ma.width * s), int(ma.height * s)), Image.LANCZOS)
    md = md.resize(ma.size, Image.LANCZOS)
    vg = Image.new('RGBA', (ma.width * 2 + 60, ma.height + 140), (232, 244, 255, 255))
    d = ImageDraw.Draw(vg)
    vg.alpha_composite(ma, (20, 110))
    vg.alpha_composite(md, (ma.width + 40, 110))
    texto_contorno(d, (20 + ma.width / 2, 60), 'Começo: clínica largada', 40, contorno=ROXO, borda=5)
    texto_contorno(d, (ma.width + 40 + ma.width / 2, 60), 'Fim: tudo reformado', 40, contorno=ROXO, borda=5)
    vg.convert('RGB').save(os.path.join(SAIDA, 'mundo-antes-depois.png'))
    print('ok', SAIDA)


if __name__ == '__main__':
    main()
