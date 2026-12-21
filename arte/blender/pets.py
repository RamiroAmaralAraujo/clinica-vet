"""Pacientes (pets) no estilo de animação: proporções fofas, olhos grandes e brilhantes e pelo de verdade.

Cada parte do corpo é um objeto com sua cor; o pelo (partículas do tipo cabelo) nasce da
própria parte e usa a mesma cor, então manchas e "meias" brancas saem naturalmente.
Os pets ficam sentados, de frente, em 3/4, como num retrato.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

from lib import colar, esfera, hexcor, juntar, mat, mecha, torno, tubo_curva

R = math.radians


# ------------------------------------------------------------ materiais e pelo

def mat_pelo(nome, cor, cor_ponta=None):
    """Material para a pele e para os fios: a ponta do fio clareia um pouco (brilho de pelúcia)."""
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    hi = nt.nodes.new('ShaderNodeHairInfo')
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = hexcor(cor)
    mix.inputs['B'].default_value = hexcor(cor_ponta or cor)
    nt.links.new(hi.outputs['Intercept'], mix.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.55
    b.inputs['Sheen Weight'].default_value = 0.6
    b.inputs['Sheen Tint'].default_value = hexcor('#fff4e0')
    b.inputs['Subsurface Weight'].default_value = 0.1
    return m


def pelo(obj, comp=0.1, qtd=1500, filhos=12, cair=(0, 0.25, -0.45), espessura=0.012, frizz=0.15, aglomerar=0.35):
    """Pelo curto que nasce da superfície e deita para trás/para baixo."""
    md = obj.modifiers.new('Pelo', 'PARTICLE_SYSTEM')
    # o pelo nasce da forma suavizada: o modificador fica depois do Subsurf
    s = md.particle_system.settings
    s.type = 'HAIR'
    s.count = qtd
    s.use_advanced_hair = True
    # no modo avançado o comprimento do fio = 4 x "velocidade" (normal + direção de caimento)
    s.normal_factor = comp / 4
    s.object_align_factor = tuple(c * comp / 4 for c in cair)
    s.factor_random = 0.25 * comp / 4
    s.child_type = 'INTERPOLATED'
    s.child_percent = 3
    s.rendered_child_count = filhos
    s.child_length = 0.85
    s.clump_factor = aglomerar
    s.roughness_1 = frizz * 0.3
    s.roughness_endpoint = frizz * 0.2
    s.radius_scale = espessura
    s.root_radius = 1.0
    s.tip_radius = 0.15
    s.use_close_tip = True
    s.hair_step = 5
    s.render_step = 4
    s.material_slot = obj.data.materials[0].name if obj.data.materials else ''
    s.use_rotations = False
    random.seed(len(obj.name))
    md.particle_system.seed = random.randint(0, 9999)
    return obj


# ------------------------------------------------------------ peças comuns

def olhos(cx, y, z, sep, r, cor_iris='#4a2a14', alvo=None, olhar=(0.0, 0.0)):
    """Olhos de animação: quase toda a frente é íris escura com dois brilhos grandes."""
    branco = mat('OlhoBrancoPet', '#ffffff', rug=0.1, brilho=0.6)
    iris = mat(f'IrisPet{cor_iris}', cor_iris, rug=0.15, brilho=0.9)
    pupila = mat('PupilaPet', '#0d0806', rug=0.1, brilho=0.9)
    brilho = mat('BrilhoOlho', '#ffffff', emissao=5)
    p = []
    for lado in (-1, 1):
        x = cx + lado * sep
        f = y - r * 0.8
        ox, oz = olhar[0] * r, olhar[1] * r
        p.append(esfera(f'Olho{lado}', (x, y, z), r, (1, 0.8, 1.1), branco))
        p.append(esfera(f'Iris{lado}', (x + ox, f + 0.02 * r / 0.2, z + oz), r * 0.82, (1, 0.28, 1.1), iris))
        p.append(esfera(f'Pupila{lado}', (x + ox, f + 0.005, z + oz), r * 0.45, (1, 0.25, 1.1), pupila))
        p.append(esfera(f'Brilho{lado}', (x + ox - r * 0.3, f - r * 0.06, z + oz + r * 0.32), r * 0.24, material=brilho))
        p.append(esfera(f'Brilho2{lado}', (x + ox + r * 0.3, f - r * 0.04, z + oz - r * 0.3), r * 0.11, material=brilho))
    return p


def nariz(loc, r, escala=(1.35, 0.9, 0.85), cor='#2a1a16'):
    m = mat(f'Nariz{cor}', cor, rug=0.2, brilho=0.9)
    brilho = mat('BrilhoNariz', '#ffffff', emissao=1.5)
    x, y, z = loc
    return [esfera('Nariz', loc, r, escala, m),
            esfera('BrilhoNariz', (x - r * 0.35, y - r * 0.75, z + r * 0.4), r * 0.22, (1.4, 0.5, 0.8), brilho)]


def sorriso(cx, y, z, larg, alvo, lingua=True, cor_lingua='#f07b8c'):
    """Boquinha em "w" com a língua para fora (cachorros) colada no focinho."""
    linha = mat('LinhaBoca', '#3a1f1a', rug=0.5)
    p = []
    pts = [(cx - larg, y, z + 0.03), (cx - larg * 0.5, y - 0.02, z - 0.05), (cx, y - 0.03, z), (cx + larg * 0.5, y - 0.02, z - 0.05), (cx + larg, y, z + 0.03)]
    b = mecha('Boca', pts, [0.012, 0.022, 0.016, 0.022, 0.012], achatar=0.8, material=linha, amostras=30, lados=8, centro=(cx, 0.5), subdiv=0)
    p.append(b)
    if lingua:
        lm = mat('Lingua', cor_lingua, rug=0.3, brilho=0.6, sss=0.2)
        p.append(esfera('Lingua', (cx + larg * 0.1, y - 0.04, z - larg * 0.55), larg * 0.42, (1, 0.45, 1.3), lm, rot=(R(-20), 0, R(8))))
        p.append(esfera('BocaAberta', (cx, y + 0.02, z - larg * 0.2), larg * 0.55, (1.1, 0.4, 0.6), mat('BocaDentro', '#5c1d22', rug=0.5)))
    return p


def bochechas(cx, y, z, sep, r=0.12):
    m = mat('BochechaPet', '#ff9aa8', rug=0.7, alfa=0.6)
    return [esfera(f'Rubor{l}', (cx + l * sep, y, z), r, (1.2, 0.3, 0.75), m) for l in (-1, 1)]


def _apontar(obj, de, para):
    d = Vector(para) - Vector(de)
    obj.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()


# ------------------------------------------------------------ corpo sentado genérico

def corpo_sentado(pelagem, peito, pata, escala=1.0, z_cab=2.6, curto=False, pelo_comp=0.09, cauda=None):
    """Tronco sentado, patas da frente esticadas, coxas e patas de trás, peito claro. Devolve as peças."""
    e = escala
    p = []
    tronco = torno('Tronco', [
        (2.25 * e, 0.42 * e, 0.42 * e, -0.05), (1.9 * e, 0.62 * e, 0.6 * e, 0.0), (1.3 * e, 0.78 * e, 0.72 * e, 0.15),
        (0.7 * e, 0.86 * e, 0.86 * e, 0.35), (0.25 * e, 0.8 * e, 0.88 * e, 0.45), (0.02, 0.55 * e, 0.6 * e, 0.45)], pelagem, lados=32, subdiv=1)
    p.append(pelo(tronco, pelo_comp, 1800))
    bib = esfera('Peito', (0, -0.5 * e, 1.45 * e), 0.55 * e, (0.95, 0.55, 1.35), peito)
    p.append(pelo(bib, pelo_comp * 1.25, 900, cair=(0, 0.1, -0.6)))
    for l in (-1, 1):
        perna = mecha(f'PernaFrente{l}', [(l * 0.34 * e, -0.35 * e, 1.3 * e), (l * 0.36 * e, -0.5 * e, 0.7 * e), (l * 0.37 * e, -0.55 * e, 0.22 * e)],
                      [0.22 * e, 0.19 * e, 0.17 * e], material=pelagem, amostras=20, lados=16)
        p.append(pelo(perna, pelo_comp * 0.8, 500))
        pt = esfera(f'PataFrente{l}', (l * 0.38 * e, -0.68 * e, 0.12 * e), 0.2 * e, (1.05, 1.3, 0.65), pata)
        p.append(pelo(pt, pelo_comp * 0.6, 300))
        coxa = esfera(f'Coxa{l}', (l * 0.68 * e, 0.3 * e, 0.5 * e), 0.5 * e, (0.65, 1.1, 0.9), pelagem)
        p.append(pelo(coxa, pelo_comp, 700))
        pt2 = esfera(f'PataTras{l}', (l * 0.78 * e, -0.3 * e, 0.11 * e), 0.2 * e, (1.0, 1.45, 0.6), pata)
        p.append(pelo(pt2, pelo_comp * 0.6, 300))
    if cauda:
        p.append(cauda)
    return p


# ------------------------------------------------------------ cachorro vira-lata caramelo

def cachorro():
    caramelo = mat_pelo('PeloCaramelo', '#d88a3e', '#f0b26a')
    creme = mat_pelo('PeloCreme', '#f7e6cc', '#fff8ec')
    orelha_dentro = mat('OrelhaDentro', '#b8662f', rug=0.7)
    p = []
    cauda = mecha('Cauda', [(0.0, 0.95, 0.35), (0.55, 1.15, 0.45), (0.95, 0.95, 0.85), (1.0, 0.6, 1.2)], [0.16, 0.15, 0.12, 0.05], material=caramelo, amostras=24, lados=12)
    pelo(cauda, 0.16, 500, cair=(0, 0, 0))
    p += corpo_sentado(caramelo, creme, creme, cauda=cauda)
    # cabeça
    cab = esfera('Cabeca', (0, -0.3, 2.85), 0.95, (1.08, 0.95, 0.9), caramelo)
    p.append(pelo(cab, 0.07, 2200))
    foc = esfera('Focinho', (0, -1.0, 2.55), 0.42, (1.15, 0.95, 0.72), creme)
    p.append(pelo(foc, 0.035, 700, cair=(0, 0, -0.2)))
    for l in (-1, 1):
        bo = esfera(f'Bochecha{l}', (l * 0.26, -1.08, 2.47), 0.24, (1.0, 0.8, 0.8), creme)
        p.append(pelo(bo, 0.035, 250, cair=(0, 0, -0.2)))
        # sobrancelhas claras (marca dos caramelos)
        p.append(esfera(f'Pinta{l}', (l * 0.36, -1.05, 3.27), 0.07, (1.3, 0.4, 0.8), creme))
        # orelhas semi-caídas
        o = mecha(f'Orelha{l}', [(l * 0.55, -0.15, 3.45), (l * 0.85, -0.3, 3.75), (l * 1.08, -0.42, 3.55), (l * 1.15, -0.5, 3.15)],
                  [0.3, 0.27, 0.2, 0.06], achatar=0.35, material=caramelo, amostras=24, lados=14, centro=(0, -0.3))
        p.append(pelo(o, 0.05, 300, cair=(0, 0, -0.3)))
    p += nariz((0, -1.4, 2.7), 0.14)
    p += sorriso(0, -1.33, 2.45, 0.2, None)
    p += olhos(0, -1.04, 2.98, 0.37, 0.21, '#3a1f0e')
    p += bochechas(0, -1.05, 2.72, 0.55)
    # coleira roxa com plaquinha (cor da FisioVet)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.07, location=(0, -0.08, 2.12), rotation=(R(-12), 0, 0))
    col = bpy.context.object
    col.name = 'Coleira'
    col.scale = (1.05, 1.0, 1)
    col.data.materials.append(mat('Coleira', '#8859B1', rug=0.35, brilho=0.5))
    bpy.ops.object.shade_smooth()
    p.append(col)
    p.append(esfera('Plaquinha', (0, -0.62, 1.98), 0.11, (1, 0.35, 1), mat('Ouro', '#ffcf4a', metal=0.9, rug=0.2)))
    return juntar('Cachorro', p)


# ------------------------------------------------------------ peças extras

def orelha_pontuda(nome, base, ponta, larg, pelagem, dentro, frente=(0, -1, 0)):
    """Orelha triangular em pé (gato, yorkshire): casca externa com pelo e parte de dentro rosada."""
    b, t = Vector(base), Vector(ponta)
    meio = b.lerp(t, 0.5)
    o = mecha(nome, [tuple(b), tuple(meio), tuple(t)], [larg, larg * 0.6, 0.01], achatar=0.4, material=pelagem,
              amostras=16, lados=12, normal=lambda p: Vector(frente))
    d = mecha(nome + 'Dentro', [tuple(b + Vector(frente) * 0.06), tuple(meio + Vector(frente) * 0.05), tuple(t + Vector(frente) * 0.03 - (t - b) * 0.12)],
              [larg * 0.65, larg * 0.38, 0.01], achatar=0.3, material=dentro, amostras=16, lados=12, normal=lambda p: Vector(frente))
    return o, d


def bigodes(cx, y, z, lados=(-1, 1)):
    m = mat('Bigode', '#ffffff', rug=0.3, brilho=0.5)
    p = []
    for l in lados:
        for k, dz in enumerate((0.06, -0.02, -0.1)):
            p.append(tubo_curva(f'Bigode{l}_{k}', [(cx + l * 0.22, y, z + dz * 0.5), (cx + l * 0.55, y + 0.05, z + dz + 0.02), (cx + l * 0.85, y + 0.15, z + dz * 1.6)], 0.008, m))
    return p


def coleira(z, raio, y=0.0, cor='#8859B1', plaquinha=True, inclinar=-12):
    bpy.ops.mesh.primitive_torus_add(major_radius=raio, minor_radius=0.065, location=(0, y, z), rotation=(R(inclinar), 0, 0))
    c = bpy.context.object
    c.name = 'Coleira'
    c.data.materials.append(mat('Coleira' + cor, cor, rug=0.35, brilho=0.5))
    bpy.ops.object.shade_smooth()
    p = [c]
    if plaquinha:
        p.append(esfera('Plaquinha', (0, y - raio * 1.02, z - 0.13), 0.1, (1, 0.35, 1), mat('Ouro', '#ffcf4a', metal=0.9, rug=0.2)))
    return p


def laco(loc, cor='#8859B1', escala=1.0):
    m = mat('Laco' + cor, cor, rug=0.35, brilho=0.5)
    x, y, z = loc
    e = escala
    return [esfera('LacoMeio', loc, 0.08 * e, material=m),
            esfera('LacoEsq', (x - 0.17 * e, y, z + 0.02), 0.15 * e, (1.2, 0.5, 0.8), m, rot=(0, R(-20), 0)),
            esfera('LacoDir', (x + 0.17 * e, y, z + 0.02), 0.15 * e, (1.2, 0.5, 0.8), m, rot=(0, R(20), 0))]


# ------------------------------------------------------------ gato

def gato():
    cinza = mat_pelo('PeloCinza', '#8a8d99', '#b9bcc6')
    branco = mat_pelo('PeloBranco', '#f7f5f2', '#ffffff')
    rosa = mat('RosaGato', '#f4a3b4', rug=0.5)
    p = []
    cauda = mecha('Cauda', [(0.3, 0.8, 0.15), (0.9, 0.4, 0.12), (1.0, -0.3, 0.15), (0.65, -0.8, 0.2)], [0.13, 0.14, 0.13, 0.1], material=cinza, amostras=30, lados=12)
    pelo(cauda, 0.12, 600, cair=(0, 0, 0))
    p += corpo_sentado(cinza, branco, branco, escala=0.92, cauda=cauda, pelo_comp=0.1)
    cab = esfera('Cabeca', (0, -0.25, 2.65), 0.98, (1.12, 0.92, 0.86), cinza)
    p.append(pelo(cab, 0.08, 2400))
    for l in (-1, 1):
        bo = esfera(f'Bochecha{l}', (l * 0.2, -1.02, 2.38), 0.24, (1.05, 0.8, 0.8), branco)
        p.append(pelo(bo, 0.04, 250, cair=(0, 0, -0.2)))
        o, d = orelha_pontuda(f'Orelha{l}', (l * 0.55, -0.35, 3.25), (l * 0.78, -0.5, 3.95), 0.3, cinza, rosa, frente=(l * 0.25, -1, 0.1))
        p += [pelo(o, 0.05, 200, cair=(0, 0, 0.2)), d]
    # testa com listras (rajado)
    listra = mat('ListraGato', '#5d606b', rug=0.7)
    for k, dx in enumerate((-0.14, 0, 0.14)):
        s = mecha(f'Listra{k}', [(dx, -1.0, 3.32), (dx * 1.1, -0.95, 3.1), (dx * 1.2, -1.0, 2.9)], [0.035, 0.03, 0.01], achatar=0.5, material=listra, amostras=12, lados=8, centro=(0, 0))
        p.append(colar(s, cab, 0.01))
    p.append(esfera('Queixo', (0, -0.98, 2.2), 0.16, (1.2, 0.8, 0.7), branco))
    p.append(esfera('Nariz', (0, -1.22, 2.5), 0.07, (1.4, 0.8, 0.8), mat('NarizGato', '#f08a9c', rug=0.3, brilho=0.7)))
    p += sorriso(0, -1.2, 2.36, 0.13, None, lingua=False)
    p += olhos(0, -0.95, 2.78, 0.4, 0.22, '#7fae2c')
    p += bigodes(0, -1.15, 2.42)
    p += bochechas(0, -1.0, 2.55, 0.6, 0.1)
    p += coleira(1.95, 0.46, y=-0.05, cor='#42C9E0')
    return juntar('Gato', p)


# ------------------------------------------------------------ coelho

def coelho():
    pel = mat_pelo('PeloCoelho', '#efe4d6', '#ffffff')
    mancha = mat_pelo('PeloCoelhoMancha', '#c9a27c', '#e2c4a3')
    rosa = mat('RosaCoelho', '#f6b2c0', rug=0.5)
    p = []
    corpo = esfera('Corpo', (0, 0.15, 0.95), 1.0, (1.0, 1.05, 0.98), pel)
    p.append(pelo(corpo, 0.12, 2500, cair=(0, 0.2, -0.3)))
    cab = esfera('Cabeca', (0, -0.3, 2.25), 0.85, (1.08, 0.95, 0.92), pel)
    p.append(pelo(cab, 0.09, 2000))
    sp = esfera('Mancha', (-0.35, -0.55, 2.55), 0.42, (1.0, 0.9, 0.8), mancha)
    p.append(pelo(sp, 0.09, 500))
    for l in (-1, 1):
        o = mecha(f'Orelha{l}', [(l * 0.28, -0.25, 2.85), (l * 0.42, -0.3, 3.5), (l * 0.5, -0.25, 4.05), (l * 0.6, -0.15, 4.35)],
                  [0.2, 0.25, 0.22, 0.08], achatar=0.35, material=mancha if l < 0 else pel, amostras=24, lados=14, normal=lambda q, l=l: Vector((l * 0.2, -1, 0)))
        p.append(pelo(o, 0.05, 400, cair=(0, 0, 0.3)))
        d = mecha(f'OrelhaDentro{l}', [(l * 0.28, -0.36, 2.95), (l * 0.42, -0.41, 3.5), (l * 0.5, -0.36, 4.0), (l * 0.58, -0.27, 4.25)],
                  [0.1, 0.15, 0.13, 0.04], achatar=0.3, material=rosa, amostras=24, lados=12, normal=lambda q, l=l: Vector((l * 0.2, -1, 0)))
        p.append(d)
        bo = esfera(f'Bochecha{l}', (l * 0.17, -1.0, 2.02), 0.2, (1.1, 0.8, 0.8), pel)
        p.append(pelo(bo, 0.04, 200, cair=(0, 0, -0.2)))
        pt = esfera(f'PataFrente{l}', (l * 0.3, -0.85, 0.3), 0.18, (1, 1.3, 0.8), pel)
        p.append(pelo(pt, 0.05, 200))
        pe = esfera(f'PeTras{l}', (l * 0.68, -0.55, 0.13), 0.24, (0.9, 1.9, 0.55), pel)
        p.append(pelo(pe, 0.05, 300))
    rabo = esfera('Rabo', (0.0, 1.15, 0.5), 0.3, material=pel)
    p.append(pelo(rabo, 0.15, 500, cair=(0, 0, 0)))
    p.append(esfera('Nariz', (0, -1.15, 2.2), 0.07, (1.3, 0.8, 0.9), mat('NarizCoelho', '#f07c94', rug=0.3, brilho=0.7)))
    from lib import caixa
    dente = mat('DenteCoelho', '#ffffff', rug=0.2, brilho=0.5)
    p.append(caixa('Dentinhos', (0, -1.12, 1.92), (0.14, 0.04, 0.12), dente, bevel=0.025))
    p += sorriso(0, -1.13, 2.03, 0.12, None, lingua=False)
    p += olhos(0, -0.92, 2.42, 0.36, 0.2, '#2a1610')
    p += bochechas(0, -0.95, 2.15, 0.52, 0.1)
    p += laco((0.0, -0.5, 2.95), '#8859B1', 1.1)
    return juntar('Coelho', p)


# ------------------------------------------------------------ hamster

def hamster():
    dourado = mat_pelo('PeloHamster', '#e6a457', '#f6c88a')
    branco = mat_pelo('PeloHamsterBranco', '#fbf3e6', '#ffffff')
    rosa = mat('RosaHamster', '#f6a7b5', rug=0.5)
    p = []
    corpo = esfera('Corpo', (0, 0.1, 1.15), 1.15, (1.0, 0.95, 1.0), dourado)
    p.append(pelo(corpo, 0.1, 2800, cair=(0, 0.2, -0.3)))
    barriga = esfera('Barriga', (0, -0.55, 0.95), 0.8, (1.05, 0.6, 1.05), branco)
    p.append(pelo(barriga, 0.08, 1200))
    focinho = esfera('Focinho', (0, -0.95, 1.55), 0.5, (1.25, 0.75, 0.85), branco)
    p.append(pelo(focinho, 0.05, 700, cair=(0, 0, -0.2)))
    for l in (-1, 1):
        bo = esfera(f'Bochechona{l}', (l * 0.62, -0.72, 1.45), 0.4, (1.0, 0.85, 0.9), branco)
        p.append(pelo(bo, 0.06, 500))
        o = esfera(f'Orelha{l}', (l * 0.62, -0.05, 2.15), 0.22, (1, 0.45, 1), dourado)
        p += [o, esfera(f'OrelhaDentro{l}', (l * 0.62, -0.14, 2.14), 0.14, (1, 0.35, 1), rosa)]
        p.append(esfera(f'Maozinha{l}', (l * 0.2, -1.28, 1.05), 0.12, (1, 0.9, 0.8), rosa))
        p.append(esfera(f'Pezinho{l}', (l * 0.5, -0.85, 0.1), 0.15, (1, 1.4, 0.55), rosa))
    p.append(esfera('Semente', (0, -1.38, 1.1), 0.17, (0.7, 0.5, 1.15), mat('Semente', '#6b4a2e', rug=0.4, brilho=0.5)))
    p.append(esfera('Nariz', (0, -1.35, 1.68), 0.07, (1.3, 0.8, 0.9), mat('NarizHamster', '#f07c94', rug=0.3, brilho=0.7)))
    p += sorriso(0, -1.33, 1.55, 0.11, None, lingua=False)
    p += olhos(0, -1.12, 1.92, 0.38, 0.17, '#140c08')
    p += bochechas(0, -1.05, 1.62, 0.65, 0.1)
    return juntar('Hamster', p)


# ------------------------------------------------------------ salsicha (dachshund) em pé

def salsicha():
    preto = mat_pelo('PeloSalsicha', '#3b2b25', '#5e4639')
    fogo = mat_pelo('PeloFogo', '#c27a3c', '#e09a58')
    p = []
    corpo = mecha('Corpo', [(0, 1.5, 1.05), (0, 0.6, 1.1), (0, -0.3, 1.15), (0, -0.9, 1.2)], [0.55, 0.6, 0.6, 0.55], material=preto, amostras=30, lados=24, subdiv=1)
    p.append(pelo(corpo, 0.05, 2200, cair=(0, 0.5, -0.2)))
    peito = esfera('Peito', (0, -1.15, 1.15), 0.34, (0.85, 0.6, 0.9), fogo)
    p.append(pelo(peito, 0.05, 500))
    for l in (-1, 1):
        for k, yy in enumerate((-0.85, 1.25)):
            perna = mecha(f'Perna{l}_{k}', [(l * 0.32, yy, 0.85), (l * 0.33, yy - 0.03, 0.4), (l * 0.34, yy - 0.05, 0.14)], [0.17, 0.14, 0.13], material=fogo if k == 0 else preto, amostras=12, lados=12)
            p.append(pelo(perna, 0.04, 200))
            pata = esfera(f'Pata{l}_{k}', (l * 0.34, yy - 0.15, 0.1), 0.15, (1, 1.35, 0.6), fogo)
            p.append(pata)
    cauda = mecha('Cauda', [(0, 1.95, 1.2), (0, 2.3, 1.55), (0, 2.45, 1.95)], [0.12, 0.09, 0.03], material=preto, amostras=16, lados=10)
    p.append(pelo(cauda, 0.05, 200))
    pesc = mecha('Pescoco', [(0, -0.9, 1.3), (0, -1.15, 1.75), (0, -1.25, 2.1)], [0.42, 0.4, 0.42], material=preto, amostras=16, lados=16)
    p.append(pelo(pesc, 0.05, 500))
    cab = esfera('Cabeca', (0, -1.3, 2.45), 0.62, (0.95, 1.0, 0.9), preto)
    p.append(pelo(cab, 0.04, 1500))
    foc = mecha('Focinho', [(0, -1.55, 2.32), (0, -1.95, 2.22), (0, -2.25, 2.15)], [0.32, 0.26, 0.2], material=fogo, amostras=16, lados=16)
    p.append(pelo(foc, 0.03, 500, cair=(0, 0, -0.1)))
    for l in (-1, 1):
        p.append(esfera(f'PintaFogo{l}', (l * 0.24, -1.8, 2.75), 0.07, (1.2, 0.5, 0.8), fogo))
        o = mecha(f'Orelha{l}', [(l * 0.45, -1.1, 2.75), (l * 0.62, -1.15, 2.4), (l * 0.65, -1.2, 1.95), (l * 0.6, -1.25, 1.75)],
                  [0.22, 0.3, 0.28, 0.1], achatar=0.3, material=preto, amostras=24, lados=14, centro=(0, -1.2))
        p.append(pelo(o, 0.05, 400, cair=(0, 0, -0.4)))
    p += nariz((0, -2.42, 2.2), 0.11)
    p += sorriso(0, -2.25, 2.03, 0.14, None)
    p += olhos(0, -1.78, 2.58, 0.25, 0.15, '#3a1f0e')
    p += coleira(1.95, 0.42, y=-1.2, cor='#8859B1', inclinar=-35)
    r = juntar('Salsicha', p)
    r.rotation_euler = (0, 0, R(-58))  # de lado, para mostrar o corpo comprido
    return r


# ------------------------------------------------------------ yorkshire

def yorkshire():
    azul = mat_pelo('PeloYorkAzul', '#5e6675', '#8d95a3')
    dourado = mat_pelo('PeloYorkDourado', '#c9955a', '#ecc48c')
    preto = mat('PeloYorkPreto', '#2a2624', rug=0.7)
    p = []
    cauda = mecha('Cauda', [(0.0, 0.8, 0.6), (0.2, 1.05, 1.05), (0.15, 0.95, 1.45)], [0.12, 0.1, 0.04], material=azul, amostras=16, lados=10)
    pelo(cauda, 0.2, 300, cair=(0, 0, -0.3))
    p += corpo_sentado(azul, dourado, dourado, escala=0.85, cauda=cauda, pelo_comp=0.22)
    # pelo longo e liso caindo do corpo
    for o in p:
        if o.name.startswith('Tronco'):
            ps = o.particle_systems[0].settings
            ps.normal_factor *= 1.3
    cab = esfera('Cabeca', (0, -0.25, 2.5), 0.85, (1.05, 0.95, 0.92), dourado)
    p.append(pelo(cab, 0.15, 2600, cair=(0, 0.1, -0.7), frizz=0.1))
    foc = esfera('Focinho', (0, -0.9, 2.25), 0.35, (1.15, 0.9, 0.8), dourado)
    p.append(pelo(foc, 0.14, 600, cair=(0, -0.1, -1.0)))
    for l in (-1, 1):
        o, d = orelha_pontuda(f'Orelha{l}', (l * 0.45, -0.3, 3.0), (l * 0.72, -0.4, 3.62), 0.22, dourado, mat('RosaYork', '#e8a3a8', rug=0.6), frente=(l * 0.2, -1, 0.1))
        p += [pelo(o, 0.06, 150, cair=(0, 0, 0.2)), d]
    p += nariz((0, -1.2, 2.38), 0.11)
    p += sorriso(0, -1.17, 2.2, 0.14, None)
    p += olhos(0, -0.9, 2.7, 0.33, 0.19, '#2a160c')
    # topete preso com laço roxo (cor da FisioVet)
    topete = mecha('Topete', [(0, -0.4, 3.25), (0, -0.45, 3.55), (0.05, -0.35, 3.75)], [0.14, 0.12, 0.05], material=dourado, amostras=12, lados=10)
    p.append(pelo(topete, 0.12, 300, cair=(0, 0.2, 0.3)))
    p += laco((0, -0.62, 3.38), '#8859B1', 1.5)
    return juntar('Yorkshire', p)
