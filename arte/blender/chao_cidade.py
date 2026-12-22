"""O chão da cidade inteira (ruas, calçadas, praça), em pedaços, com a mesma câmera e luz do resto do mapa.

Uso (dentro de arte/blender):
    blender -b --gpu-backend opengl -P chao_cidade.py            # todos os pedaços
    blender -b --gpu-backend opengl -P chao_cidade.py -- 1-2     # só o da coluna 1, linha 2
    SOLO_AMOSTRAS=8 ...                                          # prévia rápida
Saída: arte/renders/mundo/solo/solo-<coluna>-<linha>.png. Depois: python arte/scripts/cidade_jogo.py
"""
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import cidade  # noqa: E402
import mundo_camadas as mc  # noqa: E402

PASTA = os.path.join(lib.PASTA_PNG, 'mundo', 'solo')
COLUNAS, LINHAS = 4, 4
ESCALA = 1.4  # px de imagem por px lógico: o chão é liso, e a cidade inteira precisa caber na memória do celular
SOBRA = 5     # px lógicos a mais em volta de cada pedaço: um encosta por cima do outro e não aparece emenda


def main():
    filtro = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(PASTA, exist_ok=True)
    cam_dados = mc.montar_camera()
    lib.limpar()
    lib._cache.clear()
    cidade.chao()
    cam = mc.preparar(cam_dados, [])
    sc = bpy.context.scene
    sc.cycles.samples = int(os.environ.get('SOLO_AMOSTRAS', '40'))
    sc.cycles.adaptive_threshold = 0.03
    sc.render.use_persistent_data = True
    # quanto cada unidade do chão anda na tela, para achar o ponto do chão no meio de cada pedaço
    o, a, b = (mc.tela(cam, p) for p in ((0, 0, 0), (1, 0, 0), (0, 1, 0)))
    ux, uy = (a[0] - o[0], a[1] - o[1]), (b[0] - o[0], b[1] - o[1])
    det = ux[0] * uy[1] - uy[0] * ux[1]
    frente = Vector(cam_dados[0]) - Vector((*mc.CENTRO, 0))
    m = mc.MAPA
    lw, lh = m['w'] / COLUNAS, m['h'] / LINHAS
    w, h = lw + 2 * SOBRA, lh + 2 * SOBRA
    sc.render.resolution_x, sc.render.resolution_y = round(w * ESCALA), round(h * ESCALA)
    cam.data.ortho_scale = max(w, h) / mc.PPU
    for j in range(LINHAS):
        for i in range(COLUNAS):
            nome = f'{i}-{j}'
            if filtro and nome not in filtro:
                continue
            dx, dy = m['x'] + lw * (i + 0.5) - o[0], m['y'] + lh * (j + 0.5) - o[1]
            alvo = Vector(((dx * uy[1] - uy[0] * dy) / det, (ux[0] * dy - dx * ux[1]) / det, 0))
            cam.location = alvo + frente
            sc.render.filepath = os.path.join(PASTA, f'solo-{nome}.png')
            bpy.ops.render.render(write_still=True)
            print('SOLO', nome, tuple(round(v, 2) for v in alvo), flush=True)


if __name__ == '__main__':
    main()
