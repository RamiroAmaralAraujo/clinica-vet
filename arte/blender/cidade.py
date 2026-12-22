"""A cidadezinha em volta da clínica: chão (ruas, calçadas, praça), prédios e casas da Meshy.

O terreno da clínica (o "lote", x -11.5..11.5, y -1.6..18.6) continua o mesmo de mundo.py/mundo_meshy.py;
em volta dele a cidade se estende para além do que a câmera do jogo mostra (não aparece beirada).

O desenho das ruas, calçadas, vagas e faixas vem do mapa de ladrilhos src/data/cidadeMapa.json, o mesmo que o jogo usa
para decidir por onde passam carros e pedestres: mudou lá, renderize o chão de novo (mundo_camadas.py -- cidade-chao).
"""
import json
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

# vaga junto da calçada da clínica (a van fica nela), ruas laterais em ±x e ruas de trás e da frente
VAGA_Y = -4.1
RUA_LAT_X, LARG_RUA_LAT = 14.5, 3.4
RUA_FUNDO_Y, RUA_FRENTE_Y = 21.0, -24.6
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
        'junta': mat('JuntaCalcada', '#d6c6b2', rug=0.9),
        'faixa': mat('FaixaBranca', '#ffffff', rug=0.6),
        'amarela': mat('FaixaAmarela', '#ffcf3a', rug=0.6),
        'praca': mat('PisoPraca', '#f7d6a0', rug=0.8, brilho=0.1),
        'laje': mat('LajePraca', '#fbe8c6', rug=0.8),
        'agua': mat('AguaFonte', '#47c6f0', rug=0.08, brilho=0.8),
        'pedra': mat('PedraFonte', '#e9e2f5', rug=0.5),
        'canteiro': _ruido(mat('Canteiro', '#4fb848', rug=0.85, brilho=0.0), '#7bd65a', 0.8, 0.6),
    }


# ---------------------------------------------------------------- chão, a partir do mapa de ladrilhos

MAPA_LADRILHOS = json.load(open(os.path.join(lib.RAIZ, 'src', 'data', 'cidadeMapa.json'), encoding='utf-8'))
COLS, LINS, LADRILHOS = (MAPA_LADRILHOS[k] for k in ('colunas', 'linhas', 'ladrilhos'))
Z_RUA, Z_CALCADA, RAIO_ESQUINA = 0.04, 0.16, 1.0


def ladrilhos(tipos):
    """(tipo, x0, x1, y0, y1) de cada ladrilho desses tipos."""
    for j, linha in enumerate(LADRILHOS):
        for i, t in enumerate(linha):
            if t in tipos:
                yield t, COLS[i], COLS[i + 1], LINS[j + 1], LINS[j]


def _vaos(cortes, tem_rua):
    """Trechos entre as ruas (quarteirões) e as próprias ruas, num eixo."""
    quadras, ruas, ini = [], [], None
    for k in range(len(cortes) - 1):
        lista, outra = (ruas, quadras) if tem_rua(k) else (quadras, ruas)
        a, b = sorted((cortes[k], cortes[k + 1]))
        junta = lista and k and tem_rua(k) == tem_rua(k - 1)
        if junta:
            lista[-1] = (min(a, lista[-1][0]), max(b, lista[-1][1]))
        else:
            lista.append((a, b))
    return quadras, ruas


def placa(nome, contorno, z0, z1, material, furo=None):
    """Placa de lados retos e faces planas (sem o degradê das normais suaves); `furo` abre o miolo."""
    me = bpy.data.meshes.new(nome)
    n = len(contorno)
    vs = [(x, y, z) for z in (z0, z1) for x, y in contorno]
    fs = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if furo:
        vs += [(x, y, z) for z in (z0, z1) for x, y in furo]  # mesmo número de pontos do contorno
        fs += [(n + i, n + (i + 1) % n, 3 * n + (i + 1) % n, 3 * n + i) for i in range(n)]
        fs += [(2 * n + (i + 1) % n, 2 * n + i, 3 * n + i, 3 * n + (i + 1) % n) for i in range(n)]
    else:
        fs.append(tuple(range(n, 2 * n)))
    me.from_pydata(vs, [], fs)
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(material)
    return o


def ret(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def arredondado(x0, x1, y0, y1, r, passos=8):
    """Retângulo de esquinas redondas, sempre com 4 * (passos + 1) pontos."""
    out = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(passos + 1):
            a = R(a0 + 90 * k / passos)
            out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def _zebra(x0, x1, y0, y1, ao_longo_x, c, nome):
    """Listras brancas no sentido em que os carros andam."""
    p = []
    a, b = (y0, y1) if ao_longo_x else (x0, x1)
    n = max(3, round((b - a) / 0.68))
    passo = (b - a) / n
    for k in range(n):
        m = a + passo * (k + 0.5)
        r = ret(x0 + 0.12, x1 - 0.12, m - passo * 0.29, m + passo * 0.29) if ao_longo_x else ret(m - passo * 0.29, m + passo * 0.29, y0 + 0.12, y1 - 0.12)
        p.append(placa(f'{nome}{k}', r, Z_RUA, Z_RUA + 0.012, c['faixa']))
    return p


def chao():
    """Chão inteiro da cidade (sem o lote da clínica, que vem por cima em chao_lote)."""
    c = _cores()
    p = [placa('ChaoCidade', ret(-CANTO, CANTO, -CANTO, CANTO), -0.2, 0.0, c['grama'])]
    quadras_x, ruas_x = _vaos(COLS, lambda k: LADRILHOS[0][k] == 'R')
    quadras_y, ruas_y = _vaos(LINS, lambda k: LADRILHOS[k][0] in 'RVab')
    # o asfalto passa por baixo da beirada da calçada: aparece na esquina redonda
    for k, (a, b) in enumerate(ruas_y):
        p.append(placa(f'RuaX{k}', ret(-CANTO, CANTO, a - 0.6, b + 0.6), -0.02, Z_RUA, c['asfalto']))
    for k, (a, b) in enumerate(ruas_x):
        p.append(placa(f'RuaY{k}', ret(a - 0.6, b + 0.6, -CANTO, CANTO), -0.02, Z_RUA - 0.002, c['asfalto']))
    # cada quarteirão: meio-fio, calçada em volta com as juntas do piso, e o miolo de grama
    larg_x = COLS[2] - COLS[1]
    for i, (x0, x1) in enumerate(quadras_x):
        for j, (y0, y1) in enumerate(quadras_y):
            baixo, alto = _larg_calcada(y0, 'baixo'), _larg_calcada(y1, 'alto')
            dentro = (x0 + larg_x, x1 - larg_x, y0 + baixo, y1 - alto)
            fora = arredondado(x0, x1, y0, y1, RAIO_ESQUINA)
            fio = arredondado(x0 + 0.16, x1 - 0.16, y0 + 0.16, y1 - 0.16, RAIO_ESQUINA - 0.16)
            p.append(placa(f'MeioFio{i}{j}', fora, -0.02, Z_CALCADA - 0.01, c['meiofio'], furo=fio))
            p.append(placa(f'Calcada{i}{j}', fio, -0.02, Z_CALCADA, c['calcada'], furo=arredondado(*dentro, 0.02)))
            def junta(a, b, d, e):
                p.append(placa(f'Junta{len(p)}', ret(a, b, d, e), Z_CALCADA, Z_CALCADA + 0.003, c['junta']))
            x = math.ceil((max(x0, -50) + 1.2) / 1.6) * 1.6
            while x < min(x1, 50) - 1.1:
                junta(x - 0.025, x + 0.025, y0 + 0.16, y0 + baixo)
                junta(x - 0.025, x + 0.025, y1 - alto, y1 - 0.16)
                x += 1.6
            y = math.ceil((max(y0, -50) + 1.2) / 1.6) * 1.6
            while y < min(y1, 50) - 1.1:
                junta(x0 + 0.16, x0 + larg_x, y - 0.025, y + 0.025)
                junta(x1 - larg_x, x1 - 0.16, y - 0.025, y + 0.025)
                y += 1.6
    # pintura do asfalto
    z = (Z_RUA, Z_RUA + 0.01)
    for t, x0, x1, y0, y1 in ladrilhos('F'):
        lateral = (x0, x1) in ruas_x
        p += _zebra(x0, x1, y0, y1, not lateral, c, f'Faixa{len(p)}-')
    for t, x0, x1, y0, y1 in ladrilhos('b'):  # a linha amarela separa as duas mãos
        m = max(1, round((x1 - x0) / 2.4))
        passo = (x1 - x0) / m
        for k in range(m):
            cx = x0 + passo * (k + 0.5)
            p.append(placa(f'Amarela{len(p)}', ret(cx - 0.65, cx + 0.65, y1 - 0.08, y1 + 0.08), *z, c['amarela']))
    for t, x0, x1, y0, y1 in ladrilhos('V'):  # vagas de 4,6: a linha da rua e as divisões
        m = max(1, int((x1 - x0) / 4.6))
        larg = (x1 - x0) / m
        p.append(placa(f'VagaLinha{len(p)}', ret(x0, x1, y0 - 0.05, y0 + 0.05), *z, c['faixa']))
        for k in range(m + 1):
            cx = x0 + larg * k
            p.append(placa(f'VagaDiv{len(p)}', ret(cx - 0.05, cx + 0.05, y0, y1), *z, c['faixa']))
    zs = [q[1:] for q in ladrilhos('Z')]
    zx0, zx1, zy0, zy1 = zs[0][0], zs[0][1], min(q[2] for q in zs), max(q[3] for q in zs)
    p += _zebra(zx0, zx1, zy0 + 0.1, zy1 - 0.1, True, c, 'Zebra')
    for t, x0, x1, y0, y1 in ladrilhos('ab'):  # onde o carro para: antes da zebra e dos cruzamentos
        if t == 'a' and any(abs(x0 - q[2]) < 0.01 for q in ladrilhos('ZX')):
            p.append(placa(f'Parada{len(p)}', ret(x0 + 0.35, x0 + 0.65, y0 + 0.15, y1 - 0.15), *z, c['faixa']))
        if t == 'b' and any(abs(x1 - q[1]) < 0.01 for q in ladrilhos('ZX')):
            p.append(placa(f'Parada{len(p)}', ret(x1 - 0.65, x1 - 0.35, y0 + 0.15, y1 - 0.15), *z, c['faixa']))
    for t, x0, x1, y0, y1 in ladrilhos('R'):  # tracejado branco das ruas sem trânsito
        deitada = (y0, y1) in ruas_y
        if not deitada and (x0, x1) not in ruas_x:
            continue  # beirada da rua principal junto da esquina
        a, b, meio = (x0, x1, (y0 + y1) / 2) if deitada else (y0, y1, (x0 + x1) / 2)
        a, b = max(a, -50) + 0.8, min(b, 50) - 0.8
        m = max(1, round((b - a) / 2.4))
        passo = (b - a) / m
        for k in range(m):
            q = a + passo * (k + 0.5)
            r = ret(q - 0.55, q + 0.55, meio - 0.06, meio + 0.06) if deitada else ret(meio - 0.06, meio + 0.06, q - 0.55, q + 0.55)
            p.append(placa(f'Branca{len(p)}', r, *z, c['faixa']))
    # praça na frente da clínica, do outro lado da rua
    pq = [q[1:] for q in ladrilhos('P')]
    px0, px1, py0, py1 = pq[0][0], pq[-1][1], pq[0][2], pq[0][3]
    p.append(placa('Praca', ret(px0, px1, py0, py1), 0.0, 0.12, c['praca']))
    cy = (py0 + py1) / 2
    for i, (dx, dy) in enumerate(((-1, -1), (-1, 1), (1, -1), (1, 1))):
        p.append(caixa(f'CanteiroPraca{i}', (dx * 6.2, cy + dy * 3.2, 0.14), (6.4, 3.6, 0.16), c['canteiro'], bevel=0.12))
        p.append(caixa(f'BordaCanteiro{i}', (dx * 6.2, cy + dy * 3.2, 0.1), (6.8, 4.0, 0.14), c['laje'], bevel=0.06))
    p.append(cilindro('Roda', (0, cy, 0.13), 3.0, 0.08, c['laje'], bevel=0.02, verts=64))
    return p


def _larg_calcada(borda, lado):
    """Largura da calçada que encosta nesta borda do quarteirão (as da rua principal são mais largas)."""
    k = LINS.index(borda) if borda in LINS else None
    if k in (None, 0, len(LINS) - 1):
        return 0.6  # beira do mundo, fora da câmera
    return abs(LINS[k] - LINS[k - 1 if lado == 'baixo' else k + 1])


def fonte(cy=None):
    """Chafariz da praça: modelo da Meshy (bacia de pedra e terracota, água turquesa, dois andares e pombinhos)."""
    cy = cy if cy is not None else praca_centro()[1]
    return mm.importar('fonte', 0, cy, 5.2, pasta=CIDADE, rotulo='Fonte')


def praca_centro():
    py0, py1 = RUA_FRENTE_Y + LARG_RUA_LAT / 2 + 1.2, -10.6
    return 0.0, (py0 + py1) / 2


def chao_lote(verde, vazio=False):
    """Grama do terreno da clínica, por cima do chão da cidade (seca antes da reforma do jardim).

    `vazio`: só a grama, sem as lajes e sem a terra batida (o terreno do modo construção)."""
    grama = mat('Grama' if verde else 'GramaSeca', '#52c24c' if verde else '#a9b06a', rug=0.85, brilho=0.0)
    _ruido(grama, '#7ed359' if verde else '#c2b77a', 0.3, 0.55)
    p = [caixa('Lote', ((LX0 + LX1) / 2, (LY0 + LY1) / 2, 0.02), (LX1 - LX0, LY1 - LY0, 0.08), grama, bevel=0.04)]
    if vazio:
        return p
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
