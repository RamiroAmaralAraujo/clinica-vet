"""Cada peça da cidade sozinha, com a própria sombra, para o jogo repetir e espalhar pelo mapa: os lugares dos minigames
(marcos.py), as casas e lojas da vizinhança e os enfeites da praça. Mesma câmera, luz e escala do resto do mapa.

Uso (dentro de arte/blender):
    blender -b --gpu-backend opengl -P cidade_pecas.py                    # tudo
    blender -b --gpu-backend opengl -P cidade_pecas.py -- raiox casa      # só os nomes que começam assim
    CAMADAS_AMOSTRAS=8 CAMADAS_ESCALA=1 ... PECAS_SAIDA=pasta             # prévia rápida
Saída: arte/renders/mundo/pecas/<nome>.png e .json. Depois: python arte/scripts/cidade_jogo.py
"""
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import cidade  # noqa: E402
import construcao_sprites as cs  # noqa: E402
import marcos  # noqa: E402
import mundo_camadas as mc  # noqa: E402
import pecas_rede  # noqa: E402
import praca_natal  # noqa: E402

PASTA = os.environ.get('PECAS_SAIDA') or os.path.join(lib.PASTA_PNG, 'mundo', 'pecas')


def casa(modelo, espelhar):
    return lambda: cidade.predio(modelo, 0, 0, espelhar=espelhar) and None


PECAS = {f'marco-{k}': f for k, f in marcos.MARCOS.items()}
PECAS |= {f'casa-{m}-{"b" if e else "a"}': casa(m, e) for m in cidade.MODELOS for e in (False, True)}
PECAS['fonte'] = lambda: cidade.fonte() and None
PECAS |= {f'natal-{k}': f for k, f in praca_natal.ENFEITES.items()}


def render(nome, f, cam_dados):
    lib.limpar()
    lib._cache.clear()
    pecas_rede.limpar()
    sombra = [cs.apanhador()]
    antes = set(bpy.data.objects)
    f()
    novos = [o for o in bpy.data.objects if o not in antes]
    bpy.context.view_layer.update()
    m = Matrix.Translation((mc.CENTRO[0], mc.CENTRO[1], 0))
    for o in novos:
        if o.parent is None:
            o.matrix_world = m @ o.matrix_world
    bpy.context.view_layer.update()
    objs = [o for o in novos if o.type in {'MESH', 'CURVE', 'FONT'}]
    alto = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box)
    cs.PASTA = PASTA
    cs.salvar(nome, objs, sombra, cam_dados, {'alto': round(alto, 2)})


if __name__ == '__main__':
    filtro = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(PASTA, exist_ok=True)
    cam_dados = mc.montar_camera()
    for nome, f in PECAS.items():
        if not filtro or any(nome.startswith(a) or nome == f'marco-{a}' for a in filtro):
            render(nome, f, cam_dados)
