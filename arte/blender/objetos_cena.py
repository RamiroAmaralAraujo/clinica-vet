"""Objetos em 3D para encaixar nos fundos pintados, na mesma perspectiva da sala (arte/ia/escolhidas/<fundo>-sala.png).

Uso (dentro de arte/blender):  blender -b -P objetos_cena.py -- fundo-consultorio   (ou fundo-petshop)
Saída: arte/ia/escolhidas/<fundo>-mesa.png (768x1344, fundo transparente, com a sombra no chão).
Depois: python arte/ia/juntar_objetos.py <fundo> junta os objetos com a sala.
"""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from lib import caixa, cilindro, esfera, mat, toro  # noqa: E402
from recompensas import _mover, _pata  # noqa: E402

LARG, ALT = 768, 1344
FOCO = 900            # distância focal em px


def mesa():
    aco = mat('MesaAco', '#c3cbdc', metal=0.55, rug=0.28, brilho=0.5)
    aco2 = mat('MesaAcoEscuro', '#8f9ab3', metal=0.6, rug=0.3)
    roxo = mat('MesaTapete', '#9b5fd0', rug=0.55, brilho=0.3)
    ciano = mat('MesaCiano', '#42C9E0', rug=0.5, brilho=0.3)
    branco = mat('MesaBranco', '#fff8ee', rug=0.6)
    w, d, h = 1.35, 0.68, 0.92
    caixa('Tampo', (0, 0, h), (w, d, 0.07), aco, bevel=0.025)
    caixa('Tapete', (0, 0, h + 0.05), (w - 0.14, d - 0.12, 0.035), roxo, bevel=0.015)
    for x in (-1, 1):
        for y in (-1, 1):
            cilindro(f'Perna{x}{y}', (x * (w / 2 - 0.08), y * (d / 2 - 0.08), h / 2), 0.035, h, aco2, bevel=0.005)
            esfera(f'Pe{x}{y}', (x * (w / 2 - 0.08), y * (d / 2 - 0.08), 0.03), 0.05, (1, 1, 0.6), mat('MesaPe', '#6E4592', rug=0.4))
    caixa('PrateleiraBaixa', (0, 0, 0.3), (w - 0.14, d - 0.12, 0.035), aco, bevel=0.012)
    # toalhas dobradas, atadura e pote na prateleira de baixo
    for i in range(3):
        caixa(f'Toalha{i}', (-0.32, -0.05, 0.35 + i * 0.065), (0.42, 0.36, 0.06), ciano if i % 2 == 0 else branco, bevel=0.025)
    cilindro('Pote', (0.12, -0.08, 0.43), 0.1, 0.22, ciano, bevel=0.03)
    cilindro('PoteTampa', (0.12, -0.08, 0.56), 0.105, 0.05, branco, bevel=0.015)
    cilindro('Atadura', (0.38, -0.1, 0.42), 0.1, 0.16, branco, rot=(1.5708, 0, 0), bevel=0.015)
    toro('AtaduraVolta', (0.38, -0.185, 0.42), 0.055, 0.008, mat('MesaDobra', '#dcc09a', rug=0.7), rot=(1.5708, 0, 0))


def saco(nome, x, y, giro, cor, faixa, alt=0.95, larg=0.62):
    """Saco de ração estufado, sem texto: faixa colorida e uma patinha."""
    p = [caixa(f'{nome}Corpo', (0, 0, alt / 2), (larg, 0.3, alt), mat(f'{nome}Cor', cor, rug=0.45, brilho=0.35), bevel=0.11, segs=6),
         caixa(f'{nome}Topo', (0, 0, alt + 0.02), (larg * 0.86, 0.09, 0.13), mat(f'{nome}Faixa', faixa, rug=0.4), bevel=0.03),
         cilindro(f'{nome}Selo', (0, -0.155, alt * 0.52), larg * 0.34, 0.03, mat('SacoSelo', '#fff8ee', rug=0.5), rot=(1.5708, 0, 0), bevel=0.01)]
    p.append(_mover(_pata(mat(f'{nome}Pata', faixa, rug=0.4), 1, f'{nome}Pata'), (0, -0.18, alt * 0.52), esc=larg * 0.42))
    return _mover(lib.juntar(nome, p), (x, y, 0), (0, 0, giro))


def caminha(nome, x, y, raio, cor, almofada):
    toro(f'{nome}Borda', (x, y, 0.09), raio, 0.1, mat(f'{nome}Cor', cor, rug=0.75, sss=0.05), escala=(1, 0.86, 1))
    esfera(f'{nome}Almofada', (x, y, 0.13), raio * 0.93, (1, 0.86, 0.26), mat(f'{nome}Almofada', almofada, rug=0.8))


def petshop():
    saco('SacoLaranja', 0.28, 0.45, 0.1, '#ff9a3d', '#8859B1')
    saco('SacoCiano', 0.86, 0.5, -0.12, '#42C9E0', '#6E4592', alt=0.86)
    saco('SacoRoxo', 0.56, 0.12, 0.05, '#9b5fd0', '#ffd257', alt=0.66, larg=0.5)
    caminha('CamaGrande', -0.42, -0.35, 0.44, '#8859B1', '#fff0d8')
    caminha('CamaPequena', 0.62, -0.75, 0.3, '#42C9E0', '#ffd9e6')
    osso = mat('Osso', '#fff1d6', rug=0.45, brilho=0.3)
    o = [cilindro('OssoMeio', (0, 0, 0), 0.04, 0.24, osso, rot=(0, 1.5708, 0), bevel=0.01)]
    o += [esfera(f'OssoPonta{a}{b}', (a * 0.13, b * 0.045, 0), 0.06, material=osso) for a in (-1, 1) for b in (-1, 1)]
    _mover(lib.juntar('OssoBrinquedo', o), (-0.42, -0.5, 0.27), (0.25, 0, 0.35))


# fundo: (objetos, ponto de fuga em px na sala, altura da câmera, distância até a origem, luz do teto/janela/frente,
#         base da faixa renderizada: 0 quando a sombra se espalha por todo o chão)
CENAS = {
    'fundo-consultorio': (mesa, (384, 715), 1.6, 3.85, (22, 32, 24), 0.0),
    'fundo-petshop': (petshop, (385, 835), 1.2, 5.4, (26, 40, 34), 0.1),
}


def luz(nome, loc, energia, cor, tam):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object
    l.name = nome
    l.data.energy, l.data.color, l.data.size = energia, cor, tam
    l.rotation_euler = (lib.Vector((0, 0, 0.6)) - lib.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


NOME = sys.argv[sys.argv.index('--') + 1]
montar, PONTO_FUGA, OLHO, FUNDO, (TETO, JANELA, FRENTE), BASE = CENAS[NOME]
lib.limpar()
lib._cache.clear()
montar()
bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 0))
bpy.context.object.is_shadow_catcher = True
lib.configurar_render(LARG, 24)
sc = bpy.context.scene
# só a faixa da imagem onde ficam os objetos (bem mais rápido)
sc.render.use_border = True
sc.render.border_min_x, sc.render.border_max_x = 0.0, 1.0
sc.render.border_min_y, sc.render.border_max_y = BASE, 0.42
sc.render.resolution_x, sc.render.resolution_y = LARG, ALT
# luz do teto, sol da janela (atrás) e claridade de frente
luz('Teto', (0.2, -0.3, 3.0), TETO, (1.0, 0.94, 0.86), 1.2)
luz('Janela', (-0.5, 2.6, 2.6), JANELA, (1.0, 0.9, 0.82), 1.2)
luz('Frente', (-1.8, -3.2, 2.2), FRENTE, (0.95, 0.9, 1.0), 3)
bpy.ops.object.camera_add(location=(0, -FUNDO, OLHO), rotation=(1.5707963, 0, 0))
cam = bpy.context.object
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 36
cam.data.lens = 36 * FOCO / ALT
# desloca o quadro (sem inclinar a câmera) até o ponto de fuga da sala
cam.data.shift_x = (LARG / 2 - PONTO_FUGA[0]) / ALT
cam.data.shift_y = (PONTO_FUGA[1] - ALT / 2) / ALT
sc.camera = cam
sc.render.filepath = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'ia', 'escolhidas', f'{NOME}-mesa.png'))
bpy.ops.render.render(write_still=True)
