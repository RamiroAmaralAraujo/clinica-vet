"""Peças do minigame Combina Pet (combinar 3): petiscos e mimos dos pacientes.

Seis peças com cor e forma bem diferentes (para reconhecer de relance, inclusive por quem
confunde cores) e o novelo arco-íris, a peça especial que leva todas de uma cor.
Acabamento de bala: verniz forte, cores saturadas, vistas de frente e um pouco de cima.
"""
import math
import random

import bpy
from mathutils import Vector

from lib import cilindro, cone, esfera, juntar, mat, mecha, tubo_curva

R = math.radians


def _verniz(nome, cor, rug=0.22):
    return mat(nome, cor, rug=rug, brilho=0.9, sss=0.15)


def osso():
    m = _verniz('Osso', '#ffc93c')
    p = [cilindro('Haste', (0, 0, 0), 0.24, 1.3, m, rot=(0, R(90), 0), bevel=0.1)]
    for lx in (-1, 1):
        for lz in (-1, 1):
            p.append(esfera(f'Ponta{lx}{lz}', (lx * 0.72, 0, lz * 0.2), 0.32, material=m))
    r = juntar('Osso', p)
    r.rotation_euler = (0, R(-30), 0)
    return r


def peixe():
    m = _verniz('Peixe', '#3ba0ff')
    claro = _verniz('PeixeBarriga', '#a9dcff')
    branco = mat('OlhoBranco', '#ffffff', rug=0.1, brilho=0.6)
    preto = mat('OlhoPreto', '#14161c', rug=0.1, brilho=0.9)
    p = [esfera('Corpo', (0, 0, 0), 0.62, (1.25, 0.6, 0.85), m),
         esfera('Barriga', (-0.05, -0.12, -0.18), 0.5, (1.05, 0.5, 0.5), claro)]
    cauda = cone('Cauda', (0.95, 0, 0), 0.45, 0.05, 0.6, m, rot=(0, R(-90), 0), bevel=0.08)
    cauda.scale = (1, 0.35, 1)
    p.append(cauda)
    bar = cone('Barbatana', (0.05, 0, 0.55), 0.25, 0.03, 0.3, m, bevel=0.05)
    bar.scale = (1.2, 0.3, 1)
    p.append(bar)
    p.append(esfera('Olho', (-0.45, -0.3, 0.12), 0.15, material=branco))
    p.append(esfera('Pupila', (-0.5, -0.4, 0.12), 0.08, material=preto))
    p.append(esfera('Brilho', (-0.53, -0.47, 0.16), 0.03, material=mat('BrilhoOlho', '#ffffff', emissao=4)))
    return juntar('Peixe', p)


def patinha():
    m = _verniz('Patinha', '#9a63d6')
    p = [esfera('Almofada', (0, 0, -0.18), 0.55, (1.15, 0.45, 0.95), m)]
    for i, (x, z, s) in enumerate([(-0.62, 0.38, 0.24), (-0.22, 0.66, 0.26), (0.22, 0.66, 0.26), (0.62, 0.38, 0.24)]):
        p.append(esfera(f'Dedo{i}', (x, 0, z), s, (1, 0.5, 1.2), m))
    return juntar('Patinha', p)


def cenoura():
    m = _verniz('Cenoura', '#ff8a2a', 0.3)
    risco = mat('CenouraRisco', '#e26a12', rug=0.4)
    folha = _verniz('FolhaCenoura', '#4cc45a', 0.35)
    corpo = mecha('Corpo', [(0, 0, 0.75), (0, 0, 0.2), (0, 0, -0.45), (0, 0, -0.95)], [0.38, 0.36, 0.24, 0.03],
                  material=m, amostras=30, lados=24)
    p = [corpo]
    for i, z in enumerate((0.35, -0.05, -0.45)):
        r = 0.37 - 0.06 * i if z > 0 else 0.3 - 0.07 * i
        p.append(tubo_curva(f'Risco{i}', [(-r * 0.9, -r * 0.45, z), (0, -r * 1.02, z - 0.03), (r * 0.9, -r * 0.45, z)], 0.018, risco))
    for i, a in enumerate((-35, 0, 35)):
        x = math.sin(R(a)) * 0.45
        z = 0.75 + math.cos(R(a)) * 0.45
        p.append(mecha(f'Folha{i}', [(0, 0, 0.7), (x * 0.5, 0, (0.7 + z) / 2 + 0.05), (x, 0, z)], [0.05, 0.13, 0.02],
                       achatar=0.35, material=folha, amostras=16, lados=12, normal=lambda q: Vector((0, -1, 0))))
    r = juntar('Cenoura', p)
    r.rotation_euler = (0, R(-35), 0)
    return r


def coracao():
    """Coração estufado feito com metaballs (as bolas se fundem numa forma lisa)."""
    m = _verniz('Coracao', '#ff4d6d')
    mb = bpy.data.metaballs.new('Coracao')
    mb.resolution = 0.03
    mb.render_resolution = 0.02
    mb.threshold = 0.6

    def bola(x, z, r, achatar=0.55):
        e = mb.elements.new(type='ELLIPSOID')
        e.co = (x, 0, z)
        e.radius = r
        e.size_x = 1.0
        e.size_y = achatar
        e.size_z = 1.0
    for lado in (-1, 1):
        bola(lado * 0.36, 0.28, 0.62)
        for k in range(1, 7):
            t = k / 7
            bola(lado * 0.36 * (1 - t), 0.28 - 1.0 * t, 0.62 * (1 - 0.75 * t))
    o = bpy.data.objects.new('Coracao', mb)
    bpy.context.collection.objects.link(o)
    mb.materials.append(m)
    return juntar('Coracao', [o])


def folha():
    m = _verniz('Folha', '#43c463', 0.3)
    veia = mat('Veia', '#2f9a48', rug=0.4)
    frente = lambda q: Vector((0, -1, 0))
    p = [mecha('Folha', [(-0.85, 0, -0.65), (-0.3, 0, -0.1), (0.3, 0, 0.35), (0.85, 0, 0.7)], [0.02, 0.42, 0.4, 0.02],
               achatar=0.32, material=m, amostras=40, lados=20, normal=frente)]
    p.append(mecha('Veia', [(-0.8, -0.1, -0.62), (0, -0.13, 0.12), (0.75, -0.1, 0.62)], [0.03, 0.025, 0.01],
                   achatar=0.6, material=veia, amostras=20, lados=8, normal=frente))
    p.append(tubo_curva('Cabinho', [(-0.85, 0, -0.65), (-1.0, 0, -0.85), (-1.05, 0, -1.0)], 0.04, veia))
    return juntar('Folha', p)


def novelo():
    """Novelo arco-íris: a peça especial que leva todas as peças de uma cor."""
    random.seed(5)
    cores = ['#ff4d6d', '#ff8a2a', '#ffc93c', '#43c463', '#3ba0ff', '#9a63d6']
    p = [esfera('Miolo', (0, 0, 0), 0.82, material=_verniz('MioloNovelo', '#fff4fb', 0.5))]
    for i in range(30):
        cor = cores[i % len(cores)]
        bpy.ops.mesh.primitive_torus_add(major_radius=0.86, minor_radius=0.085, major_segments=72, minor_segments=12,
                                         rotation=(random.uniform(0, math.pi), random.uniform(0, math.pi), random.uniform(0, math.pi)))
        t = bpy.context.object
        t.name = f'Fio{i}'
        t.data.materials.append(mat(f'Fio{cor}', cor, rug=0.45, brilho=0.4, sss=0.2))
        bpy.ops.object.shade_smooth()
        p.append(t)
    p.append(tubo_curva('Ponta', [(0.6, -0.5, -0.3), (0.95, -0.7, -0.55), (1.15, -0.6, -0.9), (1.35, -0.75, -1.0)], 0.06,
                        mat('Fio#9a63d6', '#9a63d6', rug=0.45, brilho=0.4, sss=0.2)))
    return juntar('Novelo', p)


OPCOES = {'elevacao': 18, 'giro': -8, 'res': 384, 'margem': 1.12}
TRABALHOS = [
    ('combina-osso', 'combina', osso, OPCOES),
    ('combina-peixe', 'combina', peixe, OPCOES),
    ('combina-patinha', 'combina', patinha, OPCOES),
    ('combina-cenoura', 'combina', cenoura, OPCOES),
    ('combina-coracao', 'combina', coracao, OPCOES),
    ('combina-folha', 'combina', folha, OPCOES),
    ('combina-novelo', 'combina', novelo, OPCOES),
]
