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
