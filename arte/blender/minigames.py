"""Peças 3D dos minigames da cidade (banho e tosa, corrida, vacina...). Rodar:

    blender -b -P arte/blender/minigames.py -- banho      # só as peças de um minigame
    python arte/scripts/minigames_jogo.py                 # leva para public/assets/minigames
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import lib  # noqa: E402
from extras import _poligono  # noqa: E402
from lib import caixa, cilindro, cone, esfera, juntar, mat, toro, tubo_curva  # noqa: E402

R = math.radians
ROXO, CIANO, DOURADO, METAL = '#8859b1', '#42c9e0', '#ffc42e', '#c9ced8'


# ======================= BANHO E TOSA =======================

def esponja():
    m = mat('Esponja', '#ffd23f', rug=0.9, brilho=0.0, sss=0.2)
    furo = mat('Furo', '#e0a51f', rug=0.95, brilho=0.0)
    p = [caixa('Bloco', (0, 0, 0), (2.2, 1.0, 1.5), m, bevel=0.32, segs=6),
         caixa('Verso', (0, 0.42, 0), (2.22, 0.45, 1.52), mat('Verso', '#2fb58f', rug=0.95, brilho=0.0), bevel=0.2)]
    for x, z, r in [(-0.7, 0.35, 0.13), (-0.25, -0.3, 0.17), (0.3, 0.3, 0.15), (0.72, -0.2, 0.12), (-0.75, -0.35, 0.09), (0.05, 0.02, 0.08), (0.65, 0.4, 0.08)]:
        p.append(esfera('Furo', (x, -0.49, z), r, (1, 0.25, 1), furo))
    return juntar('Esponja', p)


def chuveirinho():
    cromo = mat('Cromo', '#dfe6ee', metal=0.75, rug=0.18)
    azul = mat('Ciano', CIANO, rug=0.25, brilho=0.6)
    p = [cone('Cabeca', (0, 0, 0), 0.95, 0.45, 0.5, azul, rot=(0, 0, 0), bevel=0.08),
         cilindro('Boca', (0, 0, -0.27), 0.86, 0.1, cromo, bevel=0.03)]
    for k in range(10):
        a = k * math.pi / 5
        p.append(esfera('Furo', (math.cos(a) * 0.58, math.sin(a) * 0.58, -0.33), 0.06, material=mat('FuroAgua', '#4c6b85')))
    p.append(tubo_curva('Cabo', [(0, 0, 0.2), (0.1, 0, 0.6), (0.7, 0, 1.0), (1.5, 0, 1.15), (2.1, 0, 1.2)], 0.24, cromo))
    p.append(tubo_curva('Pega', [(0.95, 0, 1.06), (1.4, 0, 1.14), (1.9, 0, 1.2)], 0.3, azul))
    r = juntar('Chuveirinho', p)
    r.rotation_euler = (R(-25), R(18), 0)
    return r


def secador():
    roxo = mat('Roxo', '#a673d6', rug=0.25, brilho=0.7)
    esc = mat('RoxoEscuro', '#5b3787', rug=0.4)
    p = [cilindro('Corpo', (0, 0, 0), 0.62, 1.7, roxo, rot=(0, R(90), 0), bevel=0.2),
         cone('Bico', (-1.2, 0, 0), 0.42, 0.56, 0.8, esc, rot=(0, R(90), 0), bevel=0.05),
         esfera('Traseira', (0.85, 0, 0), 0.62, (0.5, 1, 1), roxo),
         cilindro('Grade', (1.12, 0, 0), 0.34, 0.08, esc, rot=(0, R(90), 0), bevel=0.02),
         caixa('Cabo', (0.45, 0, -1.0), (0.5, 0.5, 1.5), roxo, rot=(0, R(-12), 0), bevel=0.2),
         caixa('Botao', (0.2, 0, -0.75), (0.14, 0.24, 0.4), mat('Botao', DOURADO, rug=0.3), rot=(0, R(-12), 0), bevel=0.05)]
    p.append(tubo_curva('Fio', [(0.6, 0, -1.7), (0.7, 0, -2.0), (1.1, 0, -2.1), (1.5, 0, -1.9)], 0.07, esc))
    return juntar('Secador', p)


def _laco(cor, no):
    def f():
        m = mat('Fita' + cor, cor, rug=0.35, brilho=0.4, sss=0.1)
        n = mat('No' + no, no, rug=0.35, brilho=0.4)
        p = []
        for lado in (-1, 1):
            a = esfera('Alca', (lado * 0.85, 0, 0.12), 0.72, (1.15, 0.42, 0.82), m, rot=(0, R(-lado * 14), 0))
            p.append(a)
            p.append(esfera('Dobra', (lado * 0.9, -0.24, 0.12), 0.36, (1.1, 0.4, 0.7), n, rot=(0, R(-lado * 14), 0)))
            p.append(_poligono('Ponta', [(0, 0), (lado * 0.95, -0.95), (lado * 0.55, -0.98), (lado * 0.4, -1.25), (lado * -0.02, -0.2)] if lado > 0 else [(-0.02, -0.2), (-0.4, -1.25), (-0.55, -0.98), (-0.95, -0.95), (0, 0)], 0.16, m, 0.05))
        p.append(esfera('No', (0, -0.12, 0.05), 0.34, (1, 0.8, 1.05), n))
        return juntar('Laco', p)
    return f


def banheira():
    """Só a frente entra por cima do bichinho; a borda de trás fica escondida nele."""
    branco = mat('Louca', '#fdfbff', rug=0.12, brilho=0.8)
    p = [lib.torno('Bacia', [(0.95, 2.62, 1.12, 0), (0.6, 2.5, 1.05, 0), (0.0, 2.3, 0.95, 0), (-0.55, 1.95, 0.8, 0), (-0.75, 1.6, 0.65, 0)], branco),
         toro('Borda', (0, 0, 0.98), 1, 0.12, branco, escala=(2.62, 1.12, 1.4))]
    for x in (-1.35, 1.35):
        p.append(esfera('Pe', (x, -0.4, -0.85), 0.28, material=mat('Ouro', DOURADO, metal=0.8, rug=0.25)))
    pata = mat('Pata', '#a673d6', rug=0.3, brilho=0.4)
    p.append(esfera('Almofada', (0, -0.99, -0.02), 0.3, (1.15, 0.25, 0.9), pata))
    for i, (x, z) in enumerate([(-0.4, 0.26), (-0.15, 0.44), (0.15, 0.44), (0.4, 0.26)]):
        p.append(esfera(f'Dedo{i}', (x, -1.03, z), 0.13, (1, 0.3, 1.2), pata))
    return juntar('Banheira', p)


# ======================= CORRIDA =======================

def cone_de_rua():
    lar, br = mat('Laranja', '#ff7a2e', rug=0.35, brilho=0.4), mat('Branco', '#fbf7f2', rug=0.35, brilho=0.4)
    return juntar('Cone', [caixa('Base', (0, 0, 0.1), (1.7, 1.7, 0.2), lar, bevel=0.08), cone('Corpo', (0, 0, 1.1), 0.68, 0.16, 1.9, lar, bevel=0.06),
                           cone('Faixa', (0, 0, 0.95), 0.6, 0.44, 0.45, br, bevel=0.02), cone('Faixa2', (0, 0, 1.6), 0.36, 0.25, 0.28, br, bevel=0.02)])


def hidrante():
    v, o = mat('Vermelho', '#ef3f55', rug=0.3, brilho=0.6), mat('Ouro', DOURADO, metal=0.7, rug=0.25)
    return juntar('Hidrante', [cilindro('Pe', (0, 0, 0.12), 0.62, 0.24, v), cilindro('Corpo', (0, 0, 0.95), 0.44, 1.6, v), cilindro('Aro', (0, 0, 1.6), 0.56, 0.16, v),
                               esfera('Topo', (0, 0, 1.72), 0.44, (1, 1, 0.85), v), cilindro('Bico', (0, 0, 2.12), 0.12, 0.2, o),
                               cilindro('LadoE', (-0.55, 0, 1.15), 0.2, 0.36, o, rot=(0, R(90), 0)), cilindro('LadoD', (0.55, 0, 1.15), 0.2, 0.36, o, rot=(0, R(90), 0)),
                               cilindro('Frente', (0, -0.5, 1.05), 0.27, 0.24, o, rot=(R(90), 0, 0))])


def lixeira():
    c, e = mat('Ciano', CIANO, rug=0.35, brilho=0.4), mat('Escuro', '#2a9fb6', rug=0.4)
    p = [cone('Balde', (0, 0, 0.95), 0.62, 0.82, 1.9, c, bevel=0.06), cilindro('Tampa', (0, 0, 1.98), 0.92, 0.2, e), esfera('Domo', (0, 0, 2.02), 0.82, (1, 1, 0.42), e),
         toro('Alca', (0, 0, 2.36), 0.2, 0.06, e, rot=(R(90), 0, 0))]
    p += [esfera(f'Dedo{i}', (x, -0.76, z), 0.09, (1, 0.3, 1.2), mat('Pata', '#fbf7f2')) for i, (x, z) in enumerate([(-0.26, 1.2), (-0.09, 1.34), (0.09, 1.34), (0.26, 1.2)])]
    p.append(esfera('Palma', (0, -0.74, 0.98), 0.2, (1.15, 0.3, 0.9), mat('Pata', '#fbf7f2')))
    return juntar('Lixeira', p)


def caixas():
    m, f = mat('Papelao', '#c98d55', rug=0.8, brilho=0.0), mat('FitaCaixa', '#ecd1a0', rug=0.5)
    p = []
    for x, z, t, g in [(-0.62, 0.55, 1.1, 4), (0.62, 0.5, 1.0, -7), (0.02, 1.5, 0.9, 10)]:
        p.append(caixa('Caixa', (x, 0, z), (t, t, t), m, rot=(0, 0, R(g)), bevel=0.04))
        p.append(caixa('Fita', (x, 0, z), (t * 0.2, t * 1.01, t * 1.01), f, rot=(0, 0, R(g)), bevel=0.01))
    return juntar('Caixas', p)


# ======================= FISIOTERAPIA NA BOLA =======================

def bola_fisio():
    """A bola azul e roxa do mascote, com os frisos da borracha."""
    azul, roxo = mat('BolaAzul', '#5cc4ee', rug=0.28, brilho=0.6), mat('BolaRoxa', '#8a52c4', rug=0.28, brilho=0.6)
    b = esfera('Bola', (0, 0, 0), 1, material=azul)
    b.data.materials.append(roxo)
    for f in b.data.polygons:
        f.material_index = 1 if f.center.z < -0.13 else 0
    p = [b]
    for k in range(9):
        z = -0.8 + k * 0.2
        p.append(toro('Friso', (0, 0, z), math.sqrt(1 - z * z), 0.014, mat('Friso1', '#3f9fd0', rug=0.4) if z > -0.13 else mat('Friso2', '#6a3aa4', rug=0.4)))
    return juntar('BolaFisio', p)


# ======================= RAIO-X MISTERIOSO =======================

def chave():
    m = mat('Ouro', DOURADO, metal=0.35, rug=0.25, brilho=0.6)
    p = [toro('Argola', (-1.0, 0, 0), 0.55, 0.19, m, rot=(R(90), 0, 0)), cilindro('Haste', (0.55, 0, 0), 0.15, 2.2, m, rot=(0, R(90), 0), bevel=0.05),
         cilindro('Anel', (-0.3, 0, 0), 0.24, 0.16, m, rot=(0, R(90), 0), bevel=0.04)]
    for x, h in [(1.5, 0.62), (1.1, 0.44)]:
        p.append(caixa('Dente', (x, 0, -h / 2), (0.24, 0.24, h), m, bevel=0.05))
    return juntar('Chave', p)


def patinho():
    a, b, c = mat('Pato', '#ffd23f', rug=0.3, brilho=0.6, sss=0.1), mat('Bico', '#ff8a2b', rug=0.3), mat('Olho', '#2b1e38', rug=0.1)
    return juntar('Patinho', [
        esfera('Corpo', (0, 0, 0), 1, (1.25, 0.85, 0.78), a), esfera('Cabeca', (-0.62, 0, 0.98), 0.62, material=a),
        cone('Rabo', (1.2, 0, 0.42), 0.36, 0.04, 0.7, a, rot=(0, R(48), 0), bevel=0.03),
        esfera('Asa', (0.25, -0.76, 0.08), 0.5, (1.1, 0.35, 0.62), mat('Asa', '#f5b81e', rug=0.35)),
        esfera('Bico', (-1.27, 0, 0.9), 0.3, (1.15, 0.9, 0.5), b), esfera('Olho', (-0.86, -0.5, 1.14), 0.11, material=c)])


def colher():
    m = mat('Prata', '#d5dde8', metal=0.5, rug=0.2, brilho=0.6)
    r = juntar('Colher', [esfera('Concha', (0, 0, 1.25), 0.62, (0.85, 0.28, 1.15), m), esfera('Fundo', (0, -0.13, 1.27), 0.5, (0.8, 0.2, 1.1), mat('Prata2', '#aab6c6', metal=0.5, rug=0.25)),
                          tubo_curva('Cabo', [(0, 0, 0.7), (0, 0, 0), (0, 0, -1.2)], 0.12, m), esfera('Ponta', (0, 0, -1.25), 0.24, (0.9, 0.5, 1.5), m)])
    r.rotation_euler = (0, R(32), 0)
    return r


def anel():
    m = mat('Ouro', DOURADO, metal=0.35, rug=0.2, brilho=0.6)
    return juntar('Anel', [toro('Aro', (0, 0, 0), 0.9, 0.17, m, rot=(R(90), 0, 0)), caixa('Base', (0, 0, 0.98), (0.5, 0.4, 0.22), m, bevel=0.06),
                           cone('Pedra', (0, 0, 1.36), 0.12, 0.56, 0.46, mat('Pedra', '#5fdcf2', rug=0.08, brilho=0.9), bevel=0.03)])


def dado():
    b, c = mat('Dado', '#ff5f73', rug=0.25, brilho=0.6), mat('Ponto', '#ffffff', rug=0.3)
    p = [caixa('Cubo', (0, 0, 0), (1.6, 1.6, 1.6), b, bevel=0.26, segs=6)]
    p += [esfera('P', (x, -0.8, z), 0.17, (1, 0.3, 1), c) for x, z in [(-0.42, 0.42), (0.42, 0.42), (0, 0), (-0.42, -0.42), (0.42, -0.42)]]
    p += [esfera('P', (x, y, 0.8), 0.17, (1, 1, 0.3), c) for x, y in [(-0.4, 0.4), (0.4, -0.4)]]
    p += [esfera('P', (0.8, y, z), 0.17, (0.3, 1, 1), c) for y, z in [(-0.4, 0.4), (0, 0), (0.4, -0.4)]]
    return juntar('Dado', p)


def sino():
    m = mat('Ouro', DOURADO, metal=0.35, rug=0.22, brilho=0.6)
    e = mat('Badalo', '#b9791a', metal=0.3, rug=0.3)
    return juntar('Sino', [cone('Saia', (0, 0, -0.25), 1.0, 0.5, 1.2, m, bevel=0.12), esfera('Topo', (0, 0, 0.35), 0.52, (1, 1, 0.8), m),
                           toro('Boca', (0, 0, -0.84), 1.0, 0.12, m, rot=(0, 0, 0)), esfera('Badalo', (0, 0, -1.02), 0.27, material=e),
                           toro('Alca', (0, 0, 0.93), 0.24, 0.09, e, rot=(R(90), 0, 0))])


def botao():
    m, f = mat('Botao', '#a45ee8', rug=0.25, brilho=0.7), mat('Furo', '#4b2780', rug=0.6)
    p = [cilindro('Disco', (0, 0, 0), 1.1, 0.3, m, rot=(R(90), 0, 0), bevel=0.1), toro('Borda', (0, -0.16, 0), 0.95, 0.13, mat('Borda', '#8743cf', rug=0.25), rot=(R(90), 0, 0))]
    p += [cilindro('Furo', (x, -0.13, z), 0.15, 0.12, f, rot=(R(90), 0, 0)) for x in (-0.28, 0.28) for z in (-0.28, 0.28)]
    return juntar('Botao', p)


def carrinho():
    a, v, r = mat('Lata', '#3f9be8', rug=0.2, brilho=0.8), mat('Vidro', '#d9f4ff', rug=0.1), mat('Pneu', '#352a4a', rug=0.6)
    p = [caixa('Base', (0, 0, 0), (2.6, 1.1, 0.7), a, bevel=0.24, segs=6), caixa('Cabine', (0.1, 0, 0.6), (1.4, 0.95, 0.75), a, bevel=0.26, segs=6)]
    p += [caixa('Janela', (x, -0.47, 0.62), (0.48, 0.08, 0.42), v, bevel=0.08) for x in (-0.2, 0.42)]
    for x in (-0.75, 0.75):
        p += [cilindro('Roda', (x, -0.5, -0.35), 0.4, 0.3, r, rot=(R(90), 0, 0), bevel=0.07), cilindro('Calota', (x, -0.67, -0.35), 0.2, 0.06, mat('Calota', '#e8edf5', rug=0.2), rot=(R(90), 0, 0), bevel=0.02)]
    return juntar('Carrinho', p)


# ======================= SALA DE ESPERA =======================

def poltrona():
    a, b = mat('Tecido', '#4fc3dc', rug=0.75, brilho=0.1, sss=0.1), mat('Almofada', '#8fe0ee', rug=0.8, brilho=0.1, sss=0.1)
    pe = mat('Pe', '#8a5a34', rug=0.5)
    p = [caixa('Assento', (0, 0, -0.35), (2.3, 1.7, 0.6), a, bevel=0.2, segs=6), caixa('Encosto', (0, 0.75, 0.55), (2.2, 0.5, 1.9), a, bevel=0.24, segs=6),
         caixa('Costas', (0, 0.48, 0.55), (1.5, 0.2, 1.3), b, bevel=0.1, segs=5), caixa('Fofo', (0, -0.1, 0.02), (1.55, 1.4, 0.3), b, bevel=0.14, segs=6)]
    for x in (-1.15, 1.15):
        p.append(caixa('Braco', (x, -0.05, 0.0), (0.46, 1.7, 1.0), a, bevel=0.22, segs=6))
        p += [cilindro('Pe', (x * 0.85, y, -0.8), 0.1, 0.4, pe) for y in (-0.6, 0.6)]
    return juntar('Poltrona', p)


def vaso_alto():
    v, t = mat('Vaso', ROXO, rug=0.4), mat('Folha', '#3fae4c', rug=0.5)
    p = [cone('Vaso', (0, 0, -0.7), 0.42, 0.62, 0.9, v, bevel=0.06), toro('Boca', (0, 0, -0.26), 0.6, 0.08, v), cilindro('Terra', (0, 0, -0.28), 0.55, 0.05, mat('Terra', '#5b3b26', rug=0.9))]
    for k in range(9):
        a = k * 2.4
        alto, abre = 1.5 - (k % 3) * 0.28, 0.35 + (k % 3) * 0.25
        x, y = math.cos(a) * abre, math.sin(a) * abre
        p.append(tubo_curva('Talo', [(x * 0.2, y * 0.2, -0.3), (x * 0.5, y * 0.5, alto * 0.45), (x, y, alto * 0.85)], 0.05, t))
        p.append(esfera('Folha', (x, y, alto * 0.7), 0.34, (0.42, 0.3, 1.35), t, rot=(math.sin(a) * -0.45, math.cos(a) * 0.45, 0)))
    return juntar('VasoAlto', p)


# ======================= HORA DA RAÇÃO =======================

def saco_racao():
    """Saco de ração aberto, com a pata na frente."""
    m, c = mat('Saco', '#a673d6', rug=0.45, brilho=0.3), mat('Faixa', '#ffd23f', rug=0.45)
    b, g = mat('Rotulo', '#fff3e6', rug=0.5), mat('Grao', '#b8743a', rug=0.7)
    p = [caixa('Corpo', (0, 0, -0.1), (2.0, 0.95, 2.7), m, bevel=0.26, segs=6), caixa('Faixa', (0, 0, -1.0), (2.03, 0.98, 0.34), c, bevel=0.12),
         caixa('Boca', (0, 0, 1.34), (1.86, 0.74, 0.3), mat('Dentro', '#5b3787', rug=0.8), bevel=0.1), caixa('Aba', (0, -0.42, 1.38), (1.98, 0.12, 0.5), m, rot=(R(16), 0, 0), bevel=0.05),
         cilindro('Rotulo', (0, -0.49, 0.05), 0.68, 0.06, b, rot=(R(90), 0, 0), bevel=0.02), esfera('Almofada', (0, -0.54, -0.12), 0.3, (1.1, 0.25, 0.9), mat('Pata', '#8743cf', rug=0.4))]
    p += [esfera('Dedo', (x, -0.54, z), 0.125, (1, 0.35, 1.2), mat('Pata', '#8743cf', rug=0.4)) for x, z in [(-0.35, 0.2), (-0.12, 0.38), (0.12, 0.38), (0.35, 0.2)]]
    p += [esfera('Grao', (-0.7 + k * 0.28, 0.05 * (-1) ** k, 1.5), 0.19, material=g) for k in range(6)]
    return juntar('SacoRacao', p)


# ======================= TECNOLOGIA =======================

PRETO = '#3a2d4a'


def _olhos(x, y, z, r, afasta):
    p = []
    for s in (-1, 1):
        p += [esfera('Olho', (x + s * afasta, y, z), r, (1, 0.7, 1.1), mat('Olho', '#ffffff', rug=0.1, brilho=0.8)),
              esfera('Pupila', (x + s * afasta * 0.86, y - r * 0.6, z - r * 0.05), r * 0.5, (1, 0.5, 1.1), mat('Pupila', '#241a30', rug=0.1, brilho=0.9))]
    return p


def _bichinho(cor, casco=None, pintas=True, largo=1.0, bravo=True, rachado=False):
    """Bichinho gorducho de frente e um pouco de cima, com as patinhas para os lados."""
    pele, esc = mat('Pele', cor, rug=0.22, brilho=0.7), mat('Escuro', PRETO, rug=0.35, brilho=0.4)
    p = [esfera('Corpo', (0, 0.35, 0), 1.0, (largo, 1.15, 0.82), mat('Casco', casco, rug=0.3, brilho=0.6, metal=0.3) if casco else pele),
         esfera('Cabeca', (0, -0.72, -0.02), 0.66, (1.12, 0.8, 0.86), pele if casco else esc)]
    for s in (-1, 1):
        for k, a in enumerate((-32, 4, 38)):
            x, y = s * (0.86 * largo), 0.2 + k * 0.3
            p.append(tubo_curva('Pata', [(x, y, -0.3), (x + s * 0.42, y + a / 90, -0.2), (x + s * 0.66, y + a / 70, -0.78)], 0.1, esc))
        p.append(tubo_curva('Antena', [(s * 0.26, -0.8, 0.45), (s * 0.42, -0.95, 0.95), (s * 0.66, -1.05, 1.12)], 0.06, esc))
        p.append(esfera('Bola', (s * 0.68, -1.06, 1.14), 0.14, material=pele))
        if bravo:
            p.append(caixa('Sobr', (s * 0.3, -1.3, 0.38), (0.42, 0.12, 0.11), mat('Sobr', '#241a30'), rot=(0, R(s * -24 * -1), 0), bevel=0.04))
    p += _olhos(0, -1.12, 0.12, 0.25, 0.29)
    p.append(tubo_curva('Boca', [(-0.2, -1.2, -0.3), (0, -1.24, -0.22 if bravo else -0.4), (0.2, -1.2, -0.3)], 0.045, mat('Boca', '#ffffff', rug=0.3)))
    if not casco:
        p.append(tubo_curva('Risco', [(0, -0.35, 0.72), (0, 0.4, 0.86), (0, 1.2, 0.5)], 0.045, esc))
    if pintas:
        for x, y, z in ((0.45, 0.05, 0.68), (-0.45, 0.05, 0.68), (0.5, 0.75, 0.62), (-0.5, 0.75, 0.62)):
            p.append(esfera('Pinta', (x * largo, y, z), 0.19, (1, 1, 0.4), esc))
    if casco:
        for y in (-0.05, 0.5, 1.0):
            p.append(toro('Anel', (0, y, 0), 1, 0.05, mat('Anel', '#56607a', rug=0.4), rot=(R(90), 0, 0), escala=(0.98 * largo * math.sqrt(max(0.05, 1 - ((y - 0.35) / 1.15) ** 2)), 0.8 * math.sqrt(max(0.05, 1 - ((y - 0.35) / 1.15) ** 2)), 1)))
    if rachado:
        p.append(tubo_curva('Racha', [(-0.6, -0.2, 0.7), (-0.25, 0.0, 0.88), (-0.35, 0.3, 0.86), (0.1, 0.4, 0.88), (0.0, 0.7, 0.82), (0.5, 0.8, 0.66)], 0.06, mat('Racha', '#ffe14d', rug=0.3, emissao=0.5)))
    return juntar('Bug', p)


def borboleta():
    p = [esfera('Corpo', (0, 0, 0), 0.24, (0.9, 0.9, 3.0), mat('Corpo', '#5b3787', rug=0.4)), esfera('Cabeca', (0, -0.05, 0.85), 0.34, material=mat('Corpo', '#5b3787', rug=0.4))]
    for s in (-1, 1):
        p.append(esfera('AsaC', (s * 0.98, 0.05, 0.55), 0.92, (1, 0.16, 0.95), mat('AsaC', '#ff7fb2', rug=0.3, brilho=0.6), rot=(0, R(s * -26), 0)))
        p.append(esfera('AsaB', (s * 0.76, 0.05, -0.65), 0.68, (1, 0.16, 0.95), mat('AsaB', '#ffc42e', rug=0.3, brilho=0.6), rot=(0, R(s * 24), 0)))
        p.append(esfera('Luz', (s * 1.1, -0.1, 0.68), 0.42, (1, 0.12, 1), mat('Luz', '#ffe3ef', rug=0.3)))
        p.append(esfera('Luz2', (s * 0.82, -0.08, -0.7), 0.28, (1, 0.12, 1), mat('Luz2', '#fff4c9', rug=0.3)))
        p.append(tubo_curva('Antena', [(s * 0.1, 0, 1.1), (s * 0.24, 0, 1.45), (s * 0.5, 0, 1.6)], 0.045, mat('Corpo', '#5b3787', rug=0.4)))
    p += _olhos(0, -0.33, 0.9, 0.12, 0.14)
    return juntar('Borboleta', p)


def cafe():
    am, cafe_ = mat('Louca', '#8859b1', rug=0.2, brilho=0.7), mat('Cafe', '#6b3f22', rug=0.25, brilho=0.6)
    p = [cilindro('Corpo', (0, 0, 0), 0.95, 1.9, am, bevel=0.14), cilindro('Cafe', (0, 0, 0.93), 0.8, 0.1, cafe_), toro('Borda', (0, 0, 0.95), 0.87, 0.09, am),
         toro('Alca', (1.12, 0, 0.05), 0.5, 0.15, am, rot=(R(90), 0, 0)), esfera('Almofada', (-0.1, -0.93, -0.2), 0.3, (1.15, 0.25, 0.9), mat('Pata', '#fff3e6', rug=0.4))]
    p += [esfera('Dedo', (x - 0.1, -0.93, z), 0.125, (1, 0.35, 1.2), mat('Pata', '#fff3e6', rug=0.4)) for x, z in [(-0.36, 0.1), (-0.13, 0.28), (0.13, 0.28), (0.36, 0.1)]]
    for x, d in ((-0.35, 0), (0.1, 0.25), (0.5, 0.05)):
        p.append(tubo_curva('Fumaca', [(x, 0, 1.2 + d), (x + 0.16, 0, 1.5 + d), (x - 0.12, 0, 1.8 + d), (x + 0.08, 0, 2.15 + d)], 0.08, mat('Fumaca', '#ffffff', rug=0.8)))
    return juntar('Cafe', p)


def osso_codigo():
    c = mat('Osso', '#fff3dc', rug=0.35, brilho=0.4, sss=0.15)
    p = [cilindro('Meio', (0, 0, 0), 0.3, 2.0, c, rot=(0, R(90), 0), bevel=0.05)]
    p += [esfera('Ponta', (a * 1.12, 0, b * 0.3), 0.44, (1, 0.85, 1), c) for a in (-1, 1) for b in (-1, 1)]
    o = juntar('Osso', p)
    o.rotation_euler = (0, R(-28), 0)
    return o


def pasta():
    f, t = mat('Frente', '#ffc42e', rug=0.35, brilho=0.4), mat('Tras', '#e6991c', rug=0.4)
    p = [caixa('Tras', (0, 0.25, 0), (2.5, 0.25, 1.8), t, bevel=0.12), caixa('Aba', (-0.7, 0.25, 0.98), (1.0, 0.25, 0.4), t, bevel=0.1),
         caixa('Papel', (0.1, 0.1, 0.12), (2.1, 0.08, 1.75), mat('Papel', '#ffffff', rug=0.6), bevel=0.03), caixa('Frente', (0, -0.12, -0.12), (2.5, 0.25, 1.56), f, bevel=0.12)]
    c = mat('Cor', '#e8443c', rug=0.3, brilho=0.5)
    p += [esfera('Cor', (s * 0.19, -0.27, 0.0), 0.26, (1, 0.35, 1), c) for s in (-1, 1)]
    p.append(cone('CorP', (0, -0.27, -0.3), 0.03, 0.42, 0.55, c, bevel=0.02))
    p[-1].scale.y = 0.4
    return juntar('Pasta', p)


def servidor():
    g = mat('Gabinete', '#3a4468', rug=0.35, brilho=0.4)
    p = [caixa('Corpo', (0, 0, 0), (2.0, 1.3, 2.5), g, bevel=0.16)]
    for k in range(3):
        z = 0.76 - k * 0.76
        p.append(caixa('Gaveta', (0, -0.66, z), (1.7, 0.12, 0.62), mat('Gaveta', '#5a679a', rug=0.35), bevel=0.06))
        for j, c in enumerate(('#6dff9c', '#ffe14d')):
            p.append(esfera('Led', (-0.6 + j * 0.3, -0.74, z), 0.1, material=mat('Led' + c, c, rug=0.2, emissao=1.2)))
        p.append(caixa('Fresta', (0.38, -0.73, z), (0.7, 0.05, 0.1), mat('Fresta', '#232a45'), bevel=0.02))
    return juntar('Servidor', p)


def roteador():
    b = mat('Branco', '#fbf7ff', rug=0.25, brilho=0.6)
    p = [caixa('Corpo', (0, 0, 0), (2.6, 1.6, 0.7), b, bevel=0.22), caixa('Faixa', (0, -0.78, -0.02), (2.2, 0.1, 0.32), mat('Faixa', '#5b3787', rug=0.3), bevel=0.05)]
    p += [esfera('Led', (-0.8 + k * 0.4, -0.86, 0), 0.08, material=mat(f'Led{k}', c, rug=0.2, emissao=1.2)) for k, c in enumerate(('#6dff9c', '#6dff9c', '#ffe14d', '#42e0ff', '#6dff9c'))]
    for x, a in ((-1.0, -14), (0, 0), (1.0, 14)):
        p.append(cilindro('Antena', (x + math.sin(R(a)) * 0.8, 0.5, 1.0), 0.12, 1.7, mat('Antena', '#5b3787', rug=0.35), rot=(0, R(a), 0), bevel=0.06))
    return juntar('Roteador', p)


def pacote():
    p = [caixa('Env', (0, 0, 0), (2.2, 0.4, 1.5), mat('Env', '#ffffff', rug=0.4, brilho=0.3), bevel=0.14)]
    c = mat('Dobra', '#b9b0d6', rug=0.4)
    p.append(tubo_curva('Aba', [(-0.95, -0.22, 0.6), (0, -0.24, -0.12), (0.95, -0.22, 0.6)], 0.07, c))
    return juntar('Pacote', p)


_BICHO = {'giro': 0, 'elevacao': 34}
_FRENTE = {'giro': 0, 'elevacao': 8}
MINIGAMES = {
    'banho': [
        ('esponja', esponja, {'giro': -14, 'elevacao': 14}),
        ('chuveirinho', chuveirinho, {'giro': 0, 'elevacao': 0}),
        ('secador', secador, {'giro': -14, 'elevacao': 10}),
        ('laco-roxo', _laco('#a45ee8', '#7a3fc0'), _FRENTE),
        ('laco-ciano', _laco('#42d5ea', '#2198b5'), _FRENTE),
        ('laco-rosa', _laco('#ff7fb2', '#e04f8b'), _FRENTE),
        ('laco-amarelo', _laco('#ffd23f', '#eda11a'), _FRENTE),
        ('banheira', banheira, {'giro': 0, 'elevacao': 12, 'res': 1024}),
    ],
    'corrida': [('cone', cone_de_rua, _FRENTE), ('hidrante', hidrante, _FRENTE), ('lixeira', lixeira, _FRENTE), ('caixas', caixas, _FRENTE)],
    'fisio': [('bola-fisio', bola_fisio, {'giro': 0, 'elevacao': 10, 'res': 768})],
    'raiox': [
        ('engoliu-chave', chave, {**_FRENTE, 'elevacao': 0}), ('engoliu-patinho', patinho, _FRENTE), ('engoliu-colher', colher, {**_FRENTE, 'elevacao': 0}),
        ('engoliu-anel', anel, _FRENTE), ('engoliu-dado', dado, {'giro': -28, 'elevacao': 24}), ('engoliu-sino', sino, _FRENTE),
        ('engoliu-botao', botao, {**_FRENTE, 'elevacao': 0}), ('engoliu-carrinho', carrinho, _FRENTE),
    ],
    'racao': [('saco-racao', saco_racao, {'giro': 0, 'elevacao': 6})],
    'bugs': [
        ('bug-comum', lambda: _bichinho('#e8443c'), _BICHO), ('bug-casca', lambda: _bichinho('#7f8cab', '#b9c4dc', pintas=False, largo=1.12), _BICHO),
        ('bug-trincado', lambda: _bichinho('#7f8cab', '#b9c4dc', pintas=False, largo=1.12, rachado=True), _BICHO), ('bug-ligeiro', lambda: _bichinho('#ffa62e', pintas=False, largo=0.78), _BICHO),
        ('bug-duplo', lambda: _bichinho('#9a5cf0', largo=1.22), _BICHO), ('bug-borboleta', borboleta, _FRENTE), ('cafe', cafe, {'giro': 0, 'elevacao': 18}),
    ],
    'codigo': [('osso-codigo', osso_codigo, _FRENTE)],
    'blocos': [('pasta', pasta, {'giro': -8, 'elevacao': 8})],
    'rota': [('servidor', servidor, {'giro': -14, 'elevacao': 12}), ('roteador', roteador, {'giro': -14, 'elevacao': 18}), ('pacote', pacote, {'giro': 0, 'elevacao': 4})],
    'sala': [('poltrona', poltrona, {'giro': 0, 'elevacao': 22}), ('vaso-alto', vaso_alto, {'giro': 0, 'elevacao': 14})],
}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for jogo, pecas in MINIGAMES.items():
        for nome, f, opts in pecas:
            if args and jogo not in args and nome not in args:
                continue
            lib.limpar()
            lib._cache.clear()
            f()
            lib.salvar(nome, 'minigames', **{'amostras': 32, **opts})
            print('PRONTO', nome, flush=True)
