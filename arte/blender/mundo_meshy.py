"""Mini mundo 2.5D montado com os modelos da Meshy (arte/meshy/mapa/*.glb).

A ilha (grama, terra, rua e calçada) vem de mundo.py; os objetos são os GLB da Meshy,
escalados e posicionados aqui.  Uso (dentro de arte/blender):

    python mundo_meshy.py -- depois antes

Renders em arte/renders/mundo/meshy-<estado>.png, mesmo enquadramento nos dois estados.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import mundo  # noqa: E402
import extras  # noqa: E402
from lib import caixa, esfera, mat  # noqa: E402

R = math.radians
MAPA = os.path.join(lib.RAIZ, 'arte', 'meshy', 'mapa')


def importar(nome, x, y, tamanho, eixo='largura', giro=0.0, z=0.0, rotulo=None, pasta=MAPA, espelhar=False):
    """Importa um GLB da Meshy, gira em Z e escala para `tamanho` (maior lado no chão ou altura).

    `espelhar` vira o modelo no eixo X (a mesma casa ao contrário, para a cidade não parecer repetida)."""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(pasta, nome + '.glb'))
    novos = [o for o in bpy.data.objects if o not in antes]
    for o in [o for o in novos if o.type == 'MESH' and o.name.startswith('Icosphere')]:
        novos.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    raiz = bpy.data.objects.new(rotulo or nome, None)
    bpy.context.collection.objects.link(raiz)
    for o in novos:
        if o.parent is None:
            o.parent = raiz
    raiz.rotation_euler = (0, 0, R(giro))
    bpy.context.view_layer.update()
    malhas = [o for o in novos if o.type == 'MESH']
    pts = [o.matrix_world @ Vector(c) for o in malhas for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    dim = mx - mn
    ref = dim.z if eixo == 'altura' else max(dim.x, dim.y)
    s = tamanho / ref
    if espelhar:  # espelha antes de girar: a casa fica ao contrário mas de frente para a câmera
        raiz.rotation_euler = (0, 0, 0)
        raiz.scale = (-s, s, s)
        raiz.rotation_euler = (0, 0, R(giro))
    else:
        raiz.scale = (s, s, s)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in malhas for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    centro = (mn + mx) / 2
    raiz.location = (x - centro.x, y - centro.y, z - mn.z)
    for o in malhas:
        o['meshy'] = nome
    return raiz


def desbotar(raiz, quanto=0.72, amarelar=0.025):
    """Deixa os materiais de um objeto apagados e amarelados (terreno largado)."""
    vistos = set()
    for o in raiz.children_recursive:
        if o.type != 'MESH':
            continue
        for slot in o.material_slots:
            m = slot.material
            if not m or m.name in vistos or not m.use_nodes:
                continue
            vistos.add(m.name)
            nt = m.node_tree
            bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if not bsdf or not bsdf.inputs['Base Color'].is_linked:
                continue
            link = bsdf.inputs['Base Color'].links[0]
            hsv = nt.nodes.new('ShaderNodeHueSaturation')
            hsv.inputs['Saturation'].default_value = quanto
            hsv.inputs['Hue'].default_value = 0.5 - amarelar
            hsv.inputs['Value'].default_value = 0.88
            nt.links.new(link.from_socket, hsv.inputs['Color'])
            nt.links.new(hsv.outputs['Color'], bsdf.inputs['Base Color'])


def base():
    """Ilha de mundo.py com a rua e a calçada inteiras (a clínica antiga trazia o miolo)."""
    p = mundo.ilha(True)
    rua = mat('Rua', '#6e7480', rug=0.97)
    p.append(caixa('RuaMeio', (0, -5.2, -0.1), (16, 4, 0.2), rua, bevel=0))
    p.append(caixa('CalcadaMeio', (0, -2.4, 0.05), (16, 1.6, 0.3), mat('Calcada', '#d9d3cf', rug=0.8), bevel=0.04))
    for i in range(6):
        p.append(caixa(f'Faixa{i}', (-6.5 + i * 2.6, -5.2, 0.01), (1.2, 0.2, 0.02), mat('FaixaRua', '#ffffff'), bevel=0))
    return p


def letreiro():
    """Letreiro da clínica por cima do retângulo liso do modelo (a Meshy não escreve texto)."""
    roxo = mat('TextoLetreiro', '#6E4592', rug=0.3, brilho=0.5)
    ciano = mat('Cruz', '#42C9E0')
    caixa('LetreiroPlaca', (0, LETREIRO[1], LETREIRO[2]), (LETREIRO[0], 0.25, 1.25), mat('Letreiro', '#ffffff', rug=0.4, brilho=0.4), bevel=0.25)
    extras._texto('CLÍNICA VET', (0.35, LETREIRO[1] - 0.16, LETREIRO[2]), 0.72, roxo)
    cx = -LETREIRO[0] / 2 + 0.55
    caixa('CruzV', (cx, LETREIRO[1] - 0.16, LETREIRO[2]), (0.2, 0.08, 0.7), ciano, bevel=0.03)
    caixa('CruzH', (cx, LETREIRO[1] - 0.17, LETREIRO[2]), (0.7, 0.08, 0.2), ciano, bevel=0.03)
    # cobre os rabiscos de "letras" da platibanda com uma placa lilás e uma patinha
    caixa('PlatibandaPlaca', (0, PLATIBANDA[1], PLATIBANDA[2]), (PLATIBANDA[0], 0.2, 1.35), mat('Platibanda', '#efe2fb', rug=0.4, brilho=0.3), bevel=0.2)
    esfera('PataPlatibanda', (0, PLATIBANDA[1] - 0.12, PLATIBANDA[2] - 0.05), 0.3, (1, 0.25, 0.85), mat('PataRoxa', '#8859B1', rug=0.4))
    for k, dx in enumerate((-0.38, -0.13, 0.13, 0.38)):
        esfera(f'Dedo{k}', (dx, PLATIBANDA[1] - 0.12, PLATIBANDA[2] + 0.33 + (0.06 if k in (1, 2) else 0)), 0.11, (1, 0.25, 1), mat('PataRoxa', '#8859B1', rug=0.4))


LETREIRO = (5.4, 1.25, 5.75)     # largura, y da frente, altura
PLATIBANDA = (5.8, 1.6, 7.6)


ARVORES = [  # (x, y, altura, modelo)
    (-10.2, 17.4, 5.6, 'arvore-redonda'), (-6.4, 18.0, 6.2, 'arvore-alta'), (-2.4, 17.4, 5.2, 'arvore-redonda'),
    (1.8, 18.0, 6.0, 'arvore-alta'), (5.8, 17.4, 5.4, 'arvore-redonda'), (9.9, 17.6, 6.4, 'arvore-alta'),
    (-10.3, 4.6, 4.6, 'arvore-redonda'), (10.3, 5.4, 4.8, 'arvore-redonda'), (-10.4, 9.4, 5.8, 'arvore-alta'), (10.4, 9.8, 5.6, 'arvore-alta'),
]
ARBUSTOS = [(-6.2, 7.6), (-3.2, 8.4), (3.4, 8.2), (6.4, 7.6), (-10.4, -0.8), (10.4, -0.8), (-4.6, -0.9), (4.8, -0.9)]


def montar(arrumado=True):
    random.seed(4)
    base()
    if arrumado:
        importar('clinica-reformada', 0, 1.8, 10.4, rotulo='Clinica')
        letreiro()
    else:
        importar('clinica-abandonada', 0, 2.6, 9.6, rotulo='Clinica')
    vivos = []
    for i, (x, y, h, m) in enumerate(ARVORES):
        vivos.append(importar(m, x, y, h, eixo='altura', giro=random.uniform(0, 360), rotulo=f'Arv{i}'))
    for i, (x, y) in enumerate(ARBUSTOS):
        vivos.append(importar('arbusto-flores', x, y, 1.7 if arrumado else 1.3, giro=random.uniform(0, 360), rotulo=f'Arbusto{i}'))
    vivos.append(importar('casinha-cachorro', -9.4, 13.6, 3.6, giro=-20, rotulo='Casinha'))
    for i, x in enumerate((-10.6, -6.4, 6.4, 10.6)):
        importar('poste-luz', x, -2.4, 4.2, eixo='altura', rotulo=f'Poste{i}')
    if arrumado:
        importar('parquinho-pet', -5.4, 12.8, 7.4, rotulo='Parquinho')
        importar('piscina-hidroterapia', 5.8, 13.0, 7.2, giro=0, rotulo='Piscina')
        importar('banco-praca', -7.6, -0.9, 2.6, rotulo='Banco')
        importar('van-clinica', 7.4, -5.2, 4.8, rotulo='Van')
        # cerca branca no fundo
        mundo.cerca('CercaFundo', mundo.X0 + 0.6, mundo.Y1 - 0.5, mundo.X1 - 0.6, mundo.Y1 - 0.5, cor='#ffffff')
    else:
        for r in vivos:
            desbotar(r)
        bpy.data.materials['Grama'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lib.hexcor('#a7b56c')
        bpy.data.materials['GramaEscura'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lib.hexcor('#8c9a58')
        mundo.cerca('CercaFundo', mundo.X0 + 0.6, mundo.Y1 - 0.5, mundo.X1 - 0.6, mundo.Y1 - 0.5, cor='#a89784', torta=True)
        # terreno largado onde vão o parquinho e a piscina
        for k, (x, y) in enumerate([(-5.4, 12.8), (5.8, 13.0)]):
            esfera(f'Terrao{k}', (x, y, -0.25), 3.4, (1.1, 0.9, 0.1), mat('TerraLote', '#c9b48a', rug=0.95))
        for k in range(14):
            x = random.uniform(-9, 9)
            y = random.uniform(9.5, 16)
            esfera(f'Mato{k}', (x, y, 0.2), random.uniform(0.3, 0.5), (1.3, 1, 0.7), mat('Mato', '#93a066', rug=0.7))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['depois']
    f = float(os.environ.get('MUNDO_ESCALA', '1'))
    for a in args:
        lib.limpar()
        lib._cache.clear()
        montar(arrumado=(a == 'depois'))
        mundo.render(f'meshy-{a}', int(1800 * f), int(1400 * f), 40 if f == 1 else 12)
