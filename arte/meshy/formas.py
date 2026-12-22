# Formas simples (blocos, cilindros, bolas, texto), cores do jogo e a câmera isométrica, para modelar no `bpy`.
import math
import os

import bpy
from mathutils import Vector

FONTE = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene


def cor(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def material(nome, hexa, aspero=0.55, metal=0.0, luz=0.0):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = cor(hexa)
    b.inputs['Roughness'].default_value = aspero
    b.inputs['Metallic'].default_value = metal
    if luz:
        b.inputs['Emission Color'].default_value = cor(hexa)
        b.inputs['Emission Strength'].default_value = luz
    return m


BRANCO = material('branco', 'f4f1ec')
CINZA = material('cinza', 'c9ccd6')
MARINHO = material('marinho', '27406f')
AZUL = material('azul', '3f63a8')
OURO = material('ouro', 'e8b54a', 0.35, 0.4)
VIDRO = material('vidro', '7fb4d6', 0.12, 0.0, 0.12)
VIDRO_ESCURO = material('vidro-escuro', '3c4d68', 0.2)
PEDRA = material('pedra', 'b9b2a8', 0.8)
VERDE = material('verde', '4fa83a', 0.7)
ROXO = material('roxo', '8859b1')
CIANO = material('ciano', '42c9e0')
VERMELHO = material('vermelho', 'd8433f')
MADEIRA = material('madeira', 'a8703c', 0.7)
PRETO = material('preto', '2c2a35', 0.6)


def pronta(o, m, chanfro=0.03):
    o.data.materials.append(m)
    if chanfro:
        b = o.modifiers.new('chanfro', 'BEVEL')
        b.width, b.segments, b.limit_method = chanfro, 3, 'ANGLE'
    for f in o.data.polygons:
        f.use_smooth = True
    n = o.modifiers.new('normais', 'WEIGHTED_NORMAL')
    n.keep_sharp = True
    return o


def bloco(x, y, z, w, d, h, m, chanfro=0.03):
    """x, y = meio da base; z = altura de baixo."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, scale=True)
    return pronta(o, m, chanfro)


def cilindro(x, y, z, r, h, m, eixo='z', chanfro=0.02, lados=48):
    rot = {'z': (0, 0, 0), 'y': (math.pi / 2, 0, 0), 'x': (0, math.pi / 2, 0)}[eixo]
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z), rotation=rot, vertices=lados)
    return pronta(bpy.context.object, m, chanfro)


def bola(x, y, z, r, m, achata=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=32, ring_count=20)
    bpy.context.object.scale.z = achata
    return pronta(bpy.context.object, m, 0)


def texto(t, x, y, z, tam, m, lado=False):
    """Texto em relevo na fachada (ou na parede da esquerda)."""
    c = bpy.data.curves.new('texto', 'FONT')
    c.body, c.size, c.extrude, c.align_x, c.align_y = t, tam, 0.025, 'CENTER', 'CENTER'
    c.font = bpy.data.fonts.load(FONTE, check_existing=True)
    o = bpy.data.objects.new('texto', c)
    o.location = (x, y, z)
    o.rotation_euler = (math.pi / 2, 0, -math.pi / 2 if lado else 0)
    o.data.materials.append(m)
    cena.collection.objects.link(o)


def patinha(x, y, z, e, m):
    """Patinha em pé, virada para a rua."""
    for dx, dz, r in [(0, -0.12, 0.2), (-0.24, 0.1, 0.095), (-0.09, 0.22, 0.1), (0.09, 0.22, 0.1), (0.24, 0.1, 0.095)]:
        o = cilindro(x + dx * e, y, z + dz * e, r * e, 0.06, m, 'y')
        o.scale.y = 0.85 if r == 0.2 else 1.15


def renderizar(saida, quadro, meio, giro=-35, elevacao=30, res=900, exposicao=-0.4):
    """Fotografa a cena: `quadro` metros de lado, com o centro da imagem a `meio` metros do chão."""
    elev, volta = math.radians(elevacao), math.radians(giro)
    dirc = Vector((math.sin(volta) * math.cos(elev), -math.cos(volta) * math.cos(elev), math.sin(elev)))
    cam_d = bpy.data.cameras.new('cam')
    cam_d.type, cam_d.ortho_scale, cam_d.clip_end = 'ORTHO', quadro, 100
    cam = bpy.data.objects.new('cam', cam_d)
    cena.collection.objects.link(cam)
    cam.location = Vector((0, 0, meio)) + dirc * 20
    cam.rotation_euler = (-dirc).to_track_quat('-Z', 'Y').to_euler()
    cena.camera = cam
    for nome, energia, c, rot in [('principal', 3.2, (1.0, 0.93, 0.82), (40, 0, -60)), ('preench', 1.2, (0.78, 0.86, 1.0), (55, 0, 60)), ('contra', 2.0, (1, 1, 1), (-60, 0, 170))]:
        d = bpy.data.lights.new(nome, 'SUN')
        d.energy, d.color, d.angle = energia, c, 0.1
        o = bpy.data.objects.new(nome, d)
        o.rotation_euler = [math.radians(a) for a in rot]
        cena.collection.objects.link(o)
    mundo = bpy.data.worlds.new('mundo')
    cena.world = mundo
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs[0].default_value = (0.9, 0.88, 0.95, 1)
    mundo.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    cena.render.engine = 'CYCLES'
    cena.cycles.samples = 40
    cena.cycles.use_denoising = True
    cena.view_settings.view_transform = 'Standard'
    cena.view_settings.exposure = exposicao
    cena.render.film_transparent = True
    cena.render.resolution_x = cena.render.resolution_y = res
    cena.render.filepath = os.path.abspath(saida)
    bpy.ops.render.render(write_still=True)
