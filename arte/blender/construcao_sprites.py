"""Objetos do modo construção: cada item da loja sozinho, em cada giro, com a câmera e a luz do mini mundo.

O item é montado em volta do ponto CENTRO (que cai bem no meio do mapa), então a posição dele na imagem
é conhecida e o jogo consegue desenhá-lo em qualquer casa da grade.

Uso (dentro de arte/blender; roda com o Blender ou com `pip install bpy`):
    python construcao_sprites.py                    # tudo
    python construcao_sprites.py -- banco cerca     # só estes itens (ou chao-seco / chao-verde)
    CAMADAS_AMOSTRAS=8 python construcao_sprites.py # prévia rápida

Saída: arte/renders/mundo/construcao/<item>-<giro>.png + .json. Depois: python3 arte/scripts/construcao_jogo.py
"""
import json
import math
import os
import sys

import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import mundo  # noqa: E402
import mundo_meshy as mm  # noqa: E402
import mundo_camadas as mc  # noqa: E402
import cidade  # noqa: E402
from lib import caixa, cilindro, cone, esfera, mat, toro  # noqa: E402

R = math.radians
PASTA = os.path.join(lib.PASTA_PNG, 'mundo', 'construcao')
CASA = 1.25  # lado de uma casa da grade em unidades do mundo (igual a CASA em src/data/construcao.ts)
MASCOTE = os.path.join(lib.RAIZ, 'arte', 'meshy', 'mascote')


# ---------------------------------------------------------------- modelos (montados em volta de 0, 0)

def glb(nome, tam, eixo='largura', pasta=mm.MAPA, extra=None):
    def f():
        mm.importar(nome, 0, 0, tam, eixo=eixo, pasta=pasta)
        if extra:
            extra()
    return f


def clinica_nova():
    # o letreiro foi medido com a clínica em y = 1.8: monta lá e traz tudo para o centro
    mm.importar('clinica-reformada', 0, 1.8, 10.4)
    mm.letreiro()
    return (0, 1.8)


def flores():
    caixa('Terra', (0, 0, 0.14), (1.02, 1.02, 0.2), mat('TerraVaso', '#8a5a3c', rug=0.9), bevel=0.05)
    for s in (-1, 1):
        caixa(f'BX{s}', (0, s * 0.52, 0.18), (1.16, 0.12, 0.3), mat('Madeira', '#d9a36a', rug=0.6), bevel=0.04)
        caixa(f'BY{s}', (s * 0.52, 0, 0.18), (0.12, 1.16, 0.3), mat('Madeira', '#d9a36a', rug=0.6), bevel=0.04)
    cores = ['#ff7aa8', '#ffd23f', '#c77dff', '#ffffff', '#ff9f43']
    for i in range(3):
        for j in range(3):
            x, y = (i - 1) * 0.3, (j - 1) * 0.3
            h = 0.55 + 0.07 * ((i * 2 + j) % 3)
            esfera(f'Fo{i}{j}', (x, y, 0.32), 0.17, (1, 1, 0.8), mat('Folhagem', '#4fb84a', rug=0.7))
            c = mat(f'Petala{(i + 2 * j) % 5}', cores[(i + 2 * j) % 5], rug=0.5)
            for k in range(5):
                a = k * 2 * math.pi / 5
                esfera(f'P{i}{j}{k}', (x + math.cos(a) * 0.085, y + math.sin(a) * 0.085, h), 0.075, (1, 1, 0.7), c)
            esfera(f'M{i}{j}', (x, y, h + 0.04), 0.06, material=mat('Miolo', '#ffb020' if cores[(i + 2 * j) % 5] != '#ffd23f' else '#a5622a', rug=0.5))


def cerca():
    m = mat('CercaBranca', '#ffffff', rug=0.5, brilho=0.3)
    for k in range(3):
        x = (k - 1) * CASA / 3
        caixa(f'Ripa{k}', (x, 0, 0.5), (0.2, 0.1, 0.9), m, bevel=0.03)
        cone(f'Ponta{k}', (x, 0, 1.02), 0.13, 0.01, 0.18, m, bevel=0.01, verts=4, rot=(0, 0, R(45)))
    for z in (0.35, 0.75):
        caixa(f'Trave{z}', (0, 0.07, z), (CASA, 0.07, 0.12), m, bevel=0.02)


def laje():
    c = [mat('LajeA', '#f6ecdf', rug=0.8), mat('LajeB', '#eadcc9', rug=0.8)]
    for k, (x, y, r) in enumerate([(-0.27, 0.28, 0.27), (0.3, 0.3, 0.24), (0.27, -0.27, 0.29), (-0.3, -0.27, 0.25)]):
        cilindro(f'Pedra{k}', (x, y, 0.085), r, 0.07, c[k % 2], bevel=0.03, verts=9, rot=(0, 0, k * 0.7), escala=(1.12, 1, 1))


def tijolo():
    caixa('Rejunte', (0, 0, 0.07), (CASA, CASA, 0.05), mat('Rejunte', '#e6cfc0', rug=0.9), bevel=0)
    cores = ['#d9795a', '#cf6b4e', '#e08a68']
    n, w = 4, CASA / 4
    for j in range(n):
        for i in range(2):
            horiz = (i + j) % 2 == 0
            for k in range(2):
                bx = -CASA / 2 + i * 2 * w + w
                by = -CASA / 2 + (j // 2) * 2 * w + w
                if j % 2:
                    continue
                px, py = (bx, by + (k - 0.5) * w) if (i + j // 2) % 2 == 0 else (bx + (k - 0.5) * w, by)
                t = (2 * w - 0.04, w - 0.04, 0.06) if (i + j // 2) % 2 == 0 else (w - 0.04, 2 * w - 0.04, 0.06)
                caixa(f'T{i}{j}{k}', (px, py, 0.1), t, mat(f'Tijolo{(i + j + k) % 3}', cores[(i + j + k) % 3], rug=0.8), bevel=0.015)


def deque():
    caixa('Base', (0, 0, 0.07), (CASA, CASA, 0.05), mat('DequeJunta', '#9c6a3c', rug=0.9), bevel=0)
    cores = ['#d9a36a', '#cf9558', '#e2b07a']
    for k in range(4):
        w = CASA / 4
        caixa(f'Tabua{k}', (0, -CASA / 2 + w * (k + 0.5), 0.11), (CASA, w - 0.035, 0.07), mat(f'Tabua{k % 3}', cores[k % 3], rug=0.6), bevel=0.015)


def correio():
    cilindro('Pe', (0, 0, 0.55), 0.08, 1.1, mat('PeCorreio', '#ffffff', rug=0.5), bevel=0.02)
    roxo = mat('Correio', '#8859B1', rug=0.35, brilho=0.5)
    caixa('Caixa', (0, 0, 1.2), (0.52, 0.85, 0.3), roxo, bevel=0.05)
    cilindro('Tampa', (0, 0, 1.33), 0.26, 0.85, roxo, rot=(R(90), 0, 0), bevel=0.04)
    caixa('Porta', (0, -0.44, 1.26), (0.4, 0.04, 0.36), mat('PortaCorreio', '#f3e7fe', rug=0.4), bevel=0.08)
    caixa('Haste', (-0.3, 0.1, 1.5), (0.04, 0.06, 0.45), mat('Bandeirinha', '#42C9E0'), bevel=0.01)
    caixa('Bandeira', (-0.3, 0.0, 1.66), (0.04, 0.28, 0.18), mat('Bandeirinha', '#42C9E0'), bevel=0.02)


def hidrante():
    v = mat('Hidrante', '#e8443c', rug=0.3, brilho=0.6)
    a = mat('HidranteTampa', '#ffd23f', rug=0.35, brilho=0.6)
    cilindro('Base', (0, 0, 0.12), 0.36, 0.16, v, bevel=0.05)
    cilindro('Corpo', (0, 0, 0.6), 0.25, 0.9, v, bevel=0.05)
    cilindro('Anel', (0, 0, 0.98), 0.32, 0.1, v, bevel=0.04)
    esfera('Cupula', (0, 0, 1.03), 0.26, (1, 1, 0.95), v)
    cilindro('Pino', (0, 0, 1.32), 0.08, 0.12, a, bevel=0.03, verts=6)
    for s in (-1, 1):
        cilindro(f'Lado{s}', (s * 0.28, 0, 0.72), 0.12, 0.2, a, rot=(0, R(90), 0), bevel=0.03)
    cilindro('Frente', (0, -0.28, 0.66), 0.16, 0.18, a, rot=(R(90), 0, 0), bevel=0.03)


def potes():
    for x, cor, dentro, nome in ((-0.3, '#8859B1', '#7fdcf2', 'Agua'), (0.3, '#42C9E0', '#a8703a', 'Racao')):
        cone(f'Pote{nome}', (x, 0, 0.17), 0.29, 0.22, 0.24, mat(f'Pote{nome}', cor, rug=0.3, brilho=0.6), bevel=0.04)
        cilindro(f'Dentro{nome}', (x, 0, 0.29), 0.18, 0.04, mat(f'Dentro{nome}', dentro, rug=0.2 if nome == 'Agua' else 0.8, brilho=0.6), bevel=0.01)
    for k in range(7):
        a = k * 0.9
        esfera(f'Grao{k}', (0.3 + math.cos(a) * 0.1 * (k % 3) / 1.6, math.sin(a) * 0.1 * (k % 3) / 1.6, 0.33), 0.055, material=mat('Grao', '#c4874a', rug=0.7))


def mesa():
    branco = mat('MesaBranca', '#fffaf2', rug=0.4, brilho=0.4)
    cilindro('Tampo', (0, 0, 0.82), 0.62, 0.08, branco, bevel=0.03)
    cilindro('PeMesa', (0, 0, 0.45), 0.08, 0.75, branco, bevel=0.02)
    cilindro('BaseMesa', (0, 0, 0.1), 0.35, 0.08, branco, bevel=0.03)
    cilindro('Haste', (0, 0, 1.7), 0.045, 1.8, branco, bevel=0.01)
    n = 8
    for k in range(n):  # gomos do guarda-sol, roxo e branco
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        me = bpy.data.meshes.new(f'Gomo{k}')
        r, z0, z1 = 1.22, 2.2, 2.75
        me.from_pydata([(0, 0, z1), (r * math.cos(a0), r * math.sin(a0), z0), (r * math.cos(a1), r * math.sin(a1), z0),
                        (r * math.cos(a1), r * math.sin(a1), z0 - 0.14), (r * math.cos(a0), r * math.sin(a0), z0 - 0.14)], [], [(0, 1, 2), (1, 4, 3, 2)])
        o = bpy.data.objects.new(f'Gomo{k}', me)
        bpy.context.collection.objects.link(o)
        o.data.materials.append(mat('GomoRoxo', '#8859B1', rug=0.6) if k % 2 else mat('GomoBranco', '#ffffff', rug=0.6))
    esfera('Bolinha', (0, 0, 2.8), 0.08, material=mat('GomoRoxo', '#8859B1', rug=0.6))
    for k, (x, y) in enumerate(((-0.92, 0), (0.92, 0), (0, -0.92))):
        cilindro(f'Banqueta{k}', (x, y, 0.48), 0.26, 0.12, mat('Banqueta', '#42C9E0', rug=0.4, brilho=0.5), bevel=0.05)
        cilindro(f'PeBanqueta{k}', (x, y, 0.24), 0.07, 0.42, branco, bevel=0.02)


def arco():
    rosa, azul = mat('ArcoRosa', '#ff7aa8', rug=0.3, brilho=0.5), mat('ArcoPe', '#42C9E0', rug=0.4, brilho=0.4)
    toro('Arco', (0, 0, 1.15), 0.66, 0.12, rosa, rot=(R(90), 0, 0))
    for s in (-1, 1):
        cilindro(f'Poste{s}', (s * 0.86, 0, 0.75), 0.08, 1.5, mat('PosteArco', '#ffffff', rug=0.4), bevel=0.02)
        esfera(f'Topo{s}', (s * 0.86, 0, 1.55), 0.13, material=mat('TopoArco', '#ffd23f', rug=0.3, brilho=0.6))
        caixa(f'Pe{s}', (s * 0.86, 0, 0.12), (0.24, 0.85, 0.16), azul, bevel=0.05)


def placa():
    for s in (-1, 1):
        caixa(f'Poste{s}', (s * 0.36, 0.03, 0.5), (0.11, 0.11, 1.0), mat('PosteMadeira', '#b97a45', rug=0.7), bevel=0.03)
    caixa('Tabua', (0, -0.04, 1.02), (1.1, 0.12, 0.78), mat('Tabua', '#e2b07a', rug=0.6), bevel=0.08)
    roxo = mat('PataRoxa', '#8859B1', rug=0.4)
    esfera('Pata', (0, -0.1, 0.93), 0.17, (1.1, 0.3, 0.9), roxo)
    for k, dx in enumerate((-0.23, -0.08, 0.08, 0.23)):
        esfera(f'Dedo{k}', (dx, -0.1, 1.15 + (0.05 if k in (1, 2) else 0)), 0.07, (1, 0.3, 1.2), roxo)


def estatua():
    pedra = mat('Pedra', '#b9b0c6', rug=0.75, brilho=0.1)
    caixa('Degrau', (0, 0, 0.16), (2.1, 2.1, 0.24), pedra, bevel=0.06)
    caixa('Pedestal', (0, 0, 0.6), (1.4, 1.4, 0.75), pedra, bevel=0.06)
    caixa('Plaqueta', (0, -0.71, 0.62), (0.8, 0.06, 0.34), mat('Plaqueta', '#8859B1', rug=0.3, brilho=0.6), bevel=0.04)
    r = mm.importar('mascote-parado', 0, 0, 2.3, eixo='altura', pasta=MASCOTE, z=0.95)
    ouro = mat('Ouro', '#ffc83c', rug=0.28, brilho=0.6, metal=0.55)
    for o in r.children_recursive:
        if o.type == 'MESH':
            o.data.materials.clear()
            o.data.materials.append(ouro)


# (nome, construtor, giros)
ITENS = [
    ('clinica-velha', glb('clinica-abandonada', 9.6), (0, 3)),
    ('clinica-nova', clinica_nova, (0, 3)),
    ('casinha', glb('casinha-cachorro', 3.6), (0, 1, 2, 3)),
    ('parquinho', glb('parquinho-pet', 7.4), (0, 1, 2, 3)),
    ('piscina', glb('piscina-hidroterapia', 7.2), (0, 1, 2, 3)),
    ('banco', glb('banco-praca', 2.4), (0, 1, 2, 3)),
    ('poste', glb('poste-luz', 4.0, 'altura'), (0,)),
    ('arvore', glb('arvore-redonda', 4.6, 'altura'), (0,)),
    ('arvore-alta', glb('arvore-alta', 5.2, 'altura'), (0,)),
    ('arbusto', glb('arbusto-flores', 1.4), (0,)),
    ('flores', flores, (0,)),
    ('cerca', cerca, (0, 1)),
    ('laje', laje, (0, 1)),
    ('tijolo', tijolo, (0,)),
    ('deque', deque, (0, 1)),
    ('correio', correio, (0, 3)),
    ('hidrante', hidrante, (0, 3)),
    ('potes', potes, (0, 1)),
    ('mesa', mesa, (0,)),
    ('arco', arco, (0, 1)),
    ('placa', placa, (0, 3)),
    ('fonte', glb('fonte', 3.7, pasta=cidade.CIDADE), (0,)),
    ('estatua', estatua, (0, 3)),
]
PISOS = {'laje', 'tijolo', 'deque'}


def apanhador():
    """Chão liso do terreno que só recebe a sombra."""
    return caixa('Apanhador', (mc.CENTRO[0], mc.CENTRO[1], 0.03), (60, 60, 0.06), mat('Grama', '#52c24c', rug=0.85, brilho=0.0), bevel=0)


def render(nome, construtor, giro, cam_dados):
    lib.limpar()
    lib._cache.clear()
    sombra = [] if nome in PISOS else [apanhador()]
    antes = set(bpy.data.objects)
    cx, cy = construtor() or (0, 0)
    novos = [o for o in bpy.data.objects if o not in antes]
    bpy.context.view_layer.update()
    # gira em volta do próprio centro e leva para o meio do mapa
    m = Matrix.Translation((mc.CENTRO[0], mc.CENTRO[1], 0)) @ Matrix.Rotation(R(90 * giro), 4, 'Z') @ Matrix.Translation((-cx, -cy, 0))
    for o in novos:
        if o.parent is None:
            o.matrix_world = m @ o.matrix_world
    bpy.context.view_layer.update()
    objs = [o for o in novos if o.type in {'MESH', 'CURVE', 'FONT'}]
    alto = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box)
    salvar(f'{nome}-{giro}', objs, sombra, cam_dados, {'alto': round(alto, 2)})


def render_chao(verde, cam_dados):
    lib.limpar()
    lib._cache.clear()
    antes = set(bpy.data.objects)
    cidade.chao_lote(verde, vazio=True)
    salvar('chao-verde' if verde else 'chao-seco', [o for o in bpy.data.objects if o not in antes], [], cam_dados, {})


def recorte(cam, objs):
    """Retângulo de tela do objeto junto com a sombra dele no chão (a do sol de mc.preparar)."""
    sol = Euler((R(46), 0, R(-40))).to_matrix() @ Vector((0, 0, -1))
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    pts += [p + sol * (max(p.z, 0) / -sol.z) for p in pts]
    tela = [mc.tela(cam, p) for p in pts]
    xs, ys = [t[0] for t in tela], [t[1] for t in tela]
    return max(0, int(min(xs) - 14)), min(mc.LARG, int(max(xs) + 14)), max(0, int(min(ys) - 14)), min(mc.ALT, int(max(ys) + 14))


def salvar(nome, objs, sombra, cam_dados, info):
    cam = mc.preparar(cam_dados, sombra)
    sc = bpy.context.scene
    sc.cycles.adaptive_threshold = 0.03  # o denoiser cuida do resto; as áreas lisas terminam bem antes
    x0, x1, y0, y1 = recorte(cam, objs)
    sc.render.use_border = sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = x0 / mc.LARG, x1 / mc.LARG
    sc.render.border_min_y, sc.render.border_max_y = 1 - y1 / mc.ALT, 1 - y0 / mc.ALT
    sc.render.filepath = os.path.join(PASTA, nome + '.png')
    bpy.ops.render.render(write_still=True)
    info.update({'x': x0, 'y': y0})
    json.dump(info, open(os.path.join(PASTA, nome + '.json'), 'w'))
    print('OBJ', nome, info, flush=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(PASTA, exist_ok=True)
    cam_dados = mc.montar_camera()
    # a projeção do chão: onde cai o ponto (0, 0) e quanto cada unidade do mundo anda na tela
    cam = mc.preparar(cam_dados, [])
    o, ux, uy, uz = (mc.tela(cam, p) for p in ((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)))
    json.dump({'origem': o, 'ux': [ux[0] - o[0], ux[1] - o[1]], 'uy': [uy[0] - o[0], uy[1] - o[1]], 'uz': uz[1] - o[1],
               'centro': mc.tela(cam, (*mc.CENTRO, 0))}, open(os.path.join(PASTA, '_projecao.json'), 'w'))
    for verde in (False, True):
        if not args or f"chao-{'verde' if verde else 'seco'}" in args:
            render_chao(verde, cam_dados)
    for nome, f, giros in ITENS:
        if not args or nome in args:
            for g in giros:
                render(nome, f, g, cam_dados)
