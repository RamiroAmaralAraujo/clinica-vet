"""Carros vistos de cima para o minigame Ambulância no trânsito.

    blender -b --gpu-backend opengl -P arte/meshy/transito.py -- [nomes...]

Cada carro sai deitado (de frente para a direita) e em pé (de frente para cima), na mesma escala: 160 px por casa.
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'blender'))
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import cidade_sprites as cs  # noqa: E402
import lib  # noqa: E402

R = math.radians
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, 'previas', 'transito')
CASA = 160
ELEV = 62  # quase de cima, mas ainda se vê a frente e o lado do carro


def _rodas(ys, x=0.5, r=0.2):
    pneu, calota = lib.mat('Pneu', '#332a45', rug=0.7), lib.mat('Calota', '#dfe5ee', rug=0.25)
    p = []
    for y in ys:
        for s in (-1, 1):
            p += [lib.cilindro('Roda', (s * x, y, r), r, 0.16, pneu, rot=(0, R(90), 0), bevel=0.04), lib.cilindro('Calota', (s * (x + 0.08), y, r), r * 0.5, 0.03, calota, rot=(0, R(90), 0))]
    return p


def onibus():
    """Ônibus do bairro, de frente para -y."""
    a, b, v = lib.mat('Lata', '#ffb52e', rug=0.25, brilho=0.6), lib.mat('Teto', '#fff3d6', rug=0.4), lib.mat('Vidro', '#3b5f8a', rug=0.1, brilho=0.8)
    p = [lib.caixa('Corpo', (0, 0, 0.62), (1.12, 3.5, 0.95), a, bevel=0.17, segs=5), lib.caixa('Teto', (0, 0.05, 1.1), (0.96, 3.2, 0.14), b, bevel=0.07),
         lib.caixa('Faixa', (0, 0, 0.42), (1.15, 3.42, 0.1), lib.mat('Faixa', '#8859b1', rug=0.4), bevel=0.03),
         lib.caixa('Frente', (0, -1.74, 0.78), (0.92, 0.06, 0.42), v, bevel=0.05), lib.caixa('Tras', (0, 1.74, 0.82), (0.8, 0.06, 0.3), v, bevel=0.05),
         lib.caixa('Ar', (0, 0.75, 1.2), (0.5, 0.6, 0.12), lib.mat('Ar', '#d8cfe6', rug=0.5), bevel=0.05), lib.caixa('Claraboia', (0, -0.6, 1.18), (0.42, 0.42, 0.06), v, bevel=0.03)]
    for s in (-1, 1):
        p += [lib.caixa('Janela', (s * 0.56, y, 0.82), (0.05, 0.5, 0.34), v, bevel=0.05) for y in (-1.2, -0.6, 0, 0.6, 1.2)]
        p += [lib.esfera('Farol', (s * 0.4, -1.76, 0.36), 0.09, (1, 0.5, 1), lib.mat('Farol', '#fffbe0', rug=0.2)), lib.esfera('Lanterna', (s * 0.42, 1.75, 0.4), 0.08, (1, 0.5, 1), lib.mat('Lanterna', '#ff4d5e', rug=0.2))]
    return lib.juntar('Onibus', p + _rodas([-1.1, 1.1]))


def caminhao():
    """Caminhãozinho de mudança: cabine ciano e baú roxo com a pata."""
    c, bau, v = lib.mat('Cabine', '#42c9e0', rug=0.25, brilho=0.6), lib.mat('Bau', '#a673d6', rug=0.4), lib.mat('Vidro', '#3b5f8a', rug=0.1, brilho=0.8)
    pata = lib.mat('Pata', '#fff3e6', rug=0.5)
    p = [lib.caixa('Cabine', (0, -1.28, 0.55), (1.05, 0.92, 0.8), c, bevel=0.18, segs=5), lib.caixa('ParaBrisa', (0, -1.56, 0.86), (0.86, 0.34, 0.3), v, rot=(R(-20), 0, 0), bevel=0.08),
         lib.caixa('Chassi', (0, 0.3, 0.28), (0.8, 2.9, 0.16), lib.mat('Chassi', '#4b3a66', rug=0.6), bevel=0.04),
         lib.caixa('Bau', (0, 0.48, 0.92), (1.16, 2.5, 1.12), bau, bevel=0.1, segs=4), lib.caixa('Borda', (0, 0.48, 1.46), (1.0, 2.3, 0.06), lib.mat('BauTeto', '#bd90e6', rug=0.45), bevel=0.03),
         lib.esfera('Almofada', (0, 0.72, 1.5), 0.26, (1.1, 0.95, 0.12), pata)]
    p += [lib.esfera('Dedo', (x, y, 1.5), 0.115, (1, 1.2, 0.25), pata) for x, y in [(-0.31, 0.45), (-0.11, 0.3), (0.11, 0.3), (0.31, 0.45)]]
    for s in (-1, 1):
        p += [lib.caixa('Janela', (s * 0.52, -1.2, 0.78), (0.05, 0.4, 0.26), v, bevel=0.05), lib.esfera('Farol', (s * 0.36, -1.74, 0.42), 0.1, (1, 0.5, 1), lib.mat('Farol', '#fffbe0', rug=0.2))]
    return lib.juntar('Caminhao', p + _rodas([-1.2, 0.7, 1.2]))


CARROS = {  # nome: (arquivo, casas, giro para olhar para -y, cor que multiplica)
    'ambulancia': ('mapa/van-clinica.glb', 2, 90, None),
    'carro-vermelho': ('cidade/carro-vermelho.glb', 2, 0, None),
    'carro-turquesa': ('cidade/carro-turquesa.glb', 2, 0, None),
    'carro-amarelo': ('cidade/carro-amarelo.glb', 2, 0, None),
    'onibus': (onibus, 3, 0, None),
    'caminhao': (caminhao, 3, 0, None),
}


def main():
    so = set(sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else set()
    os.makedirs(SAIDA, exist_ok=True)
    for nome, (glb, casas, giro, cor) in CARROS.items():
        if so and nome not in so:
            continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = bpy.context.scene
        if callable(glb):
            lib._cache.clear()
            glb()
        else:
            bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, glb))
        for o in [o for o in sc.objects if o.type == 'MESH' and o.name.startswith('Icosphere')]:
            bpy.data.objects.remove(o, do_unlink=True)
        malhas = [o for o in sc.objects if o.type == 'MESH']
        if cor:
            cs.tingir(malhas, cor)
        cam = cs.preparar()
        sc.cycles.samples = 20
        sc.render.resolution_x = sc.render.resolution_y = CASA * 4
        cam.data.ortho_scale = 4
        d = Vector((0, -math.cos(R(ELEV)), math.sin(R(ELEV))))
        cam.location = d * 30
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        mn, mx = cs.caixa(malhas)
        comp, larg = mx.y - mn.y, mx.x - mn.x
        if giro % 180:
            comp, larg = larg, comp
        print(nome, 'tamanho', [round(v, 2) for v in (mx - mn)])
        base = [o for o in sc.objects if o.parent is None and o.type in ('MESH', 'EMPTY', 'ARMATURE')]
        centro = Matrix.Translation(-(mn + mx) / 2)
        for sentido, ang in [('deitado', 90), ('empe', 180)]:
            # na tela, o que está ao longo de y encolhe com a inclinação da câmera: compensa no comprimento
            e = (casas - 0.14) / comp / (math.sin(R(ELEV)) if sentido == 'empe' else 1)
            e = min(e, 0.86 / larg / (math.sin(R(ELEV)) if sentido == 'deitado' else 1) * 1.12)
            m = Matrix.Rotation(R(ang + giro), 4, 'Z') @ Matrix.Scale(e, 4) @ centro
            antes = [(o, o.matrix_world.copy()) for o in base]
            for o, w in antes:
                o.matrix_world = m @ w
            sc.render.filepath = os.path.join(SAIDA, f'{nome}-{sentido}.png')
            bpy.ops.render.render(write_still=True)
            for o, w in antes:
                o.matrix_world = w
            bpy.context.view_layer.update()


main()
