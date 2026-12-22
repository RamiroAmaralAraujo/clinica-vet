"""Cenário do capítulo 1: o bairro das visitas a domicílio, com a rota do carro prateado da Dra. Fabrine.

Uma imagem do tamanho da tela (720 x 1280 px lógicos), com a câmera e a luz do mini mundo, e o carro sozinho
nos quatro sentidos da rota.

Uso (dentro de arte/blender; roda com o Blender ou com `pip install bpy`):
    python domicilio.py                       # tudo
    python domicilio.py -- cenario            # só o cenário (ou só o carro, ou só as margens)
    DOMICILIO_AMOSTRAS=8 DOMICILIO_ESCALA=1 python domicilio.py   # prévia rápida

As margens são as faixas de cima e de baixo que só os celulares mais altos que 9:16 mostram.

Saída: arte/renders/mundo/domicilio/. Depois: python3 arte/scripts/domicilio_jogo.py
"""
import json
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import mundo_meshy as mm  # noqa: E402
import mundo_camadas as mc  # noqa: E402
import cidade  # noqa: E402
from lib import caixa, cilindro, mat  # noqa: E402

R = math.radians
PASTA = os.path.join(lib.PASTA_PNG, 'mundo', 'domicilio')
mc.LARG, mc.ALT = 720, 1280
mc.ESCALA = int(os.environ.get('DOMICILIO_ESCALA', '2'))
mc.AMOSTRAS = int(os.environ.get('DOMICILIO_AMOSTRAS', '40'))
mc.PPU = 27.0
mc.CENTRO = (23.6, 23.0)

MARGEM = 160  # px lógicos acima e abaixo da tela de 1280
LARG_RUA = 3.6
# esquinas da rota, de baixo para cima na tela (a rua continua além das duas pontas)
ESQUINAS = [(-14, 0), (20, 0), (20, 28), (40, 28), (40, 84)]
# parada: casa (modelo, x, y, tamanho, espelhar) e onde o carro estaciona
PARADAS = [
    ('lurdes', ('casa-azul', 9.0, 6.2, 6.8, False), (9.0, 0)),
    ('teo', ('casa-amarela', 26.6, 8.4, 6.4, False), (20, 7.6)),
    ('marina', ('padaria', 13.4, 18.6, 6.6, True), (20, 17.6)),
    ('ceci', ('predio', 27.6, 34.6, 6.0, False), (28.0, 28)),
    ('raul', ('lojinha', 33.2, 20.6, 6.2, False), (33.6, 28)),
    ('nina', ('casa-amarela', 46.6, 40.4, 7.2, True), (40, 40.4)),
]
CARRO = 4.3  # comprimento


def _perto_da_rua(x, y, folga):
    for (x0, y0), (x1, y1) in zip(ESQUINAS, ESQUINAS[1:]):
        if min(x0, x1) - folga < x < max(x0, x1) + folga and min(y0, y1) - folga < y < max(y0, y1) + folga:
            return True
    return False


def cenario():
    c = cidade._cores()
    caixa('Chao', (24, 24, -0.1), (160, 160, 0.2), c['grama'], bevel=0)
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(ESQUINAS, ESQUINAS[1:])):
        meio = ((x0 + x1) / 2, (y0 + y1) / 2)
        for nome, larg, h, m in (('Calc', LARG_RUA + 2.2, 0.08, c['calcada']), ('Fio', LARG_RUA + 0.36, 0.1, c['meiofio']), ('Rua', LARG_RUA, 0.12, c['asfalto'])):
            tam = (abs(x1 - x0) + larg, abs(y1 - y0) + larg, h)
            # um tiquinho de altura por trecho: as esquinas não brigam pelo mesmo plano
            caixa(f'{nome}{k}', (*meio, h / 2 + k * 0.0006), tam, m, bevel=0)
        comp = abs(x1 - x0) + abs(y1 - y0)
        n = int((comp - 4) // 2.4)
        for i in range(n):
            t = (3 + i * 2.4) / comp
            p = (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.13)
            caixa(f'Traco{k}-{i}', p, (1.2, 0.15, 0.02) if x1 != x0 else (0.15, 1.2, 0.02), c['amarela'], bevel=0)
    casas = []
    for nome, (modelo, x, y, tam, esp), _ in PARADAS:
        mm.importar(modelo, x, y, tam, pasta=cidade.CIDADE, espelhar=esp, rotulo=nome)
        casas.append((x, y, tam))
    # lajotas da calçada até a porta de cada casa
    for nome, (_, x, y, tam, _), (px, py) in PARADAS:
        ax, ay = (x, y - tam / 2) if nome != 'raul' else (x + 0.6, y + tam / 2)
        for i in range(1, 5):
            t = i / 5
            if _perto_da_rua(ax + (px - ax) * t, ay + (py - ay) * t, LARG_RUA / 2 + 1.6):
                continue
            cilindro(f'Laje-{nome}{i}', (ax + (px - ax) * t, ay + (py - ay) * t, 0.05), 0.42, 0.06, mat('Laje', '#f6ecdf', rug=0.8), bevel=0.02, verts=20)
    # laguinho com margem de pedra
    lago = do_mapa(62, 446)
    cilindro('Margem', (*lago, 0.05), 5.2, 0.12, mat('Margem', '#e9dcc0', rug=0.8), bevel=0.04, verts=48, escala=(1.15, 0.85, 1))
    cilindro('Lago', (*lago, 0.1), 4.7, 0.12, mat('Lago', '#3fb9e6', rug=0.08, brilho=0.8), bevel=0.02, verts=48, escala=(1.15, 0.85, 1))
    rnd = random.Random(7)
    postos = []

    def livre(x, y, folga):
        if _perto_da_rua(x, y, LARG_RUA / 2 + 1.4 + folga) or math.hypot((x - lago[0]) / 1.15, (y - lago[1]) / 0.85) < 5.6 + folga:
            return False
        # nada na frente das casas (a câmera olha de -y, um pouco de -x)
        if any(abs(x - cx) < t / 2 + 0.7 + folga and -t / 2 - 5.0 - folga < y - cy < t / 2 + 1 + folga for cx, cy, t in casas):
            return False
        return all(math.hypot(x - a, y - b) > folga + f for a, b, f in postos)

    for tipo, qtd, folga, faixa, eixo in (('arvore-redonda', 46, 1.5, (3.4, 4.7), 'altura'), ('arvore-alta', 30, 1.1, (3.8, 5.2), 'altura'), ('arbusto-flores', 70, 0.7, (1.1, 1.6), 'largura')):
        feitos = 0
        for _ in range(4000):
            if feitos >= qtd:
                break
            # sorteia na faixa que aparece na tela, com sobra
            sx, sy = rnd.uniform(-60, 780), rnd.uniform(-80, 1330)
            x, y = do_mapa(sx, sy)
            if not livre(x, y, folga):
                continue
            postos.append((x, y, folga))
            mm.importar(tipo, x, y, rnd.uniform(*faixa), eixo=eixo, giro=rnd.uniform(0, 360), rotulo=f'{tipo}{feitos}')
            feitos += 1
    # as margens: outro sorteio, para não mexer no que já existia. As copas não chegam na área de 1280 px
    rnd = random.Random(11)
    for tipo, qtd, folga, faixa, eixo, baixo in (('arvore-redonda', 9, 1.5, (3.4, 4.7), 'altura', 1420), ('arvore-alta', 7, 1.1, (3.8, 5.2), 'altura', 1430), ('arbusto-flores', 16, 0.7, (1.1, 1.6), 'largura', 1335)):
        for lado in ((-MARGEM - 60, -90), (baixo, 1280 + MARGEM + 110)):
            feitos = 0
            for _ in range(600):
                if feitos >= qtd:
                    break
                x, y = do_mapa(rnd.uniform(-60, 780), rnd.uniform(*lado))
                if not livre(x, y, folga):
                    continue
                postos.append((x, y, folga))
                mm.importar(tipo, x, y, rnd.uniform(*faixa), eixo=eixo, giro=rnd.uniform(0, 360), rotulo=f'{tipo}m{lado[0]}{feitos}')
                feitos += 1
    for i, (x, y) in enumerate([(4, 2.7), (17.2, 11), (22.8, 23), (31.6, 30.7), (42.8, 35), (16, -2.7)]):
        mm.importar('poste-luz', x, y, 3.8, eixo='altura', rotulo=f'poste{i}')


def do_mapa(sx, sy):
    """Ponto do chão que cai em (sx, sy) da tela."""
    ux, uy = (0.8192 * mc.PPU, -0.2868 * mc.PPU), (-0.5736 * mc.PPU, -0.4096 * mc.PPU)
    dx, dy = sx - mc.LARG / 2, sy - 1280 / 2
    det = ux[0] * uy[1] - uy[0] * ux[1]
    return mc.CENTRO[0] + (dx * uy[1] - uy[0] * dy) / det, mc.CENTRO[1] + (ux[0] * dy - dx * ux[1]) / det


def pratear():
    """O carro turquesa vira prata: só a lataria muda (faróis, lanternas e pneus ficam como são)."""
    for im in bpy.data.images:
        if im.size[0] < 8 or im.colorspace_settings.name == 'Non-Color':
            continue
        px = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
        im.pixels.foreach_get(px)
        px = px.reshape(-1, 4)
        r, g, b = px[:, 0], px[:, 1], px[:, 2]
        verde = np.clip((np.minimum(g, b) - r) * 6, 0, 1)
        prata = np.clip(1.36 * (0.4 * g + 0.6 * b) - 0.08, 0, 0.95)
        for k, tom in enumerate((0.97, 0.985, 1.02)):
            px[:, k] = px[:, k] * (1 - verde) + np.clip(prata * tom, 0, 1) * verde
        im.pixels.foreach_set(px.reshape(-1))
        im.update()
    for m in bpy.data.materials:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.use_nodes else None
        if b and not b.inputs['Roughness'].is_linked:
            b.inputs['Roughness'].default_value = 0.32
        if b and 'Coat Weight' in b.inputs:
            b.inputs['Coat Weight'].default_value = 0.6


def carro(sentido, cam_dados):
    lib.limpar()
    lib._cache.clear()
    mc.ESCALA = 3  # o mesmo carro aparece maior no mapa da cidade
    chao = caixa('Apanha', (*mc.CENTRO, -0.05), (30, 30, 0.1), mat('Apanha', '#646d82'), bevel=0)
    mm.importar('carro-turquesa', *mc.CENTRO, CARRO, giro={'+x': 90, '-x': -90, '+y': 180, '-y': 0}[sentido], pasta=cidade.CIDADE)
    pratear()
    mc.preparar(cam_dados, [chao])
    sc = bpy.context.scene
    lado = 220
    sc.render.use_border = sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = 0.5 - lado / 2 / mc.LARG, 0.5 + lado / 2 / mc.LARG
    sc.render.border_min_y, sc.render.border_max_y = 0.5 - lado / 2 / mc.ALT, 0.5 + lado / 2 / mc.ALT
    nome = {'+x': 'x-mais', '-x': 'x-menos', '+y': 'y-mais', '-y': 'y-menos'}[sentido]
    sc.render.filepath = os.path.join(PASTA, f'carro-{nome}.png')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(PASTA, exist_ok=True)
    cam_dados = mc.montar_camera()
    # a imagem é mais alta do que larga: o Blender mede a câmera ortográfica pelo lado maior
    cam_dados = (cam_dados[0], cam_dados[1], mc.ALT / mc.PPU)
    if not args or 'cenario' in args:
        lib.limpar()
        lib._cache.clear()
        cenario()
        cam = mc.preparar(cam_dados, [])
        ponto = lambda x, y, z=0: [round(v, 1) for v in mc.tela(cam, (x, y, z))]  # noqa: E731
        json.dump({
            'esquinas': [ponto(*p) for p in ESQUINAS],
            'paradas': {n: {'carro': ponto(*p), 'porta': ponto(x, y - t / 2 - 0.9), 'alto': ponto(x, y, 9.0 if m == 'predio' else 6.4)}
                        for n, (m, x, y, t, _), p in PARADAS},
        }, open(os.path.join(PASTA, 'pontos.json'), 'w'), indent=1)
        bpy.context.scene.cycles.adaptive_threshold = 0.03
        bpy.context.scene.render.filepath = os.path.join(PASTA, 'cenario.png')
        bpy.ops.render.render(write_still=True)
    if not args or 'margens' in args:
        lib.limpar()
        lib._cache.clear()
        cenario()
        alt, mc.ALT = mc.ALT, mc.ALT + 2 * MARGEM
        mc.preparar((cam_dados[0], cam_dados[1], mc.ALT / mc.PPU), [])
        sc = bpy.context.scene
        sc.cycles.adaptive_threshold = 0.03
        sc.render.use_border = sc.render.use_crop_to_border = True
        for nome, y0, y1 in (('cima', 1 - MARGEM / mc.ALT, 1), ('baixo', 0, MARGEM / mc.ALT)):
            sc.render.border_min_x, sc.render.border_max_x = 0, 1
            sc.render.border_min_y, sc.render.border_max_y = y0, y1
            sc.render.filepath = os.path.join(PASTA, f'margem-{nome}.png')
            bpy.ops.render.render(write_still=True)
        mc.ALT = alt
    if not args or 'carro' in args:
        for s in ('+x', '-x', '+y', '-y'):
            carro(s, cam_dados)
