"""Mini mundo 2.5D: a clínica e os arredores numa "ilha" isométrica (protótipo visual).

Uso (dentro de arte/blender):
    blender -b -P mundo.py -- antes      # clínica abandonada, arredores largados
    blender -b -P mundo.py -- depois     # tudo reformado
    blender -b -P mundo.py -- maca       # ícone 3D da maca (botão do minigame de atendimentos)

Os renders vão para arte/renders/mundo/.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from lib import caixa, cilindro, cone, deformar_ruido, esfera, juntar, mat, toro  # noqa: E402
import extras  # noqa: E402
from itens import vidro  # noqa: E402

R = math.radians
PASTA = os.path.join(lib.PASTA_PNG, 'mundo')

# Tamanho da ilha (a clínica ocupa x -8..8, y -7..7.6 em extras.clinica)
X0, X1 = -11.5, 11.5
Y0, Y1 = -7.2, 19.0


# ---------------------------------------------------------------- peças

def arvore(nome, x, y, viva=True, escala=1.0, seed=0):
    rnd = random.Random(seed)
    p = [cilindro(f'{nome}Tronco', (x, y, 1.0 * escala), 0.22 * escala, 2.0 * escala, mat('Tronco', '#8a5a34', rug=0.7), bevel=0.04)]
    cor = '#4cbb5a' if viva else '#9aa860'
    cor2 = '#62d06a' if viva else '#b0b36c'
    for k in range(4):
        p.append(esfera(f'{nome}Copa{k}', (x + rnd.uniform(-0.5, 0.5) * escala, y + rnd.uniform(-0.5, 0.5) * escala, (2.4 + k * 0.45) * escala),
                        (1.15 - k * 0.17) * escala, material=mat(f'Copa{k % 2}{viva}', cor if k % 2 == 0 else cor2, rug=0.6, sss=0.1)))
    return p


def arbusto(nome, x, y, s=0.6, viva=True, flores=False, seed=0):
    rnd = random.Random(seed)
    p = [esfera(nome, (x, y, s * 0.7), s, (1.3, 1.1, 0.85), mat(f'Arbusto{viva}', '#5cc46a' if viva else '#93a066', rug=0.6))]
    if flores:
        for k in range(5):
            a = rnd.uniform(0, 6.28)
            p.append(esfera(f'{nome}Flor{k}', (x + math.cos(a) * s * 0.9, y + math.sin(a) * s * 0.7, s * (0.9 + rnd.uniform(0, 0.4))), 0.16,
                            material=mat(f'Flor{k}', ['#ff7aa8', '#ffd23f', '#ffffff', '#ff9f43', '#c77dff'][k], rug=0.6)))
    return p


def cerca(nome, x0, y0, x1, y1, cor='#fff4e6', torta=False, n=None):
    """Cerquinha de madeira entre dois pontos."""
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy)
    n = n or max(2, int(L / 0.8))
    ang = math.atan2(dy, dx)
    m = mat(f'Cerca{cor}', cor, rug=0.6)
    p = []
    for i in range(n + 1):
        t = i / n
        inc = R(random.uniform(-18, 18)) if torta else 0
        p.append(caixa(f'{nome}Ripa{i}', (x0 + dx * t, y0 + dy * t, 0.65), (0.16, 0.16, 1.1), m, rot=(inc, 0, ang), bevel=0.04))
    for k, z in enumerate((0.45, 0.9)):
        if torta and k == 1:
            continue
        p.append(caixa(f'{nome}Trave{k}', ((x0 + x1) / 2, (y0 + y1) / 2, z), (L, 0.1, 0.12), m, rot=(0, 0, ang), bevel=0.03))
    return p


def banco(nome, x, y, rot=0):
    madeira = mat('BancoMadeira', '#c98b4e', rug=0.6)
    ferro = mat('BancoFerro', '#3b4a6b', rug=0.4, brilho=0.4)
    p = []
    for k in range(3):
        p.append(caixa(f'{nome}Assento{k}', (x, y - 0.25 + k * 0.25, 0.62), (2.2, 0.2, 0.1), madeira, rot=(0, 0, R(rot)), bevel=0.03))
    for k in range(2):
        p.append(caixa(f'{nome}Encosto{k}', (x, y + 0.35, 0.95 + k * 0.28), (2.2, 0.08, 0.18), madeira, rot=(R(-10), 0, R(rot)), bevel=0.03))
    for dx in (-0.9, 0.9):
        p.append(caixa(f'{nome}Pe{dx}', (x + dx, y, 0.35), (0.1, 0.7, 0.6), ferro, rot=(0, 0, R(rot)), bevel=0.02))
    return p


def casinha(nome, x, y, cor_telhado='#8859B1', cor_parede='#ffd9a8'):
    p = [caixa(f'{nome}Corpo', (x, y, 0.75), (1.7, 1.6, 1.3), mat(f'Casinha{cor_parede}', cor_parede, rug=0.6), bevel=0.06)]
    for s in (-1, 1):
        p.append(caixa(f'{nome}Telhado{s}', (x + s * 0.5, y, 1.75), (1.25, 1.9, 0.14), mat(f'CasinhaTelhado{cor_telhado}', cor_telhado, rug=0.5, brilho=0.3),
                       rot=(0, R(s * 38), 0), bevel=0.04))
    p.append(caixa(f'{nome}Entrada', (x, y - 0.8, 0.55), (0.7, 0.06, 0.8), mat('Entrada', '#3a2a3a', rug=0.9), bevel=0.2))
    p.append(caixa(f'{nome}Placa', (x, y - 0.83, 1.25), (0.6, 0.05, 0.22), mat('PlacaCasinha', '#ffffff', rug=0.5), bevel=0.03))
    return p


def caminhao_pet(nome, x, y):
    """Van da clínica estacionada na rua (aparece com a reforma completa)."""
    branco = mat('VanBranco', '#fbf8ff', rug=0.3, brilho=0.7)
    roxo = mat('VanRoxo', '#8859B1', rug=0.3, brilho=0.7)
    p = [caixa(f'{nome}Corpo', (x, y, 1.25), (4.2, 1.9, 1.7), branco, bevel=0.35),
         caixa(f'{nome}Faixa', (x, y, 0.85), (4.25, 1.95, 0.35), roxo, bevel=0.12),
         caixa(f'{nome}Vidro', (x - 1.9, y, 1.65), (0.5, 1.7, 0.7), vidro('VanVidro', '#bfe9ff'), bevel=0.12),
         caixa(f'{nome}CruzV', (x + 0.4, y - 0.97, 1.55), (0.22, 0.04, 0.75), mat('Cruz', '#42C9E0'), bevel=0.03),
         caixa(f'{nome}CruzH', (x + 0.4, y - 0.98, 1.55), (0.75, 0.04, 0.22), mat('Cruz', '#42C9E0'), bevel=0.03)]
    pneu = mat('Pneu', '#2f3138', rug=0.6)
    for dx in (-1.3, 1.3):
        for dy in (-0.9, 0.9):
            p.append(cilindro(f'{nome}Roda{dx}{dy}', (x + dx, y + dy, 0.45), 0.45, 0.3, pneu, rot=(R(90), 0, 0), bevel=0.06))
    return p


def piscina(nome, x, y, cheia=True):
    """Piscina de hidroterapia dos pets, com deque de madeira."""
    deque = mat('Deque', '#d9a36a' if cheia else '#a89784', rug=0.7)
    p = [caixa(f'{nome}Deque', (x, y, 0.2), (6.2, 5.0, 0.25), deque, bevel=0.05)]
    for i in range(8):
        p.append(caixa(f'{nome}Tabua{i}', (x - 2.8 + i * 0.8, y, 0.33), (0.04, 5.3, 0.02), mat('DequeJunta', '#b88452' if cheia else '#8c7d6c'), bevel=0))
    p.append(caixa(f'{nome}Borda', (x, y + 0.2, 0.42), (4.4, 3.2, 0.25), mat('BordaPiscina', '#ffffff' if cheia else '#cfc8bf', rug=0.5), bevel=0.08))
    if cheia:
        agua = mat('Agua', '#3fc6ea', rug=0.08, brilho=0.9, emissao=0.15)
        p.append(caixa(f'{nome}Agua', (x, y + 0.2, 0.5), (3.8, 2.6, 0.12), agua, bevel=0.02))
        p.append(toro(f'{nome}Boia', (x - 0.8, y + 0.5, 0.58), 0.45, 0.16, mat('Boia', '#ff7aa8', rug=0.3, brilho=0.6), escala=(1, 1, 0.8)))
        p.append(esfera(f'{nome}Bola', (x + 1.2, y - 0.3, 0.62), 0.28, material=mat('BolaPraia', '#ffd23f', rug=0.3, brilho=0.6)))
        # guarda-sol
        p.append(cilindro(f'{nome}Haste', (x + 2.5, y + 1.9, 1.4), 0.06, 2.4, mat('Haste', '#ffffff'), bevel=0.01))
        p.append(cone(f'{nome}GuardaSol', (x + 2.5, y + 1.9, 2.6), 1.4, 0.05, 0.6, mat('GuardaSol', '#42C9E0', rug=0.4, brilho=0.4), verts=8, bevel=0.02))
        p.append(caixa(f'{nome}Espreguicadeira', (x + 2.4, y - 1.6, 0.55), (0.8, 1.8, 0.15), mat('Espreg', '#ffffff', rug=0.5), rot=(R(8), 0, 0), bevel=0.05))
    else:
        p.append(caixa(f'{nome}Vazia', (x, y + 0.2, 0.5), (3.8, 2.6, 0.12), mat('PiscinaVazia', '#8fa0a6', rug=0.9), bevel=0.02))
        for k in range(5):
            p.append(esfera(f'{nome}Folha{k}', (x - 1.8 + k * 0.9, y + random.uniform(-0.8, 1.0), 0.45), 0.2, (1.4, 1, 0.3), mat('FolhaSeca', '#b9893f', rug=0.8)))
    return p


def parquinho(nome, x, y, arrumado=True):
    """Parquinho dos pets (estação do Combina Pet)."""
    p = []
    areia = mat('Areia', '#f1d49a' if arrumado else '#c9b48a', rug=0.95)
    p.append(cilindro(f'{nome}Chao', (x, y, 0.16), 3.3, 0.14, areia, escala=(1.15, 0.95, 1), bevel=0.05, verts=64))
    if arrumado:
        # arco de agilidade, rampa, bolinhas e a casinha
        p.append(toro(f'{nome}Arco', (x - 1.6, y + 0.4, 1.1), 0.85, 0.11, mat('Arco', '#ff7aa8', rug=0.3, brilho=0.5), rot=(R(90), 0, R(20))))
        for s in (-1, 1):
            p.append(cilindro(f'{nome}ArcoPe{s}', (x - 1.6 + s * 0.8, y + 0.4 + s * 0.29, 0.3), 0.08, 0.5, mat('ArcoPe', '#ffffff'), bevel=0.02))
        p.append(caixa(f'{nome}Rampa', (x + 1.2, y + 0.9, 0.55), (2.4, 0.9, 0.12), mat('Rampa', '#ffd23f', rug=0.5, brilho=0.3), rot=(0, R(-22), 0), bevel=0.04))
        p.append(caixa(f'{nome}RampaPe', (x + 2.2, y + 0.9, 0.5), (0.3, 0.8, 0.8), mat('RampaPe', '#42C9E0', rug=0.5), bevel=0.04))
        cores = ['#ff7aa8', '#ffd23f', '#42C9E0', '#7ccf5a', '#c77dff']
        for k in range(5):
            p.append(esfera(f'{nome}Bolinha{k}', (x - 0.4 + k * 0.5, y - 1.2 + (k % 2) * 0.4, 0.42), 0.2, material=mat(f'Bolinha{k}', cores[k], rug=0.3, brilho=0.6)))
        p += casinha(f'{nome}Casinha', x + 0.2, y + 2.2)
        p += cerca(f'{nome}CercaF', x - 3.6, y - 2.9, x + 3.6, y - 2.9, cor='#ffffff')
    else:
        p += cerca(f'{nome}CercaF', x - 3.6, y - 2.9, x + 3.6, y - 2.9, cor='#a89784', torta=True)
        p += casinha(f'{nome}Casinha', x + 0.2, y + 2.2, cor_telhado='#7a6a5a', cor_parede='#b9a58a')
        for k in range(4):
            p.append(esfera(f'{nome}Mato{k}', (x - 2 + k * 1.3, y - 0.5 + (k % 2), 0.3), 0.35, (1.2, 1, 0.6), mat('Mato', '#93a066', rug=0.7)))
    return p


def lampiao(nome, x, y, aceso=True):
    return [cilindro(f'{nome}Poste', (x, y, 1.7), 0.09, 3.4, mat('Poste', '#3b4a6b', rug=0.4, brilho=0.4), bevel=0.02),
            esfera(f'{nome}Luz', (x, y, 3.5), 0.3, material=mat(f'Luz{aceso}', '#fff2b0', emissao=4 if aceso else 0.2))]


def caixa_correio(nome, x, y):
    return [cilindro(f'{nome}Pe', (x, y, 0.5), 0.07, 1.0, mat('Poste', '#3b4a6b', rug=0.4, brilho=0.4), bevel=0.02),
            caixa(f'{nome}Caixa', (x, y, 1.15), (0.55, 0.8, 0.5), mat('Correio', '#e2463f', rug=0.4, brilho=0.5), bevel=0.2)]


def ilha(arrumado):
    """Base flutuante: tampo de grama e laterais de terra em camadas (o "mini mundo")."""
    grama = mat('Grama', '#7ccf5a', rug=0.8)
    p = []
    w, h = X1 - X0, Y1 - Y0
    cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2
    p.append(caixa('IlhaGrama', (cx, (-1.6 + Y1) / 2, 0.0), (w, Y1 + 1.6, 0.2), grama, bevel=0.15))
    p.append(caixa('IlhaGramaBorda', (cx, cy, -0.35), (w + 0.1, h + 0.1, 0.6), mat('GramaEscura', '#5fb04a', rug=0.85), bevel=0.3))
    p.append(caixa('IlhaTerra', (cx, cy, -1.4), (w - 0.1, h - 0.1, 1.6), mat('Terra', '#b87a4b', rug=0.9), bevel=0.35))
    p.append(caixa('IlhaPedra', (cx, cy, -2.6), (w - 0.6, h - 0.6, 1.0), mat('TerraFunda', '#8c5a3c', rug=0.95), bevel=0.45))
    # pedrinhas na terra
    rnd = random.Random(7)
    for k in range(26):
        if k % 2:
            x, y = X0 + rnd.uniform(0.5, w - 0.5), Y0 - 0.02
        else:
            x, y = X1 + 0.02, Y0 + rnd.uniform(0.5, h - 0.5)
        p.append(esfera(f'Pedrinha{k}', (x, y, rnd.uniform(-2.4, -0.9)), rnd.uniform(0.12, 0.3), (1.3, 1.3, 0.8), mat('Pedrinha', '#d7a77a', rug=0.8)))
    # rua e calçada estendidas até a beira da ilha
    rua = mat('Rua', '#6e7480', rug=0.97)
    calcada = mat('Calcada', '#d9d3cf', rug=0.8)
    for lado, (a, b) in enumerate(((X0, -8.0), (8.0, X1))):
        p.append(caixa(f'RuaExt{lado}', ((a + b) / 2, -5.2, -0.1), (b - a, 4, 0.2), rua, bevel=0))
        p.append(caixa(f'CalcadaExt{lado}', ((a + b) / 2, -2.4, 0.05), (b - a, 1.6, 0.3), calcada, bevel=0.04))
    for i in range(1):
        for s in (-1, 1):
            p.append(caixa(f'FaixaExt{i}{s}', (s * (9.6 + i * 2.6), -5.2, 0.01), (1.2, 0.2, 0.02), mat('FaixaRua', '#ffffff'), bevel=0))
    # caminho de pedras da calçada até o parquinho e até a piscina
    for k in range(8):
        for s in (-1, 1):
            p.append(cilindro(f'Laje{k}{s}', (s * 8.9, -0.8 + k * 1.2, 0.13), 0.42, 0.06, mat('Laje', '#efe6da', rug=0.8), bevel=0.02, verts=20))
    return p


def mundo(arrumado=True):
    random.seed(4)
    feitas = extras.REFORMA if arrumado else ()
    extras.clinica(feitas)
    bpy.data.objects.remove(bpy.data.objects['Terreno'])  # a grama da ilha substitui o terreno da cena antiga
    p = ilha(arrumado)
    # lado esquerdo: parquinho dos pets
    p += parquinho('Parquinho', -5.6, 12.6, arrumado)
    # lado direito: piscina de hidroterapia
    p += piscina('Piscina', 6.0, 12.8, cheia=arrumado)
    # fundo: árvores, arbustos e cerca
    for i, (x, y, s) in enumerate([(-10.2, 17.4, 1.0), (-6.4, 17.9, 1.15), (-2.4, 17.2, 0.9), (1.6, 17.8, 1.1), (5.6, 17.3, 0.95), (9.8, 17.6, 1.2),
                                   (-10.3, 4.5, 0.85), (10.3, 5.2, 0.8), (-10.4, 9.0, 1.0), (10.4, 9.6, 1.05), (0.2, 12.0, 0.9)]):
        p += arvore(f'Arv{i}', x, y, viva=arrumado, escala=s, seed=i)
    p += cerca('CercaFundo', X0 + 0.6, Y1 - 0.5, X1 - 0.6, Y1 - 0.5, cor='#ffffff' if arrumado else '#a89784', torta=not arrumado)
    for i in range(7):
        p += arbusto(f'ArbFundo{i}', -9.6 + i * 3.2, 8.2 + (i % 2) * 0.6, s=0.7, viva=arrumado, flores=arrumado and i % 2 == 0, seed=i)
    # calçada: bancos, lampiões, caixa de correio
    p += lampiao('Lamp1', -10.6, -2.6, arrumado)
    p += lampiao('Lamp2', 10.6, -2.6, arrumado)
    p += caixa_correio('Correio', 6.7, -2.2)
    if arrumado:
        p += banco('Banco1', -9.0, -1.0)
        p += caminhao_pet('Van', 7.6, -5.3)
        # canteiros de flores na frente dos lados
        for i, x in enumerate((-10.6, 9.4, 10.6, -6.9)):
            p += arbusto(f'Canteiro{i}', x, -1.0, s=0.55, flores=True, seed=10 + i)
    else:
        for k in range(10):
            x = random.choice([-1, 1]) * random.uniform(8.6, 10.8)
            p.append(esfera(f'MatoSolto{k}', (x, random.uniform(-1.2, 16), 0.25), random.uniform(0.25, 0.45), (1.3, 1, 0.7), mat('Mato', '#93a066', rug=0.7)))
        p.append(caixa('PneuVelho', (10.2, -0.8, 0.3), (0.9, 0.9, 0.3), mat('Pneu', '#2f3138', rug=0.6), bevel=0.3))
    juntar('Arredores', p)
    if not arrumado:
        # grama queimada enquanto a clínica está largada
        bpy.data.materials['Grama'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lib.hexcor('#a7b56c')
        bpy.data.materials['GramaEscura'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lib.hexcor('#8c9a58')


def maca():
    """Maca de atendimento (ícone do minigame de atendimentos)."""
    metal = mat('MetalMaca', '#c9d3de', metal=0.7, rug=0.25)
    estofado = mat('Estofado', '#42C9E0', rug=0.35, brilho=0.6)
    p = [caixa('Tampo', (0, 0, 1.25), (3.2, 1.4, 0.32), estofado, bevel=0.14),
         caixa('Base', (0, 0, 1.0), (3.0, 1.2, 0.12), metal, bevel=0.04),
         caixa('Travesseiro', (-1.15, 0, 1.5), (0.7, 1.1, 0.22), mat('Travesseiro', '#ffffff', rug=0.6), bevel=0.1)]
    for dx in (-1.3, 1.3):
        for dy in (-0.5, 0.5):
            p.append(cilindro(f'Perna{dx}{dy}', (dx, dy, 0.5), 0.07, 0.9, metal, bevel=0.02))
            p.append(esfera(f'Rodinha{dx}{dy}', (dx, dy, 0.08), 0.12, material=mat('Rodinha', '#3b4a6b')))
    p.append(esfera('PataMaca', (0.4, -0.71, 1.25), 0.2, (1, 0.25, 0.9), mat('PataBranca', '#ffffff', rug=0.4)))
    juntar('Maca', p)


# ---------------------------------------------------------------- render

def render(nome, res_x, res_y, amostras, sol=True):
    os.makedirs(PASTA, exist_ok=True)
    sc = bpy.context.scene
    lib.configurar_render(512, amostras)
    sc.render.resolution_x = res_x
    sc.render.resolution_y = res_y
    if sol:
        bpy.ops.object.light_add(type='SUN', location=(0, 0, 20))
        s = bpy.context.object
        s.data.energy = 3.2
        s.data.angle = R(8)
        s.data.color = (1.0, 0.95, 0.86)
        s.rotation_euler = (R(48), R(0), R(-40))
        sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.75
    else:
        lib.luzes()
    cam = lib.camera(30, -35)
    # enquadra sempre pela ilha e pelas árvores (iguais em todos os estados), para as camadas baterem
    fixos = [o for o in sc.objects if o.type == 'MESH' and (o.name.startswith(('Ilha', 'Arv')) or (o.parent and o.parent.name.startswith('Arv')))]
    lib.enquadrar(cam, 1.02, fixos or None)
    sc.render.filepath = os.path.join(PASTA, nome + '.png')
    bpy.ops.render.render(write_still=True)
    os.makedirs(os.path.join(lib.PASTA_BLEND, 'mundo'), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(lib.PASTA_BLEND, 'mundo', nome + '.blend'), compress=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['depois']
    for a in args:
        lib.limpar()
        lib._cache.clear()
        if a == 'maca':
            maca()
            render('icone-maca', 512, 512, 48, sol=False)
        else:
            mundo(arrumado=(a == 'depois'))
            f = float(os.environ.get('MUNDO_ESCALA', '1'))
            render(f'mundo-{a}', int(1800 * f), int(1400 * f), 40 if f == 1 else 12)
