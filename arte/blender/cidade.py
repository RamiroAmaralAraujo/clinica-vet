"""A cidadezinha em volta da clínica: chão (ruas, calçadas, praça), prédios e casas da Meshy.

O terreno da clínica (o "lote", x -11.5..11.5, y -1.6..18.6) continua o mesmo de mundo.py/mundo_meshy.py;
em volta dele a cidade se estende para além do que a câmera do jogo mostra (não aparece beirada).
Os prédios, casas e árvores são peças soltas (cidade_pecas.py) que o jogo espalha pelos quarteirões.

O desenho das ruas, calçadas, vagas e faixas vem do mapa de ladrilhos src/data/cidadeMapa.json, o mesmo que o jogo usa
para decidir por onde passam carros e pedestres: mudou lá, renderize o chão de novo (chao_cidade.py).
"""
import json
import math
import os

import bpy

import lib
import mundo_meshy as mm
from lib import caixa, cilindro, esfera, mat

R = math.radians
CIDADE = os.path.join(lib.RAIZ, 'arte', 'meshy', 'cidade')

# lote da clínica
LX0, LX1, LY0, LY1 = -11.5, 11.5, -1.6, 18.6

# vaga junto da calçada da clínica (a van fica nela)
VAGA_Y = -4.1
CANTO = 115                 # meia largura do chão (bem além da câmera)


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
            x = math.ceil((max(x0, -CANTO) + 1.2) / 1.6) * 1.6
            while x < min(x1, CANTO) - 1.1:
                junta(x - 0.025, x + 0.025, y0 + 0.16, y0 + baixo)
                junta(x - 0.025, x + 0.025, y1 - alto, y1 - 0.16)
                x += 1.6
            y = math.ceil((max(y0, -CANTO) + 1.2) / 1.6) * 1.6
            while y < min(y1, CANTO) - 1.1:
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
        if t == 'a' and any(abs(x0 - q[2]) < 0.01 and q[3] == y0 for q in ladrilhos('ZX')):
            p.append(placa(f'Parada{len(p)}', ret(x0 + 0.35, x0 + 0.65, y0 + 0.15, y1 - 0.15), *z, c['faixa']))
        if t == 'b' and any(abs(x1 - q[1]) < 0.01 and q[3] == y0 for q in ladrilhos('ZX')):
            p.append(placa(f'Parada{len(p)}', ret(x1 - 0.65, x1 - 0.35, y0 + 0.15, y1 - 0.15), *z, c['faixa']))
    for t, x0, x1, y0, y1 in ladrilhos('R'):  # tracejado branco das ruas sem trânsito
        deitada = (y0, y1) in ruas_y
        if not deitada and (x0, x1) not in ruas_x:
            continue  # beirada da rua principal junto da esquina
        a, b, meio = (x0, x1, (y0 + y1) / 2) if deitada else (y0, y1, (x0 + x1) / 2)
        a, b = max(a, -CANTO) + 0.8, min(b, CANTO) - 0.8
        m = max(1, round((b - a) / 2.4))
        passo = (b - a) / m
        for k in range(m):
            q = a + passo * (k + 0.5)
            r = ret(q - 0.55, q + 0.55, meio - 0.06, meio + 0.06) if deitada else ret(meio - 0.06, meio + 0.06, q - 0.55, q + 0.55)
            p.append(placa(f'Branca{len(p)}', r, *z, c['faixa']))
    return p + praca(c)


def praca(c):
    """A praça da cidade, na frente da clínica: duas rodas (chafariz e árvore de Natal), caminhos e canteiros nas pontas."""
    pq = [q[1:] for q in ladrilhos('P')]
    px0, px1, py0, py1 = pq[0][0], pq[-1][1], pq[0][2], pq[0][3]
    p = [placa('Praca', ret(px0, px1, py0, py1), 0.0, Z_CALCADA - 0.01, c['praca'])]
    z = Z_CALCADA - 0.01
    # piso em quadros
    for k in range(1, 12):
        x = px0 + (px1 - px0) * k / 12
        p.append(placa(f'PisoV{k}', ret(x - 0.03, x + 0.03, py0, py1), z, z + 0.004, c['junta']))
    for k in range(1, 9):
        y = py0 + (py1 - py0) * k / 9
        p.append(placa(f'PisoH{k}', ret(px0, px1, y - 0.03, y + 0.03), z, z + 0.004, c['junta']))
    # tapete claro da faixa de pedestres até o meio
    p.append(placa('Passeio', ret(-1.5, 1.5, py0, py1), z, z + 0.02, c['laje']))
    for i, (x0, x1, y0, y1) in enumerate(CANTEIROS):
        p.append(placa(f'BordaCanteiro{i}', arredondado(x0, x1, y0, y1, 0.9), 0.0, z + 0.14, c['pedra']))
        p.append(placa(f'CanteiroPraca{i}', arredondado(x0 + 0.22, x1 - 0.22, y0 + 0.22, y1 - 0.22, 0.7), 0.0, z + 0.17, c['canteiro']))
    for i, (x, y, r) in enumerate((RODA_FONTE, RODA_ARVORE)):
        p.append(cilindro(f'RodaA{i}', (x, y, z), r, 0.06, c['pedra'], bevel=0.02, verts=72))
        p.append(cilindro(f'RodaB{i}', (x, y, z + 0.01), r - 0.35, 0.07, c['laje'], bevel=0.02, verts=72))
        p.append(cilindro(f'RodaC{i}', (x, y, z + 0.02), r - 0.9, 0.07, c['praca'], bevel=0.02, verts=72))
    return p


# praça: as duas rodas (x, y, raio) e os canteiros (x0, x1, y0, y1). O jogo usa os mesmos lugares em src/data/cidadeLugares.ts
RODA_FONTE, RODA_ARVORE = (5.4, -19.6, 4.3), (-5.4, -19.6, 3.6)
CANTEIROS = [(-11.0, -2.6, -14.2, -11.2), (2.6, 11.0, -14.2, -11.2), (-11.0, -2.6, -28.0, -25.0), (2.6, 11.0, -28.0, -25.0)]


def _larg_calcada(borda, lado):
    """Largura da calçada que encosta nesta borda do quarteirão (as da rua principal são mais largas)."""
    k = LINS.index(borda) if borda in LINS else None
    if k in (None, 0, len(LINS) - 1):
        return 0.6  # beira do mundo, fora da câmera
    return abs(LINS[k] - LINS[k - 1 if lado == 'baixo' else k + 1])


def fonte():
    """Chafariz da praça: modelo da Meshy (bacia de pedra e terracota, água turquesa, dois andares e pombinhos)."""
    return mm.importar('fonte', 0, 0, 6.2, pasta=CIDADE, rotulo='Fonte')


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


MODELOS = ['casa-azul', 'casa-amarela', 'predio', 'padaria', 'lojinha']
