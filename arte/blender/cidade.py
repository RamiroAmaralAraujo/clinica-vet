"""A cidadezinha em volta da clínica: chão (ruas, calçadas, praça), prédios e casas da Meshy.

O terreno da clínica (o "lote", x -11.5..11.5, y -1.6..18.6) continua o mesmo de mundo.py/mundo_meshy.py;
em volta dele a cidade se estende para além do que a câmera do jogo mostra (não aparece beirada).

Ruas (y cresce para o fundo, x para a direita):
- rua principal: y -9.0..-3.2. Vaga de estacionamento junto da clínica (y -4.1), faixa "a" (y -6.0, anda para -x,
  desce na tela) e faixa "b" (y -7.9, anda para +x, sobe na tela). Mão inglesa não: no Brasil se anda pela direita.
- calçada 1 (lado da clínica): y -3.2..-1.6;  calçada 2 (do outro lado): y -10.6..-9.0.
- ruas laterais em x = ±14.5 e rua de trás (y 21) e da frente (y -24.6).
"""
import math
import os
import random

import bpy

import lib
import mundo_meshy as mm
from lib import caixa, cilindro, esfera, mat

R = math.radians
CIDADE = os.path.join(lib.RAIZ, 'arte', 'meshy', 'cidade')

# lote da clínica
LX0, LX1, LY0, LY1 = -11.5, 11.5, -1.6, 18.6

# rua principal e calçadas
RUA_Y0, RUA_Y1 = -9.0, -3.2
VAGA_Y, FAIXA_A_Y, FAIXA_B_Y = -4.1, -6.0, -7.9
CALCADA1_Y, CALCADA2_Y = -2.4, -9.8
RUA_LAT_X = 14.5            # ruas laterais em ±x
RUA_FUNDO_Y, RUA_FRENTE_Y = 21.0, -24.6
LARG_RUA_LAT = 3.4
CANTO = 60                  # meia largura do chão (bem além da câmera)


def _ruido(m, cor2, escala=0.35, contraste=0.5):
    """Mistura uma segunda cor por manchas de ruído (grama e asfalto deixam de ser lisos)."""
    if m.get('ruido'):
        return m
    m['ruido'] = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    cor1 = tuple(b.inputs['Base Color'].default_value)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = escala
    nz.inputs['Detail'].default_value = 6
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].position = 0.5 - contraste / 2
    rp.color_ramp.elements[1].position = 0.5 + contraste / 2
    rp.color_ramp.elements[0].color = cor1
    rp.color_ramp.elements[1].color = lib.hexcor(cor2)
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], rp.inputs['Fac'])
    nt.links.new(rp.outputs['Color'], b.inputs['Base Color'])
    return m


def _cores():
    return {
        'grama': _ruido(mat('GramaCidade', '#46b84c', rug=0.9, brilho=0.0), '#74cc57', 0.18, 0.55),
        'asfalto': _ruido(mat('Asfalto', '#555d70', rug=0.95, brilho=0.0), '#646d82', 1.2, 0.6),
        'calcada': mat('CalcadaCidade', '#f1e4d3', rug=0.8, brilho=0.1),
        'meiofio': mat('MeioFio', '#cdbfae', rug=0.8),
        'faixa': mat('FaixaBranca', '#ffffff', rug=0.6),
        'amarela': mat('FaixaAmarela', '#ffcf3a', rug=0.6),
        'praca': mat('PisoPraca', '#f7d6a0', rug=0.8, brilho=0.1),
        'laje': mat('LajePraca', '#fbe8c6', rug=0.8),
        'agua': mat('AguaFonte', '#47c6f0', rug=0.08, brilho=0.8),
        'pedra': mat('PedraFonte', '#e9e2f5', rug=0.5),
        'canteiro': _ruido(mat('Canteiro', '#4fb848', rug=0.85, brilho=0.0), '#7bd65a', 0.8, 0.6),
    }


def _faixa_x(nome, y, larg, c, x0=-CANTO, x1=CANTO, z=0.0, h=0.1):
    return caixa(nome, ((x0 + x1) / 2, y, z), (x1 - x0, larg, h), c, bevel=0)


def _faixa_y(nome, x, larg, c, y0=-CANTO, y1=CANTO, z=0.0, h=0.1):
    return caixa(nome, (x, (y0 + y1) / 2, z), (larg, y1 - y0, h), c, bevel=0)


def _trechos(a, b, buracos):
    """Partes de [a, b] fora dos intervalos `buracos` (calçada interrompida nos cruzamentos)."""
    out, ini = [], a
    for x0, x1 in sorted(buracos):
        if x1 <= ini or x0 >= b:
            continue
        if x0 > ini:
            out.append((ini, x0))
        ini = max(ini, x1)
    if ini < b:
        out.append((ini, b))
    return out


def _cruz_x():
    m = LARG_RUA_LAT / 2
    return [(-RUA_LAT_X - m, -RUA_LAT_X + m), (RUA_LAT_X - m, RUA_LAT_X + m)]


def _cruz_y():
    m = LARG_RUA_LAT / 2
    return [(RUA_Y0, RUA_Y1), (RUA_FUNDO_Y - m, RUA_FUNDO_Y + m), (RUA_FRENTE_Y - m, RUA_FRENTE_Y + m)]


def chao():
    """Chão inteiro da cidade (sem o lote da clínica, que vem por cima em chao_lote)."""
    c = _cores()
    p = [caixa('ChaoCidade', (0, 0, -0.1), (2 * CANTO, 2 * CANTO, 0.2), c['grama'], bevel=0)]
    # rua principal com meio-fio, linha amarela tracejada no meio e a linha da vaga
    p.append(_faixa_x('RuaPrincipal', (RUA_Y0 + RUA_Y1) / 2, RUA_Y1 - RUA_Y0, c['asfalto'], z=0.0, h=0.08))
    for k in range(-30, 31):
        x = k * 2.4
        if abs(x) < 2.0 or abs(abs(x) - RUA_LAT_X) < 2.6:
            continue  # sem tracejado na faixa de pedestres e nos cruzamentos
        p.append(caixa(f'Tracejado{k}', (x, (FAIXA_A_Y + FAIXA_B_Y) / 2, 0.045), (1.3, 0.16, 0.02), c['amarela'], bevel=0))
        p.append(caixa(f'Vaga{k}', (x, VAGA_Y - 0.95, 0.045), (1.6, 0.1, 0.02), c['faixa'], bevel=0))
    # calçadas da rua principal (um pouco mais altas, com meio-fio)
    for nome, y0, y1 in (('Calcada1', RUA_Y1, LY0), ('Calcada2', -10.6, RUA_Y0)):
        borda = y0 if nome == 'Calcada1' else y1
        for k, (a, b) in enumerate(_trechos(-CANTO, CANTO, _cruz_x())):
            p.append(_faixa_x(f'{nome}{k}', (y0 + y1) / 2, y1 - y0, c['calcada'], x0=a, x1=b, z=0.08, h=0.16))
            p.append(_faixa_x(f'{nome}Fio{k}', borda, 0.22, c['meiofio'], x0=a, x1=b, z=0.1, h=0.2))
    # ruas laterais e as de trás e da frente
    for s in (-1, 1):
        x = s * RUA_LAT_X
        p.append(_faixa_y(f'RuaLat{s}', x, LARG_RUA_LAT, c['asfalto'], z=-0.006, h=0.08))  # mais baixa: some nos cruzamentos
        for lado in (-1, 1):
            for k, (a, b) in enumerate(_trechos(-CANTO, CANTO, _cruz_y())):
                p.append(_faixa_y(f'CalcLat{s}{lado}{k}', x + lado * (LARG_RUA_LAT / 2 + 0.6), 1.2, c['calcada'], y0=a, y1=b, z=0.074, h=0.16))
    for nome, y in (('RuaFundo', RUA_FUNDO_Y), ('RuaFrente', RUA_FRENTE_Y)):
        p.append(_faixa_x(nome, y, LARG_RUA_LAT, c['asfalto'], z=0.0, h=0.08))
        for lado in (-1, 1):
            for k, (a, b) in enumerate(_trechos(-CANTO, CANTO, _cruz_x())):
                p.append(_faixa_x(f'Calc{nome}{lado}{k}', y + lado * (LARG_RUA_LAT / 2 + 0.6), 1.2, c['calcada'], x0=a, x1=b, z=0.08, h=0.16))
    # faixa de pedestres na frente da porta da clínica
    for i in range(9):
        y = RUA_Y0 + 0.45 + i * 0.62
        p.append(caixa(f'Zebra{i}', (0, y, 0.05), (2.6, 0.34, 0.02), c['faixa'], bevel=0))
    # praça na frente da clínica, do outro lado da rua
    px0, px1 = -RUA_LAT_X + LARG_RUA_LAT / 2 + 1.2, RUA_LAT_X - LARG_RUA_LAT / 2 - 1.2
    py0, py1 = RUA_FRENTE_Y + LARG_RUA_LAT / 2 + 1.2, -10.6
    p.append(caixa('Praca', ((px0 + px1) / 2, (py0 + py1) / 2, 0.06), (px1 - px0, py1 - py0, 0.12), c['praca'], bevel=0))
    cy = (py0 + py1) / 2
    for i, (dx, dy) in enumerate(((-1, -1), (-1, 1), (1, -1), (1, 1))):
        p.append(caixa(f'CanteiroPraca{i}', (dx * 6.2, cy + dy * 3.2, 0.14), (6.4, 3.6, 0.16), c['canteiro'], bevel=0.12))
        p.append(caixa(f'BordaCanteiro{i}', (dx * 6.2, cy + dy * 3.2, 0.1), (6.8, 4.0, 0.14), c['laje'], bevel=0.06))
    p.append(cilindro('Roda', (0, cy, 0.13), 3.4, 0.08, c['laje'], bevel=0.02, verts=64))
    return p


def fonte(cy=None):
    """Chafariz redondo no meio da praça (objeto à parte, faz sombra)."""
    c = _cores()
    cy = cy if cy is not None else praca_centro()[1]
    p = [cilindro('FonteBorda', (0, cy, 0.45), 2.3, 0.7, c['pedra'], bevel=0.12, verts=64),
         cilindro('FonteAgua', (0, cy, 0.74), 2.0, 0.1, c['agua'], bevel=0.02, verts=64),
         cilindro('FontePe', (0, cy, 1.3), 0.35, 1.4, c['pedra'], bevel=0.06, verts=32),
         cilindro('FontePrato', (0, cy, 2.0), 1.0, 0.22, c['pedra'], bevel=0.08, verts=48),
         esfera('FonteJato', (0, cy, 2.45), 0.45, (1, 1, 1.3), c['agua'])]
    return p


def praca_centro():
    py0, py1 = RUA_FRENTE_Y + LARG_RUA_LAT / 2 + 1.2, -10.6
    return 0.0, (py0 + py1) / 2


def chao_lote(verde):
    """Grama do terreno da clínica, por cima do chão da cidade (seca antes da reforma do jardim)."""
    grama = mat('Grama' if verde else 'GramaSeca', '#52c24c' if verde else '#a9b06a', rug=0.85, brilho=0.0)
    _ruido(grama, '#7ed359' if verde else '#c2b77a', 0.3, 0.55)
    p = [caixa('Lote', ((LX0 + LX1) / 2, (LY0 + LY1) / 2, 0.02), (LX1 - LX0, LY1 - LY0, 0.08), grama, bevel=0.04)]
    for k in range(8):
        for s in (-1, 1):
            p.append(cilindro(f'Laje{k}{s}', (s * 8.9, -0.8 + k * 1.2, 0.09), 0.42, 0.06, mat('Laje', '#f6ecdf', rug=0.8), bevel=0.02, verts=20))
    if not verde:
        for k, (x, y) in enumerate([(-5.4, 12.8), (5.8, 13.0)]):
            esfera(f'Terrao{k}', (x, y, -0.2), 3.4, (1.1, 0.9, 0.08), mat('TerraLote', '#c9b48a', rug=0.95))
    return p


# ---------------------------------------------------------------- prédios e casas

# (modelo, tamanho do maior lado no chão)
TAMANHOS = {'padaria': 6.6, 'lojinha': 6.6, 'predio': 6.0, 'casa-azul': 6.8, 'casa-amarela': 6.4}


def predio(modelo, x, y, giro=0.0, espelhar=False, rotulo=None):
    return mm.importar(modelo, x, y, TAMANHOS[modelo], giro=giro, pasta=CIDADE, espelhar=espelhar, rotulo=rotulo)


# Casas e lojas que ficam junto das calçadas da rua principal: uma camada para cada (passam pedestres na frente)
PERTO = [  # nome, modelo, x, y, giro, espelhar
    ('casa-1', 'casa-azul', -21.2, 2.4, 0, False),
    ('casa-2', 'predio', -28.6, 2.6, 0, False),
    ('casa-3', 'casa-amarela', -36.0, 2.4, 0, True),
    ('casa-4', 'casa-amarela', 21.2, 2.4, 0, False),
    ('casa-5', 'padaria', 28.4, 2.4, 0, True),
    ('casa-6', 'casa-azul', 35.8, 2.4, 0, True),
    ('loja-1', 'padaria', -21.4, -14.4, 0, False),
    ('loja-2', 'lojinha', -28.8, -14.4, 0, False),
    ('loja-3', 'casa-azul', -36.2, -14.6, 0, False),
    ('loja-4', 'lojinha', 21.4, -14.4, 0, True),
    ('loja-5', 'predio', 28.4, -14.6, 0, True),
    ('loja-6', 'casa-amarela', 35.8, -14.4, 0, False),
]

MODELOS = ['casa-azul', 'casa-amarela', 'predio', 'padaria', 'lojinha']


def _fileira(rnd, y, x0, x1, passo, pular=()):
    out = []
    x = x0
    while x <= x1:
        if not any(a <= x <= b for a, b in pular):
            out.append((rnd.choice(MODELOS), x + rnd.uniform(-0.4, 0.4), y + rnd.uniform(-0.3, 0.3), rnd.random() < 0.5))
        x += passo
    return out


def longe(grupo):
    """Grupos de casas e árvores longe das ruas com movimento: viram uma camada só cada."""
    rnd = random.Random({'fundo': 1, 'frente': 2, 'lado-esq': 3, 'lado-dir': 4}[grupo])
    casas, arvores = [], []
    if grupo == 'fundo':
        casas = _fileira(rnd, RUA_FUNDO_Y + 6.2, -46, 46, 7.6)
        for k in range(40):
            arvores.append((rnd.uniform(-50, 50), rnd.uniform(31.5, 52)))
    elif grupo == 'frente':
        # tudo que fica na frente da calçada 2 e longe da praça: sempre desenhado por cima de quem passa
        casas = _fileira(rnd, RUA_FRENTE_Y - 6.2, -46, 46, 7.6)
        for k in range(40):
            arvores.append((rnd.uniform(-50, 50), rnd.uniform(-56, -34)))
        for s in (-1, 1):
            casas.append((rnd.choice(MODELOS), s * 43.4, -14.4, rnd.random() < 0.5))
            for k in range(8):
                arvores.append((s * rnd.uniform(18, 46), rnd.uniform(-21.6, -19.6)))
    else:
        # quarteirões dos lados, atrás da calçada 1: sempre desenhados atrás de quem passa
        s = -1 if grupo == 'lado-esq' else 1
        for i, x in enumerate((21.2, 28.6, 36.0, 43.4)):
            casas.append((rnd.choice(MODELOS), s * x, 11.8 + rnd.uniform(-0.3, 0.3), rnd.random() < 0.5))
        casas.append((rnd.choice(MODELOS), s * 43.4, 2.4, rnd.random() < 0.5))
        for k in range(8):
            arvores.append((s * rnd.uniform(18, 46), rnd.uniform(16.2, 18.4)))
    arbustos = []
    for i, (m, x, y, esp) in enumerate(casas):
        predio(m, x, y, espelhar=esp, rotulo=f'{grupo}-casa{i}')
        for lado in (-1, 1):  # arbustos com flores entre as casas
            arbustos.append((x + lado * 3.8, y - 2.2 + rnd.uniform(-0.4, 0.4)))
    for i, (x, y) in enumerate(arbustos):
        mm.importar('arbusto-flores', x, y, rnd.uniform(1.3, 1.8), giro=rnd.uniform(0, 360), rotulo=f'{grupo}-arb{i}')
    for i, (x, y) in enumerate(arvores):
        m = 'arvore-redonda' if rnd.random() < 0.6 else 'arvore-alta'
        mm.importar(m, x, y, rnd.uniform(4.6, 6.6), eixo='altura', giro=rnd.uniform(0, 360), rotulo=f'{grupo}-arv{i}')
    return [(x, y) for _, x, y, _ in casas] + arvores


# Enfeites da praça: uma camada para cada (ficam na frente da calçada 2)
PRACA = [  # nome, modelo, x, dy (em relação ao centro da praça), tamanho, eixo, giro
    ('praca-arv-1', 'arvore-redonda', -8.4, -3.4, 5.0, 'altura', 30),
    ('praca-arv-2', 'arvore-alta', 8.4, -3.4, 5.6, 'altura', 120),
    ('praca-arv-3', 'arvore-alta', -8.6, 3.6, 5.4, 'altura', 200),
    ('praca-arv-4', 'arvore-redonda', 8.6, 3.6, 4.8, 'altura', 300),
    ('praca-banco-1', 'banco-praca', -4.2, 3.8, 2.6, 'largura', 0),
    ('praca-banco-2', 'banco-praca', 4.2, 3.8, 2.6, 'largura', 0),
    ('praca-flor-1', 'arbusto-flores', -4.4, -3.0, 1.6, 'largura', 40),
    ('praca-flor-2', 'arbusto-flores', 4.4, -3.0, 1.6, 'largura', 160),
    ('praca-poste-1', 'poste-luz', -11.6, 4.8, 4.0, 'altura', 0),
    ('praca-poste-2', 'poste-luz', 11.6, 4.8, 4.0, 'altura', 0),
]
