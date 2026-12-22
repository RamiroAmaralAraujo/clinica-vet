"""Cenários das conversas da história na frente da clínica: a mesma clínica da cidade (modelos da Meshy), vista da rua,
com o que cada momento pede (placa de vende-se, obra, festa, tenda de triagem, tempestade, reboque, a Rede, o mutirão).

Uso (dentro de arte/blender):
    blender -b --gpu-backend opengl -P cenas_clinica.py                 # todas
    blender -b --gpu-backend opengl -P cenas_clinica.py -- venda festa  # só estas
    CENA_AMOSTRAS=12 CENA_ESCALA=0.5 ...                                # prévia rápida
Saída: arte/renders/cenas/<nome>.png (sem o céu). O céu e o acabamento são de arte/scripts/cenas_clinica.py.
"""
import math
import os
import random
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [AQUI, os.path.join(AQUI, '..', 'meshy')]
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import lib  # noqa: E402
import mundo_meshy as mm  # noqa: E402
import cidade  # noqa: E402
import extras  # noqa: E402
import pecas_rede  # noqa: E402
from lib import caixa, cilindro, cone, esfera, mat, toro, tubo_curva  # noqa: E402

R = math.radians
SAIDA = os.path.join(lib.PASTA_PNG, 'cenas')
CORES = ('#e8443c', '#ffc83c', '#42C9E0', '#8859B1', '#5fbf4a', '#ff7aa8')


def chao(cor='#58b94e', cor2='#7ed059'):
    g = cidade._ruido(mat('GramaCena', cor, rug=0.95, brilho=0), cor2, 0.5, 0.6)
    cidade.placa('Grama', cidade.ret(-60, 60, -3, 80), -0.1, 0.0, g)
    c = cidade._cores()
    cidade.placa('Rua', cidade.ret(-60, 60, -14, -5.2), -0.2, -0.06, c['asfalto'])
    cidade.placa('MeioFio', cidade.ret(-60, 60, -5.5, -5.2), -0.2, 0.1, c['meiofio'])
    cidade.placa('Calcada', cidade.ret(-60, 60, -5.2, -2.6), -0.2, 0.1, c['calcada'])
    for k in range(-14, 15):
        cidade.placa(f'J{k}', cidade.ret(k * 1.7 - 0.03, k * 1.7 + 0.03, -5.2, -2.6), 0.1, 0.104, c['junta'])
    for k in range(-8, 9):
        cidade.placa(f'T{k}', cidade.ret(k * 3 - 0.8, k * 3 + 0.8, -9.7, -9.5), -0.06, -0.05, c['faixa'])
    cidade.placa('Entrada', cidade.ret(-1.3, 1.3, -2.6, 1.2), 0.0, 0.05, c['laje'])


def vizinhanca(semente=3, casas=True):
    rnd = random.Random(semente)
    if casas:
        for m, x, y, e in (('casa-azul', -13.5, 7.5, False), ('casa-amarela', 13.2, 8.0, True), ('predio', -7.0, 19, False), ('lojinha', 7.5, 19.5, True), ('casa-amarela', -20.5, 12, False), ('casa-azul', 20.5, 13, True)):
            cidade.predio(m, x, y, espelhar=e)
    for x, y, h, m in ((-8.0, 4.5, 6.2, 'arvore-redonda'), (8.6, 4.8, 6.6, 'arvore-redonda'), (-4.2, 12.0, 8.4, 'arvore-alta'), (3.4, 12.5, 9.0, 'arvore-alta'), (0.2, 14, 8.0, 'arvore-redonda'), (-11.5, 14, 8.5, 'arvore-redonda'), (11.8, 15, 9, 'arvore-redonda'), (17.4, 9.5, 7, 'arvore-redonda'), (-17.6, 9.5, 7, 'arvore-alta')):
        mm.importar(m, x, y, h, eixo='altura', giro=rnd.uniform(0, 360))
    for x, y in ((-6.6, -0.6), (6.7, -0.6), (-9.4, 0.4), (9.6, 0.2)):
        mm.importar('arbusto-flores', x, y, 1.7, giro=rnd.uniform(0, 360))


def velha():
    mm.importar('clinica-abandonada', 0, 5.4, 10.4, rotulo='Clinica')


def nova():
    mm.importar('clinica-reformada', 0, 5.4 - 0.4, 10.4, rotulo='Clinica')
    # o letreiro foi medido com a clínica em y = 1.8
    antes = set(bpy.data.objects)
    mm.letreiro()
    for o in set(bpy.data.objects) - antes:
        o.location.y += 3.2


def bandeirinhas(x0, y0, z0, x1, y1, z1, queda=0.9, n=16):
    pts = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - queda * 4 * t * (1 - t)) for t in [k / 20 for k in range(21)]]
    tubo_curva('Fio', pts, 0.02, mat('FioFesta', '#5a4a6e'))
    for k in range(n):
        t = (k + 0.5) / n
        x, y, z = (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - queda * 4 * t * (1 - t))
        w, h = 0.23, 0.52
        me = bpy.data.meshes.new('Band')
        me.from_pydata([(-w, 0, 0), (w, 0, 0), (w, 0, -h), (0, 0, -h * 0.65), (-w, 0, -h)], [], [(0, 1, 3), (1, 2, 3), (0, 3, 4)])
        o = bpy.data.objects.new('Band', me)
        bpy.context.collection.objects.link(o)
        o.location = (x, y, z)
        o.rotation_euler = (R(random.uniform(-14, 14)), 0, math.atan2(y1 - y0, x1 - x0))
        me.materials.append(mat(f'Band{k % 6}', CORES[k % 6], rug=0.7))


def balao(x, y, z, cor, pe):
    esfera('Balao', (x, y, z), 0.42, (1, 1, 1.18), mat(f'Balao{cor}', cor, rug=0.18, brilho=0.9))
    cone('No', (x, y, z - 0.52), 0.08, 0.02, 0.1, mat(f'Balao{cor}', cor, rug=0.18, brilho=0.9), bevel=0)
    tubo_curva('Linha', [(x, y, z - 0.55), ((x + pe[0]) / 2 + 0.1, (y + pe[1]) / 2, (z + pe[2]) / 2), pe], 0.012, mat('Linha', '#ffffff'))


def cavalete(x, y, giro=0):
    m = mat('MadeiraClara', '#d9a36a', rug=0.7)
    for s in (-1, 1):
        for t in (-1, 1):
            caixa('Pe', (x + s * 0.7, y + t * 0.25, 0.5), (0.09, 0.09, 1.05), m, rot=(R(-t * 14), 0, 0), bevel=0.02)
    caixa('Tampo', (x, y, 1.02), (1.8, 0.16, 0.14), m, bevel=0.03)


def lata(x, y, cor, z=0.1):
    cilindro('Lata', (x, y, z + 0.2), 0.2, 0.4, mat('Lata', '#d5d8e2', rug=0.3, metal=0.5), bevel=0.02)
    cilindro('Tinta', (x, y, z + 0.405), 0.17, 0.02, mat(f'Tinta{cor}', cor, rug=0.2, brilho=0.8), bevel=0)
    cilindro('Faixa', (x, y, z + 0.2), 0.205, 0.2, mat(f'Tinta{cor}', cor, rug=0.2, brilho=0.8), bevel=0)


def cone_obra(x, y, z=0.1):
    lar, br = mat('ConeLaranja', '#ff7a2a', rug=0.4), mat('ConeBranco', '#ffffff', rug=0.4)
    caixa('BaseCone', (x, y, z + 0.04), (0.5, 0.5, 0.08), lar, bevel=0.03)
    cone('Cone', (x, y, z + 0.42), 0.2, 0.04, 0.72, lar, bevel=0.01)
    cone('Anel', (x, y, z + 0.42), 0.15, 0.115, 0.16, br, bevel=0)


# ---------------------------------------------------------------- cada momento

def venda():
    chao('#8fae55', '#a9bd66')
    vizinhanca(3)
    velha()
    for k in range(26):  # mato alto na frente
        rnd = random.Random(k)
        x, y = rnd.choice((-1, 1)) * rnd.uniform(1.8, 8.5), rnd.uniform(-2.2, 1.0)
        for j in range(9):
            a = rnd.uniform(0, 6.28)
            cone('Mato', (x + math.cos(a) * 0.14, y + math.sin(a) * 0.14, 0.32), 0.045, 0.004, rnd.uniform(0.5, 0.95), mat(f'Mato{j % 3}', ('#7f9a45', '#98ad52', '#b7b763')[j % 3], rug=0.9), rot=(R(rnd.uniform(-22, 22)), R(rnd.uniform(-22, 22)), 0), bevel=0, verts=6)
    # placa de vende-se fincada à direita da porta: a Fabrine fala do lado esquerdo e não pode cobrir a placa
    x, y = 1.75, -2.3
    pau = mat('PauPlaca', '#b97a45', rug=0.75)
    for s in (-1, 1):
        caixa('Pau', (x + s * 1.35, y + 0.06, 1.35), (0.2, 0.2, 2.9), pau, bevel=0.04)
    caixa('Moldura', (x, y, 2.25), (3.3, 0.16, 1.6), mat('MolduraPlaca', '#c9302c', rug=0.5), bevel=0.08)
    caixa('Placa', (x, y - 0.07, 2.25), (3.02, 0.1, 1.32), mat('PlacaBranca', '#fffdf6', rug=0.5), bevel=0.06)
    t = extras._texto('VENDE-SE', (x, y - 0.14, 2.42), 0.5, mat('LetraVenda', '#c9302c', rug=0.5))
    t2 = extras._texto('fale com Antônio', (x, y - 0.14, 1.87), 0.25, mat('LetraFale', '#4a3a5e', rug=0.5))
    for o in (t, t2):
        o.data.font = bpy.data.fonts.load(pecas_rede.FONTE, check_existing=True)
        o.data.bevel_depth = 0
    return {'sol': (1.0, 0.86, 0.68)}


def obra():
    chao('#9aaf5a', '#b9b56c')
    vizinhanca(4)
    velha()
    ferro, tab = mat('Andaime', '#f2b632', rug=0.35, metal=0.3), mat('Tabua', '#d9a36a', rug=0.7)
    y0, y1 = -0.5, -1.7
    for x in (1.6, 3.9, 6.2):
        for y in (y0, y1):
            cilindro('Ferro', (x, y, 2.6), 0.06, 5.2, ferro, bevel=0)
        for z in (2.2, 4.3):
            cilindro('Trav', (x, (y0 + y1) / 2, z - 0.08), 0.045, 1.2, ferro, rot=(R(90), 0, 0), bevel=0)
    for z in (2.2, 4.3):
        for y in (y0, y1):
            cilindro('Long', (3.9, y, z - 0.08), 0.045, 4.7, ferro, rot=(0, R(90), 0), bevel=0)
        for k in range(3):
            caixa('Tab', (3.9, y1 + 0.24 + k * 0.38, z + 0.02), (4.9, 0.34, 0.08), tab, bevel=0.015)
    for a, b in (((1.6, y1, 0.2), (3.9, y1, 2.1)), ((3.9, y1, 0.2), (6.2, y1, 2.1))):
        tubo_curva('Diag', [a, b], 0.04, ferro)
    lata(2.6, y1 + 0.5, '#8859B1', 2.24)
    lata(4.6, y1 + 0.5, '#efe2fb', 4.34)
    # escada na parede
    for s in (-1, 1):
        caixa('Esc', (-4.6 + s * 0.36, -0.4, 2.3), (0.1, 0.12, 4.8), tab, rot=(R(-12), 0, 0), bevel=0.02)
    for k in range(9):
        z = 0.5 + k * 0.5
        caixa('Deg', (-4.6, -0.4 + (z - 2.3) * math.tan(R(12)), z), (0.72, 0.08, 0.07), tab, bevel=0.01)
    lata(-2.6, -2.2, '#8859B1')
    lata(-2.1, -2.5, '#42C9E0')
    lata(-3.0, -2.6, '#ffc83c')
    for k, (x, y) in enumerate(((-6.8, -3.4), (0.3, -4.0), (7.0, -3.5))):
        cone_obra(x, y)
    # tijolos e areia
    for k in range(4):
        for i in range(5 - k):
            caixa('Tij', (6.4 + i * 0.52 + k * 0.26, -2.0, 0.24 + k * 0.26), (0.48, 0.3, 0.24), mat(f'Tij{(i + k) % 2}', ('#d9795a', '#cf6b4e')[(i + k) % 2], rug=0.85), bevel=0.02)
    cone('Areia', (-7.4, -1.2, 0.4), 1.3, 0.1, 0.9, mat('Areia', '#e7cf98', rug=1), bevel=0.2)
    return {}


def festa():
    chao()
    vizinhanca(5)
    nova()
    for x in (-7.6, 7.6):
        mm.importar('poste-luz', x, -3.0, 5.6, eixo='altura')
    bandeirinhas(-7.6, -3.0, 5.3, 0, 1.0, 9.3, 0.7, 13)
    bandeirinhas(7.6, -3.0, 5.3, 0, 1.0, 9.3, 0.7, 13)
    bandeirinhas(-7.6, -3.2, 5.0, 7.6, -3.2, 5.0, 1.0, 26)
    for s in (-1, 1):
        for k, (dx, dy, dz) in enumerate(((0, 0, 0), (0.55, 0.1, -0.35), (-0.5, 0.05, -0.3), (0.1, -0.2, -0.75), (0.45, 0.2, 0.45))):
            balao(s * 2.6 + dx, -0.9 + dy, 3.5 + dz, CORES[(k + (s > 0) * 2) % 6], (s * 2.6, -0.9, 0.3))
    # fita de inauguração na porta
    fita = mat('Fita', '#e8443c', rug=0.35, brilho=0.4)
    for s in (-1, 1):
        cilindro('PeFita', (s * 1.6, -1.6, 0.65), 0.07, 1.3, mat('Dourado', '#ffc83c', rug=0.3, metal=0.5), bevel=0.01)
        esfera('BolaFita', (s * 1.6, -1.6, 1.36), 0.14, material=mat('Dourado', '#ffc83c', rug=0.3, metal=0.5))
        toro('Laco', (s * 0.24, -1.68, 1.05), 0.2, 0.06, fita, rot=(R(90), R(s * 20), 0), escala=(1.2, 0.8, 1))
        caixa('PontaFita', (s * 0.14, -1.68, 0.78), (0.12, 0.03, 0.5), fita, rot=(0, R(s * -14), 0), bevel=0)
    caixa('FitaRet', (0, -1.6, 1.05), (3.2, 0.03, 0.17), fita, bevel=0)
    # mesa de doces
    caixa('MesaPano', (4.9, -2.0, 0.55), (2.4, 1.0, 0.95), mat('Pano', '#fff3f8', rug=0.8), bevel=0.06)
    cilindro('Bolo', (4.9, -2.0, 1.22), 0.42, 0.4, mat('Bolo', '#ffd7e6', rug=0.5), bevel=0.06)
    cilindro('Bolo2', (4.9, -2.0, 1.55), 0.27, 0.3, mat('Bolo2', '#8859B1', rug=0.5), bevel=0.05)
    for k in range(6):
        esfera('Doce', (4.0 + (k % 3) * 0.22, -2.2 + (k // 3) * 0.25, 1.1), 0.09, material=mat(f'Doce{k % 3}', CORES[k % 3], rug=0.4))
    return {}


def triagem():
    chao()
    vizinhanca(6)
    nova()
    pecas_rede.toldo((-4.3, -2.6, 0.06), 2.0)
    # fila de cadeiras e placa
    for k in range(4):
        x = 2.6 + k * 1.35
        cor = mat('Cadeira', '#42C9E0', rug=0.4)
        caixa('Assento', (x, -2.2, 0.62), (0.8, 0.75, 0.1), cor, bevel=0.04)
        caixa('Encosto', (x, -1.86, 1.1), (0.8, 0.1, 0.75), cor, bevel=0.05)
        for s in (-1, 1):
            for t in (-1, 1):
                cilindro('PeCad', (x + s * 0.33, -2.2 + t * 0.3, 0.34), 0.04, 0.56, mat('MetalCad', '#c9ccd6', metal=0.5), bevel=0)
    cilindro('PoPlaca', (0.6, -2.5, 0.9), 0.06, 1.7, mat('MetalCad', '#c9ccd6', metal=0.5), bevel=0)
    caixa('PlacaT', (0.6, -2.58, 1.95), (1.9, 0.1, 0.85), mat('PlacaAmarela', '#ffd23f', rug=0.5), bevel=0.06)
    extras._texto('TOSSE', (0.6, -2.66, 2.12), 0.36, mat('LetraPlaca', '#4a3a5e'))
    caixa('SetaH', (0.72, -2.66, 1.76), (0.7, 0.05, 0.09), mat('LetraPlaca', '#4a3a5e'), bevel=0)
    cone('SetaP', (0.24, -2.66, 1.76), 0.15, 0.0, 0.28, mat('LetraPlaca', '#4a3a5e'), rot=(0, R(-90), 0), bevel=0, verts=3)
    return {}


def tempestade():
    chao('#3f8a4a', '#58a052')
    vizinhanca(7)
    nova()
    # o gerador do Mestre Jorge, ligado na clínica por um fio
    am = mat('Gerador', '#ffb02e', rug=0.4, brilho=0.4)
    caixa('Ger', (3.3, -2.2, 0.75), (1.8, 1.0, 0.95), am, bevel=0.12)
    caixa('GerPainel', (3.3, -2.73, 0.8), (1.1, 0.06, 0.55), mat('Painel', '#4a3a5e'), bevel=0.04)
    esfera('Led', (2.95, -2.78, 0.9), 0.08, material=mat('Led', '#7dff8a', emissao=6))
    cilindro('Tampinha', (3.8, -2.2, 1.27), 0.14, 0.14, mat('Painel', '#4a3a5e'), bevel=0.02)
    for s in (-1, 1):
        cilindro('RodaG', (3.3 + s * 0.65, -2.66, 0.3), 0.26, 0.16, mat('Pneu', '#2c2a35'), rot=(R(90), 0, 0))
    tubo_curva('Cabo', [(2.4, -2.3, 0.5), (2.1, -2.0, 0.12), (1.9, -1.0, 0.1), (1.7, 0.6, 0.2), (1.7, 1.4, 1.0)], 0.05, mat('Pneu', '#2c2a35'))
    # as vitrines acesas: luz quente saindo da clínica
    for x, y, z, e in ((-2.8, -0.2, 2.0, 260), (2.8, -0.2, 2.0, 260), (0, -0.4, 2.2, 200)):
        d = bpy.data.lights.new('Janela', 'POINT')
        d.energy, d.color, d.shadow_soft_size = e, (1.0, 0.72, 0.36), 0.6
        o = bpy.data.objects.new('Janela', d)
        o.location = (x, y, z)
        bpy.context.collection.objects.link(o)
    return {'noite': True, 'vitrines': [(0.254, 0.41, 0.348, 0.498), (0.528, 0.41, 0.66, 0.5)]}


def reboque():
    chao()
    vizinhanca(8)
    nova()
    pecas_rede.reboque((1.4, -4.0, 0.06), 2.3)
    for x, y, c in ((-3.6, -2.4, '#8859B1'), (-2.6, -2.8, '#42C9E0')):
        caixa('CaixaR', (x, y, 0.5), (0.85, 0.7, 0.75), mat(f'Cx{c}', '#d9a36a', rug=0.8), bevel=0.03)
        caixa('Fita', (x, y, 0.5), (0.87, 0.16, 0.77), mat(f'Fx{c}', c), bevel=0.01)
        caixa('CruzV', (x - 0.0, y - 0.36, 0.45), (0.1, 0.03, 0.34), mat('Verm', '#e8443c'), bevel=0)
        caixa('CruzH', (x - 0.0, y - 0.365, 0.45), (0.34, 0.03, 0.1), mat('Verm', '#e8443c'), bevel=0)
    return {}


def rede():
    chao()
    vizinhanca(9)
    pecas_rede.predio('aberta', (0, 5.6, 0), 2.5)
    for x in (-8.2, 8.2):
        mm.importar('poste-luz', x, -3.0, 5.6, eixo='altura')
    bandeirinhas(-8.2, -3.2, 5.0, 8.2, -3.2, 5.0, 0.9, 26)
    return {}


def mutirao():
    chao()
    vizinhanca(10, casas=False)
    for m, x, y, e in (('casa-azul', -5.6, 4.2, False), ('padaria', 4.4, 4.4, False), ('casa-amarela', 13.4, 4.6, True), ('predio', -14.8, 6, False), ('predio', 0.6, 17, True), ('casa-azul', -9.4, 17, True)):
        mm.importar(m, x, y, cidade.TAMANHOS[m] * 1.36, pasta=cidade.CIDADE, espelhar=e)
    bandeirinhas(-9, -3.0, 5.6, 9, -3.0, 5.6, 1.0, 30)
    bandeirinhas(-9, 0.5, 7.2, 9, -0.5, 6.4, 0.9, 30)
    for x in (-9, 9):
        mm.importar('poste-luz', x, -3.0, 5.8, eixo='altura')
    # mesa comprida na calçada, escadas e latas de tinta
    caixa('MesaM', (3.3, -3.3, 0.85), (4.4, 1.0, 0.12), mat('MadeiraClara', '#d9a36a', rug=0.7), bevel=0.03)
    for s in (-1, 1):
        cavalete(3.3 + s * 1.6, -3.3)
    for k in range(6):
        cilindro('Prato', (1.6 + k * 0.68, -3.4, 0.95), 0.24, 0.05, mat('Prato', '#ffffff'), bevel=0.01)
        esfera('Comida', (1.6 + k * 0.68, -3.4, 1.0), 0.17, (1, 1, 0.55), mat(f'Com{k % 3}', ('#e08a3c', '#5fbf4a', '#e8443c')[k % 3], rug=0.6))
    for x, y in ((-7.0, 0.2), (-3.3, 0.6)):
        for s in (-1, 1):
            caixa('Esc', (x + s * 0.34, y, 1.9), (0.1, 0.12, 4.0), mat('MadeiraClara', '#d9a36a', rug=0.7), rot=(R(-12), 0, 0), bevel=0.02)
        for k in range(7):
            z = 0.5 + k * 0.5
            caixa('Deg', (x, y + (z - 1.9) * math.tan(R(12)), z), (0.68, 0.08, 0.07), mat('MadeiraClara', '#d9a36a', rug=0.7), bevel=0.01)
    for k, (x, y) in enumerate(((-5.6, -3.0), (-5.0, -3.4), (-4.3, -2.9), (-2.2, -3.6), (-1.6, -3.2), (7.2, -3.6))):
        lata(x, y, CORES[k % 6])
    return {}


CENAS = {'venda': venda, 'obra': obra, 'festa': festa, 'triagem': triagem, 'tempestade': tempestade, 'reboque': reboque, 'rede': rede, 'mutirao': mutirao}


def acender(cam, u0, v0, u1, v1):
    """Cola uma luz quente no vidro que aparece neste pedaço da imagem (frações da largura e da altura)."""
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    tr, br, bl, tl = cam.data.view_frame(scene=sc)
    def raio(u, v):
        return (cam.matrix_world @ (tl + (tr - tl) * u + (bl - tl) * v) - cam.location).normalized()
    ok, p, *_ = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), cam.location, raio((u0 + u1) / 2, (v0 + v1) / 2))
    y = p.y - 0.03
    vs = [cam.location + d * ((y - cam.location.y) / d.y) for d in (raio(u0, v0), raio(u1, v0), raio(u1, v1), raio(u0, v1))]
    x0, x1, z0, z1 = min(v.x for v in vs), max(v.x for v in vs), min(v.z for v in vs), max(v.z for v in vs)
    me = bpy.data.meshes.new('Vitrine')
    me.from_pydata([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new('Vitrine', me)
    sc.collection.objects.link(o)
    me.materials.append(mat('LuzVitrine', '#ffc873', emissao=0.95))


def render(nome):
    lib.limpar()
    lib._cache.clear()
    pecas_rede.limpar()
    random.seed(2)
    jeito = CENAS[nome]()
    sc = bpy.context.scene
    lib.configurar_render(512, int(os.environ.get('CENA_AMOSTRAS', '96')))
    if not os.environ.get('CENA_CPU'):
        import mundo_camadas
        mundo_camadas.usar_gpu()
    e = float(os.environ.get('CENA_ESCALA', '1'))
    sc.render.resolution_x, sc.render.resolution_y = int(864 * e), int(1536 * e)
    noite = jeito.get('noite')
    sc.view_settings.exposure = 0.05
    d = bpy.data.lights.new('Sol', 'SUN')
    d.energy, d.angle = (0.55, R(12)) if noite else (3.7, R(4))
    d.color = (0.55, 0.65, 1.0) if noite else jeito.get('sol', (1.0, 0.9, 0.74))
    o = bpy.data.objects.new('Sol', d)
    o.rotation_euler = (R(50), 0, R(-38))
    sc.collection.objects.link(o)
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.2, 0.27, 0.55, 1) if noite else (0.62, 0.78, 1.0, 1)
    bg.inputs[1].default_value = 0.5 if noite else 0.75
    cd = bpy.data.cameras.new('Cam')
    cd.sensor_fit = 'VERTICAL'
    cd.angle = R(58)
    cd.clip_end = 400
    cam = bpy.data.objects.new('Cam', cd)
    sc.collection.objects.link(cam)
    # na altura dos olhos de quem está do outro lado da rua, um pouco à esquerda
    cam.location = (-4.6, -17.6, 4.3)
    alvo = Vector((0.1, 2.0, 1.4))
    cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    for u0, v0, u1, v1 in jeito.get('vitrines', ()):
        acender(cam, u0, v0, u1, v1)
    sc.render.filepath = os.path.join(SAIDA, nome + '.png')
    bpy.ops.render.render(write_still=True)
    print('CENA', nome, flush=True)


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for n in a or CENAS:
        render(n)
