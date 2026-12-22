"""Os lugares dos minigames na cidade: um prédio, casa ou praça para cada um, todos modelados por código.

Cada função monta um lugar em volta do ponto (0, 0), com a frente para -Y (a calçada) e o lado esquerdo (-X) também à vista.
Pegada de até 10,4 x 8,4 unidades do mundo. Quem renderiza é cidade_pecas.py.
"""
import math
import os
import random

import bpy

import cidade
import mundo_meshy as mm
import pecas_rede
from lib import caixa, cilindro, cone, esfera, mat, toro, tubo_curva

R = math.radians
CIANO, ROXO, LILAS, AMARELO, VERM, ROSA, VERDE, LARANJA, AZUL, BRANCO = '#42C9E0', '#8859B1', '#d9c2f0', '#ffc83c', '#e8443c', '#ff7aa8', '#5fbf4a', '#ff9a3c', '#3f7fd8', '#fffaf2'


# ---------------------------------------------------------------- peças comuns

def m(cor, rug=0.55, brilho=0.2, **k):
    return mat(f'c{cor}{rug}{sorted(k.items())}', cor, rug=rug, brilho=brilho, **k)


VIDRO = lambda: mat('Vidro', '#8fd3f0', rug=0.12, brilho=0.8, emissao=0.12)  # noqa: E731


def lote(w=10.2, d=8.2, cor='#e9dcc8', borda='#cbb9a4'):
    caixa('LoteB', (0, 0, 0.07), (w, d, 0.16), m(borda, 0.85, 0), bevel=0.12)
    caixa('Lote', (0, 0, 0.12), (w - 0.3, d - 0.3, 0.14), m(cor, 0.85, 0), bevel=0.06)


def gramado(w=10.2, d=8.2):
    caixa('LoteB', (0, 0, 0.07), (w, d, 0.16), m('#d8cdb8', 0.85, 0), bevel=0.12)
    caixa('Grama', (0, 0, 0.12), (w - 0.4, d - 0.4, 0.14), cidade._ruido(mat('GramaMarco', '#5cc24f', rug=0.9, brilho=0), '#86da62', 0.8, 0.6), bevel=0.06)


def corpo(x, y, w, d, h, cor, faixa=None, z=0.18):
    caixa('Corpo', (x, y, z + h / 2), (w, d, h), m(cor), bevel=0.1)
    caixa('Rodape', (x, y, z + 0.2), (w + 0.12, d + 0.12, 0.4), m(faixa or '#b9aecb', 0.7), bevel=0.05)


def platibanda(x, y, w, d, z, cor, chao='#cfc8d8', alt=0.5):
    """Telhado plano com mureta em volta."""
    caixa('Laje', (x, y, z + 0.08), (w - 0.2, d - 0.2, 0.16), m(chao, 0.9, 0), bevel=0.02)
    for s in (-1, 1):
        caixa('MurX', (x, y + s * (d / 2 - 0.08), z + alt / 2 - 0.05), (w + 0.3, 0.36, alt), m(cor), bevel=0.08)
        caixa('MurY', (x + s * (w / 2 - 0.03), y, z + alt / 2 - 0.07), (0.33, d + 0.08, alt), m(cor), bevel=0.08)


def duas_aguas(x, y, w, d, z, alto, cor, frente=None, beira=0.45):
    """Telhado de duas águas com a cumeeira de lado a lado (x) e o oitão visível à esquerda; `frente` pinta o oitão."""
    hw, hd = w / 2 + beira, d / 2 + beira
    ang = math.atan2(alto, hd)
    comp = math.hypot(alto, hd)
    for s in (-1, 1):
        caixa('Agua', (x, y + s * hd / 2, z + alto / 2 + 0.06), (hw * 2, comp + 0.12, 0.22), m(cor, 0.7), rot=(R(0) - s * ang, 0, 0), bevel=0.06)
        for k in range(1, 5):  # fileiras de telhas
            t = k / 5
            caixa('Fileira', (x, y + s * hd * (1 - t), z + alto * t + 0.17), (hw * 2 + 0.04, 0.09, 0.09), m(_escuro(cor), 0.8), rot=(-s * ang, 0, 0), bevel=0.03)
    cilindro('Cumeeira', (x, y, z + alto + 0.14), 0.16, hw * 2 + 0.1, m(_escuro(cor), 0.7), rot=(0, R(90), 0), bevel=0.04)
    me = bpy.data.meshes.new('Oitao')
    a, b = x - w / 2, x + w / 2
    vs = [(a, y - d / 2, z), (a, y + d / 2, z), (a, y, z + alto * 0.94), (b, y - d / 2, z), (b, y + d / 2, z), (b, y, z + alto * 0.94)]
    me.from_pydata(vs, [], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (0, 3, 5, 2), (1, 2, 5, 4)])
    o = bpy.data.objects.new('Oitao', me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m(frente or BRANCO))


def _escuro(h, f=0.78):
    h = h.lstrip('#')
    return '#' + ''.join(f'{round(int(h[i:i + 2], 16) * f):02x}' for i in (0, 2, 4))


def porta(x, y, w=1.25, h=2.3, cor=ROXO, z=0.18, vidro=True, dupla=False):
    caixa('Batente', (x, y - 0.03, z + h / 2 + 0.05), (w + 0.3, 0.16, h + 0.22), m(BRANCO), bevel=0.05)
    for s in ((-1, 1) if dupla else (0,)):
        lw = w / 2 - 0.04 if dupla else w
        cx = x + s * w / 4
        caixa('Porta', (cx, y - 0.09, z + h / 2), (lw, 0.14, h), m(cor), bevel=0.05)
        if vidro:
            caixa('VidroPorta', (cx, y - 0.15, z + h * 0.62), (lw * 0.66, 0.08, h * 0.46), VIDRO(), bevel=0.05)
        esfera('Macaneta', (cx + (lw * 0.34 if s <= 0 else -lw * 0.34), y - 0.2, z + h * 0.32), 0.07, material=m(AMARELO, 0.3))
    caixa('Capacho', (x, y - 0.75, z + 0.03), (w + 0.4, 0.8, 0.06), m(_escuro(cor), 0.95, 0), bevel=0.02)


def janela(x, y, z, w=1.3, h=1.2, cor=BRANCO, lado=False):
    """Janela na frente (ou na parede da esquerda: aí x é a parede e y o meio dela)."""
    t = (lambda a, b, c: (b, a, c)) if lado else (lambda a, b, c: (a, b, c))
    p = (lambda e: (x - e, y, z)) if lado else (lambda e: (x, y - e, z))
    caixa('Moldura', p(0.03), t(w + 0.24, 0.16, h + 0.24), m(cor), bevel=0.05)
    caixa('Vidro', p(0.08), t(w, 0.14, h), VIDRO(), bevel=0.04)
    caixa('TravV', p(0.13), t(0.08, 0.1, h), m(cor), bevel=0.02)
    caixa('TravH', p(0.13), t(w, 0.1, 0.08), m(cor), bevel=0.02)


def vitrine(x, y, z, w, h, cor=ROXO):
    caixa('MoldV', (x, y - 0.03, z), (w + 0.26, 0.18, h + 0.26), m(cor), bevel=0.06)
    caixa('VidroV', (x, y - 0.1, z), (w, 0.14, h), VIDRO(), bevel=0.04)


def toldo(x, y, z, w, cores=(ROXO, BRANCO), sai=1.0, n=None):
    n = n or max(5, round(w / 0.42) | 1)
    p = w / n
    for k in range(n):
        cx = x - w / 2 + p * (k + 0.5)
        c = m(cores[k % 2], 0.7)
        caixa('Pano', (cx, y - sai / 2, z), (p, sai * 1.12, 0.09), c, rot=(R(26), 0, 0), bevel=0.02)
        cilindro('Barra', (cx, y - sai, z - sai * 0.26), p / 2, 0.09, c, rot=(R(90), 0, 0), bevel=0.02, verts=20)


def texto(t, x, y, z, tam, cor=BRANCO, prof=0.05, lado=False):
    c = bpy.data.curves.new('Texto', 'FONT')
    c.body, c.size, c.extrude, c.align_x, c.align_y = t, tam, prof, 'CENTER', 'CENTER'
    c.font = bpy.data.fonts.load(pecas_rede.FONTE, check_existing=True)
    o = bpy.data.objects.new('Texto', c)
    o.location = (x, y, z)
    o.rotation_euler = (R(90), 0, R(-90) if lado else 0)
    c.materials.append(m(cor, 0.4))
    bpy.context.collection.objects.link(o)
    return o


def placa(t, x, y, z, w, h=0.95, cor=ROXO, letra=BRANCO, tam=None):
    caixa('PlacaB', (x, y, z), (w + 0.18, 0.2, h + 0.18), m(BRANCO), bevel=0.09)
    caixa('Placa', (x, y - 0.06, z), (w, 0.2, h), m(cor), bevel=0.07)
    texto(t, x, y - 0.19, z - 0.02, tam or min(h * 0.72, w / (0.74 * max(1, len(t)))), letra)


def vaso(x, y, cor=ROXO, flor=ROSA):
    cone('Vaso', (x, y, 0.42), 0.26, 0.36, 0.5, m(cor), bevel=0.04)
    esfera('Folha', (x, y, 0.88), 0.42, (1, 1, 0.85), m('#4fb84a', 0.75))
    for k in range(6):
        a = k * 1.05
        esfera('Flor', (x + math.cos(a) * 0.3, y + math.sin(a) * 0.3, 1.02 + 0.12 * (k % 2)), 0.1, material=m(flor))


def arbusto(x, y, r=0.6):
    for dx, dy, k in ((0, 0, 1), (0.55, 0.1, 0.75), (-0.5, -0.05, 0.8)):
        esfera('Arb', (x + dx * r, y + dy, 0.18 + r * 0.62 * k), r * k, (1, 1, 0.9), m(('#4fb84a', '#5fc653')[k < 1], 0.8, 0.05))


def arvore(x, y, h=5.0, alta=False, g=0):
    mm.importar('arvore-alta' if alta else 'arvore-redonda', x, y, h, eixo='altura', giro=g, z=0.12)


def banco(x, y, giro=0, w=2.2):
    mm.importar('banco-praca', x, y, w, giro=giro, z=0.14)


def poste(x, y, h=1.0, r=0.06, cor='#ffffff', z=0.14):
    cilindro('Poste', (x, y, z + h / 2), r, h, m(cor, 0.4), bevel=0.01)


# ---------------------------------------------------------------- símbolos

def osso(x, y, z, e, cor=BRANCO, giro=0.0, **k):
    c = m(cor, 0.45, **k)
    co, si = math.cos(R(giro)), math.sin(R(giro))
    p = lambda a, b: (x + (a * co - b * si) * e, y, z + (a * si + b * co) * e)  # noqa: E731
    cilindro('Osso', p(0, 0), 0.17 * e, 1.3 * e, c, rot=(0, R(90 - giro), 0), bevel=0.02)
    for a in (-1, 1):
        for b in (-1, 1):
            esfera('OssoP', p(a * 0.7, b * 0.17), 0.24 * e, (1, 0.85, 1), c)


def raio(x, y, z, e, cor=AMARELO):
    me = bpy.data.meshes.new('Raio')
    f = [(0.15, 1), (-0.55, -0.12), (-0.08, -0.12), (-0.25, -1), (0.55, 0.25), (0.06, 0.25), (0.42, 1)]
    n = len(f)
    me.from_pydata([(px * e, s * 0.16 * e, pz * e) for s in (-1, 1) for px, pz in f], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])
    me.update()
    o = bpy.data.objects.new('Raio', me)
    bpy.context.collection.objects.link(o)
    o.location = (x, y, z)
    me.materials.append(m(cor, 0.3, 0.6, emissao=0.25))
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = 0.05 * e, 3


def coracao(x, y, z, e, cor=VERM):
    c = m(cor, 0.3, 0.6)
    for s in (-1, 1):
        esfera('Cor', (x + s * 0.32 * e, y, z + 0.2 * e), 0.42 * e, (1, 0.55, 1), c)
    cone('CorP', (x, y, z - 0.32 * e), 0.04 * e, 0.66 * e, 0.95 * e, c, bevel=0.03).scale.y = 0.45


def pata(x, y, z, e, cor=BRANCO):
    c = m(cor, 0.4)
    esfera('Pata', (x, y, z - 0.12 * e), 0.42 * e, (1.1, 0.3, 0.85), c)
    for dx, dz in ((-0.55, 0.2), (-0.2, 0.52), (0.2, 0.52), (0.55, 0.2)):
        esfera('Dedo', (x + dx * e, y, z + dz * e), 0.19 * e, (1, 0.4, 1.15), c)


def onda(x, y, z, w, amp, cor, r=0.08, n=2.5):
    tubo_curva('Onda', [(x - w / 2 + w * t / 40, y, z + amp * math.sin(2 * math.pi * n * t / 40)) for t in range(41)], r, m(cor, 0.3, emissao=0.6))


# ---------------------------------------------------------------- os vinte lugares

def raiox():
    lote(cor='#dfe6f5')
    corpo(0, 0.7, 8.2, 5.4, 4.0, '#e9eefc', AZUL)
    platibanda(0, 0.7, 8.2, 5.4, 4.2, AZUL)
    porta(-2.4, -2.0, cor=AZUL, w=1.5, dupla=True)
    vitrine(1.6, -2.0, 1.75, 3.6, 1.7, AZUL)
    for y in (-0.6, 2.0):
        janela(-4.1, y, 2.2, lado=True)
    toldo(-2.4, -2.05, 3.2, 2.5, (AZUL, BRANCO), 0.9)
    # a chapa de raio-X gigante no telhado, acesa
    caixa('Chapa', (0.4, -0.9, 6.2), (5.4, 0.3, 3.0), m('#1b2c52', 0.3), bevel=0.14)
    caixa('ChapaLuz', (0.4, -1.03, 6.2), (4.9, 0.2, 2.5), m('#25508f', 0.25, emissao=0.35), bevel=0.08)
    osso(0.4, -1.2, 6.2, 1.55, '#eaf6ff', 24, emissao=0.7)
    for s in (-1, 1):
        cilindro('Haste', (0.4 + s * 1.9, -0.7, 4.7), 0.12, 1.2, m('#8d96ad', 0.4))
    placa('RAIO-X', 1.6, -2.15, 3.35, 3.4, 0.9, AZUL)
    vaso(-4.4, -2.9, AZUL); vaso(4.4, -2.9, AZUL)


def trilha():
    lote(cor='#efe6d2')
    corpo(0, 0.8, 8.0, 5.2, 3.6, '#ffe9b0', '#e0a63a')
    duas_aguas(0, 0.8, 8.0, 5.2, 3.78, 2.0, LARANJA, '#fff2cc')
    porta(-2.6, -1.8, cor='#d9772a')
    for x in (0.1, 2.4):
        janela(x, -1.8, 1.9, 1.5, 1.3)
    janela(-4.0, 0.8, 2.1, lado=True)
    placa('ENERGIA', 0.7, -1.95, 3.3, 4.6, 0.95, '#d9772a')
    raio(0.2, -1.4, 6.6, 1.5)
    # torre de alta tensão de brinquedo e fios
    for s in (-1, 1):
        poste(3.9, -2.6 + (s + 1) * 2.6, 4.6 + s * 0.2, 0.11, '#7d86a0')
        caixa('Trav', (3.9, -2.6 + (s + 1) * 2.6, 4.5 + s * 0.2), (1.7, 0.14, 0.14), m('#7d86a0', 0.4), bevel=0.03)
        for k in (-1, 0, 1):
            cilindro('Isol', (3.9 + k * 0.7, -2.6 + (s + 1) * 2.6, 4.75 + s * 0.2), 0.12, 0.34, m(CIANO, 0.2), bevel=0.05)
    for k in (-1, 0, 1):
        tubo_curva('Fio', [(3.9 + k * 0.7, -2.6, 4.75), (3.9 + k * 0.7, 0, 4.3), (3.9 + k * 0.7, 2.6, 5.1)], 0.035, m('#3a3f52'))
    caixa('Caixa', (-4.3, -2.8, 0.75), (0.9, 0.7, 1.2), m('#7dbb6a'), bevel=0.06)
    raio(-4.3, -3.2, 0.85, 0.36)


def fisio():
    lote(cor='#e8ddf7')
    corpo(0, 0.8, 8.6, 5.2, 3.4, LILAS, ROXO)
    platibanda(0, 0.8, 8.6, 5.2, 3.58, ROXO)
    vitrine(-1.9, -1.8, 1.75, 3.6, 2.0, ROXO)
    vitrine(2.9, -1.8, 1.75, 2.0, 2.0, ROXO)
    porta(1.0, -1.8, cor=ROXO, dupla=True, w=1.4)
    janela(-4.3, 0.8, 2.0, 2.6, 1.2, lado=True)
    placa('FISIO', -1.9, -1.95, 3.35, 3.2, 1.0, ROXO)
    # a bola listrada no telhado, com o pódio dela
    cilindro('Podio', (0.9, 0.7, 3.95), 1.5, 0.5, m(BRANCO), bevel=0.1)
    esfera('Bola', (0.9, 0.7, 5.75), 1.75, material=m(CIANO, 0.18, 0.9))
    for a in (-32, 0, 32):
        z = 1.75 * math.sin(R(a))
        toro('Risca', (0.9, 0.7, 5.75 + z), 1.75 * math.cos(R(a)) + 0.0, 0.07, m(BRANCO, 0.3))
    for x, c in ((-4.2, ROSA), (4.3, AMARELO)):
        esfera('BolaP', (x, -3.0, 0.72), 0.58, material=m(c, 0.2, 0.9))
    vaso(-3.0, -3.1, ROXO)


def acupuntura():
    gramado()
    # pavilhão oriental de dois telhados num jardim de pedras
    caixa('Piso', (0, 0.9, 0.42), (7.0, 5.0, 0.55), m('#d9b98c', 0.7), bevel=0.06)
    corpo(0, 1.1, 5.0, 3.4, 2.6, '#fff4dd', VERM, z=0.7)
    for x in (-3.0, -1.0, 1.0, 3.0):
        cilindro('Col', (x, -1.2, 1.95), 0.16, 2.6, m(VERM), bevel=0.02)
    for x in (-3.0, 3.0):
        cilindro('Col', (x, 3.0, 1.95), 0.16, 2.6, m(VERM), bevel=0.02)
    for z, w, d, h in ((3.2, 8.4, 6.4, 1.25), (5.0, 5.2, 4.0, 1.15)):  # telhados de quatro águas com as pontas viradas
        me = bpy.data.meshes.new('Pagode')
        g = 8
        vs, fs = [], []
        for k in range(g + 1):
            t = k / g
            f = 1 - t * 0.62
            zz = z + h * (t ** 1.7) + (0.0)
            for sx, sy in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0)):
                canto = 0.42 * (1 - t) ** 3 if sx and sy else 0
                vs.append((sx * w / 2 * f, 1.0 + sy * d / 2 * f, zz + canto))
        for k in range(g):
            for i in range(8):
                a, b = k * 8 + i, k * 8 + (i + 1) % 8
                fs.append((a, b, b + 8, a + 8))
        fs.append(tuple(range(g * 8, g * 8 + 8)))
        me.from_pydata(vs, [], fs)
        o = bpy.data.objects.new('Pagode', me)
        bpy.context.collection.objects.link(o)
        me.materials.append(m('#2f8f7d', 0.5))
        o.modifiers.new('s', 'SOLIDIFY').thickness = 0.16
        tubo_curva('Beira', [(-w / 2, 1 - d / 2, z + 0.42), (-w / 4, 1 - d / 2, z + 0.02), (0, 1 - d / 2, z - 0.02), (w / 4, 1 - d / 2, z + 0.02), (w / 2, 1 - d / 2, z + 0.42)], 0.09, m(AMARELO, 0.4))
    caixa('Meio', (0, 1.0, 4.75), (3.6, 2.6, 0.9), m('#fff4dd'), bevel=0.05)
    esfera('Topo', (0, 1.0, 6.45), 0.32, (1, 1, 1.4), m(AMARELO, 0.3, metal=0.4))
    porta(0, -0.62, 1.5, 2.1, VERM, z=0.7, dupla=True)
    for x in (-1.9, 1.9):
        esfera('Lanterna', (x, -1.6, 2.7), 0.36, (1, 1, 1.15), m('#ff5a48', 0.4, emissao=0.5))
    for k in range(3):
        caixa('Degrau', (0, -1.9 - k * 0.38, 0.5 - k * 0.14), (2.2, 0.42, 0.2), m('#c9bfae', 0.8), bevel=0.04)
    # pedras empilhadas e bambu
    for x, y, e in ((-4.0, -2.7, 1), (4.1, -2.4, 1.15)):
        for k, r in enumerate((0.55, 0.4, 0.27)):
            esfera('Pedra', (x, y, 0.32 + k * 0.42 * e), r * e, (1, 1, 0.55), m(('#a9a6b5', '#c3bfce', '#8f8c9e')[k], 0.8))
    for k in range(7):
        x = -4.2 + 0.26 * (k % 4)
        cilindro('Bambu', (x, 1.5 + 0.42 * k, 1.9), 0.09, 3.4 + 0.4 * (k % 3), m('#7fbf4a', 0.5), rot=(R(k * 1.4 - 4), R(3 - k), 0), bevel=0)
        esfera('FolhaB', (x, 1.5 + 0.42 * k, 3.7), 0.42, (1, 1, 0.7), m('#5fae3e', 0.8))


def vacina():
    lote(cor='#e2f3ea')
    corpo(-0.6, 0.8, 7.0, 5.2, 3.6, '#f4fff8', '#3fae7a')
    platibanda(-0.6, 0.8, 7.0, 5.2, 3.78, '#3fae7a')
    porta(-2.6, -1.8, cor='#3fae7a', w=1.5, dupla=True)
    vitrine(0.7, -1.8, 1.85, 3.0, 1.6, '#3fae7a')
    janela(-4.1, 0.8, 2.1, 2.2, 1.2, lado=True)
    placa('VACINA', 0.6, -1.95, 3.35, 3.8, 0.95, '#3fae7a')
    for a, b in ((1.7, 0.55), (0.55, 1.7)):
        caixa('Cruz', (-2.6, -1.95, 4.75), (a, 0.3 + a * 0.02, b), m(VERM), bevel=0.06)
    # a seringa gigante ao lado do prédio, apontada para o alto
    x, y = 3.9, -0.9
    cilindro('Emb', (x, y, 0.35), 0.75, 0.35, m('#3fae7a'), bevel=0.06)
    cilindro('Haste', (x, y, 1.0), 0.16, 1.2, m(BRANCO))
    cilindro('Aba', (x, y, 1.65), 0.95, 0.2, m(BRANCO), bevel=0.06)
    cilindro('Tubo', (x, y, 3.5), 0.72, 3.5, m('#dff6ff', 0.1, 0.9), bevel=0.08)
    cilindro('Liq', (x, y, 3.15), 0.735, 2.3, m('#ff8fb4', 0.2, 0.8), bevel=0.05)
    for k in range(5):
        caixa('Marca', (x - 0.1, y - 0.74, 2.3 + k * 0.5), (0.45, 0.06, 0.07), m('#4a3a5e'), bevel=0)
    cone('Bico', (x, y, 5.45), 0.5, 0.16, 0.5, m(CIANO), bevel=0.05)
    cilindro('Agulha', (x, y, 6.1), 0.07, 1.0, m('#c9d2e2', 0.2, metal=0.7), bevel=0)
    esfera('Gota', (x, y, 6.75), 0.17, (1, 1, 1.4), m('#ff8fb4', 0.1, 0.9))


def cadeirinha():
    lote(cor='#e3e0ea')
    corpo(0, 0.9, 8.6, 5.0, 3.7, '#f7b9a0', '#a8583c')
    platibanda(0, 0.9, 8.6, 5.0, 3.88, '#a8583c')
    # portão de oficina aberto com a cadeirinha de rodas em exposição
    caixa('Vao', (-1.5, -1.62, 1.6), (4.2, 0.2, 2.8), m('#4a3550', 0.9), bevel=0.02)
    for k in range(4):
        caixa('Porta', (-1.5, -1.7, 2.62 + k * 0.17), (4.2, 0.12, 0.15), m('#c9ccd6', 0.4), bevel=0.03)
    porta(2.8, -1.6, cor='#a8583c')
    placa('OFICINA', -1.5, -1.78, 3.62, 4.4, 0.9, '#a8583c')
    janela(-4.3, 0.9, 2.2, 2.2, 1.2, lado=True)
    # roda gigante no telhado
    x, z = 1.6, 6.0
    toro('Pneu', (x, -0.6, z), 1.55, 0.28, m('#3a3646', 0.7), rot=(R(90), 0, 0))
    toro('Aro', (x, -0.6, z), 1.25, 0.1, m(AMARELO, 0.3), rot=(R(90), 0, 0))
    for k in range(6):
        cilindro('Raio', (x, -0.6, z), 0.06, 2.5, m('#e6e8f0', 0.3), rot=(0, R(30 * k), 0), bevel=0)
    cilindro('Cubo', (x, -0.66, z), 0.32, 0.4, m(ROSA), rot=(R(90), 0, 0))
    # cadeirinha na frente
    x, y = -1.5, -2.9
    for s in (-1, 1):
        toro('RodaC', (x + s * 0.62, y, 0.72), 0.46, 0.09, m('#3a3646'), rot=(0, R(90), 0))
        cilindro('CuboC', (x + s * 0.62, y, 0.72), 0.12, 0.16, m(AMARELO), rot=(0, R(90), 0), bevel=0.02)
        tubo_curva('Arm', [(x + s * 0.5, y, 0.72), (x + s * 0.42, y, 1.25), (x + s * 0.42, y - 1.0, 1.25)], 0.06, m(ROSA, 0.3))
    tubo_curva('Arco', [(x - 0.42, y, 1.2), (x - 0.3, y, 1.5), (x + 0.3, y, 1.5), (x + 0.42, y, 1.2)], 0.07, m(ROSA, 0.3))
    caixa('Assento', (x, y - 0.2, 1.15), (0.75, 0.6, 0.1), m(CIANO), bevel=0.04)
    for k in range(3):
        toro('PneuP', (4.2, -2.9, 0.34 + k * 0.32), 0.42, 0.17, m('#3a3646', 0.8))


def esteira():
    lote(cor='#d7eef6')
    corpo(0, 1.5, 8.8, 4.2, 3.4, '#c9f1fa', '#2a9fc0')
    platibanda(0, 1.5, 8.8, 4.2, 3.58, '#2a9fc0')
    porta(-3.0, -0.6, cor='#2a9fc0')
    vitrine(1.2, -0.6, 1.9, 5.0, 1.7, '#2a9fc0')
    placa('HIDRO', 1.2, -0.75, 3.35, 3.8, 1.0, '#2a9fc0')
    janela(-4.4, 1.5, 2.1, 1.8, 1.2, lado=True)
    # tanque de vidro com esteira na frente
    caixa('Deque', (0.9, -2.5, 0.3), (6.6, 2.5, 0.3), m('#d9a36a', 0.7), bevel=0.05)
    caixa('Tanque', (0.9, -2.5, 1.0), (5.6, 1.7, 1.2), m('#4fd0ee', 0.08, 0.9), bevel=0.1)
    caixa('BordaT', (0.9, -2.5, 1.64), (5.9, 2.0, 0.14), m(BRANCO), bevel=0.05)
    caixa('AguaT', (0.9, -2.5, 1.7), (5.3, 1.45, 0.06), m('#8fe8fa', 0.05, 0.9), bevel=0.02)
    for k in range(7):
        cilindro('Rolo', (-1.3 + k * 0.74, -3.38, 0.72), 0.13, 0.1, m('#3a3646'), rot=(R(90), 0, 0), bevel=0.02)
    # gota d'água no telhado
    esfera('Gota', (-2.6, 0.6, 4.95), 1.05, material=m('#36bfe6', 0.1, 0.95))
    cone('GotaP', (-2.6, 0.6, 6.05), 0.86, 0.02, 1.6, m('#36bfe6', 0.1, 0.95), bevel=0)
    esfera('Brilho', (-2.95, -0.3, 5.15), 0.2, (1, 0.5, 1.4), m(BRANCO, 0.1))
    for k in range(3):
        onda(1.6, -0.3, 4.6 + k * 0.42, 3.6, 0.17, (CIANO, BRANCO, '#2a9fc0')[k], 0.11, 2.5)


def sala():
    lote(cor='#f3e3d3')
    corpo(0, 0.9, 8.4, 5.0, 3.5, '#ffd9c2', '#d96a5a')
    duas_aguas(0, 0.9, 8.4, 5.0, 3.68, 2.1, '#d96a5a', '#fff0e4')
    vitrine(-1.8, -1.6, 1.8, 3.8, 1.8, '#d96a5a')
    porta(1.6, -1.6, cor='#d96a5a')
    janela(3.3, -1.6, 2.0, 1.1, 1.2)
    janela(-4.2, 0.9, 2.1, 1.8, 1.2, lado=True)
    placa('ESPERA', -1.8, -1.75, 3.3, 3.8, 0.9, '#d96a5a')
    coracao(0.4, -1.2, 6.0, 1.35, ROSA)
    toldo(-1.8, -1.65, 2.92, 4.2, ('#d96a5a', BRANCO), 0.7)
    for x in (-3.4, -1.0):
        banco(x, -3.0)
    vaso(3.2, -2.8, '#d96a5a')


def bandagem():
    lote(cor='#dcefe4')
    corpo(0, 0.8, 7.8, 5.2, 4.6, '#fdf6e6', '#e06a94')
    platibanda(0, 0.8, 7.8, 5.2, 4.78, '#e06a94')
    porta(0, -1.8, cor='#e06a94', dupla=True, w=1.6)
    for x in (-2.5, 2.5):
        vitrine(x, -1.8, 1.7, 1.9, 1.7, '#e06a94')
        janela(x, -1.8, 3.85, 1.4, 0.8)
    janela(-3.9, 0.8, 2.1, 1.8, 1.2, lado=True)
    toldo(0, -1.85, 3.05, 7.6, ('#e06a94', BRANCO), 0.95)
    placa('FAIXAS', 0, -1.95, 4.0, 2.9, 0.75, '#e06a94')
    # curativo cruzado gigante no alto
    for a, y in ((38, -1.0), (-38, -1.22)):
        caixa('Cur', (0, y, 6.5), (4.6, 0.26, 1.25), m('#f0b483', 0.7), rot=(0, R(a), 0), bevel=0.12)
        for s in (-1, 1):
            cilindro('PontaC', (s * 2.3 * math.cos(R(a)), y, 6.5 - s * 2.3 * math.sin(R(a))), 0.62, 0.23, m('#f0b483', 0.7), rot=(R(90), 0, 0), bevel=0.08)
    caixa('Gaze', (0, -1.36, 6.5), (1.15, 0.14, 1.15), m('#fff3df', 0.9), rot=(0, R(38), 0), bevel=0.05)
    # rolos de bandagem coloridos na calçada
    for x, c in ((-4.2, CIANO), (4.2, AMARELO)):
        cilindro('Rolo', (x, -2.9, 0.72), 0.58, 0.7, m(c, 0.8), rot=(R(90), 0, 0), bevel=0.05)
        cilindro('Furo', (x, -3.26, 0.72), 0.2, 0.04, m(BRANCO), rot=(R(90), 0, 0), bevel=0)


def banho():
    lote(cor='#d6eef7')
    corpo(0, 0.8, 8.4, 5.2, 3.6, '#ffd0e2', '#e0558c')
    platibanda(0, 0.8, 8.4, 5.2, 3.78, '#e0558c')
    porta(-0.1, -1.8, cor='#e0558c')
    for x in (-2.5, 2.4):
        vitrine(x, -1.8, 1.75, 2.8, 1.7, '#e0558c')
    toldo(0, -1.85, 3.1, 8.2, ('#e0558c', BRANCO), 1.0)
    placa('BANHO E TOSA', 0, -1.95, 4.15, 6.2, 0.85, '#e0558c')
    janela(-4.2, 0.8, 2.1, 1.8, 1.2, lado=True)
    # banheira com espuma no telhado
    esfera('Banheira', (0, 0.3, 5.4), 1.7, (1.25, 0.8, 0.62), m(BRANCO, 0.15, 0.9))
    toro('BordaB', (0, 0.3, 5.75), 1.62, 0.14, m('#f3e7fe', 0.2), escala=(1.25, 0.82, 1))
    rnd = random.Random(3)
    for k in range(20):
        a = rnd.uniform(0, 6.28)
        r = rnd.uniform(0, 1.35)
        esfera('Espuma', (1.15 * r * math.cos(a), 0.3 + 0.7 * r * math.sin(a), 5.95 + rnd.uniform(0, 0.55) * (1 - r / 2)), rnd.uniform(0.3, 0.52), material=m('#ffffff', 0.5))
    for x, y, z, r in ((2.6, -0.4, 6.5, 0.42), (3.3, 0.2, 7.2, 0.3), (-2.7, -0.2, 6.9, 0.36), (2.2, 0.4, 7.6, 0.22)):
        esfera('Bolha', (x, y, z), r, material=m('#bfeefc', 0.05, 1.0))
    esfera('Pato', (0.2, -0.5, 6.95), 0.36, (1.2, 1, 0.9), m(AMARELO, 0.3))
    esfera('PatoC', (-0.12, -0.62, 7.32), 0.25, material=m(AMARELO, 0.3))
    cone('PatoB', (-0.38, -0.7, 7.28), 0.1, 0.03, 0.2, m(LARANJA), rot=(0, R(-90), 0), bevel=0)
    vaso(-4.4, -2.9, '#e0558c', AMARELO); vaso(4.4, -2.9, '#e0558c', AMARELO)


def racao():
    lote(cor='#efe0c4')
    corpo(0, 0.9, 8.6, 5.0, 3.6, '#e9b872', '#8a5a34')
    duas_aguas(0, 0.9, 8.6, 5.0, 3.78, 2.2, '#5f9e4a', '#f3d49c')
    caixa('Vao', (-1.9, -1.62, 1.55), (3.0, 0.2, 2.7), m('#5a3d2a', 0.9), bevel=0.02)
    for s in (-1, 1):
        caixa('PortaC', (-1.9 + s * 2.0, -1.75, 1.55), (1.2, 0.14, 2.7), m('#a8703c', 0.8), bevel=0.04)
        caixa('TravC', (-1.9 + s * 2.0, -1.84, 1.55), (0.14, 0.08, 2.9), m(BRANCO), rot=(0, R(24), 0), bevel=0.01)
    janela(2.7, -1.6, 1.9, 1.7, 1.4)
    janela(-4.3, 0.9, 2.2, 1.6, 1.2, lado=True)
    placa('RAÇÃO', 0.0, -1.8, 3.4, 4.6, 0.95, '#8a5a34')
    # tigela transbordando no telhado
    cone('Tigela', (0.2, -0.6, 6.2), 1.65, 1.2, 1.1, m(VERM, 0.3, 0.6), bevel=0.1)
    pata(0.2, -2.12, 6.15, 0.5)
    rnd = random.Random(5)
    for k in range(34):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(0, 1.05)
        esfera('Grao', (0.2 + r * math.cos(a), -0.6 + r * math.sin(a), 6.72 + 0.75 * (1 - r / 1.05)), 0.21, material=m(('#a8703a', '#c4874a', '#8f5a2c')[k % 3], 0.8))
    # sacos empilhados
    for x, y, z, c in ((2.2, -2.9, 0.5, '#f3e2bd'), (3.4, -2.9, 0.5, '#e8c98f'), (2.8, -2.85, 1.12, '#f7ead0'), (4.4, -2.7, 0.5, '#f3e2bd')):
        caixa('Saco', (x, y, z + 0.12), (1.1, 0.8, 0.6), m(c, 0.9), bevel=0.22)
        osso(x, y - 0.42, z + 0.14, 0.34, '#8a5a34')


def corrida():
    gramado(10.4, 8.4)
    # pista oval com raias e o arco da largada
    for k, (a, b, c, z) in enumerate(((4.75, 3.55, '#d9664a', 0.2), (3.0, 1.85, '#6fce5c', 0.215))):
        cilindro('Pista', (0, 0.1, z), 1, 0.05, m(c, 0.95, 0), bevel=0, verts=96, escala=(a, b, 1))
    for f in (0.99, 0.875, 0.755, 0.64):
        toro('Raia', (0, 0.1, 0.235), 1, 0.012, m(BRANCO), escala=(4.7 * f, 3.5 * f, 1))
    x = -1.4
    for s in (-1, 1):
        caixa('Pilar', (x, -2.72 + s * 1.05, 1.75), (0.5, 0.42, 3.2), m(ROXO), bevel=0.08)
    caixa('Trave', (x, -2.72, 3.6), (0.6, 2.9, 1.0), m(ROXO), bevel=0.1)
    texto('LARGADA', x - 0.34, -2.72, 3.6, 0.5, BRANCO, lado=True)
    for i in range(6):
        for j in range(2):
            caixa('Quad', (x - 0.22 + j * 0.4, -3.62 + i * 0.36, 0.26), (0.4, 0.36, 0.02), m(('#ffffff', '#3a3646')[(i + j) % 2]), bevel=0)
    # pódio no miolo e bandeiras
    for dx, h, c, t in ((0, 1.15, AMARELO, '1'), (-0.95, 0.8, '#cfd6e4', '2'), (0.95, 0.6, '#e0975a', '3')):
        caixa('Podio', (0.9 + dx, 0.5, 0.2 + h / 2), (0.92, 0.9, h), m(c), bevel=0.05)
        texto(t, 0.9 + dx, 0.03, 0.22 + h * 0.5, 0.42, '#4a3a5e')
    cone('Taca', (0.9, 0.5, 1.8), 0.14, 0.36, 0.6, m(AMARELO, 0.2, 0.8, metal=0.5), bevel=0.03)
    cilindro('PeTaca', (0.9, 0.5, 1.45), 0.2, 0.16, m(AMARELO, 0.2, 0.8, metal=0.5))
    for k, (px, py) in enumerate(((-4.6, 3.4), (-1.6, 3.8), (1.6, 3.8), (4.6, 3.4), (4.8, -3.4))):
        poste(px, py, 2.9, 0.06)
        caixa('Bandeira', (px + 0.48, py, 2.75), (0.9, 0.05, 0.55), m((CIANO, ROSA, AMARELO, VERDE, ROXO)[k]), rot=(0, R(6), 0), bevel=0.02)


def gel():
    lote(cor='#e9e4f3')
    # metade gelo, metade fogo
    for s, cor, rod in ((-1, '#bfe8fb', '#3b9fe0'), (1, '#ffc7a6', '#e8553c')):
        corpo(s * 2.05, 0.9, 4.1, 5.0, 3.7, cor, rod)
        caixa('Corn', (s * 2.05, 0.9, 3.98), (4.3, 5.3, 0.36), m(rod), bevel=0.08)
        vitrine(s * 2.75, -1.6, 1.8, 1.7, 1.7, rod)
    porta(0, -1.6, 1.6, 2.4, ROXO, dupla=True)
    placa('QUENTE E FRIO', 0, -1.78, 3.45, 6.6, 0.85, ROXO)
    janela(-4.1, 0.9, 2.1, 1.8, 1.2, lado=True)
    # cubo de gelo e chama no telhado
    caixa('Gelo', (-2.0, 0.1, 5.15), (1.9, 1.9, 1.9), m('#a9e4fb', 0.06, 1.0), rot=(0, 0, R(18)), bevel=0.22)
    caixa('GeloL', (-2.4, -0.9, 5.5), (0.5, 0.06, 0.5), m(BRANCO, 0.1), rot=(0, 0, R(18)), bevel=0.03)
    for r, h, z, c, y in ((1.15, 2.7, 5.5, '#ff6a2c', 0.1), (0.8, 1.9, 5.15, '#ffa62e', -0.45), (0.5, 1.2, 4.85, '#ffe06a', -0.85)):
        esfera('ChamaB', (2.0, y, 4.15 + r * 0.8), r, material=m(c, 0.35, emissao=0.35))
        cone('Chama', (2.0, y, z + 0.3), r * 0.93, 0.02, h, m(c, 0.35, emissao=0.35), bevel=0)
    for x, c in ((-4.2, '#3b9fe0'), (4.2, '#e8553c')):
        cilindro('Pote', (x, -2.9, 0.7), 0.5, 1.0, m('#eafaff', 0.1, 0.9), bevel=0.08)
        cilindro('PoteG', (x, -2.9, 0.6), 0.515, 0.6, m(c, 0.2, 0.7), bevel=0.04)
        cilindro('PoteT', (x, -2.9, 1.27), 0.46, 0.18, m(BRANCO), bevel=0.05)


def ache():
    gramado(10.4, 8.4)
    # parque cheio de esconderijos, com a lupa na entrada
    for k in range(9):
        caixa('Laje', (0.2 + 0.5 * math.sin(k * 0.7), -3.5 + k * 0.72, 0.21), (1.1, 0.56, 0.06), m('#efe0c4', 0.9), rot=(0, 0, R(10 * math.sin(k))), bevel=0.04)
    arvore(-3.6, 2.4, 5.4, False, 20); arvore(3.7, 2.6, 5.8, False, 100); arvore(0.6, 3.2, 6.2, True, 40); arvore(-3.9, -0.8, 4.2, False, 200)
    for x, y, r in ((3.9, -0.4, 0.8), (-1.8, 0.9, 0.7), (2.0, 0.6, 0.75), (-2.3, -2.9, 0.6)):
        arbusto(x, y, r)
    # orelhinhas e rabinho espiando atrás dos arbustos
    for x, y, c in ((2.0, 0.95, '#c98a4a'), (3.9, -0.05, '#f3f0ea'), (-1.8, 1.25, '#6b6478')):
        esfera('Cab', (x, y, 1.2), 0.42, material=m(c, 0.8))
        for s in (-1, 1):
            cone('Orelha', (x + s * 0.25, y, 1.66), 0.16, 0.03, 0.42, m(c, 0.8), rot=(0, R(s * 14), 0), bevel=0.02)
            esfera('Olho', (x + s * 0.16, y - 0.38, 1.28), 0.07, material=m('#2b2233', 0.2))
    # tronco oco
    cilindro('Tronco', (-0.6, -1.5, 0.62), 0.5, 1.9, m('#8a5a34', 0.9), rot=(0, R(90), R(18)), bevel=0.04)
    cilindro('Oco', (-1.52, -1.8, 0.62), 0.36, 0.06, m('#3a2618', 1), rot=(0, R(90), R(18)), bevel=0)
    x, y = 3.1, -2.9
    toro('Lupa', (x, y, 3.0), 1.1, 0.2, m(ROXO, 0.3), rot=(R(90), 0, 0))
    cilindro('Lente', (x, y, 3.0), 1.05, 0.08, m('#c9f1fa', 0.05, 1.0), rot=(R(90), 0, 0), bevel=0)
    cilindro('Cabo', (x, y, 1.05), 0.2, 1.8, m(AMARELO), bevel=0.06)
    pata(x, y - 0.1, 3.0, 0.8, ROXO)


def cavaletes():
    gramado(10.4, 8.4)
    cidade.placa('Areia', cidade.arredondado(-4.7, 4.7, -3.6, 1.6, 0.8), 0.18, 0.22, m('#ecd49a', 1, 0))
    for k, x in enumerate((-3.6, -1.2, 1.2, 3.6)):  # barras listradas atravessadas na pista
        for s in (-1, 1):
            caixa('PeC', (x, -1.0 + s * 1.7, 0.62), (0.36, 0.3, 0.85), m((ROXO, CIANO)[k % 2]), bevel=0.06)
        for j in range(8):
            cilindro('Barra', (x, -2.49 + j * 0.425, 0.82), 0.1, 0.43, m((BRANCO, VERM)[(j + k) % 2], 0.4), rot=(R(90), 0, 0), bevel=0)
    # arquibancada coberta no fundo
    for k in range(3):
        caixa('Degrau', (0, 2.2 + k * 0.62, 0.42 + k * 0.42), (7.6, 0.66, 0.44 + k * 0.84), m(('#d9a36a', '#cf9558', '#c4884a')[k], 0.7), bevel=0.04)
    for x in (-3.9, 3.9):
        poste(x, 3.8, 4.6, 0.1, BRANCO)
        poste(x, 2.0, 4.0, 0.1, BRANCO)
    n = 13
    for k in range(n):
        caixa('Cob', (-4.2 + 8.4 * (k + 0.5) / n, 2.8, 4.45), (8.4 / n, 2.7, 0.1), m((ROXO, BRANCO)[k % 2], 0.7), rot=(R(14), 0, 0), bevel=0.02)
    placa('AGILIDADE', 0, 1.75, 3.6, 5.2, 0.85, ROXO)
    for x in (-4.6, 4.6):
        cone('Cone', (x, -3.6, 0.6), 0.26, 0.05, 0.8, m(LARANJA), bevel=0.02)


def ambulancia():
    lote(cor='#dcdfe8')
    corpo(0, 1.4, 9.0, 4.4, 3.8, '#fbfbff', VERM)
    platibanda(0, 1.4, 9.0, 4.4, 3.98, VERM)
    for x in (-2.2, 2.2):
        caixa('Vao', (x, -0.82, 1.7), (3.5, 0.2, 3.0), m('#3b3f55', 0.9), bevel=0.02)
    for k in range(9):
        caixa('Porta', (2.2, -0.92, 0.42 + k * 0.32), (3.4, 0.12, 0.3), m('#ffd9d4', 0.5), bevel=0.04)
    placa('RESGATE', 0, -0.98, 3.75, 5.0, 0.95, VERM)
    janela(-4.5, 1.4, 2.3, 1.8, 1.2, lado=True)
    # sirene no alto e a ambulância saindo da garagem
    cilindro('BaseS', (0, 0.6, 4.7), 0.95, 0.4, m('#c9ccd6', 0.3), bevel=0.06)
    esfera('Sirene', (0, 0.6, 5.0), 0.85, (1, 1, 1.15), m('#ff3b30', 0.12, 1.0, emissao=0.7))
    mm.importar('van-clinica', -2.2, -1.9, 4.3, giro=90, z=0.2)
    for a, b in ((1.5, 0.5), (0.5, 1.5)):
        caixa('Cruz', (3.4, -0.5, 5.3), (a, 0.3 + a * 0.02, b), m(VERM), bevel=0.06)
    caixa('Linha', (2.2, -2.6, 0.2), (3.0, 2.4, 0.02), m(AMARELO, 0.8), bevel=0)
    caixa('LinhaI', (2.2, -2.6, 0.205), (2.7, 2.1, 0.022), m('#dcdfe8', 0.8), bevel=0)


def onda_certa():
    lote(cor='#d9e6f2')
    corpo(-1.2, 0.9, 6.0, 5.0, 3.6, '#cfd8f7', '#4a58b8')
    platibanda(-1.2, 0.9, 6.0, 5.0, 3.78, '#4a58b8')
    caixa('Tela', (-0.6, -1.7, 2.2), (3.6, 0.24, 2.0), m('#1d2550', 0.2), bevel=0.12)
    onda(-0.6, -1.9, 2.2, 3.1, 0.55, '#7dffb0', 0.075, 2)
    onda(-0.6, -1.86, 2.2, 3.1, 0.3, '#ffe06a', 0.05, 3)
    porta(-3.2, -1.6, cor='#4a58b8')
    placa('ONDAS', -0.9, -1.78, 3.65, 3.6, 0.8, '#4a58b8')
    janela(-4.2, 0.9, 2.1, 1.8, 1.2, lado=True)
    # torre de rádio com anéis de onda
    x, y = 3.4, 0.4
    for k in range(4):
        a = R(45 + 90 * k)
        tubo_curva('Perna', [(x + 1.05 * math.cos(a), y + 1.05 * math.sin(a), 0.2), (x + 0.12 * math.cos(a), y + 0.12 * math.sin(a), 6.8)], 0.09, m(VERM))
    for k, z in enumerate((1.2, 2.4, 3.6, 4.7, 5.7)):
        r = 1.05 - 0.93 * (z - 0.2) / 6.6
        for j in range(4):
            a, b = R(45 + 90 * j), R(135 + 90 * j)
            tubo_curva('Trav', [(x + r * math.cos(a), y + r * math.sin(a), z), (x + r * math.cos(b), y + r * math.sin(b), z)], 0.06, m((BRANCO, VERM)[k % 2]))
    esfera('Bola', (x, y, 7.0), 0.3, material=m('#ff5a48', 0.2, emissao=0.8))
    for r in (0.75, 1.2, 1.65):
        toro('Anel', (x, y, 7.0), r, 0.05, m(CIANO, 0.3, emissao=0.6), rot=(R(68), 0, R(-35)))
    cilindro('Disco', (-2.6, 0.6, 4.6), 0.12, 1.2, m('#8d96ad'))
    toro('AntenaB', (-2.75, 0.0, 5.5), 0.95, 0.1, m('#4a58b8'), rot=(R(50), 0, R(20)))
    esfera('Antena', (-2.7, 0.12, 5.46), 0.95, (1, 1, 0.3), m('#dfe5fb', 0.3), rot=(R(50), 0, R(20)))
    cilindro('AntenaH', (-2.98, -0.4, 5.85), 0.05, 1.0, m('#8d96ad'), rot=(R(50), 0, R(20)), bevel=0)
    esfera('AntenaP', (-3.15, -0.75, 6.15), 0.16, material=m(VERM, 0.3))


def desfazno():
    lote(cor='#f3e1ea')
    corpo(0, 0.8, 7.8, 5.2, 3.5, '#f9e3b4', '#c4527a')
    duas_aguas(0, 0.8, 7.8, 5.2, 3.68, 2.1, '#7a5fc0', '#fff3d2')
    porta(-2.4, -1.8, cor='#c4527a')
    vitrine(1.1, -1.8, 1.75, 3.6, 1.8, '#c4527a')
    toldo(1.1, -1.85, 3.0, 4.0, ('#c4527a', BRANCO), 0.85)
    placa('ATELIÊ', -2.0, -1.95, 3.35, 2.9, 0.85, '#c4527a')
    janela(-3.9, 0.8, 2.1, 1.8, 1.2, lado=True)
    # o novelo com agulhas em cima da casa
    def novelo(x, y, z, r, cor):
        esfera('Novelo', (x, y, z), r * 0.97, material=m(cor, 0.9, 0))
        rnd = random.Random(int(r * 100) + ord(cor[3]))
        for k in range(16):
            toro('Fio', (x, y, z), r * rnd.uniform(0.9, 1.0), r * 0.055, m((cor, _escuro(cor, 0.86))[k % 2], 0.9, 0), rot=(rnd.uniform(0, 3.1), rnd.uniform(0, 3.1), 0))
    novelo(0.8, -0.2, 6.5, 1.45, ROSA)
    for s in (-1, 1):
        cilindro('Ag', (0.8 + s * 0.9, 0.0, 7.3), 0.08, 4.4, m('#e2b07a'), rot=(0, R(s * 38), 0), bevel=0)
        esfera('AgP', (0.8 + s * 2.25, 0.0, 9.03), 0.2, material=m(ROXO, 0.3))
    tubo_curva('Ponta', [(1.6, -1.2, 5.6), (2.4, -1.9, 4.6), (3.0, -2.6, 2.4), (3.4, -3.0, 0.4), (4.3, -3.3, 0.26)], 0.07, m(ROSA, 0.9))
    novelo(4.2, -2.6, 0.75, 0.56, CIANO)
    novelo(3.2, -3.1, 0.6, 0.42, AMARELO)
    novelo(0.4, -1.62, 1.4, 0.4, VERM)
    novelo(1.5, -1.62, 1.35, 0.36, VERDE)


def coral():
    gramado(10.4, 8.4)
    # concha acústica com palco
    caixa('Palco', (0, 1.0, 0.55), (8.4, 4.4, 0.8), m('#c98a4a', 0.6), bevel=0.06)
    caixa('PalcoF', (0, -1.22, 0.55), (8.5, 0.12, 0.7), m(ROXO), bevel=0.03)
    for k in range(6):
        r = 3.95 - k * 0.42
        y = 0.4 + k * 0.5
        o = toro('Concha', (0, y, 0.95), r, 0.36, m((ROXO, '#f3e7fe')[k % 2], 0.4), rot=(R(90), 0, 0), escala=(1.0, 1.12, 1))
        o.scale = (1.0, 1.12, 1.6)
    cilindro('Fundo', (0, 3.4, 0.95), 2.2, 0.2, m('#5a3a88'), rot=(R(90), 0, 0), bevel=0)
    # degraus do coral e microfones
    for k in range(2):
        caixa('Deg', (0, 1.8 + k * 0.7, 1.15 + k * 0.3), (4.4 - k * 0.7, 0.7, 0.4 + k * 0.6), m('#e2b07a', 0.7), bevel=0.04)
    for x in (-1.6, 1.6):
        poste(x, -0.2, 1.5, 0.04, '#3a3646', 0.95)
        esfera('Mic', (x, -0.2, 2.5), 0.15, material=m('#3a3646'))
    # notas musicais no alto
    for x, z, c in ((-3.2, 5.6, AMARELO), (2.9, 6.0, CIANO), (0.2, 6.6, ROSA)):
        esfera('Nota', (x, -0.2, z), 0.42, (1.2, 0.7, 0.9), m(c, 0.25, 0.7))
        cilindro('HasteN', (x + 0.42, -0.2, z + 0.75), 0.08, 1.6, m(c, 0.25, 0.7), bevel=0)
        caixa('Colch', (x + 0.72, -0.2, z + 1.4), (0.68, 0.14, 0.28), m(c, 0.25, 0.7), rot=(0, R(24), 0), bevel=0.04)
        cilindro('Fixa', (x, 0.0, z - 0.8), 0.04, 1.4, m('#cfc8d8'), bevel=0)
    for i in range(4):
        banco(-3.3 + i * 2.2, -3.0, 180, 1.9)


def laser():
    lote(cor='#d8d9ee')
    corpo(0, 0.9, 7.6, 5.0, 3.2, '#dfe3fb', '#3d3f86')
    platibanda(0, 0.9, 7.6, 5.0, 3.38, '#3d3f86')
    porta(-2.3, -1.6, cor='#3d3f86')
    vitrine(1.2, -1.6, 1.8, 3.2, 1.5, '#3d3f86')
    placa('LASER', 1.2, -1.75, 3.2, 3.4, 0.9, '#3d3f86')
    janela(-3.8, 0.9, 2.0, 1.8, 1.1, lado=True)
    # cúpula de observatório com o feixe de luz
    cilindro('Tambor', (0, 0.9, 4.0), 2.2, 0.9, m('#c9cdf2'), bevel=0.06)
    esfera('Cupula', (0, 0.9, 4.4), 2.15, material=m('#8f94e0', 0.25, 0.8))
    for k in range(-1, 2):
        toro('Gomo', (0, 0.9, 4.4), 2.17, 0.05, m('#3d3f86'), rot=(R(90), 0, R(k * 55 + 90)))
    cilindro('Canhao', (-0.9, -0.75, 5.9), 0.42, 2.3, m(BRANCO, 0.3), rot=(R(52), 0, R(-28)), bevel=0.06)
    cilindro('Anel', (-1.3, -1.5, 6.5), 0.5, 0.26, m(ROSA, 0.3), rot=(R(52), 0, R(-28)), bevel=0.05)
    tubo_curva('Feixe', [(-1.36, -1.6, 6.58), (-1.9, -2.7, 7.4), (-2.44, -3.8, 8.2)], 0.14, m('#ff4a6a', 0.3, emissao=2.2))
    for s, x in ((-1, -4.1), (1, 4.1)):  # espelhos
        poste(x, -2.8, 1.3, 0.09, '#8d96ad')
        caixa('Esp', (x, -2.8, 1.85), (1.0, 0.14, 1.0), m(AMARELO, 0.3), rot=(0, 0, R(s * 22)), bevel=0.05)
        caixa('EspV', (x - 0.02 * s, -2.88, 1.85), (0.8, 0.1, 0.8), m('#d9f6ff', 0.03, 1.0), rot=(0, 0, R(s * 22)), bevel=0.03)


# ---------------------------------------------------------------- tecnologia (a turma do Ramiro)

def bugs():
    """O escritório do Ramiro, com um monitor gigante no telhado e uma joaninha passeando na tela."""
    lote(cor='#dfe3ee')
    corpo(0, 0.8, 8.4, 5.2, 3.7, '#f4f1fb', '#4a4278')
    platibanda(0, 0.8, 8.4, 5.2, 3.88, '#4a4278')
    porta(-2.6, -1.8, cor='#4a4278', w=1.4)
    vitrine(1.5, -1.8, 1.8, 4.0, 1.8, '#4a4278')
    for y in (-0.4, 2.0):
        janela(-4.2, y, 2.1, lado=True)
    placa('RAMIRO TECH', 1.2, -1.96, 3.4, 5.2, 0.95, '#4a4278')
    # o monitor
    cilindro('Pe', (0.4, 0.2, 4.4), 0.32, 1.0, m('#5a5f78', 0.4))
    caixa('Monitor', (0.4, 0.0, 6.5), (6.0, 0.5, 3.7), m('#2b2a3f', 0.3), bevel=0.18)
    caixa('Tela', (0.4, -0.22, 6.5), (5.4, 0.2, 3.1), m('#241f47', 0.2, emissao=0.2), bevel=0.08)
    for k, (w, dx, c) in enumerate(((2.6, 0, '#7ee0ff'), (3.4, 0.4, '#ffd66b'), (1.7, 0.4, '#9df5a8'), (2.9, 0, '#ffa3c7'))):
        caixa('Codigo', (-1.9 + dx + w / 2, -0.36, 7.55 - k * 0.68), (w, 0.08, 0.26), m(c, 0.3, emissao=0.7), bevel=0.03)
    x, z = 2.0, 5.75
    esfera('Bug', (x, -0.55, z), 0.72, (1, 0.62, 0.9), m(VERM, 0.2, 0.9))
    esfera('BugC', (x - 0.62, -0.58, z + 0.18), 0.38, material=m('#2b2338', 0.3))
    caixa('BugR', (x + 0.05, -1.0, z), (1.1, 0.1, 0.06), m('#2b2338'), bevel=0.02)
    for dx, dz in ((0.25, 0.32), (-0.15, 0.36), (0.3, -0.3), (-0.12, -0.34)):
        esfera('BugP', (x + dx, -0.93, z + dz), 0.13, (1, 0.5, 1), m('#2b2338'))
    # caneca de café na calçada
    cilindro('Caneca', (-4.2, -3.0, 0.75), 0.5, 1.05, m(AMARELO, 0.3, 0.6), bevel=0.06)
    cilindro('Cafe', (-4.2, -3.0, 1.27), 0.42, 0.06, m('#6b3f22', 0.3))
    toro('Alca', (-4.75, -3.0, 0.78), 0.28, 0.08, m(AMARELO, 0.3, 0.6), rot=(R(90), 0, 0))
    vaso(4.4, -2.9, '#4a4278', CIANO)


def codigo():
    """Quintal de treino do Toninho: blocos de comando empilhados, trilha de placas e a casinha dele."""
    gramado(10.4, 8.4)
    # trilha de placas até o osso
    for x, y in ((-3.4, -2.6), (-1.7, -2.6), (0, -2.6), (0, -0.9), (0, 0.8), (1.7, 0.8), (3.4, 0.8)):
        caixa('Placa', (x, y, 0.24), (1.45, 1.45, 0.16), m('#fff3d6', 0.7), bevel=0.06)
    osso(3.4, 0.6, 1.05, 0.95, '#fff6e4', 20)
    # blocos de comando: seta para a frente, virar e estrela
    for x, y, z, c, s in ((-3.3, 2.0, 1.3, AZUL, 'f'), (-1.0, 2.4, 1.3, VERDE, 'd'), (-2.2, 2.3, 3.45, ROXO, 'e')):
        caixa('Bloco', (x, y, z), (2.1, 2.0, 2.1), m(c, 0.35, 0.6), bevel=0.24)
        b = m(BRANCO, 0.3, emissao=0.2)
        if s == 'f':
            caixa('Seta', (x, y - 1.03, z - 0.25), (0.34, 0.12, 0.8), b, bevel=0.03)
            cone('Ponta', (x, y - 1.03, z + 0.42), 0.55, 0.01, 0.6, b, bevel=0, verts=4, rot=(0, 0, R(45))).scale.y = 0.2
        elif s == 'd':
            caixa('Seta', (x - 0.1, y - 1.03, z), (0.8, 0.12, 0.34), b, bevel=0.03)
            cone('Ponta', (x + 0.5, y - 1.03, z), 0.55, 0.01, 0.6, b, bevel=0, rot=(0, R(90), 0)).scale.y = 0.2
        else:
            pata(x, y - 1.05, z - 0.05, 1.05)
    # casinha azul do Toninho
    corpo(3.2, 2.7, 2.5, 2.0, 1.5, '#8fc4f5', AZUL)
    duas_aguas(3.2, 2.7, 2.5, 2.0, 1.68, 1.1, AZUL, '#bfe0ff', beira=0.3)
    cilindro('Entrada', (3.2, 1.68, 0.95), 0.52, 0.1, m('#2b3b5e'), rot=(R(90), 0, 0))
    placa('TONINHO', 2.6, -3.0, 1.15, 3.2, 0.8, AZUL)
    for s in (-1, 1):
        poste(2.6 + s * 1.3, -2.95, 0.9, 0.08, '#e9e4f3')
    for x, y in ((-4.7, -3.6), (4.6, -3.6), (4.8, -1.4)):
        arbusto(x, y, 0.5)


def blocos():
    """Prédio feito de blocos coloridos encaixados, com uma pasta em cima."""
    lote(cor='#e6e0f2')
    v = ('#f0384f', '#2f8bff', '#ffb41f', '#2fbf5b', '#9a5cf0', '#ff7ab8', '#22c3d6')
    l = 2.05
    andares = (((-3, 0), (-1, 1), (0, 1), (1, 2), (2, 2)), ((-3, 0), (-2, 0), (-1, 4), (0, 4), (1, 4), (2, 2)), ((-2, 3), (-1, 3), (0, 6), (1, 5)), ((-1, 3), (0, 6)))
    for z, fila in enumerate(andares):
        for x, c in fila:
            px, pz = (x + 0.5) * l * 0.82, 0.2 + (z + 0.5) * l * 0.82
            e = l * 0.82
            caixa('Bloco', (px, 0.9, pz), (e - 0.05, 4.4, e - 0.05), m(v[c], 0.25, 0.7), bevel=0.16)
            if not (z == 0 and x in (-2,)):
                caixa('Janela', (px, -1.33, pz), (e * 0.5, 0.1, e * 0.5), VIDRO(), bevel=0.05)
        for y in (-0.2, 2.0):
            if z < 2:
                janela(-3 * l * 0.82, y, 0.2 + (z + 0.5) * l * 0.82, 1.0, 0.8, lado=True)
    corpo(-1.5 * l * 0.82, 0.9, l * 0.82, 4.3, l * 0.8, '#4a4278')
    porta(-1.5 * l * 0.82, -1.28, 1.1, 1.45, AMARELO)
    placa('MEMÓRIA', 1.7, -1.6, 3.6, 4.0, 0.95, '#4a4278')
    # pasta de arquivo
    caixa('PastaT', (0.0, 1.0, 8.0), (2.5, 0.5, 1.9), m('#e09a1f', 0.4), bevel=0.12)
    caixa('PastaAba', (-0.7, 1.0, 9.05), (1.0, 0.5, 0.4), m('#e09a1f', 0.4), bevel=0.1)
    caixa('PastaF', (0.0, 0.68, 7.9), (2.5, 0.3, 1.65), m(AMARELO, 0.35, 0.5), bevel=0.12)
    vaso(4.4, -2.9, ROXO)


def rota():
    """Central da internet: a torre com ondas, os servidores na vitrine e os cabos coloridos."""
    lote(cor='#d9e8ee')
    corpo(-0.6, 0.9, 7.4, 5.0, 3.6, '#eafaff', CIANO)
    platibanda(-0.6, 0.9, 7.4, 5.0, 3.78, CIANO)
    porta(-3.0, -1.6, cor='#2a9fb6', w=1.4)
    vitrine(0.7, -1.6, 1.75, 3.6, 2.0, '#2a9fb6')
    for k, c in enumerate((VERM, '#2f8bff', AMARELO, VERDE)):
        x = -0.62 + k * 0.88
        caixa('Serv', (x, -1.76, 1.72), (0.7, 0.16, 1.7), m('#2b3350', 0.4), bevel=0.05)
        for j in range(4):
            caixa('Luz', (x, -1.86, 2.32 - j * 0.38), (0.5, 0.06, 0.16), m(c, 0.3, emissao=0.8), bevel=0.02)
    janela(-4.3, 0.9, 2.1, 2.2, 1.2, lado=True)
    placa('INTERNET', -0.4, -1.76, 3.35, 5.0, 0.95, '#2a9fb6')
    # torre
    for sx in (-1, 1):
        for sy in (-1, 1):
            tubo_curva('Perna', [(1.2 + sx * 1.0, 1.1 + sy * 1.0, 3.9), (1.2 + sx * 0.16, 1.1 + sy * 0.16, 9.0)], 0.1, m('#e8443c', 0.4))
    for k in range(4):
        r = 0.86 - k * 0.2
        z = 4.7 + k * 1.15
        for a, b in (((-r, -r), (r, -r)), ((r, -r), (r, r)), ((r, r), (-r, r)), ((-r, r), (-r, -r))):
            tubo_curva('Trava', [(1.2 + a[0], 1.1 + a[1], z), (1.2 + b[0], 1.1 + b[1], z)], 0.07, m(BRANCO, 0.4))
    esfera('Luz', (1.2, 1.1, 9.3), 0.42, material=m(AMARELO, 0.2, emissao=0.9))
    for r in (0.95, 1.5, 2.05):
        for s in (-1, 1):
            tubo_curva('Sinal', [(1.2 + s * r * math.cos(R(a)), 1.0, 9.3 + r * math.sin(R(a))) for a in range(-34, 35, 6)], 0.11, m(CIANO, 0.3, emissao=0.6))
    # cabos que saem para a cidade
    for k, c in enumerate((VERM, AZUL, AMARELO)):
        tubo_curva('Cabo', [(3.1, -0.6 + k * 0.7, 2.6), (3.8, -0.9 + k * 0.7, 1.4), (4.1, -1.6 + k * 0.6, 0.35), (4.3, -3.9, 0.3)], 0.1, m(c, 0.35))
    vaso(-4.5, -3.0, CIANO)


MARCOS = {
    'raiox': raiox, 'trilha': trilha, 'fisio': fisio, 'acupuntura': acupuntura, 'vacina': vacina, 'cadeirinha': cadeirinha, 'esteira': esteira,
    'sala': sala, 'bandagem': bandagem, 'banho': banho, 'racao': racao, 'corrida': corrida, 'gel': gel, 'ache': ache, 'cavaletes': cavaletes,
    'ambulancia': ambulancia, 'onda': onda_certa, 'desfazno': desfazno, 'coral': coral, 'laser': laser,
    'bugs': bugs, 'codigo': codigo, 'blocos': blocos, 'rota': rota,
}
