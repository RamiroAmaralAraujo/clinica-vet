"""Enfeites de Natal da praça da cidade (aparecem só na festa de Natal). A árvore e as bolinhas são de construcao_sprites.py."""
import math

from lib import caixa, cilindro, cone, esfera, mat, toro, tubo_curva
from marcos import AMARELO, BRANCO, CIANO, ROSA, ROXO, VERDE, VERM, m

R = math.radians


def presente(x, y, w, h, cor, fita, giro=0):
    caixa('Pres', (x, y, h / 2), (w, w, h), m(cor, 0.4), rot=(0, 0, R(giro)), bevel=0.05)
    caixa('Tampa', (x, y, h), (w + 0.1, w + 0.1, 0.2), m(cor, 0.4), rot=(0, 0, R(giro)), bevel=0.04)
    for a in (0, 90):
        caixa('Fita', (x, y, h / 2 + 0.02), (w + 0.13, 0.17, h + 0.22), m(fita, 0.35), rot=(0, 0, R(giro + a)), bevel=0.01)
    for s in (-1, 1):
        toro('Laco', (x + s * 0.17 * math.cos(R(giro)), y + s * 0.17 * math.sin(R(giro)), h + 0.27), 0.17, 0.055, m(fita, 0.35), rot=(R(90), R(s * 28), R(giro)))


def bengala(x, y, h=2.0, r=0.13, lado=1):
    """Bengala doce listrada, fincada no chão."""
    pts = [(x, y, h * k / 14) for k in range(15)] + [(x + lado * 0.42 * (1 - math.cos(R(a))), y, h + 0.42 * math.sin(R(a))) for a in range(15, 196, 15)]
    for k in range(len(pts) - 1):
        a, b = pts[k], pts[k + 1]
        tubo_curva('Beng', [a, tuple((p + q) / 2 for p, q in zip(a, b)), b], r, m((VERM, BRANCO)[k // 2 % 2], 0.25, 0.7))
    esfera('BengP', pts[-1], r, material=m((VERM, BRANCO)[(len(pts) - 2) // 2 % 2], 0.25, 0.7))


def bengalas():
    bengala(-0.5, 0, 1.9, lado=-1)
    bengala(0.5, 0, 1.9, lado=1)
    for s in (-1, 1):
        toro('LacoB', (s * 0.2, -0.16, 1.15), 0.2, 0.07, m(VERDE, 0.4), rot=(R(90), R(s * 20), 0))
    esfera('NoB', (0, -0.2, 1.15), 0.11, material=m(AMARELO, 0.3))


def presentes():
    presente(-0.75, 0.1, 1.0, 0.85, VERM, '#ffe9c4', 12)
    presente(0.45, 0.35, 1.15, 1.2, ROXO, AMARELO, -10)
    presente(0.35, -0.75, 0.75, 0.6, CIANO, BRANCO, 24)
    presente(-0.55, -0.85, 0.55, 0.5, AMARELO, VERM, -18)


def boneco():
    for z, r in ((0.62, 0.72), (1.6, 0.54), (2.35, 0.42)):
        esfera('Neve', (0, 0, z), r, material=m('#fbfdff', 0.7))
    toro('Cachecol', (0, 0, 2.0), 0.42, 0.12, m(VERM, 0.8))
    caixa('Ponta', (-0.22, -0.48, 1.68), (0.22, 0.1, 0.62), m(VERM, 0.8), rot=(R(8), 0, 0), bevel=0.03)
    cone('Nariz', (-0.06, -0.55, 2.36), 0.09, 0.01, 0.42, m('#ff8a2c'), rot=(R(90), 0, R(-10)), bevel=0)
    for s in (-1, 1):
        esfera('Olho', (s * 0.15 - 0.05, -0.39, 2.48), 0.055, material=m('#2b2233', 0.2))
        tubo_curva('Braco', [(s * 0.48, 0, 1.7), (s * 0.95, -0.1, 2.0), (s * 1.2, -0.1, 2.35)], 0.05, m('#7a4e2c'))
    for z in (1.4, 1.65):
        esfera('Botao', (-0.08, -0.53, z), 0.065, material=m('#2b2233', 0.3))
    # gorro
    toro('GorroB', (0, 0, 2.62), 0.33, 0.1, m(BRANCO, 0.9))
    cone('Gorro', (0.05, 0, 2.98), 0.34, 0.05, 0.75, m(VERM, 0.7), rot=(0, R(10), 0), bevel=0.03)
    esfera('Pompom', (0.13, 0, 3.38), 0.13, material=m(BRANCO, 0.9))
    esfera('NeveC', (0, 0, 0.05), 1.05, (1, 1, 0.14), m('#fbfdff', 0.8))


def treno():
    v, o = m(VERM, 0.3, 0.6), m(AMARELO, 0.3, metal=0.4)
    caixa('Fundo', (0, 0, 0.75), (2.5, 1.2, 0.2), v, bevel=0.06)
    for s in (-1, 1):
        caixa('Lado', (0.15, s * 0.58, 1.08), (2.2, 0.12, 0.7), v, bevel=0.08)
        tubo_curva('Patim', [(1.5, s * 0.5, 0.12), (0, s * 0.5, 0.1), (-1.3, s * 0.5, 0.12), (-1.9, s * 0.5, 0.5), (-1.7, s * 0.5, 0.95)], 0.07, o)
        for x in (-0.8, 0.8):
            cilindro('Pe', (x, s * 0.5, 0.4), 0.05, 0.6, o, bevel=0)
    caixa('Encosto', (1.2, 0, 1.35), (0.16, 1.2, 1.25), v, rot=(0, R(12), 0), bevel=0.08)
    presente(0.55, 0.0, 0.78, 0.7, VERDE, BRANCO, 10)
    for o2 in ():
        pass
    esfera('Saco', (-0.3, 0.05, 1.35), 0.62, (1, 0.85, 0.95), m('#b9793f', 0.9))
    toro('BocaS', (-0.3, 0.05, 1.9), 0.22, 0.08, m(AMARELO, 0.5))
    esfera('BolaS', (-0.5, -0.1, 2.1), 0.2, material=m(ROSA, 0.2, 0.9))
    esfera('BolaT', (-0.15, 0.12, 2.12), 0.18, material=m(CIANO, 0.2, 0.9))


def arco():
    """Portal da praça: arco de folhagem com luzes, bolas e um laço."""
    n = 26
    pts = []
    for k in range(n + 1):
        t = k / n
        if t < 0.3:
            pts.append((-1.9, 0, 3.0 * t / 0.3))
        elif t > 0.7:
            pts.append((1.9, 0, 3.0 * (1 - t) / 0.3))
        else:
            a = math.pi * (1 - (t - 0.3) / 0.4)
            pts.append((1.9 * math.cos(a), 0, 3.0 + 1.5 * math.sin(a)))
    cores = (VERM, AMARELO, ROXO, CIANO)
    for k, (x, y, z) in enumerate(pts):
        esfera('Folh', (x, y, z + 0.1), 0.4, (1, 0.9, 1), m(('#2f9a45', '#3fae52')[k % 2], 0.8, 0.05))
        if k % 2:
            esfera('Bola', (x * 1.02, y - 0.36, z + 0.1), 0.15, material=m(cores[k // 2 % 4], 0.2, 0.9))
        else:
            esfera('Luz', (x, y - 0.37, z + 0.25), 0.08, material=mat('LuzArco', '#ffe9a0', rug=0.3, emissao=1.8))
    for s in (-1, 1):
        toro('LacoA', (s * 0.34, -0.45, 4.62), 0.3, 0.1, m(VERM, 0.35), rot=(R(90), R(s * 24), 0), escala=(1.25, 0.9, 1))
        caixa('PontaA', (s * 0.24, -0.45, 4.2), (0.17, 0.06, 0.7), m(VERM, 0.35), rot=(0, R(-s * 16), 0), bevel=0.02)
    esfera('NoA', (0, -0.52, 4.6), 0.18, material=m(AMARELO, 0.3))


def guirlanda():
    """Laço com folhagem para prender no meio dos postes da praça."""
    for k in range(9):
        a = 2 * math.pi * k / 9
        esfera('G', (0.3 * math.cos(a), 0, 0.42 + 0.3 * math.sin(a)), 0.15, material=m(('#2f9a45', '#3fae52')[k % 2], 0.8, 0.05))
        if k % 3 == 0:
            esfera('GB', (0.3 * math.cos(a), -0.14, 0.42 + 0.3 * math.sin(a)), 0.07, material=m(VERM, 0.2, 0.9))
    for s in (-1, 1):
        toro('LG', (s * 0.13, -0.16, 0.12), 0.12, 0.045, m(VERM, 0.35), rot=(R(90), R(s * 24), 0))


ENFEITES = {'bengalas': bengalas, 'presentes': presentes, 'boneco': boneco, 'treno': treno, 'arco': arco, 'guirlanda': guirlanda}
