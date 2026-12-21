"""Mascote da clínica da Dra. Fabrine: o salsicha com as patas da frente na bola de fisioterapia (como no logo),
modelado só com código, low-poly e liso, com duas animações em loop.

  parado: respira, bola balança para frente e para trás com o corpo acompanhando, rabo abana, orelhas balançam, pisca (24 quadros)
  feliz:  quiquezinho em cima da bola, rabo rápido, orelhas sobem (16 quadros)

Como gerar (no terminal, dentro de arte/blender):

    blender -b --gpu-backend opengl -P mascote.py
    python ../scripts/mascote_folhas.py

O primeiro comando renderiza os quadros (256 px, fundo transparente) em arte/renders/mascote/quadros/<anim>/
e salva o modelo editável em modelos/mascote/mascote.blend (marcadores "parado" e "feliz" na linha do tempo).
O segundo monta as folhas do jogo (public/assets/mascote/mascote-<anim>.png, 8 colunas) e as prévias em GIF
(arte/renders/mascote/mascote-<anim>.gif). O --gpu-backend opengl evita um travamento do EEVEE sem janela.
"""
import math
import os
import sys
import time

import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import lib  # noqa: E402
import pets  # noqa: E402

R = math.radians
T0 = time.time()
RES = int(os.environ.get('RES', 256))
ANIMS = {'parado': (1, 24), 'feliz': (101, 116)}
BOLA_C, BOLA_R = (0, -1.75, 1.15), 1.15
CAB = Vector((0, 0.2, 0.55))  # deslocamento da cabeça
DA_CABECA = ('Cabeca', 'Focinho', 'Orelha', 'Nariz', 'BrilhoNariz', 'Boca', 'Lingua', 'BocaAberta', 'Olho', 'Iris', 'Pupila', 'Brilho', 'Rubor')


def mat_bola():
    """Bola suíça: metade de cima azul-claro, de baixo roxa, com linhas horizontais suaves."""
    m = bpy.data.materials.new('BolaFisio')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.28
    b.inputs['Coat Weight'].default_value = 0.6
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    metade = nt.nodes.new('ShaderNodeMath')
    metade.operation = 'GREATER_THAN'
    metade.inputs[1].default_value = 0.0
    nt.links.new(sep.outputs['Z'], metade.inputs[0])
    cor = nt.nodes.new('ShaderNodeMix')
    cor.data_type = 'RGBA'
    cor.inputs['A'].default_value = lib.hexcor('#8859B1')
    cor.inputs['B'].default_value = lib.hexcor('#5BC0EB')
    nt.links.new(metade.outputs[0], cor.inputs['Factor'])
    # linhas: seno da altura, só os picos escurecem um pouco
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = 22.0
    nt.links.new(sep.outputs['Z'], mul.inputs[0])
    sen = nt.nodes.new('ShaderNodeMath')
    sen.operation = 'SINE'
    nt.links.new(mul.outputs[0], sen.inputs[0])
    pico = nt.nodes.new('ShaderNodeMath')
    pico.operation = 'GREATER_THAN'
    pico.inputs[1].default_value = 0.93
    nt.links.new(sen.outputs[0], pico.inputs[0])
    forca = nt.nodes.new('ShaderNodeMath')
    forca.operation = 'MULTIPLY'
    forca.inputs[1].default_value = 0.22
    nt.links.new(pico.outputs[0], forca.inputs[0])
    linha = nt.nodes.new('ShaderNodeMix')
    linha.data_type = 'RGBA'
    linha.blend_type = 'MULTIPLY'
    linha.inputs['B'].default_value = (0.55, 0.55, 0.7, 1)
    nt.links.new(forca.outputs[0], linha.inputs['Factor'])
    nt.links.new(cor.outputs['Result'], linha.inputs['A'])
    nt.links.new(linha.outputs['Result'], b.inputs['Base Color'])
    return m


def fundir(nome, objs, material, voxel=0.035, polys=7000):
    """Junta várias peças num objeto só, refaz a malha por voxels (some com as emendas),
    suaviza e reduz para poucos polígonos, mantendo a superfície lisa."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = nome
    for tipo, cfg in (('REMESH', {'mode': 'VOXEL', 'voxel_size': voxel}),
                      ('SMOOTH', {'factor': 0.9, 'iterations': 6})):
        m = o.modifiers.new(tipo, tipo)
        for k, v in cfg.items():
            setattr(m, k, v)
        bpy.ops.object.modifier_apply(modifier=m.name)
    dec = o.modifiers.new('Decimate', 'DECIMATE')
    dec.ratio = min(1.0, polys / max(1, len(o.data.polygons)))
    bpy.ops.object.modifier_apply(modifier=dec.name)
    o.data.materials.clear()
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o


def coleira_coracao(z=2.82, y=-0.4, raio=0.49, inclinar=-22, virar=34):
    """Coleira roxa mais grossa (aparece de frente) com plaquinha de coração rosa."""
    roxo = lib.mat('ColeiraRoxa', '#8859B1', rug=0.3, brilho=0.6)
    rosa = lib.mat('CoracaoRosa', '#F06FA8', rug=0.25, brilho=0.8)
    bpy.ops.mesh.primitive_torus_add(major_radius=raio, minor_radius=0.1, major_segments=32, minor_segments=10,
                                     location=(0, y, z), rotation=(R(inclinar), 0, 0))
    c = bpy.context.object
    c.name = 'Coleira'
    c.data.materials.append(roxo)
    bpy.ops.object.shade_smooth()
    # coração: dois lóbulos e uma ponta, pendurado na frente da coleira
    fy = y - raio * math.cos(R(inclinar)) - 0.1
    fz = z - raio * math.sin(-R(inclinar)) - 0.22
    t = 0.12
    partes = [lib.esfera('CoracaoE', (-t * 0.55, fy, fz + t * 0.3), t, (1, 0.5, 1), rosa),
              lib.esfera('CoracaoD', (t * 0.55, fy, fz + t * 0.3), t, (1, 0.5, 1), rosa)]
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=t * 1.35, depth=t * 1.6, location=(0, fy, fz - t * 0.35), rotation=(0, R(180), 0))
    ponta = bpy.context.object
    ponta.scale = (1, 0.5, 1)
    ponta.data.materials.append(rosa)
    bpy.ops.object.shade_smooth()
    partes.append(ponta)
    coracao = fundir('Coracao', partes, rosa, voxel=0.012, polys=800)
    # gira a coleira em volta do pescoço para o coração ficar virado para quem joga (como a cabeça)
    eixo = Matrix.Translation((0, y, z)) @ Matrix.Rotation(R(virar), 4, 'Z') @ Matrix.Translation((0, -y, -z))
    for o in (c, coracao):
        o.matrix_world = eixo @ o.matrix_world
    return [c, coracao]


def mascote():
    pets.pelo = lambda obj, *a, **kw: obj  # superfície lisa (low-poly, leve)
    cobre = lib.mat('Cobre', '#B0621F', rug=0.38, brilho=0.55, sss=0.05)
    claro = lib.mat('CobreClaro', '#D48C4A', rug=0.42, brilho=0.45, sss=0.05)
    escuro = lib.mat('OrelhaCobre', '#6B3410', rug=0.4, brilho=0.5)
    cao, bola = [], []
    # bola de fisioterapia
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=BOLA_R, location=BOLA_C)
    b = bpy.context.object
    b.name = 'Bola'
    b.data.materials.append(mat_bola())
    bpy.ops.object.shade_smooth()
    bola.append(b)
    # patas de trás no chão
    for l in (-1, 1):
        cao.append(lib.esfera(f'Coxa{l}', (l * 0.36, 1.0, 0.78), 0.42, (0.7, 1.0, 1.1), cobre))
        cao.append(lib.mecha(f'PernaTras{l}', [(l * 0.4, 1.05, 0.6), (l * 0.41, 1.12, 0.35), (l * 0.42, 1.12, 0.14)], [0.17, 0.14, 0.13], material=cobre, amostras=12, lados=12))
        cao.append(lib.esfera(f'PataTras{l}', (l * 0.42, 0.98, 0.09), 0.16, (1, 1.4, 0.6), claro))
    # corpo comprido subindo até a bola
    cao.append(lib.mecha('Corpo', [(0, 1.2, 1.0), (0, 0.6, 1.45), (0, 0.05, 2.0), (0, -0.35, 2.45)], [0.5, 0.56, 0.55, 0.5], material=cobre, amostras=30, lados=24))
    cao.append(lib.esfera('Peito', (0, -0.5, 2.3), 0.4, (0.9, 0.7, 1.05), claro))
    # patas da frente apoiadas em cima da bola
    for l in (-1, 1):
        cao.append(lib.mecha(f'PernaFrente{l}', [(l * 0.28, -0.45, 2.25), (l * 0.3, -0.8, 2.3), (l * 0.3, -1.1, 2.24)], [0.16, 0.14, 0.13], material=cobre, amostras=12, lados=12))
        cao.append(lib.esfera(f'PataFrente{l}', (l * 0.3, -1.18, 2.2), 0.16, (1, 1.35, 0.65), claro))
    cao.append(lib.mecha('Cauda', [(0, 1.25, 1.05), (0, 1.7, 1.22), (0, 1.95, 1.65), (0, 1.88, 2.1)], [0.12, 0.09, 0.06, 0.025], material=cobre, amostras=16, lados=10))
    cao.append(lib.mecha('Pescoco', [(0, -0.3, 2.5), (0, -0.45, 2.95), (0, -0.55, 3.3)], [0.4, 0.38, 0.4], material=cobre, amostras=16, lados=16))
    # cabeça grande, focinho alongado
    cao.append(lib.esfera('Cabeca', (0, -0.8, 3.22), 0.74, (1.0, 1.05, 0.95), cobre))
    cao.append(lib.mecha('Focinho', [(0, -1.2, 3.05), (0, -1.6, 2.97), (0, -1.92, 2.92)], [0.4, 0.32, 0.25], material=claro, amostras=16, lados=16))
    for l in (-1, 1):
        cao.append(lib.mecha(f'Orelha{l}', [(l * 0.52, -0.62, 3.6), (l * 0.84, -0.72, 3.3), (l * 0.92, -0.8, 2.8), (l * 0.84, -0.85, 2.3)],
                             [0.3, 0.5, 0.48, 0.16], achatar=0.3, material=escuro, amostras=24, lados=14, centro=(0, -0.78)))
    cao += pets.nariz((0, -2.12, 2.98), 0.17)
    cao += pets.sorriso(0, -1.95, 2.75, 0.2, None)
    cao += pets.olhos(0, -1.38, 3.42, 0.31, 0.21, '#2a1608')
    cao += pets.bochechas(0, -1.45, 3.1, 0.45, 0.1)
    cao += coleira_coracao()
    # cabeça mais alta (postura em pé, como no logo)
    for o in cao:
        if o.name.startswith(DA_CABECA):
            o.location += CAB
    # sem emendas: as peças cor de cobre do corpo viram uma pele só (voxel remesh + suavização)
    junta = [o for o in cao if o.name.startswith(('Coxa', 'PernaTras', 'Corpo', 'PernaFrente', 'Pescoco'))]
    cao = [o for o in cao if o not in junta] + [fundir('CorpoUnico', junta, cobre)]
    return cao, bola


def pivo(nome, loc, pai):
    e = bpy.data.objects.new(nome, None)
    bpy.context.scene.collection.objects.link(e)
    e.parent = pai
    bpy.context.view_layer.update()
    e.matrix_world = pai.matrix_world @ Matrix.Translation(loc) if pai.name == 'Mascote' else Matrix.Translation(loc)
    bpy.context.view_layer.update()
    return e


def prender(obj, pai):
    mw = obj.matrix_world.copy()
    obj.parent = pai
    obj.matrix_parent_inverse = pai.matrix_world.inverted()
    obj.matrix_world = mw


lib.limpar()
cao, bola = mascote()
T_MODELO = time.time() - T0
objs = {o.name: o for o in cao + bola}

# hierarquia (tudo montado antes de virar o mascote de lado)
raiz = bpy.data.objects.new('Mascote', None)
bpy.context.scene.collection.objects.link(raiz)
bola_piv = pivo('Pivo_Bola', BOLA_C, raiz)
prender(objs['Bola'], bola_piv)
corpo = pivo('Pivo_Corpo', (0, 1.0, 0.08), raiz)  # gira em volta das patas de trás
for o in cao:
    prender(o, corpo)
cabeca = pivo('Pivo_Cabeca', Vector((0, -0.6, 2.7)) + CAB, corpo)
DA_CABECA = ('Cabeca', 'Focinho', 'Orelha', 'Nariz', 'BrilhoNariz', 'Boca', 'Lingua', 'BocaAberta', 'Olho', 'Iris', 'Pupila', 'Brilho', 'Rubor')
for n, o in objs.items():
    if n.startswith(DA_CABECA):
        prender(o, cabeca)
orelhas, olhos = {}, {}
for l in (-1, 1):
    orelhas[l] = pivo(f'Pivo_Orelha{l}', Vector((l * 0.55, -0.64, 3.55)) + CAB, cabeca)
    olhos[l] = pivo(f'Pivo_Olho{l}', Vector((l * 0.31, -1.38, 3.42)) + CAB, cabeca)
    prender(objs[f'Orelha{l}'], orelhas[l])
    for p in ('Olho', 'Iris', 'Pupila', 'Brilho', 'Brilho2'):
        prender(objs[f'{p}{l}'], olhos[l])
rabo = pivo('Pivo_Rabo', (0, 1.25, 1.05), corpo)
prender(objs['Cauda'], rabo)
raiz.rotation_euler = (0, 0, R(-50))  # como no logo: rosto para a frente, corpo indo para trás à direita
bpy.context.view_layer.update()

# distância (no plano y-z) das patas da frente até o pivô do corpo: o giro do corpo acompanha a bola
BRACO = 2.2
VIRA_CABECA = R(38)  # a cabeça vira para olhar quem joga


def k(obj, prop, f, val):
    setattr(obj, prop, val)
    obj.keyframe_insert(prop, frame=f)


def pose(f, rola=0.0, sopro=0.0, cab=(0, 0, 0), ergue=0.0, alt=0.0, amassa=0.0, rabo_ang=0.0, orelha=(0.0, 0.0), pisca=1.0):
    """rola: deslocamento da bola (y); ergue: patas da frente sobem; amassa: bola achata."""
    k(bola_piv, 'location', f, (0, BOLA_C[1] + rola, BOLA_C[2] - amassa * BOLA_R))
    k(bola_piv, 'rotation_euler', f, (-rola / BOLA_R, 0, 0))
    k(bola_piv, 'scale', f, (1 + amassa * 0.6, 1 + amassa * 0.6, 1 - amassa))
    k(corpo, 'location', f, (0, 1.0 + rola * 0.15, 0.08 + alt))
    k(corpo, 'rotation_euler', f, (-rola / BRACO - ergue, 0, 0))
    k(corpo, 'scale', f, (1 + sopro * 0.5, 1, 1 + sopro))
    k(cabeca, 'rotation_euler', f, (cab[0], cab[1], cab[2] + VIRA_CABECA))
    k(rabo, 'rotation_euler', f, (0, rabo_ang * 0.25, rabo_ang))
    sobe, balanca = orelha
    for l in (-1, 1):
        k(orelhas[l], 'rotation_euler', f, (-sobe * 0.6, l * (balanca + sobe), 0))
        k(olhos[l], 'scale', f, (1, 1, pisca))


a, b = ANIMS['parado']
n = b - a + 1
for i in range(n):
    t = i / n * 2 * math.pi
    pose(a + i, rola=0.12 * math.sin(t), sopro=0.02 * math.sin(2 * t), cab=(0.05 * math.sin(t + 0.6), 0, 0.06 * math.sin(t)),
         rabo_ang=0.5 * math.sin(3 * t), orelha=(0.0, 0.1 * math.sin(t + 1.2)), pisca={17: 0.45, 18: 0.08, 19: 0.45}.get(i, 1.0))

a, b = ANIMS['feliz']
n = b - a + 1
for i in range(n):
    u = i / n
    if u < 0.12:     # prepara: apoia mais na bola
        s = u / 0.12
        ergue, am = -0.03 * math.sin(s * math.pi / 2), 0.05 * math.sin(s * math.pi / 2)
    elif u < 0.6:    # quique: patas da frente sobem e descem
        s = (u - 0.12) / 0.48
        ergue, am = 0.16 * 4 * s * (1 - s), 0.0
    elif u < 0.78:   # aterrissa: a bola achata
        s = (u - 0.6) / 0.18
        ergue, am = -0.03 * math.sin(s * math.pi), 0.08 * math.sin(s * math.pi)
    else:
        ergue, am = 0.0, 0.0
    t = u * 2 * math.pi
    sobe = 0.5 * math.sin(min(1.0, u / 0.7) * math.pi)
    pose(a + i, ergue=ergue, alt=ergue * 0.6, amassa=am, cab=(-0.1 * math.sin(min(1.0, u / 0.6) * math.pi), 0, 0.04 * math.sin(t)),
         rabo_ang=0.7 * math.sin(4 * t), orelha=(sobe, 0.06 * math.sin(2 * t)))

for o in bpy.data.objects:
    ad = o.animation_data
    if ad and ad.action:
        for layer in getattr(ad.action, 'layers', []):
            for strip in layer.strips:
                for cb in strip.channelbags:
                    for fc in cb.fcurves:
                        for kp in fc.keyframe_points:
                            kp.interpolation = 'LINEAR'
sc = bpy.context.scene
for nome, (a, b) in ANIMS.items():
    sc.timeline_markers.new(nome, frame=a)

# render: luz e câmera 3/4 da arte do jogo, em EEVEE
lib.configurar_render(RES, 16)
sc.render.engine = 'BLENDER_EEVEE'
sc.eevee.taa_render_samples = 32
lib.luzes()
cam = lib.camera(28, -18)
base = cam.location.copy()
caixas = []
for f in (1, 7, 13, ANIMS['feliz'][0] + 4, ANIMS['feliz'][0] + 7):
    sc.frame_set(f)
    cam.location = base
    lib.enquadrar(cam, 1.0)
    caixas.append((cam.location.copy(), cam.data.ortho_scale))
centro = sum((c for c, _ in caixas), base * 0) / len(caixas)
cam.location = centro
cam.data.ortho_scale = max(s + (c - centro).length * 2 for c, s in caixas) * 1.06
sc.frame_set(1)

T1 = time.time()
for nome, (a, b) in ANIMS.items():
    sc.frame_start, sc.frame_end = a, b
    sc.render.filepath = os.path.join(lib.PASTA_PNG, 'mascote', 'quadros', nome, '')
    bpy.ops.render.render(animation=True)
T_RENDER = time.time() - T1
sc.frame_start, sc.frame_end = 1, 24
os.makedirs(os.path.join(lib.PASTA_BLEND, 'mascote'), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(lib.PASTA_BLEND, 'mascote', 'mascote.blend'), compress=True)
print(f'TEMPO modelo {T_MODELO:.1f}s render {T_RENDER:.1f}s total {time.time() - T0:.1f}s')
