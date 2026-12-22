# Modela e renderiza as peças da história que aparecem na cidade: o prédio da Rede Focinho Nobre
# (aberta, fechada e depois do final), o toldo da tosse e o reboque da clínica sobre rodas.
# Tudo com formas simples, no mesmo ângulo e nas mesmas luzes do render_iso.py.
#
# Uso: python rede.py <peca> <saida.png>     peca = aberta | fechada | duque | toldo | reboque
#   precisa do módulo `bpy` (pip install bpy). Depois: python ../scripts/historia_cidade.py
import sys

from formas import *

peca, saida = sys.argv[1], sys.argv[2]


def relogio(x, y, z, r):
    cilindro(x, y, z, r, 0.14, OURO, 'y', 0.03)
    cilindro(x, y - 0.06, z, r * 0.84, 0.06, BRANCO, 'y', 0.01)
    for k in range(12):
        a = k * math.pi / 6
        o = bloco(x + math.sin(a) * r * 0.68, y - 0.1, z + math.cos(a) * r * 0.68 - 0.03, 0.03, 0.03, 0.06, MARINHO, 0)
        o.rotation_euler.y = a
    for a, comp, larg in [(-1.05, 0.42, 0.055), (0.95, 0.62, 0.04)]:
        o = bloco(x + math.sin(a) * r * comp / 2, y - 0.115, z + math.cos(a) * r * comp / 2 - r * comp / 2, larg, 0.03, r * comp, PRETO, 0)
        o.rotation_euler.y = a
    cilindro(x, y - 0.13, z, 0.05, 0.04, OURO, 'y', 0)


def vaso(x, y):
    bloco(x, y, 0.1, 0.3, 0.3, 0.26, MARINHO)
    for dz, r in [(0.52, 0.2), (0.74, 0.16), (0.92, 0.11)]:
        bola(x, y, dz, r, VERDE)


def predio(estado):
    L, P, A = 3.5, 2.6, 2.5  # largura, profundidade, altura
    f = -P / 2  # a fachada
    e = -L / 2  # a parede da esquerda
    bloco(0, -0.1, 0, L + 0.7, P + 0.9, 0.1, PEDRA, 0.04)
    bloco(0, 0, 0.1, L, P, A, BRANCO, 0.05)
    bloco(0, 0, 0.1, L + 0.06, P + 0.06, 0.28, MARINHO, 0.03)
    bloco(0, 0, 1.36, L + 0.05, P + 0.05, 0.1, OURO, 0.02)
    # platibanda e telhado
    bloco(0, 0, A + 0.02, L + 0.16, P + 0.16, 0.2, MARINHO, 0.04)
    bloco(0, 0, A + 0.2, L - 0.2, P - 0.2, 0.04, CINZA, 0)
    bloco(0.9, 0.6, A + 0.22, 0.6, 0.5, 0.3, CINZA)
    cilindro(0.9, 0.6, A + 0.55, 0.18, 0.06, PRETO)
    bloco(-0.9, 0.7, A + 0.22, 0.5, 0.4, 0.22, CINZA)
    vid = VIDRO_ESCURO if estado == 'fechada' else VIDRO
    # vitrines de baixo, porta de correr e janelas de cima
    for x in (-1.15, 1.15):
        bloco(x, f - 0.01, 0.42, 0.98, 0.08, 0.86, OURO, 0.015)
        bloco(x, f - 0.03, 0.47, 0.88, 0.08, 0.76, vid, 0.01)
    bloco(0, f - 0.01, 0.1, 1.02, 0.1, 1.18, MARINHO, 0.02)
    for x in (-0.23, 0.23):
        bloco(x, f - 0.04, 0.14, 0.42, 0.08, 1.08, vid, 0.01)
    for x in (-1.2, -0.4, 0.4, 1.2):
        bloco(x, f - 0.01, 1.62, 0.6, 0.08, 0.66, OURO, 0.015)
        bloco(x, f - 0.03, 1.67, 0.5, 0.08, 0.56, vid, 0.01)
    for y in (-0.75, 0.05, 0.85):
        for z, h in ((0.48, 0.72), (1.62, 0.66)):
            bloco(e + 0.01, y, z, 0.08, 0.58, h, OURO, 0.015)
            bloco(e - 0.01, y, z + 0.05, 0.08, 0.48, h - 0.1, vid, 0.01)
    # marquise
    cor_marquise = {'duque': ROXO}.get(estado, MARINHO)
    bloco(0, f - 0.28, 1.3, 1.5, 0.6, 0.09, cor_marquise, 0.03)
    for x in (-0.66, 0.66):
        cilindro(x, f - 0.5, 0.7, 0.035, 1.2, OURO)
    # letreiro no alto
    y = f + 0.22
    if estado == 'duque':
        bloco(0, y, A + 0.2, 3.1, 0.14, 0.66, ROXO, 0.05)
        texto('CLÍNICA DO DUQUE', 0, y - 0.09, A + 0.53, 0.29, BRANCO)
        cilindro(0, y, A + 1.32, 0.46, 0.14, OURO, 'y', 0.03)
        cilindro(0, y - 0.06, A + 1.32, 0.38, 0.06, AZUL, 'y', 0.01)
        patinha(0, y - 0.1, A + 1.3, 0.85, BRANCO)
    else:
        bloco(0, y, A + 0.2, 3.1, 0.14, 0.66, MARINHO, 0.05)
        texto('FOCINHO NOBRE', 0, y - 0.09, A + 0.53, 0.33, OURO)
        relogio(0, y, A + 1.36, 0.52)
        bloco(0, y, A + 0.84, 0.3, 0.1, 0.12, OURO)
    if estado == 'fechada':
        for k in range(9):  # porta de aço arriada
            bloco(0, f - 0.09, 0.12 + k * 0.128, 0.98, 0.06, 0.12, CINZA, 0.03)
        for x in (-1.15, 1.15):
            for k in range(6):
                bloco(x, f - 0.08, 0.46 + k * 0.128, 0.9, 0.05, 0.12, CINZA, 0.03)
        bloco(0, f - 0.17, 0.55, 0.74, 0.05, 0.3, VERMELHO, 0.02)
        texto('FECHADO', 0, f - 0.21, 0.7, 0.14, BRANCO)
    else:
        for x in (-1.72, 1.72):
            vaso(x, f - 0.32)
    if estado == 'aberta':
        # tapete e cavalete da consulta grátis
        bloco(0, f - 0.34, 0.1, 0.8, 0.5, 0.02, MARINHO, 0.01)
        bloco(1.05, f - 0.42, 0.1, 0.46, 0.05, 0.62, OURO, 0.02)
        texto('GRÁTIS', 1.05, f - 0.46, 0.5, 0.115, MARINHO)
    if estado == 'duque':
        for x, m in ((-1.15, VERMELHO), (1.15, CIANO)):
            for k in range(-3, 4):
                bola(x + k * 0.13, f - 0.14, 0.44, 0.075, m)
                bola(x + k * 0.13, f - 0.14, 0.36, 0.06, VERDE)
    return 6.2, 1.75


def toldo():
    for x in (-1.1, 1.1):
        for y in (-0.8, 0.8):
            cilindro(x, y, 0.75, 0.05, 1.5, BRANCO)
            bola(x, y, 0.06, 0.12, PEDRA, 0.6)
    # telhado de quatro águas listrado
    n = 10
    for k in range(n):
        m = ROXO if k % 2 else BRANCO
        x0, x1 = -1.25 + 2.5 * k / n, -1.25 + 2.5 * (k + 1) / n
        alto = lambda x: 1.5 + 0.62 * (1 - abs(x) / 1.25) ** 0.8
        for s in (-1, 1):
            v = [(x0, s * 0.95, 1.48), (x1, s * 0.95, 1.48), (x1, 0, alto(x1)), (x0, 0, alto(x0))]
            me = bpy.data.meshes.new('pano')
            me.from_pydata(v, [], [(0, 1, 2, 3)])
            o = bpy.data.objects.new('pano', me)
            cena.collection.objects.link(o)
            o.data.materials.append(m)
            o.modifiers.new('grosso', 'SOLIDIFY').thickness = 0.03
        for s in (-1, 1):
            bloco((x0 + x1) / 2, s * 0.96, 1.3, (x1 - x0) * 0.98, 0.03, 0.2, m, 0.01)
    for s in (-1, 1):
        for k in range(8):
            bloco(s * 1.26, -0.83 + k * 0.237, 1.3, 0.03, 0.23, 0.2, ROXO if k % 2 else BRANCO, 0.01)
    # mesa de triagem com vasilhas e caixa de remédio
    bloco(0, 0, 0.5, 1.3, 0.6, 0.07, MADEIRA)
    for x in (-0.55, 0.55):
        bloco(x, 0, 0, 0.08, 0.5, 0.5, MADEIRA)
    bloco(-0.35, 0, 0.57, 0.4, 0.3, 0.24, BRANCO)
    bloco(-0.35, -0.16, 0.65, 0.2, 0.02, 0.06, VERMELHO, 0)
    bloco(-0.35, -0.16, 0.58, 0.06, 0.02, 0.2, VERMELHO, 0)
    for x in (0.1, 0.38):
        cilindro(x, -0.05, 0.62, 0.11, 0.1, CIANO)
        cilindro(x, -0.05, 0.665, 0.085, 0.03, VIDRO)
    # placa
    bloco(0, -1.02, 1.62, 1.1, 0.05, 0.36, CIANO)
    texto('TRIAGEM', 0, -1.055, 1.8, 0.2, BRANCO)
    return 3.6, 0.95


def reboque():
    bloco(0, 0, 0.42, 2.1, 1.05, 1.15, BRANCO, 0.14)
    bloco(0, 0, 0.62, 2.13, 1.08, 0.2, ROXO, 0.09)
    bloco(-0.35, -0.54, 0.98, 0.8, 0.05, 0.42, VIDRO, 0.02)
    o = bloco(-0.35, -0.78, 1.42, 0.95, 0.52, 0.05, CIANO, 0.02)
    o.rotation_euler.x = 0.25
    bloco(0.62, -0.54, 0.5, 0.42, 0.05, 0.9, CIANO, 0.02)
    cilindro(0.76, -0.58, 0.95, 0.03, 0.05, OURO, 'y')
    bloco(-1.07, 0, 0.98, 0.05, 0.6, 0.36, VIDRO, 0.02)
    patinha(-0.35, -0.57, 0.72, 0.42, BRANCO)
    for y in (-0.5, 0.5):
        cilindro(0.1, y, 0.27, 0.27, 0.16, PRETO, 'y')
        cilindro(0.1, y * 1.17, 0.27, 0.13, 0.04, CINZA, 'y')
    bloco(-1.35, 0, 0.36, 0.7, 0.1, 0.08, PRETO)
    cilindro(-1.6, 0, 0.2, 0.05, 0.36, CINZA)
    bloco(0, 0, 1.56, 0.7, 0.5, 0.12, CINZA)
    return 3.6, 0.8


quadro, meio = predio(peca) if peca in ('aberta', 'fechada', 'duque') else {'toldo': toldo, 'reboque': reboque}[peca]()
renderizar(saida, quadro, meio)
