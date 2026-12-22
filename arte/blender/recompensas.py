"""Prêmios e recompensas: cesta de doações, cadeia das moedas e ícones novos do HUD."""
import math
import random

import bpy

from lib import _cache, aplicar, caixa, cilindro, esfera, juntar, mat, toro, torno, tubo_curva  # noqa: F401
from itens import AZUL, BRANCO, DOURADO, ROXO, VERDE, VERMELHO, vidro
from extras import _poligono

R = math.radians
ROXO_MARCA = '#8859B1'
ROXO_ESCURO = '#6E4592'
CIANO = '#42C9E0'


# ======================= PEÇAS COMUNS =======================

def _ouro():
    return mat('OuroMoeda', '#ffc42e', metal=0.6, rug=0.24, brilho=0.5)


def _ouro_escuro():
    return mat('OuroEscuro', '#e8970f', metal=0.55, rug=0.3)


def _mover(raiz, loc=(0, 0, 0), rot=(0, 0, 0), esc=1.0):
    raiz.location = loc
    raiz.rotation_euler = rot
    raiz.scale = (esc, esc, esc)
    return raiz


def _pata(material, esc=1.0, nome='Pata'):
    """Patinha virada para a frente (-Y), centrada na origem."""
    p = [esfera(f'{nome}Almofada', (0, 0, -0.15), 0.27, (1.1, 0.3, 0.85), material)]
    for i, (x, z) in enumerate([(-0.33, 0.1), (-0.12, 0.3), (0.12, 0.3), (0.33, 0.1)]):
        p.append(esfera(f'{nome}Dedo{i}', (x, 0, z), 0.115, (1, 0.35, 1.2), material))
    return _mover(juntar(nome, p), esc=esc)


def _moeda(loc=(0, 0, 0), rot=(0, 0, 0), esc=1.0, i=0, pata=True):
    """Moeda deitada (face para +Z), com aro e patinha em relevo."""
    escuro = _ouro_escuro()
    p = [cilindro(f'Moeda{i}', (0, 0, 0), 1.0, 0.3, _ouro(), bevel=0.08, verts=64),
         toro(f'Aro{i}', (0, 0, 0.14), 0.8, 0.05, escuro)]
    if pata:
        pt = _pata(escuro, 1.15, f'PataMoeda{i}')
        pt.location = (0, 0, 0.15)
        pt.rotation_euler = (R(-90), 0, 0)
        p.append(pt)
    return _mover(juntar(f'MoedaInteira{i}', p), loc, rot, esc)


def _estrela(nome, raio, espessura, material, bevel=0.06):
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = raio if i % 2 == 0 else raio * 0.5
        pts.append((math.cos(a) * rr, math.sin(a) * rr))
    return _poligono(nome, pts, espessura, material, bevel=bevel)


def _malha(nome, verts, faces, materiais, indices=None, suave=True):
    me = bpy.data.meshes.new(nome)
    me.from_pydata(verts, [], faces)
    for m in materiais:
        me.materials.append(m)
    for k, f in enumerate(me.polygons):
        f.use_smooth = suave
        if indices:
            f.material_index = indices[k]
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    return o


def _laco(material, loc, esc=1.0):
    """Laço de fita virado para a frente."""
    p = []
    for lado in (-1, 1):
        p.append(toro(f'Laco{lado}', (lado * 0.36, 0, 0.06), 0.27, 0.12, material, rot=(R(90), R(lado * -20), 0), escala=(1.25, 0.85, 1)))
        p.append(caixa(f'Ponta{lado}', (lado * 0.2, 0.02, -0.42), (0.2, 0.08, 0.62), material, rot=(0, R(lado * -22), 0), bevel=0.035))
    p.append(esfera('No', (0, -0.06, 0), 0.2, (1, 0.8, 1), material))
    return _mover(juntar('LacoFita', p), loc, esc=esc)


# ======================= CESTA DE DOAÇÕES =======================

def cesta():
    vime = mat('Vime', '#e0a055', rug=0.55, brilho=0.25)
    vime2 = mat('VimeEscuro', '#c47f38', rug=0.6, brilho=0.2)
    fita = mat('FitaRoxa', '#9b5fd0', rug=0.3, brilho=0.55)
    ex = 1.25
    p = [torno('Miolo', [(1.0, 1.1 * ex, 1.1, 0), (0.5, 1.0 * ex, 1.0, 0), (0.0, 0.86 * ex, 0.86, 0)], mat('VimeFundo', '#8f5a26', rug=0.8), subdiv=0)]
    # trama: cada fileira ondula ao contrário da vizinha
    n, linhas = 22, 6
    for k in range(linhas):
        z = 0.08 + k * 0.18
        raio = 0.92 + 0.24 * z
        pts = []
        for j in range(n * 4):
            a = 2 * math.pi * j / (n * 4)
            rr = raio + 0.06 * math.cos(n / 2 * a * 2 + (math.pi if k % 2 else 0))
            pts.append((math.cos(a) * rr * ex, math.sin(a) * rr, z))
        t = tubo_curva(f'Trama{k}', pts, 0.1, vime if k % 2 else vime2)
        t.data.splines[0].use_cyclic_u = True
        p.append(t)
    for i, (z, r) in enumerate([(0.0, 0.95), (1.14, 1.22)]):
        p.append(toro(f'Borda{i}', (0, 0, z), r, 0.13, vime, escala=(ex, 1, 1)))
    # alça
    alca = [(math.cos(R(a)) * 1.5, 0.1, 1.1 + math.sin(R(a)) * 1.75) for a in range(0, 181, 15)]
    p.append(tubo_curva('Alca', alca, 0.12, vime))
    p.append(tubo_curva('AlcaFita', [(x, y - 0.02, z) for x, y, z in alca[4:9]], 0.15, fita))
    # suprimentos
    # atadura: rolo com espiral, furo e a ponta caindo por cima da borda
    gaze = mat('Rolo', '#fff6e8', rug=0.75)
    dobra = mat('RoloDobra', '#dcc09a', rug=0.8)
    rolo = [cilindro('RoloCorpo', (0, 0, 0), 0.52, 0.6, gaze, rot=(R(90), 0, 0), bevel=0.06),
            cilindro('RoloFuro', (0, -0.3, 0), 0.13, 0.05, mat('RoloFuro', '#a9814f', rug=0.8), rot=(R(90), 0, 0), bevel=0.01)]
    for k, r in enumerate((0.23, 0.33, 0.43)):
        rolo.append(toro(f'Volta{k}', (0, -0.3, 0), r, 0.02, dobra, rot=(R(90), 0, 0)))
    p.append(_mover(juntar('Atadura', rolo), (-0.74, -0.3, 1.52), (R(-14), 0, R(-10))))
    p.append(cilindro('Frasco', (0.12, 0.2, 1.65), 0.4, 1.05, mat('FrascoAzul', '#37b4ee', rug=0.2, brilho=0.7), rot=(0, R(4), 0), bevel=0.12))
    p.append(cilindro('Rotulo', (0.12, 0.2, 1.62), 0.415, 0.42, mat('Rotulo', BRANCO, rug=0.45), rot=(0, R(4), 0), bevel=0.02))
    p.append(cilindro('TampaFrasco', (0.17, 0.2, 2.28), 0.31, 0.26, mat('TampaFrasco', BRANCO, rug=0.35, brilho=0.4), rot=(0, R(4), 0), bevel=0.06))
    cruz = mat('Cruz', VERMELHO, rug=0.35)
    p.append(caixa('CruzV', (0.06, -0.21, 1.62), (0.09, 0.05, 0.27), cruz, bevel=0.015))
    p.append(caixa('CruzH', (0.06, -0.21, 1.62), (0.27, 0.05, 0.09), cruz, bevel=0.015))
    p.append(esfera('Bola', (0.86, -0.2, 1.48), 0.46, material=mat('BolaVermelha', '#ff5263', rug=0.3, brilho=0.6)))
    p.append(toro('BolaFaixa', (0.86, -0.2, 1.48), 0.445, 0.05, mat('BolaFaixa', '#ffd84a', rug=0.35), rot=(R(25), R(35), 0)))
    p.append(_laco(fita, (-0.1, -1.36, 0.72), 1.15))
    return juntar('CestaDoacoes', p)


# ======================= MOEDAS =======================

def moedas1():
    return juntar('Moedas1', [_moeda((0, 0, 0), (R(78), 0, 0), i=0)])


def moedas2():
    return juntar('Moedas2', [
        _moeda((-0.85, 0.15, 0.15), (0, 0, R(20)), i=0),
        _moeda((0.75, 0.3, 0.15), (0, 0, R(-30)), i=1),
        _moeda((0.0, -0.35, 0.72), (R(38), R(6), R(8)), i=2)])


def moedas3():
    random.seed(5)
    p = []
    k = 0
    for x, y, n in [(-0.95, 0.35, 5), (0.35, 0.75, 9), (1.0, -0.75, 3), (-0.35, -0.95, 2)]:
        for j in range(n):
            p.append(_moeda((x + random.uniform(-0.07, 0.07), y + random.uniform(-0.07, 0.07), 0.12 + j * 0.26),
                            (0, 0, R(random.uniform(-25, 25))), 0.8, k, pata=j == n - 1))
            k += 1
    return juntar('Moedas3', p)


def moedas4():
    """Bolsinha roxa cheia de moedas."""
    pano = mat('BolsaPano', '#9b5fd0', rug=0.55, brilho=0.25, sss=0.05)
    dentro = mat('BolsaDentro', '#5b3480', rug=0.7)
    corda = mat('BolsaCorda', '#ffd257', rug=0.35, brilho=0.4)
    p = [torno('Bolsa', [(1.95, 0.8, 0.72, 0), (1.72, 0.6, 0.54, 0), (1.5, 0.62, 0.56, 0), (1.15, 1.02, 0.9, 0),
                         (0.62, 1.32, 1.12, 0), (0.2, 1.18, 1.0, 0), (0.0, 0.8, 0.7, 0)], pano)]
    # babado da boca
    for i in range(12):
        a = 2 * math.pi * i / 12
        p.append(esfera(f'Babado{i}', (math.cos(a) * 0.72, math.sin(a) * 0.66, 1.92), 0.2, (1, 1, 0.85), pano))
    p.append(cilindro('Boca', (0, 0, 2.02), 0.62, 0.06, dentro, bevel=0.02))
    p.append(toro('Cordao', (0, 0, 1.6), 0.62, 0.09, corda, escala=(1, 0.92, 1)))
    for lado in (-1, 1):
        p.append(tubo_curva(f'Ponta{lado}', [(0, -0.6, 1.6), (lado * 0.2, -0.78, 1.5), (lado * 0.36, -0.98, 1.2)], 0.06, corda))
        p.append(esfera(f'Pingo{lado}', (lado * 0.38, -1.02, 1.12), 0.12, material=corda))
    p.append(_moeda((-0.22, -0.05, 2.12), (R(65), R(18), 0), 0.46, 1))
    p.append(_moeda((0.26, 0.08, 2.1), (R(72), R(-20), 0), 0.46, 2))
    pt = _pata(corda, 1.15, 'PataBolsa')
    p.append(_mover(pt, (0, -1.1, 0.74), (R(-6), 0, 0), 1.0))
    # moedas na frente
    p.append(_moeda((1.05, -1.05, 0.1), (0, 0, R(-20)), 0.55, 3))
    p.append(_moeda((-1.15, -0.95, 0.1), (0, 0, R(25)), 0.55, 4))
    p.append(_moeda((1.3, -0.85, 0.42), (R(28), R(-14), 0), 0.55, 5))
    return juntar('Moedas4', p)


def moedas5():
    """Bauzinho aberto, transbordando de moedas."""
    random.seed(11)
    madeira = mat('BauMadeira', '#b8733a', rug=0.55, brilho=0.25)
    tampa_m = mat('BauTampa', '#c98a4b', rug=0.5, brilho=0.3)
    faixa = mat('BauFaixa', ROXO_MARCA, rug=0.3, brilho=0.5)
    ouro = _ouro()
    p = [caixa('Corpo', (0, 0, 0.5), (2.2, 1.5, 1.0), madeira, bevel=0.1),
         caixa('Borda', (0, 0, 0.98), (2.28, 1.58, 0.12), faixa, bevel=0.04)]
    for x in (-0.8, 0.8):
        p.append(caixa(f'Faixa{x}', (x, 0, 0.5), (0.24, 1.56, 1.04), faixa, bevel=0.04))
    p.append(caixa('Fecho', (0, -0.79, 0.86), (0.46, 0.12, 0.46), ouro, bevel=0.06))
    p.append(_mover(_pata(mat('BauPata', '#ffffff', rug=0.3), 1, 'PataFecho'), (0, -0.87, 0.84), esc=0.42))
    # tampa aberta para trás (gira na dobradiça)
    t = [caixa('Tampa', (0, -0.76, 0.3), (2.26, 1.52, 0.6), tampa_m, bevel=0.24, segs=6),
         caixa('ForroTampa', (0, -0.76, -0.01), (1.9, 1.16, 0.06), mat('Forro', ROXO_ESCURO, rug=0.7), bevel=0.03)]
    for x in (-0.8, 0.8):
        t.append(caixa(f'FaixaTampa{x}', (x, -0.76, 0.3), (0.24, 1.58, 0.66), faixa, bevel=0.22, segs=6))
    p.append(_mover(juntar('TampaAberta', t), (0, 0.76, 1.04), (R(-98), 0, 0)))
    # monte de moedas
    p.append(esfera('Monte', (0, 0, 0.95), 1.0, (0.98, 0.62, 0.5), _ouro_escuro()))
    k = 0
    for anel, qtd, z, inc in [(0.72, 10, 1.14, 32), (0.4, 7, 1.36, 20), (0.0, 1, 1.52, 8)]:
        for j in range(qtd):
            a = 2 * math.pi * j / qtd + random.uniform(-0.15, 0.15)
            x, y = math.cos(a) * anel * 1.05, math.sin(a) * anel * 0.68
            p.append(_moeda((x, y, z + random.uniform(-0.03, 0.05)),
                            (R(inc) * -math.sin(a) * -1 * -1, R(inc) * math.cos(a), R(random.uniform(-30, 30))), 0.38, k))
            k += 1
    p.append(_moeda((0.12, -0.32, 1.62), (R(66), R(10), 0), 0.42, 40))
    p.append(_moeda((-1.0, -1.15, 0.07), (0, 0, R(15)), 0.42, 41))
    p.append(_moeda((1.05, -1.1, 0.07), (0, 0, R(-25)), 0.42, 42))
    return juntar('Moedas5', p)


# ======================= HUD =======================

def cofre():
    """Cofrinho em forma de salsicha gorducho, com fenda e uma moeda entrando."""
    pelo = mat('CofrePelo', '#c9742f', rug=0.22, brilho=0.7)
    escuro = mat('CofreOrelha', '#8a4517', rug=0.25, brilho=0.65)
    claro = mat('CofreClaro', '#f3b878', rug=0.25, brilho=0.6)
    preto = mat('CofrePreto', '#2a1a22', rug=0.12, brilho=0.9)
    branco = mat('CofreBrilho', '#ffffff', rug=0.2, emissao=0.6)
    p = [esfera('Corpo', (0.25, 0, 1.0), 0.82, (1.55, 1.0, 0.95), pelo),
         esfera('Barriga', (0.25, -0.05, 0.82), 0.78, (1.45, 0.98, 0.85), claro)]
    for x in (-0.5, 1.05):
        for y in (-0.42, 0.42):
            p.append(cilindro(f'Perna{x}{y}', (x, y, 0.28), 0.25, 0.56, pelo, bevel=0.12))
            p.append(esfera(f'Pe{x}{y}', (x - 0.05, y - 0.05, 0.12), 0.28, (1.05, 1.1, 0.55), claro))
    p.append(tubo_curva('Rabo', [(1.4, 0, 1.2), (1.75, 0, 1.4), (1.85, 0, 1.75), (1.7, 0, 2.0)], 0.12, pelo))
    p.append(esfera('RaboPonta', (1.7, 0, 2.0), 0.12, material=pelo))
    # cabeça virada para a frente
    c = [esfera('Cabeca', (0, 0, 0), 0.68, (1, 0.95, 0.95), pelo),
         esfera('Focinho', (0, -0.72, -0.17), 0.36, (0.95, 1.35, 0.78), claro),
         esfera('Nariz', (0, -1.17, -0.02), 0.16, (1.2, 0.8, 0.9), preto),
         tubo_curva('Boca', [(-0.2, -1.06, -0.27), (-0.1, -1.14, -0.33), (0, -1.17, -0.27), (0.1, -1.14, -0.33), (0.2, -1.06, -0.27)], 0.025, preto)]
    for lado in (-1, 1):
        c.append(esfera(f'Olho{lado}', (lado * 0.29, -0.56, 0.17), 0.15, (0.9, 0.6, 1.15), preto))
        c.append(esfera(f'Brilho{lado}', (lado * 0.29 - 0.04, -0.66, 0.24), 0.05, material=branco))
        c.append(esfera(f'Orelha{lado}', (lado * 0.68, 0.02, -0.18), 0.36, (0.45, 0.85, 1.5), escuro, rot=(0, R(lado * -14), 0)))
    p.append(_mover(juntar('CabecaInteira', c), (-0.85, -0.28, 1.72), (0, 0, R(-14))))
    p.append(toro('Coleira', (-0.66, -0.12, 1.2), 0.52, 0.1, mat('Coleira', ROXO_MARCA, rug=0.3, brilho=0.5), rot=(R(12), R(-38), 0)))
    # fenda e moeda
    p.append(caixa('Fenda', (0.5, 0, 1.78), (0.86, 0.17, 0.08), preto, bevel=0.03))
    p.append(_moeda((0.5, 0, 2.12), (R(90), 0, 0), 0.5, 1))
    return juntar('CofreSalsicha', p)


def figurinhas():
    """Envelope de figurinhas metalizado, roxo e ciano, com figurinhas saindo por cima."""
    roxo = mat('FolhaRoxa', '#9a5fd6', metal=0.35, rug=0.25, brilho=0.7)
    ciano = mat('FolhaCiano', '#3fd0ea', metal=0.35, rug=0.25, brilho=0.7)
    w, h, t, nx, nz = 0.92, 1.15, 0.26, 32, 40
    verts, faces, idx = [], [], []
    for s in (-1, 1):
        base = len(verts)
        for j in range(nz + 1):
            v = -1 + 2 * j / nz
            for i in range(nx + 1):
                u = -1 + 2 * i / nx
                esp = t * (max(0, 1 - u ** 4) * max(0, 1 - v ** 6)) ** 0.6 + 0.01
                verts.append((u * w, s * esp, v * h))
        for j in range(nz):
            for i in range(nx):
                a = base + j * (nx + 1) + i
                f = (a, a + 1, a + nx + 2, a + nx + 1)
                faces.append(f if s < 0 else f[::-1])
                idx.append(1 if j < 9 or j >= nz - 5 else 0)
    p = [_malha('Envelope', verts, faces, [roxo, ciano], idx)]
    # beiradas prensadas com dentinhos
    for s in (-1, 1):
        pts = [(-w, s * h * 0.98), (-w, s * (h + 0.17))]
        n = 11
        for i in range(n):
            pts.append((-w + 2 * w * (i + 0.5) / n, s * (h + 0.26)))
            pts.append((-w + 2 * w * (i + 1) / n, s * (h + 0.17)))
        pts.append((w, s * h * 0.98))
        p.append(_poligono(f'Prensa{s}', pts, 0.07, ciano, bevel=0.015))
        for i in range(12):
            p.append(caixa(f'Friso{s}{i}', (-w + 2 * w * (i + 0.5) / 12, -0.04, s * (h + 0.08)), (0.05, 0.03, 0.15), roxo, bevel=0.01))
    p.append(cilindro('Selo', (0, -0.25, 0.1), 0.62, 0.1, mat('SeloBranco', '#ffffff', rug=0.35, brilho=0.4), rot=(R(90), 0, 0), bevel=0.04))
    p.append(toro('SeloAro', (0, -0.29, 0.1), 0.6, 0.045, mat('SeloOuro', DOURADO, metal=0.5, rug=0.25), rot=(R(90), 0, 0)))
    p.append(_mover(_pata(mat('SeloPata', ROXO_MARCA, rug=0.3, brilho=0.5), 1, 'PataSelo'), (0, -0.31, 0.08), esc=1.05))
    # figurinhas atrás
    borda = mat('FigurinhaBorda', '#ffffff', rug=0.4)
    for i, (x, z, g, cor) in enumerate([(-0.42, 1.25, -16, '#ffd23f'), (0.45, 1.3, 14, '#ff7aa8')]):
        f = [caixa('FigBorda', (0, 0, 0), (0.95, 0.05, 1.2), borda, bevel=0.02),
             caixa('FigMiolo', (0, -0.03, 0), (0.78, 0.03, 1.02), mat(f'Fig{i}', cor, rug=0.35, brilho=0.4), bevel=0.01),
             _mover(_estrela('FigEstrela', 0.26, 0.06, borda, 0.02), (0, -0.06, 0.28))]
        p.append(_mover(juntar(f'Figurinha{i}', f), (x, 0.12 + i * 0.07, z), (0, R(g), 0)))
    return juntar('EnvelopeFigurinhas', p)


def trofeu():
    ouro, escuro = _ouro(), _ouro_escuro()
    roxo = mat('TrofeuBase', ROXO_MARCA, rug=0.3, brilho=0.55)
    p = [torno('Taca', [(2.55, 0.98, 0.98, 0), (2.5, 1.0, 1.0, 0), (2.1, 0.98, 0.98, 0), (1.6, 0.82, 0.82, 0), (1.25, 0.5, 0.5, 0),
                        (1.05, 0.2, 0.2, 0), (0.8, 0.16, 0.16, 0), (0.6, 0.3, 0.3, 0), (0.5, 0.55, 0.55, 0)], ouro),
         toro('BordaTaca', (0, 0, 2.52), 0.98, 0.09, ouro),
         cilindro('DentroTaca', (0, 0, 2.53), 0.92, 0.04, escuro, bevel=0.01),
         toro('Anel', (0, 0, 0.98), 0.22, 0.09, ouro),
         cilindro('BaseCima', (0, 0, 0.42), 0.68, 0.2, ouro, bevel=0.06),
         cilindro('Base', (0, 0, 0.12), 0.88, 0.46, roxo, bevel=0.09)]
    for lado in (-1, 1):
        p.append(tubo_curva(f'Alca{lado}', [(lado * 0.92, 0, 2.25), (lado * 1.45, 0, 2.45), (lado * 1.6, 0, 1.85), (lado * 1.2, 0, 1.4), (lado * 0.68, 0, 1.45)], 0.12, ouro))
    # medalha roxa na frente da taça, para a patinha não afundar na curva
    p.append(cilindro('Medalha', (0, -0.9, 1.92), 0.54, 0.22, roxo, rot=(R(84), 0, 0), bevel=0.05))
    p.append(toro('MedalhaAro', (0, -1.0, 1.93), 0.52, 0.05, ouro, rot=(R(84), 0, 0)))
    p.append(_mover(_pata(mat('TrofeuPata', '#ffffff', rug=0.3, brilho=0.5), 1, 'PataTrofeu'), (0, -1.03, 1.91), (R(-6), 0, 0), 0.92))
    p.append(caixa('Plaquinha', (0, -0.87, 0.12), (0.62, 0.08, 0.2), ouro, bevel=0.03))
    return juntar('Trofeu', p)


def calendario():
    papel = mat('CalPapel', '#fffaf2', rug=0.5, brilho=0.2)
    roxo = mat('CalRoxo', ROXO_MARCA, rug=0.3, brilho=0.5)
    ciano = mat('CalCiano', CIANO, rug=0.35, brilho=0.4)
    lav = mat('CalLavanda', '#dcc6f2', rug=0.5)
    prata = mat('CalArgola', '#e3e7ef', metal=0.7, rug=0.2)
    p = [caixa('Costas', (0, 0.12, 1.0), (2.3, 0.2, 2.1), roxo, bevel=0.09),
         caixa('Folha2', (0.03, -0.02, 0.94), (2.12, 0.1, 1.9), mat('CalPapel2', '#e9dff2', rug=0.6), bevel=0.04),
         caixa('Folha', (0, -0.09, 0.98), (2.12, 0.1, 1.9), papel, bevel=0.04),
         caixa('Cabecalho', (0, -0.13, 1.78), (2.16, 0.12, 0.46), ciano, bevel=0.05)]
    for i, x in enumerate((-0.65, 0, 0.65)):
        p.append(toro(f'Argola{i}', (x, -0.05, 2.02), 0.17, 0.05, prata, rot=(0, R(90), 0)))
    # dias em quadradinhos nas laterais e uma patona no meio
    for i in range(5):
        for j in range(4):
            if j == 0 or j == 3 or i in (0, 4):
                p.append(caixa(f'Dia{i}{j}', (-0.8 + i * 0.4, -0.15, 1.36 - j * 0.36), (0.26, 0.05, 0.22), lav, bevel=0.02))
    p.append(cilindro('Marca', (0, -0.16, 0.83), 0.56, 0.06, mat('CalMarca', '#fff0c2', rug=0.5), rot=(R(90), 0, 0), bevel=0.02))
    p.append(_mover(_pata(roxo, 1, 'PataCal'), (0, -0.2, 0.81), esc=1.0))
    p.append(caixa('Pe', (0, 0.25, 0.0), (2.4, 0.95, 0.16), roxo, bevel=0.07))
    return juntar('Calendario', p)


def roleta():
    cores = ['#ff5263', '#ffd23f', '#42C9E0', '#9b5fd0', '#ff9f43', '#5fd068', '#ff7aa8', '#3b8fea']
    p = []
    n = len(cores)
    for i, c in enumerate(cores):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        pts = [(0, 0)] + [(math.cos(a0 + (a1 - a0) * k / 10) * 1.05, math.sin(a0 + (a1 - a0) * k / 10) * 1.05) for k in range(11)]
        p.append(_poligono(f'Fatia{i}', pts, 0.26, mat(f'Fatia{i}', c, rug=0.3, brilho=0.5), bevel=0.015))
    ouro = _ouro()
    p.append(toro('Aro', (0, 0, 0), 1.12, 0.15, ouro, rot=(R(90), 0, 0)))
    luz = mat('Lampada', '#fffbe6', rug=0.2, emissao=0.7)
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        p.append(esfera(f'Lampada{i}', (math.cos(a) * 1.12, -0.14, math.sin(a) * 1.12), 0.075, material=luz))
    p.append(cilindro('Miolo', (0, -0.15, 0), 0.3, 0.16, ouro, rot=(R(90), 0, 0), bevel=0.05))
    p.append(_mover(_estrela('MioloEstrela', 0.2, 0.08, mat('MioloBranco', '#ffffff', rug=0.3), 0.02), (0, -0.26, 0)))
    roxo = mat('RoletaBase', ROXO_ESCURO, rug=0.3, brilho=0.5)
    p.append(_poligono('Suporte', [(-0.6, -1.65), (0.6, -1.65), (0.2, -0.2), (-0.2, -0.2)], 0.2, roxo))
    p[-1].location.y = 0.26
    p.append(caixa('Base', (0, 0.1, -1.68), (1.7, 0.8, 0.24), roxo, bevel=0.09))
    pont = _poligono('Ponteiro', [(-0.24, 1.55), (0.24, 1.55), (0, 0.92)], 0.2, mat('Ponteiro', '#ffffff', rug=0.25, brilho=0.6), bevel=0.05)
    pont.location.y = -0.24
    p.append(pont)
    return juntar('Roleta', p)


def bandeira():
    """Bandeira quadriculada de corrida, tremulando."""
    claro = mat('BandClaro', '#ffffff', rug=0.5, brilho=0.2)
    escuro = mat('BandEscuro', '#3a2454', rug=0.5, brilho=0.25)
    cx, cz, sub = 6, 4, 6
    w, h = 2.3, 1.55
    nx, nz = cx * sub, cz * sub
    verts, faces, idx = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            y = 0.2 * math.sin(u * math.pi * 2.1) * (0.3 + 0.7 * u)
            z = v * h + 0.12 * math.sin(u * math.pi * 1.7)
            verts.append((u * w, y, z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
            idx.append((i // sub + j // sub) % 2)
    pano = _malha('Pano', verts, faces, [claro, escuro], idx)
    s = pano.modifiers.new('Espessura', 'SOLIDIFY')
    s.thickness = 0.07
    s.offset = 0
    _mover(pano, (0.08, 0, 0.55))
    p = [pano,
         cilindro('Mastro', (0, 0, 0.35), 0.09, 3.7, mat('Mastro', '#e0a055', rug=0.4, brilho=0.4), bevel=0.03),
         esfera('Ponta', (0, 0, 2.28), 0.18, material=_ouro()),
         cilindro('Pega', (0, 0, -1.2), 0.125, 0.7, mat('Pega', ROXO_MARCA, rug=0.3, brilho=0.5), bevel=0.05)]
    r = juntar('Bandeira', p)
    r.rotation_euler = (0, R(14), 0)
    return r


def passe():
    """Bilhete dourado com estrela."""
    ouro = mat('PasseOuro', '#ffcb3d', metal=0.4, rug=0.24, brilho=0.6)
    escuro = mat('PasseLinha', '#e8970f', metal=0.4, rug=0.3)
    w, h, r = 1.5, 0.85, 0.26
    pts = []
    for sx, sy, a0 in [(1, -1, 270), (1, 0, 0), (1, 1, 0), (-1, 1, 90), (-1, 0, 0), (-1, -1, 180)]:
        if sy == 0:  # picote redondo do lado
            for k in range(9):
                a = R(-90 + k * 22.5) if sx > 0 else R(90 - k * 22.5)
                pts.append((sx * (w - math.cos(a) * r), math.sin(a) * r))
        else:
            for k in range(5):
                a = R(a0 + k * 22.5)
                pts.append((sx * (w - 0.14) + math.cos(a) * 0.14, sy * (h - 0.14) + math.sin(a) * 0.14))
    p = [_poligono('Bilhete', pts, 0.16, ouro, bevel=0.035)]
    for z in (-0.66, 0.66):
        p.append(caixa(f'Linha{z}', (0, -0.09, z), (2.3, 0.04, 0.05), escuro, bevel=0.015))
    for x in (-0.98, 0.98):
        for k in range(5):
            p.append(esfera(f'Picote{x}{k}', (x, -0.09, -0.46 + k * 0.23), 0.045, (1, 0.6, 1), escuro))
    p.append(cilindro('Medalha', (0, -0.1, 0), 0.6, 0.08, mat('PasseRoxo', ROXO_MARCA, rug=0.3, brilho=0.55), rot=(R(90), 0, 0), bevel=0.03))
    p.append(_mover(_estrela('EstrelaPasse', 0.46, 0.14, mat('PasseEstrela', '#ffffff', rug=0.25, brilho=0.6), 0.035), (0, -0.17, -0.03)))
    rz = juntar('PasseDourado', p)
    rz.rotation_euler = (0, R(-16), 0)
    return rz


def turbo():
    m = mat('RaioAmarelo', '#ffd84a', rug=0.25, brilho=0.6)
    m2 = mat('RaioLaranja', '#ffb01f', rug=0.25, brilho=0.6)
    pts = [(0.25, 1.2), (-0.55, -0.05), (-0.02, -0.05), (-0.3, -1.2), (0.6, 0.2), (0.05, 0.2), (0.45, 1.2)]
    a = _poligono('RaioFrente', pts, 0.36, m, bevel=0.07)
    a.location = (-0.42, -0.15, -0.1)
    b = _poligono('RaioTras', pts, 0.36, m2, bevel=0.07)
    b.location = (0.5, 0.2, 0.14)
    r = juntar('Turbo', [a, b])
    r.rotation_euler = (0, 0, R(-15))
    return r


_HUD = {'giro': -10, 'elevacao': 10, 'res': 256}
TRABALHOS = [
    ('gerador-cesta', 'geradores', cesta, {}),
    ('moedas-1', 'itens', moedas1, {}),
    ('moedas-2', 'itens', moedas2, {'elevacao': 40}),
    ('moedas-3', 'itens', moedas3, {'elevacao': 34}),
    ('moedas-4', 'itens', moedas4, {}),
    ('moedas-5', 'itens', moedas5, {'elevacao': 34}),
    ('hud-cofre', 'hud', cofre, {'res': 256, 'elevacao': 20}),
    ('hud-figurinhas', 'hud', figurinhas, _HUD),
    ('hud-trofeu', 'hud', trofeu, dict(_HUD, elevacao=14)),
    ('hud-calendario', 'hud', calendario, dict(_HUD, giro=-18, elevacao=14)),
    ('hud-roleta', 'hud', roleta, _HUD),
    ('hud-bandeira', 'hud', bandeira, _HUD),
    ('hud-passe', 'hud', passe, _HUD),
    ('hud-turbo', 'hud', turbo, _HUD),
]
