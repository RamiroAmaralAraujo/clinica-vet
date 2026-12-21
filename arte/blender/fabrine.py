"""Fabrine: personagem principal, inspirada na Dra. Fabrine Slaibi (FisioVet).

Estilo: cartoon 3D de proporções de animação (cabeça grande, olhos expressivos,
cabelo em mechas largas e achatadas), como os personagens de jogos casuais de merge.
Traços: cabelo longo e liso com raiz castanho-escura e pontas mel, repartido de lado;
pele clara; olhos castanhos; sorriso largo; pijama cirúrgico vinho com o nome bordado;
estetoscópio roxo (cor da marca FisioVet) e pulseira dourada.
"""
import math

import bmesh
import bpy
from mathutils import Vector

from lib import caixa, cilindro, colar, esfera, hexcor, juntar, mat, mecha, torno, tubo_curva

R = math.radians

PELE = '#f6d0b6'
VINHO = '#7a1832'
VINHO_ESCURO = '#56102a'
ROXO = '#8859B1'


# ------------------------------------------------------------ materiais especiais

def mat_pele():
    return mat('PeleFabrine', PELE, rug=0.5, brilho=0.05, sss=0.25)


def mat_cabelo():
    """Degradê: raiz castanho-escura até o queixo, depois caramelo e pontas mel (ombré)."""
    m = bpy.data.materials.get('CabeloOmbre')
    if m:
        return m
    m = bpy.data.materials.new('CabeloOmbre')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -3.3
    mr.inputs['From Max'].default_value = 1.2
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = hexcor('#e2b277')
    cr.elements[1].position = 1.0
    cr.elements[1].color = hexcor('#3b2416')
    cr.elements.new(0.3).color = hexcor('#c98f52')
    cr.elements.new(0.55).color = hexcor('#7a4b2a')
    cr.elements.new(0.72).color = hexcor('#4a2d1b')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    # fios: ruído esticado na vertical vira relevo de mechas finas
    esc = nt.nodes.new('ShaderNodeMapping')
    esc.inputs['Scale'].default_value = (26, 26, 1.5)
    ru = nt.nodes.new('ShaderNodeTexNoise')
    ru.inputs['Scale'].default_value = 1.0
    ru.inputs['Detail'].default_value = 3
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    nt.links.new(tc.outputs['Object'], esc.inputs['Vector'])
    nt.links.new(esc.outputs['Vector'], ru.inputs['Vector'])
    nt.links.new(ru.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.38
    b.inputs['Coat Weight'].default_value = 0.3
    b.inputs['Coat Roughness'].default_value = 0.25
    b.inputs['Sheen Weight'].default_value = 0.5
    b.inputs['Sheen Tint'].default_value = hexcor('#ffe2b8')
    return m


def mat_pijama():
    """Pijama vinho com decote em V (pele) e viés escuro, desenhados no próprio material."""
    m = bpy.data.materials.get('PijamaDecote')
    if m:
        return m
    m = bpy.data.materials.new('PijamaDecote')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])

    def op(tipo, a, bb=None, val=None):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = tipo
        for i, v in enumerate((a, bb)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    # d = |x| - 0.6 * (z + 2.15): negativo dentro do V
    ax = op('ABSOLUTE', sep.outputs['X'])
    zz = op('MULTIPLY', op('ADD', sep.outputs['Z'], 2.15), 0.6)
    d = op('SUBTRACT', ax, zz)
    frente = op('LESS_THAN', sep.outputs['Y'], 0.05)
    pele_m = op('MULTIPLY', op('LESS_THAN', d, 0.0), frente)
    vies = op('MULTIPLY', op('LESS_THAN', d, 0.07), frente)
    mix1 = nt.nodes.new('ShaderNodeMix')
    mix1.data_type = 'RGBA'
    mix1.inputs['A'].default_value = hexcor(VINHO)
    mix1.inputs['B'].default_value = hexcor(VINHO_ESCURO)
    nt.links.new(vies, mix1.inputs['Factor'])
    mix2 = nt.nodes.new('ShaderNodeMix')
    mix2.data_type = 'RGBA'
    mix2.inputs['B'].default_value = hexcor(PELE)
    nt.links.new(mix1.outputs['Result'], mix2.inputs['A'])
    nt.links.new(pele_m, mix2.inputs['Factor'])
    nt.links.new(mix2.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.7
    b.inputs['Sheen Weight'].default_value = 0.3
    return m


# ------------------------------------------------------------ cabeça

def _deformar(obj, fn):
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    for v in bm.verts:
        v.co = fn(v.co.copy())
    bm.to_mesh(me)
    bm.free()


def _forma_cabeca(c):
    x, y, z = c.x, c.y, c.z
    if z < 0:
        z *= 0.98
        t = (-z) ** 1.7
        x *= 1 - 0.42 * t   # queixo fino e arredondado
        y *= 1 - 0.1 * t
    else:
        z *= 1.06
    if y < 0 and -0.6 < z < 0.05:  # maçãs do rosto
        k = 1 - abs(z + 0.25) / 0.35
        x *= 1 + 0.06 * max(0, k)
    if y < -0.5:  # rosto menos "bola"
        y = -0.5 + (y + 0.5) * 0.8
    if z < -0.7 and y < 0:
        y -= 0.05
    return Vector((x * 0.95, y, z))


def cabeca(pele):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1, location=(0, 0, 0))
    o = bpy.context.object
    o.name = 'Cabeca'
    _deformar(o, _forma_cabeca)
    o.data.materials.append(pele)
    s = o.modifiers.new('Suavizar', 'SUBSURF')
    s.levels = 1
    s.render_levels = 2
    bpy.ops.object.shade_smooth()
    return o


def olho(lado, pele):
    """Olho grande de animação: globo, íris castanha com anel, pupila, brilhos, pálpebra e cílios."""
    x, y, z, r = lado * 0.35, -0.7, -0.02, 0.225
    pecas = []
    branco = mat('Esclera', '#fdfaf7', rug=0.2, brilho=0.4)
    iris_m = mat('IrisCastanha', '#7a4524', rug=0.25, brilho=0.6)
    anel = mat('IrisBorda', '#3a1c0c', rug=0.3)
    pupila = mat('Pupila', '#120804', rug=0.2)
    brilho = mat('BrilhoOlho', '#ffffff', emissao=5)
    frente = y - r * 0.82
    pecas.append(esfera(f'Globo{lado}', (x, y, z), r, (1, 0.82, 1.12), branco))
    pecas.append(esfera(f'IrisBorda{lado}', (x + lado * 0.01, frente + 0.03, z - 0.015), r * 0.7, (1, 0.25, 1.1), anel))
    pecas.append(esfera(f'Iris{lado}', (x + lado * 0.01, frente + 0.022, z - 0.015), r * 0.62, (1, 0.25, 1.1), iris_m))
    pecas.append(esfera(f'Pupila{lado}', (x + lado * 0.01, frente + 0.012, z - 0.015), r * 0.3, (1, 0.25, 1.1), pupila))
    pecas.append(esfera(f'Brilho{lado}', (x - 0.055, frente - 0.005, z + 0.07), r * 0.15, material=brilho))
    pecas.append(esfera(f'Brilho2{lado}', (x + 0.06, frente, z - 0.08), r * 0.07, material=brilho))
    # pálpebra superior: casca de pele cobrindo o topo do olho
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r * 1.06, location=(x, y + 0.005, z))
    p = bpy.context.object
    p.name = f'Palpebra{lado}'
    p.scale = (1.05, 0.86, 1.14)
    bm = bmesh.new()
    bm.from_mesh(p.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < r * 0.62], context='VERTS')
    bm.to_mesh(p.data)
    bm.free()
    p.rotation_euler = (R(-10), 0, R(lado * -8))
    p.data.materials.append(pele)
    p.modifiers.new('Espessura', 'SOLIDIFY').thickness = 0.012
    bpy.ops.object.shade_smooth()
    pecas.append(p)
    # linha dos cílios (grossa, escura) com "asinha" no canto externo
    cilio = mat('Cilios', '#1c100a', rug=0.5)
    pts = []
    for i in range(9):
        t = i / 8
        a = R(165 - 150 * t) if lado > 0 else R(15 + 150 * t)
        pts.append((x + math.cos(a) * r * 1.0, frente + 0.07 - math.sin(a) * 0.035, z + 0.05 + math.sin(a) * r * 0.72))
    pts.append((x + lado * r * 1.25, frente + 0.12, z + 0.13))
    larg = [0.012, 0.018, 0.022, 0.024, 0.025, 0.026, 0.026, 0.024, 0.02, 0.008]
    if lado < 0:
        pass
    pecas.append(mecha(f'Cilios{lado}', pts, larg, achatar=0.6, material=cilio, amostras=30, lados=10, centro=(x, y + 0.5)))
    # sobrancelha fina e arqueada
    sob = mat('Sobrancelha', '#4a2d1b', rug=0.6)
    s = mecha(f'Sobrancelha{lado}', [(x - lado * 0.13, -1.2, z + 0.29), (x + lado * 0.02, -1.2, z + 0.35), (x + lado * 0.2, -1.2, z + 0.31)],
              [0.025, 0.035, 0.015], achatar=0.35, material=sob, amostras=20, lados=10, centro=(0, 0.5))
    pecas.append(s)
    return pecas


def _grade(nome, topo, base, w, material, nu=28, nv=8):
    """Superfície entre duas curvas z = topo(x) e z = base(x), x em [-w, w], plano XZ (para colar no rosto)."""
    vs, fs = [], []
    for i in range(nu + 1):
        x = -w + 2 * w * i / nu
        for j in range(nv + 1):
            t = j / nv
            vs.append((x, -2.0, topo(x) * (1 - t) + base(x) * t))
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            fs.append((a, a + 1, a + nv + 2, a + nv + 1))
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], fs)
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    for f in me.polygons:
        f.use_smooth = True
    me.materials.append(material)
    return o


def boca(cab):
    """Sorriso aberto: boca em "D" com dentes de cima e língua, colados na superfície do rosto."""
    zc, w = -0.5, 0.26
    curva = lambda x: zc + 0.07 * (x / w) ** 2      # cantos sobem: sorriso
    fundo = lambda x, h: curva(x) - h * max(0.0, 1 - (x / w) ** 2) ** 0.75
    pecas = []
    labio = _grade('Labios', lambda x: curva(x) + 0.018 * (1 - (x / w) ** 2), lambda x: fundo(x, 0.2) - 0.022, w + 0.025, mat('Labios', '#d9737c', rug=0.35, brilho=0.3))
    pecas.append(colar(labio, cab, 0.004))
    interior = _grade('Boca', curva, lambda x: fundo(x, 0.18), w, mat('Boca', '#6e1a26', rug=0.5))
    pecas.append(colar(interior, cab, 0.009))
    wd = w * 0.8
    dentes = _grade('Dentes', lambda x: curva(x * w / wd) - 0.004, lambda x: curva(x * w / wd) - 0.055 - 0.01 * (1 - (x / wd) ** 2), wd, mat('Dentes', '#ffffff', rug=0.25, brilho=0.4))
    pecas.append(colar(dentes, cab, 0.013))
    wl = w * 0.55
    lingua = _grade('Lingua', lambda x: fundo(0, 0.18) + 0.09 - 0.03 * (x / wl) ** 2, lambda x: fundo(x * w / wl * 0.6, 0.18) + 0.006, wl, mat('Lingua', '#e46a78', rug=0.4))
    pecas.append(colar(lingua, cab, 0.012))
    return pecas


def rosto(cab, pele):
    pecas = []
    for lado in (-1, 1):
        pecas += olho(lado, pele)
    for s in pecas:
        if s.name.startswith('Sobrancelha'):
            colar(s, cab, 0.012)
    # nariz pequeno e arrebitado
    pecas.append(esfera('NarizPonta', (0, -0.9, -0.24), 0.075, (1.2, 0.95, 0.85), pele))
    pecas.append(esfera('NarizPonte', (0, -0.87, -0.12), 0.05, (0.8, 0.8, 1.6), pele))
    pecas += boca(cab)
    blush = mat('Blush', '#f28c8c', rug=0.7, alfa=0.55)
    for lado in (-1, 1):
        bl = esfera(f'Bochecha{lado}', (lado * 0.52, -0.72, -0.3), 0.14, (1.15, 0.3, 0.7), blush)
        pecas.append(bl)
        pecas.append(esfera(f'Brinco{lado}', (lado * 0.86, -0.12, -0.36), 0.045, material=mat('Ouro', '#ffcf4a', metal=0.9, rug=0.2)))
    return pecas


# ------------------------------------------------------------ cabelo

def _normal_cabelo(p):
    """Direção "para fora" de uma mecha: em volta da cabeça no alto, em volta do tronco abaixo do pescoço."""
    cab = Vector((p.x, p.y, max(0.0, p.z) * 0.6))
    tronco = Vector((p.x / 1.2 ** 2, (p.y - 0.1) / 0.68 ** 2, 0))
    t = min(1.0, max(0.0, (-p.z - 0.9) / 0.8))
    v = cab.normalized() * (1 - t) + tronco.normalized() * t
    return v


def cabelo():
    m = mat_cabelo()
    pecas = []
    # touca: cópia da cabeça, maior, sem o rosto; risca do lado esquerdo dela
    risca = -0.3
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1, location=(0, 0, 0))
    t = bpy.context.object
    t.name = 'CabeloTopo'
    bm = bmesh.new()
    bm.from_mesh(t.data)

    def linha(x):  # altura da linha do cabelo na testa
        return 0.48 + 0.28 * min(1.0, abs(x) / 0.8) ** 2 - 0.05 * max(0.0, x)
    apagar = []
    for v in bm.verts:
        c = _forma_cabeca(v.co.copy())
        if c.y < -0.25 and c.z < linha(c.x) and abs(c.x) < 0.88:
            apagar.append(v)
        elif c.z < -0.55:
            apagar.append(v)
    bmesh.ops.delete(bm, geom=apagar, context='VERTS')
    for v in bm.verts:
        c = _forma_cabeca(v.co.copy())
        n = c.normalized()
        inflar = 0.07 + 0.05 * max(0.0, c.z)
        # mais volume no lado para onde o cabelo cai (direita dela), sulco na risca
        if c.x > risca:
            inflar += 0.03 * max(0.0, c.z)
        inflar -= 0.05 * math.exp(-((c.x - risca) / 0.07) ** 2) * max(0.0, c.z - 0.4)
        v.co = c + n * inflar
    bm.to_mesh(t.data)
    bm.free()
    t.data.materials.append(m)
    t.modifiers.new('Espessura', 'SOLIDIFY').thickness = 0.05
    s = t.modifiers.new('Suavizar', 'SUBSURF')
    s.levels = 1
    s.render_levels = 2
    bpy.ops.object.shade_smooth()
    pecas.append(t)

    # massa de trás: cai pelas costas até o meio do tronco
    costas = torno('CabeloCostas', [
        (0.7, 0.85, 0.75, 0.15), (0.2, 1.03, 0.95, 0.12), (-0.5, 1.02, 0.75, 0.25), (-1.0, 1.0, 0.5, 0.42),
        (-1.4, 1.1, 0.45, 0.5), (-1.9, 1.3, 0.5, 0.62), (-2.6, 1.32, 0.42, 0.68), (-3.1, 1.15, 0.3, 0.7), (-3.25, 0.8, 0.15, 0.7)], m, lados=40)
    pecas.append(costas)

    # mechas largas e achatadas (o visual "esculpido" dos personagens de animação)
    def m_(nome, pts, larg, ach=0.42):
        pecas.append(mecha(nome, pts, larg, achatar=ach, material=m, amostras=48, lados=16, normal=_normal_cabelo))

    # franja varrida da risca para a direita dela, emoldurando a testa
    m_('Franja', [(risca, -0.15, 0.98), (risca + 0.12, -0.72, 0.98), (0.32, -0.9, 0.7), (0.72, -0.76, 0.42), (0.98, -0.52, 0.05), (1.05, -0.45, -0.45)],
       [0.12, 0.24, 0.26, 0.24, 0.2, 0.14], 0.38)
    m_('Franja2', [(risca + 0.1, -0.05, 1.0), (0.15, -0.6, 1.02), (0.6, -0.72, 0.68), (0.95, -0.55, 0.3), (1.08, -0.4, -0.1)],
       [0.1, 0.2, 0.22, 0.18, 0.1], 0.4)
    m_('FranjaEsq', [(risca, -0.15, 0.98), (risca - 0.2, -0.75, 0.86), (-0.78, -0.66, 0.45), (-0.98, -0.5, 0.0), (-1.02, -0.45, -0.45)],
       [0.1, 0.2, 0.2, 0.16, 0.1], 0.4)
    # mechas laterais que caem pela frente dos ombros
    for lado in (-1, 1):
        extra = 0.06 if lado > 0 else 0.0
        for k, (f, comp, w) in enumerate([(-0.45, -2.95, 0.26), (-0.2, -3.1, 0.3), (0.05, -2.8, 0.28)]):
            frente = k < 2
            x0 = risca + lado * (0.25 + 0.15 * k)
            pts = [(x0 * 0.7, f * 0.3, 0.92),
                   (lado * (0.8 + extra), f * 0.85, 0.72),
                   (lado * (1.03 + extra), f, 0.05),
                   (lado * (1.08 + extra), f - 0.02, -0.75)]
            if frente:
                pts += [(lado * (1.0 + extra + 0.05 * k), -0.45 - 0.1 * k + 0.08, -1.55),
                        (lado * (0.92 + 0.12 * k), -0.72, -2.3),
                        (lado * (0.88 + 0.14 * k), -0.68, comp)]
            else:
                pts += [(lado * 1.22, 0.25, -1.6), (lado * 1.32, 0.5, -2.3), (lado * 1.25, 0.58, comp)]
            larg = [0.08, w * 0.6, w * 0.9, w, w * 1.05, w * 0.9, 0.02]
            m_(f'Mecha{lado}_{k}', pts, larg)
    return pecas


# ------------------------------------------------------------ corpo

def corpo(pele):
    pij = mat_pijama()
    vinho = mat('PijamaVinho', VINHO, rug=0.7)
    vinho_esc = mat('PijamaVinhoEscuro', VINHO_ESCURO, rug=0.7)
    pecas = []
    pecas.append(torno('Pescoco', [(-0.55, 0.25, 0.24, 0.1), (-1.2, 0.27, 0.26, 0.1), (-1.7, 0.33, 0.3, 0.1)], pele, lados=32))
    pecas.append(torno('Blusa', [
        (-1.45, 0.3, 0.28, 0.08), (-1.58, 0.62, 0.42, 0.09), (-1.73, 0.98, 0.56, 0.1), (-1.95, 1.16, 0.64, 0.1),
        (-2.3, 1.19, 0.68, 0.1), (-2.8, 1.12, 0.68, 0.08), (-3.4, 1.0, 0.62, 0.1), (-4.0, 1.02, 0.62, 0.1), (-4.5, 1.04, 0.62, 0.1)], pij))
    # braços: manga curta, braço, antebraço, mão
    ouro = mat('Ouro', '#ffcf4a', metal=0.9, rug=0.2)
    for lado in (-1, 1):
        pecas.append(mecha(f'Braco{lado}', [(lado * 0.95, 0.12, -1.9), (lado * 1.22, 0.1, -2.45), (lado * 1.32, 0.04, -3.05), (lado * 1.3, -0.12, -3.65), (lado * 1.22, -0.3, -4.1)],
                           [0.27, 0.24, 0.2, 0.18, 0.15], material=pele, amostras=40, lados=20))
        pecas.append(mecha(f'Manga{lado}', [(lado * 0.88, 0.12, -1.8), (lado * 1.12, 0.11, -2.15), (lado * 1.27, 0.09, -2.58)],
                           [0.4, 0.37, 0.33], material=vinho, amostras=24, lados=24, ponta=False))
        pecas.append(esfera(f'Mao{lado}', (lado * 1.2, -0.36, -4.3), 0.19, (0.75, 0.7, 1.1), pele))
        pecas.append(esfera(f'Polegar{lado}', (lado * 1.1, -0.48, -4.18), 0.07, (0.8, 0.8, 1.4), pele, rot=(0, R(lado * -20), 0)))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.03, location=(1.24, -0.28, -4.05), rotation=(R(-25), R(15), 0))
    pul = bpy.context.object
    pul.name = 'Pulseira'
    pul.data.materials.append(ouro)
    bpy.ops.object.shade_smooth()
    pecas.append(pul)
    # estetoscópio roxo (cor da marca) pendurado no pescoço
    tubo = mat('Estetoscopio', ROXO, rug=0.3, brilho=0.5)
    prata = mat('Prata', '#d9dde3', metal=1.0, rug=0.15)
    pecas.append(tubo_curva('Estetoscopio', [(-0.42, -0.74, -2.75), (-0.44, -0.66, -2.1), (-0.38, -0.42, -1.62), (0, 0.4, -1.52), (0.38, -0.42, -1.62), (0.45, -0.66, -2.1), (0.4, -0.76, -2.55)], 0.04, tubo))
    pecas.append(cilindro('Auscultador', (0.4, -0.8, -2.66), 0.13, 0.06, prata, rot=(R(80), 0, 0), bevel=0.02))
    pecas.append(esfera('Ponteira', (-0.42, -0.76, -2.8), 0.05, material=prata))
    # nome bordado do lado esquerdo do peito
    bpy.ops.object.text_add(location=(0.36, -0.9, -3.0), rotation=(R(90), 0, 0))
    tx = bpy.context.object
    tx.name = 'NomeBordado'
    tx.data.body = 'Dra. Fabrine'
    tx.data.size = 0.115
    tx.data.align_x = 'CENTER'
    tx.data.extrude = 0.004
    tx.data.materials.append(mat('Bordado', '#ffffff', rug=0.6))
    pecas.append(tx)
    return pecas


def enquadrar_busto(cam, z_corte=-3.3, margem=1.06):
    """Enquadra a personagem da cabeça até z_corte (corta na cintura, como retrato de diálogo)."""
    bpy.context.view_layer.update()
    inv = cam.matrix_world.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for o in bpy.context.scene.objects:
        if o.type not in {'MESH', 'CURVE'}:
            continue
        oe = o.evaluated_get(dg)
        me = oe.to_mesh()
        for v in me.vertices:
            w = o.matrix_world @ v.co
            if w.z < z_corte:
                continue
            p = inv @ w
            xs.append(p.x)
            ys.append(p.y)
        oe.to_mesh_clear()
    lado = max(max(xs) - min(xs), max(ys) - min(ys)) * margem
    cx = (min(xs) + max(xs)) / 2
    topo = max(ys) + (margem - 1) * lado / 2
    cam.data.ortho_scale = lado
    cam.location = cam.matrix_world @ Vector((cx, topo - lado / 2, 0))


def fabrine_busto():
    pele = mat_pele()
    cab = cabeca(pele)
    pecas = [cab] + rosto(cab, pele) + cabelo() + corpo(pele)
    blusa = bpy.data.objects['Blusa']
    tx = bpy.data.objects['NomeBordado']
    bpy.context.view_layer.objects.active = tx
    tx.select_set(True)
    bpy.ops.object.convert(target='MESH')
    colar(tx, blusa, 0.012)
    return juntar('Fabrine', pecas)
