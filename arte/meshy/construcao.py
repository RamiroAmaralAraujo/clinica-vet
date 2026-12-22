# Objetos do modo construção que chegam com os capítulos 5 a 10, feitos de formas simples.
# Uso: python construcao.py <objeto> <giro> <saida.png>   (precisa do módulo `bpy`)
# Depois: python arte/scripts/construcao_historia.py
# Medidas na unidade do mapa: uma casa da grade tem 1,25. A frente (giro 0) olha para a rua (-Y).
import sys

from formas import *

VIDA = material('vida', '8fd14f', 0.7)
TERRA = material('terra', '6e4326', 0.9)
ROSA = material('rosa', 'ff6f9f', 0.5)
AMARELO = material('amarelo', 'ffc93c', 0.5)
LARANJA = material('laranja', 'ff8a2a', 0.5)
CLARA = material('clara', 'd9a566', 0.7)
LAMPADA = material('lampada', 'ffe9a8', 0.4, 0, 1.2)
AGUA = material('agua', '6fc7ee', 0.15)


def cone(x, y, z, r1, r2, h, m, lados=48, chanfro=0.02):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, location=(x, y, z + h / 2), vertices=lados)
    return pronta(bpy.context.object, m, chanfro)


def flor(x, y, z, m, r=0.09):
    bola(x, y, z, r, m, 0.7)
    bola(x, y - r * 0.5, z + r * 0.45, r * 0.4, AMARELO)


def pipoca():
    bloco(0, 0, 0.5, 1.5, 1.0, 0.75, VERMELHO, 0.05)
    for k in range(-2, 3):
        bloco(k * 0.3, -0.505, 0.55, 0.14, 0.02, 0.65, BRANCO, 0)
    bloco(0, 0, 1.25, 1.62, 1.12, 0.08, OURO, 0.02)
    for x in (-0.7, 0.7):
        for y in (-0.45, 0.45):
            cilindro(x, y, 1.75, 0.04, 0.95, OURO)
    for k in range(26):
        a = k * 2.4
        r = 0.04 * k ** 0.8
        bola(max(-0.55, min(0.55, r * math.cos(a) * 1.5)), 0.05 + r * math.sin(a) * 0.5, 1.58 - 0.009 * k, 0.15, AMARELO if k % 3 == 0 else BRANCO)
    n = 8
    for k in range(n):
        o = bloco(-0.86 + (k + 0.5) * 1.72 / n, 0, 2.2, 1.72 / n, 1.3, 0.1, VERMELHO if k % 2 else BRANCO, 0.01)
        bloco(-0.86 + (k + 0.5) * 1.72 / n, -0.66, 2.05, 1.72 / n, 0.03, 0.2, VERMELHO if k % 2 else BRANCO, 0.01)
    for x in (-0.55, 0.55):
        for y in (-0.55, 0.55):
            cilindro(x, y, 0.36, 0.36, 0.08, OURO, 'y')
            cilindro(x, y * 1.03, 0.36, 0.28, 0.09, VERMELHO, 'y')
            cilindro(x, y * 1.06, 0.36, 0.07, 0.1, OURO, 'y')


def horta():
    bloco(0, 0, 0, 2.3, 2.2, 0.34, CLARA, 0.05)
    bloco(0, 0, 0.3, 2.06, 1.96, 0.1, TERRA, 0.03)
    for x in (-0.68, 0, 0.68):
        for y in (-0.62, 0, 0.62):
            if x < -0.3:  # alface
                for k in range(6):
                    a = k * math.pi / 3
                    bola(x + 0.13 * math.cos(a), y + 0.13 * math.sin(a), 0.5, 0.14, VIDA, 0.8)
                bola(x, y, 0.58, 0.13, VERDE)
            elif x < 0.3:  # cenoura
                cone(x, y, 0.36, 0.11, 0.13, 0.14, LARANJA)
                for a in (-0.35, 0, 0.35):
                    o = cone(x + a * 0.2, y, 0.48, 0.05, 0.01, 0.36, VERDE)
                    o.rotation_euler.y = a
            else:  # tomateiro
                cilindro(x, y, 0.8, 0.025, 0.95, MADEIRA)
                for k, z in enumerate((0.55, 0.78, 1.0)):
                    bola(x, y, z, 0.2 - k * 0.035, VERDE)
                    bola(x + 0.14 * (1 if k % 2 else -1), y - 0.13, z, 0.08, VERMELHO)
    bloco(-0.75, -1.15, 0.2, 0.06, 0.06, 0.65, MADEIRA)
    bloco(-0.75, -1.19, 0.62, 0.72, 0.05, 0.32, BRANCO, 0.02)
    texto('HORTA', -0.75, -1.22, 0.78, 0.17, VERDE)


def radio():
    bloco(0, 0, 0, 0.9, 0.9, 0.16, PEDRA)
    bloco(0, 0, 0.16, 0.66, 0.6, 1.75, ROSA, 0.08)
    for z, r in ((0.62, 0.24), (1.2, 0.19)):
        cilindro(0, -0.3, z, r, 0.06, PRETO, 'y')
        cilindro(0, -0.33, z, r * 0.72, 0.04, CINZA, 'y')
        bola(0, -0.34, z, r * 0.32, PRETO)
    bloco(0, -0.31, 1.5, 0.46, 0.04, 0.24, VIDRO_ESCURO, 0.02)
    texto('104,5', 0, -0.33, 1.62, 0.14, AMARELO)
    cilindro(0.2, 0.1, 2.25, 0.02, 0.75, CINZA)
    bola(0.2, 0.1, 2.65, 0.07, VERMELHO)


def gangorra():
    # a gangorra das provas de agilidade
    for y in (-0.42, 0.42):
        cone(0, y, 0, 0.42, 0.08, 0.62, ROXO, 4)
    cilindro(0, 0, 0.6, 0.06, 1.1, OURO, 'y')
    o = bloco(0, 0, 0.6, 3.3, 0.62, 0.09, CIANO, 0.03)
    o.rotation_euler.y = 0.3
    for x in (-1.35, 1.35):
        o = bloco(x * math.cos(0.3), 0, 0.605 - x * math.sin(0.3), 0.5, 0.64, 0.1, AMARELO, 0.03)
        o.rotation_euler.y = 0.3
    for x in (-0.85, -0.42, 0.42, 0.85):
        o = bloco(x * math.cos(0.3), 0, 0.645 - x * math.sin(0.3), 0.05, 0.6, 0.06, BRANCO, 0.01)
        o.rotation_euler.y = 0.3


def barco():
    # o barquinho do Zeca virou canteiro
    n = 24

    def faixa(z0, z1, f0, f1, m, tampa=False):
        # casco: contorno de folha que abre para cima, com a proa e a popa levantadas
        v, faces = [], []
        for z, f in ((z0, f0), (z1, f1)):
            for k in range(2 * n):
                a = math.pi * k / n
                t = math.cos(a)
                y = math.copysign((1 - abs(t) ** 2.4) * 0.72, math.sin(a)) if k % n else 0
                v.append((t * 1.6 * (f * 0.35 + 0.65), y * f, z + 0.22 * t * t * (z > 0)))
        for k in range(2 * n):
            q = (k + 1) % (2 * n)
            faces.append((k, q, 2 * n + q, 2 * n + k))
        if tampa:
            faces.append(tuple(range(2 * n, 4 * n)))
        me = bpy.data.meshes.new('casco')
        me.from_pydata(v, [], faces)
        o = bpy.data.objects.new('casco', me)
        cena.collection.objects.link(o)
        o.data.materials.append(m)
        for f in o.data.polygons[: 2 * n]:
            f.use_smooth = True
        return o

    faixa(0, 0.3, 0.6, 0.86, BRANCO)
    faixa(0.3, 0.6, 0.86, 1.0, AZUL)
    borda = faixa(0.58, 0.68, 1.03, 1.03, OURO)
    borda.modifiers.new('grosso', 'SOLIDIFY').thickness = 0.09
    faixa(0.4, 0.6, 0.9, 0.95, TERRA, True)
    cores = (ROSA, BRANCO, VERMELHO, LILAS, AMARELO)
    for k in range(20):
        a = k * 2.4
        r = 0.21 * math.sqrt(k)
        x, y = r * math.cos(a) * 1.05, r * math.sin(a) * 0.4
        bola(x, y, 0.75, 0.15, VERDE)
        flor(x, y - 0.05, 0.92 + 0.04 * (k % 3), cores[k % 5], 0.1)
    cilindro(1.05, 0, 1.25, 0.045, 1.3, MADEIRA)
    bloco(0.78, 0, 1.5, 0.5, 0.03, 0.34, CIANO, 0.01)
    patinha(0.78, -0.02, 1.66, 0.4, BRANCO)
    texto('ZECA', -0.1, -0.71, 0.46, 0.2, BRANCO)


def medalha():
    cilindro(0, 0, 0.12, 1.1, 0.24, PEDRA)
    cilindro(0, 0, 0.34, 0.8, 0.22, BRANCO)
    bloco(0, 0, 0.44, 0.7, 0.36, 0.2, OURO)
    cilindro(0, 0, 1.5, 0.98, 0.2, OURO, 'y', 0.05, 64)
    cilindro(0, 0, 1.5, 0.82, 0.24, AZUL, 'y', 0.03, 64)
    patinha(0, -0.14, 1.46, 1.9, BRANCO)
    patinha(0, 0.14, 1.46, 1.9, BRANCO)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.05, location=(0, 0, 2.6), rotation=(math.pi / 2, 0, 0))
    pronta(bpy.context.object, OURO, 0)
    texto('Nº 1', 0, -0.82, 0.34, 0.2, AZUL)
    for k in range(14):
        a = 2 * math.pi * k / 14
        flor(math.cos(a) * 0.95, math.sin(a) * 0.95, 0.3, BRANCO if k % 2 else LILAS, 0.09)


def coreto():
    R = 2.05
    ang = [k * math.pi / 3 for k in range(6)]
    for z, r, h, m in ((0, R + 0.3, 0.2, PEDRA), (0.2, R + 0.08, 0.22, BRANCO), (0.41, R - 0.05, 0.04, CLARA)):
        cone(0, 0, z, r, r, h, m, 6).rotation_euler.z = math.pi / 6
    bloco(0, -2.1, 0, 1.2, 0.5, 0.14, PEDRA)
    bloco(0, -1.95, 0.14, 1.2, 0.4, 0.16, BRANCO)
    p = [(math.cos(a) * 1.85, math.sin(a) * 1.85) for a in ang]
    for x, y in p:
        cilindro(x, y, 1.45, 0.09, 2.1, BRANCO)
        bola(x, y, 2.4, 0.13, OURO)
    for k in range(6):
        (x0, y0), (x1, y1) = p[k], p[(k + 1) % 6]
        mx, my, comp, a = (x0 + x1) / 2, (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
        viga = bloco(mx, my, 2.38, comp, 0.12, 0.16, ROXO, 0.03)
        viga.rotation_euler.z = a
        if my < -1.5:
            continue  # a entrada
        for z in (0.62, 1.0):
            o = bloco(mx, my, z, comp, 0.07, 0.07, ROXO, 0.02)
            o.rotation_euler.z = a
        for t in (-0.33, -0.11, 0.11, 0.33):
            cilindro(mx + math.cos(a) * comp * t, my + math.sin(a) * comp * t, 0.82, 0.03, 0.4, BRANCO)
    # telhado em gomos de duas cores
    for k in range(6):
        a0, a1 = ang[k], ang[(k + 1) % 6]
        v = [(math.cos(a0) * 2.35, math.sin(a0) * 2.35, 2.5), (math.cos(a1) * 2.35, math.sin(a1) * 2.35, 2.5), (0, 0, 3.75)]
        me = bpy.data.meshes.new('gomo')
        me.from_pydata(v, [], [(0, 1, 2)])
        o = bpy.data.objects.new('gomo', me)
        cena.collection.objects.link(o)
        o.data.materials.append(ROXO if k % 2 else LILAS)
        o.modifiers.new('grosso', 'SOLIDIFY').thickness = 0.1
    bola(0, 0, 3.78, 0.16, OURO)
    for k in range(6):
        for t in (0.25, 0.5, 0.75):
            (x0, y0), (x1, y1) = p[k], p[(k + 1) % 6]
            bola(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 2.3 - 0.12 * math.sin(math.pi * t), 0.07, LAMPADA)


LILAS = material('lilas', 'c3a0ee', 0.5)
PECAS = {'pipoca': pipoca, 'horta': horta, 'radio': radio, 'gangorra': gangorra, 'barco': barco, 'medalha': medalha, 'coreto': coreto}
QUADRO, MEIO = 7.2, 1.7  # iguais para todas: construcao_historia.py conta com isso

if __name__ == '__main__':
    PECAS[sys.argv[1]]()
    volta = int(sys.argv[2]) * math.pi / 2
    eixo = bpy.data.objects.new('eixo', None)
    cena.collection.objects.link(eixo)
    for o in [o for o in cena.objects if not o.parent and o is not eixo]:
        o.parent = eixo
    eixo.rotation_euler.z = volta
    renderizar(sys.argv[3], QUADRO, MEIO, res=720)
