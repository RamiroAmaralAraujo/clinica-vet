# Itens da cadeia Fisioterapia e o gerador dela, no mesmo estilo dos outros itens do jogo.
#
# Uso: python fisio.py <1 a 8 | gerador> <saida.png>   (precisa do módulo `bpy`)
# Depois: python arte/scripts/otimizar.py fisio-1.png ... (põe contorno e copia para public/assets)
import random
import sys

from formas import *

ROSA = material('rosa', 'ff6f9f', 0.35)
LILAS = material('lilas', 'b98be6', 0.35)
TURQUESA = material('turquesa', '2fbfc9', 0.35)
LARANJA = material('laranja', 'ff8a2a', 0.4)
AMARELO = material('amarelo', 'ffc93c', 0.4)
AZULAO = material('azulao', '3b8ff0', 0.3)
AGUA = material('agua', '7fd6f5', 0.08, 0, 0.15)
LUZ = material('luz', 'ff3b3b', 0.3, 0, 2.5)


def rosca(x, y, z, r, t, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, location=(x, y, z), rotation=rot, major_segments=64, minor_segments=20)
    return pronta(bpy.context.object, m, 0)


def elastico():
    for k, (m, rot) in enumerate([(ROSA, (0.1, 0.05, 0)), (LILAS, (0.18, -0.12, 0.6))]):
        o = rosca(0.12 * k, 0.1 * k, 0.16 + k * 0.17, 0.62, 0.085, m, rot)
        o.scale = (1.25, 0.85, 1)
    return 2.0, 0.26


def bola_massagem():
    bola(0, 0, 0.7, 0.62, LILAS)
    n = 70
    for k in range(n):
        z = 1 - 2 * (k + 0.5) / n
        a = k * 2.39996
        r = math.sqrt(1 - z * z)
        bola(r * math.cos(a) * 0.64, r * math.sin(a) * 0.64, 0.7 + z * 0.64, 0.085, ROXO)
    return 1.75, 0.7


def faixa():
    # rolo de faixa elástica com a ponta solta
    for k in range(5):
        r = 0.55 - k * 0.1
        o = cilindro(0, 0, 0.6, r, 0.7 + k * 0.012, TURQUESA if k % 2 == 0 else CIANO, 'y', 0.02, 64)
    cilindro(0, 0, 0.6, 0.1, 0.78, BRANCO, 'y')
    o = bloco(0.55, 0, 0.03, 1.1, 0.7, 0.055, TURQUESA, 0.02)
    bloco(1.02, 0, 0.05, 0.12, 0.72, 0.06, BRANCO, 0.01)
    return 2.1, 0.5


def disco():
    o = bola(0, 0, 0.3, 0.9, AZULAO, 0.36)
    rosca(0, 0, 0.27, 0.87, 0.09, AMARELO)
    for anel, n in ((0.25, 6), (0.52, 12)):
        for k in range(n):
            a = 2 * math.pi * k / n
            bola(anel * math.cos(a), anel * math.sin(a), 0.3 + 0.324 * math.sqrt(max(0, 1 - (anel / 0.9) ** 2)), 0.06, CIANO)
    bola(0, 0, 0.625, 0.07, CIANO)
    return 2.3, 0.3


def circuito():
    for x in (-0.62, 0.62):
        bloco(x, 0, 0, 0.62, 0.62, 0.09, LARANJA, 0.04)
        bpy.ops.mesh.primitive_cone_add(radius1=0.24, radius2=0.06, depth=0.95, location=(x, 0, 0.55), vertices=48)
        pronta(bpy.context.object, LARANJA, 0.015)
        bpy.ops.mesh.primitive_cone_add(radius1=0.19, radius2=0.135, depth=0.24, location=(x, 0, 0.56), vertices=48)
        pronta(bpy.context.object, BRANCO, 0)
        cilindro(x, 0, 1.02, 0.09, 0.08, AMARELO)
    cilindro(0, -0.02, 0.86, 0.055, 1.75, CIANO, 'x')
    for x in (-0.88, 0.88):
        bola(x, -0.02, 0.86, 0.09, ROXO)
    return 2.3, 0.5


def amendoim():
    for x, r in ((-0.45, 0.58), (0.45, 0.58)):
        bola(x, 0, 0.58, r, ROSA)
    cilindro(0, 0, 0.58, 0.47, 0.5, ROSA, 'x', 0.05, 64)
    for x in (-0.62, -0.3, 0.3, 0.62):
        r = math.sqrt(0.58 ** 2 - (abs(x) - 0.45) ** 2)
        rosca(x, 0, 0.58, r, 0.022, BRANCO, (0, math.pi / 2, 0))
    return 2.35, 0.56


def laser():
    # aparelho de laser terapêutico: base com visor e a caneta com a luz na ponta
    bloco(0, 0.1, 0, 1.25, 0.8, 0.5, BRANCO, 0.1)
    bloco(0, 0.1, 0.02, 1.28, 0.83, 0.14, ROXO, 0.06)
    o = bloco(-0.12, 0.02, 0.5, 0.72, 0.42, 0.06, VIDRO_ESCURO, 0.03)
    for k, h in enumerate((0.1, 0.2, 0.3, 0.16, 0.24)):
        bloco(-0.36 + k * 0.12, 0.02, 0.555, 0.07, h, 0.02, CIANO, 0)
    for k, m in enumerate((VERDE, AMARELO, VERMELHO)):
        cilindro(0.43, 0.2 - k * 0.17, 0.52, 0.06, 0.06, m)
    c = cilindro(0.15, -0.62, 0.17, 0.12, 0.95, LILAS, 'x', 0.04)
    cilindro(-0.36, -0.62, 0.17, 0.085, 0.14, CINZA, 'x')
    bola(-0.46, -0.62, 0.17, 0.085, LUZ)
    rosca(0.62, -0.28, 0.12, 0.3, 0.04, PRETO)
    return 2.2, 0.3


def esteira():
    # esteira na água: tanque de vidro com rampa, a estrela da fisioterapia
    bloco(0, 0, 0, 1.9, 1.05, 0.2, ROXO, 0.06)
    bloco(0, 0, 0.2, 1.62, 0.78, 0.05, PRETO, 0.02)
    for k in range(7):
        bloco(-0.66 + k * 0.22, 0, 0.245, 0.03, 0.74, 0.02, CINZA, 0)
    bloco(0, 0.46, 0.2, 1.78, 0.06, 0.85, AGUA, 0.02)
    bloco(0, -0.46, 0.2, 1.78, 0.05, 0.42, AGUA, 0.02)
    for x in (-0.89, 0.89):
        for y in (-0.46, 0.46):
            bloco(x, y, 0.2, 0.09, 0.09, 0.95, BRANCO, 0.03)
    for y in (-0.46, 0.46):
        cilindro(0, y, 1.16, 0.05, 1.86, CIANO, 'x')
    bloco(0.93, 0, 1.12, 0.12, 0.6, 0.4, BRANCO, 0.05)
    bloco(0.86, 0, 1.2, 0.03, 0.44, 0.24, VIDRO_ESCURO, 0.01)
    bola(-0.35, -0.05, 0.38, 0.14, AMARELO)
    return 2.6, 0.62


def gerador():
    # armário baixo aberto, com os aparelhos dentro e a bola em cima
    bloco(0, 0, 0, 1.7, 0.8, 0.14, ROXO, 0.04)
    bloco(0, 0.35, 0.14, 1.6, 0.08, 1.35, LILAS, 0.02)
    for x in (-0.79, 0, 0.79):
        bloco(x, 0, 0.14, 0.09, 0.76, 1.35, MADEIRA if x == 0 else ROXO, 0.03)
    bloco(0, 0, 0.78, 1.6, 0.74, 0.08, ROXO, 0.02)
    bloco(0, 0, 1.48, 1.78, 0.86, 0.13, ROXO, 0.04)
    bola(-0.4, -0.05, 0.42, 0.26, ROSA)
    for k, m in enumerate((TURQUESA, AMARELO, AZULAO)):
        cilindro(0.4, -0.05, 0.22 + k * 0.13, 0.27, 0.11, m, 'z', 0.04)
    for k, m in enumerate((TURQUESA, ROSA, AMARELO)):
        cilindro(-0.62 + k * 0.22, -0.05, 1.0, 0.1, 0.36, m, 'z', 0.03)
    for x in (0.25, 0.55):
        bpy.ops.mesh.primitive_cone_add(radius1=0.13, radius2=0.03, depth=0.42, location=(x, -0.05, 1.03), vertices=40)
        pronta(bpy.context.object, LARANJA, 0.01)
    o = bola(-0.35, 0, 1.83, 0.3, CIANO)
    rosca(-0.35, 0, 1.83, 0.3, 0.02, BRANCO, (math.pi / 2, 0, 0))
    bloco(0.4, -0.2, 1.61, 0.62, 0.07, 0.46, BRANCO, 0.04)
    patinha(0.4, -0.25, 1.82, 0.6, ROXO)
    return 2.9, 1.0


oque, saida = sys.argv[1], sys.argv[2]
quadro, meio = gerador() if oque == 'gerador' else [elastico, bola_massagem, faixa, disco, circuito, amendoim, laser, esteira][int(oque) - 1]()
renderizar(saida, quadro, meio, giro=28 if oque == 'gerador' else -28, elevacao=24 if oque == 'gerador' else 32, res=512, exposicao=-0.25)
