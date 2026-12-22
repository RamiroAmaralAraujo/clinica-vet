"""Mesa de exame do fundo do consultório, na mesma perspectiva da sala pintada (arte/ia/escolhidas/fundo-consultorio-sala.png).

Uso (dentro de arte/blender):  blender -b -P mesa_exame.py
Saída: arte/ia/escolhidas/fundo-consultorio-mesa.png (768x1344, fundo transparente, com a sombra no chão).
Depois: python arte/ia/consultorio.py junta a mesa com a sala.
"""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from lib import caixa, cilindro, esfera, mat, toro  # noqa: E402

LARG, ALT = 768, 1344
FOCO = 900            # distância focal em px
PONTO_FUGA = (384, 715)  # px na sala pintada
OLHO = 1.6            # altura da câmera (m)
FUNDO = 3.85          # distância da câmera ao meio da mesa (m)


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


def luz(nome, loc, energia, cor, tam):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object
    l.name = nome
    l.data.energy, l.data.color, l.data.size = energia, cor, tam
    l.rotation_euler = (lib.Vector((0, 0, 0.6)) - lib.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


lib.limpar()
lib._cache.clear()
mesa()
bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 0))
bpy.context.object.is_shadow_catcher = True
lib.configurar_render(LARG, 24)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = LARG, ALT
# luz do teto, sol da janela (atrás) e claridade de frente
luz('Teto', (0.2, -0.3, 3.0), 22, (1.0, 0.94, 0.86), 1.2)
luz('Janela', (-0.5, 2.6, 2.6), 32, (1.0, 0.9, 0.82), 1.2)
luz('Frente', (-1.8, -3.2, 2.2), 24, (0.95, 0.9, 1.0), 3)
bpy.ops.object.camera_add(location=(0, -FUNDO, OLHO), rotation=(1.5707963, 0, 0))
cam = bpy.context.object
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 36
cam.data.lens = 36 * FOCO / ALT
# desloca o quadro (sem inclinar a câmera) até o ponto de fuga da sala
cam.data.shift_x = (LARG / 2 - PONTO_FUGA[0]) / ALT
cam.data.shift_y = (PONTO_FUGA[1] - ALT / 2) / ALT
sc.camera = cam
sc.render.filepath = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'ia', 'escolhidas', 'fundo-consultorio-mesa.png'))
bpy.ops.render.render(write_still=True)
