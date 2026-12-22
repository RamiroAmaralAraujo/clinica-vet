"""As peças de arte/meshy/rede.py (prédio da Rede, toldo de triagem, reboque) dentro de outra cena do Blender.

rede.py é um programa: aqui só as funções dele são aproveitadas, e o que elas montam é levado para o lugar e o tamanho pedidos."""
import os

import bpy
from mathutils import Matrix

PASTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'meshy')
FONTE = next((f for f in ('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 'C:/Windows/Fonts/ariblk.ttf', 'C:/Windows/Fonts/arialbd.ttf') if os.path.exists(f)), None)
_mod = None


def limpar():
    global _mod
    _mod = None


def _carregar():
    """Lê formas.py e rede.py na cena aberta (sem apagar o que já está nela)."""
    global _mod
    if _mod is None:
        formas = open(os.path.join(PASTA, 'formas.py'), encoding='utf-8').read().replace('bpy.ops.wm.read_factory_settings(use_empty=True)', '')
        rede = open(os.path.join(PASTA, 'rede.py'), encoding='utf-8').read()
        rede = rede[rede.index('def relogio'):rede.index('quadro, meio =')]
        _mod = {}
        exec(formas, _mod)
        _mod['FONTE'] = FONTE
        exec(rede, _mod)
    return _mod


def _por(f, lugar, escala):
    antes = set(bpy.data.objects)
    f()
    bpy.context.view_layer.update()
    m = Matrix.Translation(lugar) @ Matrix.Scale(escala, 4)
    for o in set(bpy.data.objects) - antes:
        if o.parent is None:
            o.matrix_world = m @ o.matrix_world


def toldo(lugar=(0, 0, 0), escala=1.0):
    _por(lambda: _carregar()['toldo'](), lugar, escala)


def reboque(lugar=(0, 0, 0), escala=1.0):
    _por(lambda: _carregar()['reboque'](), lugar, escala)


def predio(estado, lugar=(0, 0, 0), escala=1.0):
    _por(lambda: _carregar()['predio'](estado), lugar, escala)
