"""Camadas do mini mundo para o jogo: cada objeto renderizado sozinho, no mesmo enquadramento do mapa.

O chão sai inteiro (seco e verde). Cada objeto sai recortado, com a própria sombra (o chão vira
"apanhador de sombra" invisível), e o jogo empilha tudo pela profundidade. Também projeta os pontos
do caminho da Fabrine e dos ícones para coordenadas de tela.

Uso (dentro de arte/blender):
    blender -b --gpu-backend opengl -P mundo_camadas.py              # tudo
    blender -b --gpu-backend opengl -P mundo_camadas.py -- arv-3     # só as camadas cujo nome contém o filtro

Saída: arte/renders/mundo/camadas/<nome>.png e camadas.json (recorte, profundidade, pontos).
Depois: python3 arte/scripts/mundo_jogo.py (gera public/assets/mundo e src/data/mundoCamadas.ts).
"""
import json
import math
import os
import random
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import mundo  # noqa: E402
import mundo_meshy as mm  # noqa: E402
import cidade  # noqa: E402
from lib import esfera, mat  # noqa: E402

R = math.radians
PASTA = os.path.join(lib.PASTA_PNG, 'mundo', 'camadas')
LARG, ALT = 1840, 1540  # tamanho do mapa no jogo (px lógicos)
ESCALA = 2              # os PNG saem com 2 px por px lógico (nítido em tela retina)
PPU = 36.5              # px lógicos por unidade do mundo (o mesmo tamanho de antes)
CENTRO = (0.0, 3.0)     # ponto do chão no meio do mapa
# região que a câmera do jogo pode mostrar (px lógicos); a cidade continua além dela por todos os lados
AREA_CAMERA = {'x': 120, 'y': 120, 'w': 1600, 'h': 1300}
AMOSTRAS = int(os.environ.get('CAMADAS_AMOSTRAS', '48'))


# ---------------------------------------------------------------- objetos de cada camada

def chao_cidade():
    cidade.chao()


def chao_lote(verde):
    def f():
        cidade.chao_lote(verde)
    return f


def apanhador():
    """Chão inteiro que só recebe sombra (cidade + lote)."""
    cidade.chao()
    cidade.chao_lote(True)


def entulho():
    rnd = random.Random(11)
    for k in range(16):
        esfera(f'Mato{k}', (rnd.uniform(-9.5, 9.5), rnd.uniform(9.5, 16.5), 0.2), rnd.uniform(0.3, 0.5), (1.3, 1, 0.7), mat('Mato', '#93a066', rug=0.7))
    for k in range(6):
        lado = -1 if k % 2 else 1
        esfera(f'MatoFrente{k}', (lado * rnd.uniform(5.5, 10.5), rnd.uniform(-1.2, 6), 0.2), rnd.uniform(0.3, 0.45), (1.3, 1, 0.7), mat('Mato', '#93a066', rug=0.7))


def objeto(nome, x, y, tam, eixo='largura', giro=0.0, seco=False, extra=None, pasta=mm.MAPA, espelhar=False):
    def f():
        r = mm.importar(nome, x, y, tam, eixo=eixo, giro=giro, pasta=pasta, espelhar=espelhar)
        if seco:
            mm.desbotar(r)
        if extra:
            extra()
    return f


def predio(modelo, x, y, giro=0.0, espelhar=False):
    def f():
        cidade.predio(modelo, x, y, giro=giro, espelhar=espelhar)
    return f


def grupo(nome):
    def f():
        return cidade.longe(nome)
    return f


def fonte():
    cidade.fonte()


def cerca(nova):
    def f():
        mundo.cerca('CercaFundo', mundo.X0 + 0.6, mundo.Y1 - 0.5, mundo.X1 - 0.6, mundo.Y1 - 0.5,
                    cor='#ffffff' if nova else '#a89784', torta=not nova)
    return f


def camadas():
    """(nome, construtor, ponto no chão para a profundidade, é chão?)"""
    c = [('cidade-chao', chao_cidade, None, True),
         ('chao-seco', chao_lote(False), None, True), ('chao-verde', chao_lote(True), None, True),
         ('entulho', entulho, (0, 9.0), False),
         ('clinica-velha', objeto('clinica-abandonada', 0, 2.6, 9.6), (0, 1.2), False),
         ('clinica-nova', objeto('clinica-reformada', 0, 1.8, 10.4, extra=mm.letreiro), (0, 1.2), False),
         ('cerca-velha', cerca(False), (0, mundo.Y1 - 0.5), False), ('cerca-nova', cerca(True), (0, mundo.Y1 - 0.5), False),
         ('casinha-velha', objeto('casinha-cachorro', -9.4, 13.6, 3.6, giro=-20, seco=True), (-9.4, 13.6), False),
         ('casinha-nova', objeto('casinha-cachorro', -9.4, 13.6, 3.6, giro=-20), (-9.4, 13.6), False),
         ('parquinho', objeto('parquinho-pet', -5.4, 12.8, 7.4), (-5.4, 11.0), False),
         ('piscina', objeto('piscina-hidroterapia', 5.8, 13.0, 7.2), (5.8, 11.4), False),
         ('banco', objeto('banco-praca', -7.6, -0.9, 2.6), (-7.6, -0.9), False),
         ('van', objeto('van-clinica', 7.4, cidade.VAGA_Y, 4.8), (7.4, cidade.VAGA_Y), False)]
    for i, x in enumerate((-10.6, -6.4, 6.4, 10.6)):
        c.append((f'poste-{i}', objeto('poste-luz', x, -2.95, 4.2, eixo='altura'), (x, -2.95), False))
    rnd = random.Random(4)
    for i, (x, y, h, m) in enumerate(mm.ARVORES):
        g = rnd.uniform(0, 360)
        c.append((f'arv-{i}-seca', objeto(m, x, y, h, eixo='altura', giro=g, seco=True), (x, y), False))
        c.append((f'arv-{i}-verde', objeto(m, x, y, h, eixo='altura', giro=g), (x, y), False))
    for i, (x, y) in enumerate(mm.ARBUSTOS):
        g = rnd.uniform(0, 360)
        c.append((f'arb-{i}-seco', objeto('arbusto-flores', x, y, 1.3, giro=g, seco=True), (x, y), False))
        c.append((f'arb-{i}-flor', objeto('arbusto-flores', x, y, 1.7, giro=g), (x, y), False))
    # a cidade em volta
    for nome, modelo, x, y, giro, esp in cidade.PERTO:
        c.append((f'cidade-{nome}', predio(modelo, x, y, giro, esp), (x, y), False))
    cx, cy = cidade.praca_centro()
    c.append(('cidade-fonte', fonte, (cx, cy), False))
    for nome, modelo, x, dy, tam, eixo, giro in cidade.PRACA:
        c.append((f'cidade-{nome}', objeto(modelo, x, cy + dy, tam, eixo=eixo, giro=giro), (x, cy + dy), False))
    # grupos longe do movimento: o de trás fica atrás de tudo, o da frente na frente de tudo
    for nome, ordem in (('fundo', 'min'), ('lado-esq', 'min'), ('lado-dir', 'min'), ('frente', 'max')):
        c.append((f'cidade-{nome}', grupo(nome), ordem, False))
    return c


# Pontos do mundo (x, y no chão) que o jogo usa: caminho da Fabrine e onde ficam os ícones
PONTOS = {
    'calcada-esq': (-8.9, -2.2), 'calcada-meio': (0, -2.2), 'calcada-dir': (8.9, -2.2),
    'porta': (0, -1.2), 'banco': (-7.0, -1.7),
    'trilha-esq-1': (-8.9, 3.0), 'trilha-esq-2': (-8.9, 8.6), 'parquinho': (-6.2, 9.0),
    'trilha-dir-1': (8.9, 3.0), 'trilha-dir-2': (8.9, 8.6), 'piscina': (6.6, 9.2),
    # âncoras dos ícones (no alto do objeto)
    'icone-clinica': (0, 1.2, 9.6), 'icone-parquinho': (-5.4, 12.8, 3.0), 'icone-piscina': (3.4, 14.5, 2.4),
    'icone-banco': (-7.6, -0.9, 2.4), 'icone-lote': (-5.4, 12.8, 1.0),
    'icone-casinha': (-9.4, 13.6, 3.4), 'icone-jardim': (10.3, 5.4, 5.6), 'icone-terreno': (1.8, 11.2, 1.6),
    'mascote-porta': (2.6, -1.4), 'mascote-casinha': (-8.0, 11.6),
    # trânsito: entram e saem fora da área da câmera. Faixa "a" anda para -x (desce na tela), "b" para +x (sobe)
    'rua-a-ini': (40, cidade.FAIXA_A_Y), 'rua-a-fim': (-40, cidade.FAIXA_A_Y),
    'rua-b-ini': (-40, cidade.FAIXA_B_Y), 'rua-b-fim': (40, cidade.FAIXA_B_Y),
    # calçadas (ini à esquerda, fim à direita; os pedestres andam nos dois sentidos)
    'calcada-1-ini': (-40, -2.5), 'calcada-1-fim': (40, -2.5),
    'calcada-2-ini': (-40, cidade.CALCADA2_Y), 'calcada-2-fim': (40, cidade.CALCADA2_Y),
}


# ---------------------------------------------------------------- câmera e render

def montar_camera():
    """Câmera ortográfica do mapa (elevação 30°, giro -35°), com PPU px lógicos por unidade e CENTRO no meio."""
    lib.limpar()
    lib._cache.clear()
    cam = lib.camera(30, -35)
    d = cam.location.normalized()
    cam.location = Vector((CENTRO[0], CENTRO[1], 0)) + d * 80
    cam.data.ortho_scale = LARG / PPU
    cam.data.clip_end = 300
    return tuple(cam.location), tuple(cam.rotation_euler), cam.data.ortho_scale


def usar_gpu():
    """Cycles na placa de vídeo (CUDA), se houver."""
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'CUDA'
        pr.get_devices()
        tem = False
        for dv in pr.devices:
            dv.use = dv.type == 'CUDA'
            tem = tem or dv.use
        if tem:
            bpy.context.scene.cycles.device = 'GPU'
    except Exception as e:  # sem GPU: fica na CPU
        print('sem GPU:', e)


def preparar(cam_dados, so_sombra):
    sc = bpy.context.scene
    lib.configurar_render(512, AMOSTRAS)
    usar_gpu()
    sc.render.resolution_x, sc.render.resolution_y = LARG * ESCALA, ALT * ESCALA
    sc.view_settings.exposure = 0.0
    sc.view_settings.look = 'AgX - Medium High Contrast' if sc.view_settings.view_transform == 'AgX' else 'None'
    # sol de fim de manhã, quente e forte; o céu azul enche as sombras (sombra azulada = cor mais viva)
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 20))
    s = bpy.context.object
    s.data.energy = 3.8
    s.data.angle = R(6)
    s.data.color = (1.0, 0.9, 0.74)
    s.rotation_euler = (R(46), R(0), R(-40))
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.62, 0.78, 1.0, 1)
    bg.inputs[1].default_value = 0.6
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.clip_end = 300
    cam.location, cam.rotation_euler, cam.data.ortho_scale = Vector(cam_dados[0]), cam_dados[1], cam_dados[2]
    sc.camera = cam
    for o in so_sombra:
        o.is_shadow_catcher = True
    bpy.context.view_layer.update()
    return cam


def tela(cam, p):
    v = world_to_camera_view(bpy.context.scene, cam, Vector(p))
    return v.x * LARG, (1 - v.y) * ALT


def recorte(cam, objs):
    """Retângulo de tela do objeto, com folga para a sombra."""
    bpy.context.view_layer.update()
    xs, ys = [], []
    for o in objs:
        for c in o.bound_box:
            x, y = tela(cam, o.matrix_world @ Vector(c))
            xs.append(x)
            ys.append(y)
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    folga = (y1 - y0) * 0.7 + 20
    return max(0, int(x0 - folga)), min(LARG, int(x1 + folga)), max(0, int(y0 - 20)), min(ALT, int(y1 + folga * 0.6))


def render_camada(nome, construtor, chao_pt, eh_chao, cam_dados):
    lib.limpar()
    lib._cache.clear()
    sombra = []
    if not eh_chao:
        antes = set(bpy.data.objects)
        apanhador()
        sombra = [o for o in bpy.data.objects if o not in antes and o.type == 'MESH']
    antes = set(bpy.data.objects)
    pes = construtor()
    objs = [o for o in bpy.data.objects if o not in antes and o.type in {'MESH', 'CURVE'}]
    cam = preparar(cam_dados, sombra)
    sc = bpy.context.scene
    x0, x1, y0, y1 = recorte(cam, objs)
    if x1 - x0 < 4 or y1 - y0 < 4:
        return None  # fica todo fora do mapa
    sc.render.use_border = True
    sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = x0 / LARG, x1 / LARG
    sc.render.border_min_y, sc.render.border_max_y = 1 - y1 / ALT, 1 - y0 / ALT
    sc.render.filepath = os.path.join(PASTA, nome + '.png')
    bpy.ops.render.render(write_still=True)
    info = {'x': x0, 'y': y0}
    if isinstance(chao_pt, str):  # grupo: a base é o pé mais alto (fica atrás) ou o mais baixo (fica na frente)
        ys = [tela(cam, (x, y, 0))[1] for x, y in pes]
        # (nunca abaixo de 1: o jogo põe o chão na profundidade 0-1)
        info['base'] = round(max(1.0, min(ys)) if chao_pt == 'min' else max(ys), 1)
    elif chao_pt:
        info['base'] = round(tela(cam, (*chao_pt, 0))[1], 1)
    return info


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    filtro = [a for a in args if not a.startswith('-')]
    os.makedirs(PASTA, exist_ok=True)
    arq = os.path.join(PASTA, 'camadas.json')
    dados = json.load(open(arq)) if os.path.exists(arq) else {'camadas': {}}
    if dados.get('tamanho') != [LARG, ALT]:
        dados['camadas'] = {}  # mapa novo: as camadas antigas não servem mais
    cam_dados = montar_camera()
    # pontos projetados (com a câmera do mapa)
    cam = preparar(cam_dados, [])
    dados['tamanho'] = [LARG, ALT]
    dados['escala'] = ESCALA
    dados['area_camera'] = AREA_CAMERA
    dados['pontos'] = {k: [round(c, 1) for c in tela(cam, (p[0], p[1], p[2] if len(p) > 2 else 0))] for k, p in PONTOS.items()}
    for nome, f, pt, eh_chao in camadas():
        if filtro and not any(a in nome for a in filtro):
            continue
        if os.environ.get('CAMADAS_SO_FALTANDO') and nome in dados['camadas']:
            continue
        info = render_camada(nome, f, pt, eh_chao, cam_dados)
        if info is None:
            dados['camadas'].pop(nome, None)
            print('camada', nome, 'fora do mapa', flush=True)
            continue
        dados['camadas'][nome] = info
        print('camada', nome, dados['camadas'][nome], flush=True)
        json.dump(dados, open(arq, 'w'), indent=1, ensure_ascii=False)
