"""Biblioteca de modelagem e renderização para a arte 2.5D do jogo.

Cada modelo é construído só com código (primitivas + modificadores), salvo como .blend
e renderizado como PNG com fundo transparente. Rodar com o Blender 5.3:

    blender -b -P gerar.py -- [nomes...]
ou com o módulo bpy do Python.
"""
import math
import os

import bpy
from mathutils import Vector, Matrix

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
PASTA_BLEND = os.path.join(AQUI, 'modelos')
PASTA_PNG = os.path.join(RAIZ, 'arte', 'renders')  # renders originais; arte/scripts/otimizar.py gera as versões do jogo


# ---------------------------------------------------------------- cena

def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configurar_render(res=512, amostras=48):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = amostras
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.render.resolution_x = res
    sc.render.resolution_y = res
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    # "Standard" mantém as cores saturadas, como nos jogos casuais.
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = -0.1
    # Mundo: luz ambiente quente e suave
    w = bpy.data.worlds.new('Mundo')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (1.0, 0.93, 0.86, 1)
    bg.inputs[1].default_value = 0.55


def luzes(intensidade=1.0):
    """Luz principal quente no alto à esquerda, preenchimento frio e contraluz (como ícones de jogos casuais)."""
    def area(nome, loc, energia, cor, tam):
        bpy.ops.object.light_add(type='AREA', location=loc)
        l = bpy.context.object
        l.name = nome
        l.data.energy = energia * intensidade
        l.data.color = cor
        l.data.size = tam
        direcao = Vector((0, 0, 0)) - Vector(loc)
        l.rotation_euler = direcao.to_track_quat('-Z', 'Y').to_euler()
        return l
    area('Principal', (-4, -5, 7), 650, (1.0, 0.95, 0.88), 5)
    area('Preenchimento', (6, -4, 2), 250, (0.85, 0.92, 1.0), 6)
    area('Contraluz', (2, 6, 5), 600, (1.0, 0.97, 0.9), 4)


def camera(elevacao=28, giro=-18, ortho=True):
    """Câmera ortográfica em 3/4 (vista 2.5D)."""
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.data.type = 'ORTHO' if ortho else 'PERSP'
    el = math.radians(elevacao)
    gi = math.radians(giro)
    dist = 20
    pos = Vector((math.sin(gi) * math.cos(el), -math.cos(gi) * math.cos(el), math.sin(el))) * dist
    cam.location = pos
    cam.rotation_euler = (Vector((0, 0, 0)) - pos).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def enquadrar(cam, margem=1.12, objetos=None):
    """Ajusta escala e posição da câmera ortográfica para o modelo ocupar o quadro."""
    bpy.context.view_layer.update()
    objs = objetos or [o for o in bpy.context.scene.objects if o.type in {'MESH', 'CURVE', 'META'} and not o.get('ignorar_enquadro')]
    inv = cam.matrix_world.inverted()
    xs, ys = [], []
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        oe = o.evaluated_get(dg)
        try:
            me = oe.to_mesh()
        except RuntimeError:
            continue
        for v in me.vertices:
            p = inv @ (o.matrix_world @ v.co)
            xs.append(p.x)
            ys.append(p.y)
        oe.to_mesh_clear()
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    tam = max(max(xs) - min(xs), max(ys) - min(ys)) * margem
    cam.data.ortho_scale = tam
    cam.location = cam.matrix_world @ Vector((cx, cy, 0))


def sombra_chao(raio=1.0, z=0.0):
    """Plano que só recebe sombra (shadow catcher), para a sombra suave embaixo do item."""
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=raio * 1.6, fill_type='NGON', location=(0, 0, z))
    p = bpy.context.object
    p.name = 'Sombra'
    p.is_shadow_catcher = True
    p['ignorar_enquadro'] = True
    return p


# ---------------------------------------------------------------- materiais

_cache = {}


def hexcor(h):
    h = h.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1)


def mat(nome, cor, rug=0.4, brilho=0.25, metal=0.0, transm=0.0, alfa=1.0, sss=0.0, emissao=0.0):
    chave = (nome, cor, rug, brilho, metal, transm, alfa, sss, emissao)
    if chave in _cache:
        return _cache[chave]
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = hexcor(cor) if isinstance(cor, str) else cor
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = brilho
    b.inputs['Coat Roughness'].default_value = 0.15
    b.inputs['Transmission Weight'].default_value = transm
    b.inputs['Alpha'].default_value = alfa
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (0.4, 0.2, 0.1)
    if emissao:
        b.inputs['Emission Color'].default_value = c
        b.inputs['Emission Strength'].default_value = emissao
    _cache[chave] = m
    return m


def aplicar(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


# ---------------------------------------------------------------- modelagem

def _fim(obj, nome, material, suave=True, bevel=0.0, subdiv=0, segs=3):
    obj.name = nome
    if material:
        aplicar(obj, material)
    if bevel:
        m = obj.modifiers.new('Chanfro', 'BEVEL')
        m.width = bevel
        m.segments = segs
        m.limit_method = 'ANGLE'
    if subdiv:
        m = obj.modifiers.new('Suavizar', 'SUBSURF')
        m.levels = subdiv
        m.render_levels = subdiv
    if suave:
        bpy.ops.object.shade_smooth()
    return obj


def esfera(nome, loc=(0, 0, 0), raio=1, escala=(1, 1, 1), material=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=raio, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = escala
    return _fim(o, nome, material)


def cilindro(nome, loc=(0, 0, 0), raio=1, altura=1, material=None, rot=(0, 0, 0), bevel=0.06, verts=48, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=raio, depth=altura, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = escala
    return _fim(o, nome, material, bevel=bevel)


def cone(nome, loc=(0, 0, 0), r1=1, r2=0.5, altura=1, material=None, rot=(0, 0, 0), bevel=0.05, verts=48):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=altura, location=loc, rotation=rot)
    return _fim(bpy.context.object, nome, material, bevel=bevel)


def caixa(nome, loc=(0, 0, 0), tam=(1, 1, 1), material=None, rot=(0, 0, 0), bevel=0.08, segs=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = tam
    bpy.ops.object.transform_apply(scale=True)
    return _fim(o, nome, material, bevel=bevel, segs=segs)


def toro(nome, loc=(0, 0, 0), r_maior=1, r_menor=0.25, material=None, rot=(0, 0, 0), escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r_maior, minor_radius=r_menor, major_segments=64, minor_segments=24, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = escala
    return _fim(o, nome, material)


def tubo_curva(nome, pontos, raio=0.05, material=None):
    """Tubo ao longo de uma curva (fios, alças, cordas)."""
    cd = bpy.data.curves.new(nome, 'CURVE')
    cd.dimensions = '3D'
    cd.bevel_depth = raio
    cd.bevel_resolution = 6
    sp = cd.splines.new('NURBS')
    sp.points.add(len(pontos) - 1)
    for i, p in enumerate(pontos):
        sp.points[i].co = (*p, 1)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pontos))
    o = bpy.data.objects.new(nome, cd)
    bpy.context.collection.objects.link(o)
    if material:
        cd.materials.append(material)
    return o


def juntar(nome, objs):
    """Agrupa as peças sob um objeto vazio, mantendo cada peça editável no Blender."""
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(0, 0, 0))
    raiz = bpy.context.object
    raiz.name = nome
    for o in objs:
        o.parent = raiz
    return raiz


def deformar_ruido(obj, forca=0.04, escala=0.6):
    tex = bpy.data.textures.new(obj.name + '_ruido', 'CLOUDS')
    tex.noise_scale = escala
    m = obj.modifiers.new('Ruido', 'DISPLACE')
    m.texture = tex
    m.strength = forca
    return obj


# ---------------------------------------------------------------- saída

def salvar(nome, subpasta, res=512, amostras=48, elevacao=28, giro=-18, margem=1.06, com_sombra=False, raio_sombra=1.0, enquadrador=None):
    os.makedirs(os.path.join(PASTA_BLEND, subpasta), exist_ok=True)
    os.makedirs(os.path.join(PASTA_PNG, subpasta), exist_ok=True)
    configurar_render(res, amostras)
    luzes()
    if com_sombra:
        sombra_chao(raio_sombra)
    cam = camera(elevacao, giro)
    if enquadrador:
        enquadrador(cam)
    else:
        enquadrar(cam, margem)
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(PASTA_PNG, subpasta, nome + '.png')
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PASTA_BLEND, subpasta, nome + '.blend'), compress=True)
    return sc.render.filepath


# ---------------------------------------------------------------- formas orgânicas (personagens e pets)

def _catmull(pontos, n):
    """Amostra n pontos ao longo de uma spline Catmull-Rom que passa por todos os pontos."""
    P = [Vector(p) for p in pontos]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    seg = len(P) - 3
    out = []
    for k in range(n):
        u = k / (n - 1) * seg
        i = min(int(u), seg - 1)
        t = u - i
        p0, p1, p2, p3 = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out


def _normais_para_fora(me):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()


def mecha(nome, pontos, larguras, achatar=1.0, material=None, amostras=40, lados=16, centro=(0, 0), subdiv=1, ponta=True, normal=None):
    """Tubo orgânico ao longo de uma spline, com largura variável e seção elíptica.

    larguras: lista de raios (interpolada ao longo do caminho).
    achatar: espessura/largura da seção (1 = redonda, 0.3 = mecha de cabelo achatada).
    A face achatada fica virada para fora do eixo vertical que passa por `centro` (x, y),
    assim mechas de cabelo deitam sobre a cabeça e os ombros.
    normal: função opcional p -> Vector que diz para onde a face achatada aponta.
    """
    pts = _catmull(pontos, amostras)
    rs = _catmull([(r, 0, 0) for r in larguras], amostras)
    rs = [max(0.0, v.x) for v in rs]
    verts, faces = [], []
    c0 = Vector((centro[0], centro[1], 0))
    ref_ant = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        fora = normal(p) if normal else Vector((p.x, p.y, 0)) - c0
        if fora.length < 1e-4:
            fora = Vector((0, -1, 0))
        fora = (fora - t * fora.dot(t))
        if fora.length < 1e-4:
            fora = ref_ant or Vector((1, 0, 0))
        fora.normalize()
        ref_ant = fora
        lado = t.cross(fora).normalized()
        r = rs[i]
        for j in range(lados):
            a = 2 * math.pi * j / lados
            verts.append(p + lado * math.cos(a) * r + fora * math.sin(a) * r * achatar)
    for i in range(amostras - 1):
        for j in range(lados):
            a = i * lados + j
            b = i * lados + (j + 1) % lados
            faces.append((a, b, b + lados, a + lados))
    # tampas
    ini = len(verts)
    verts.append(pts[0])
    fim = len(verts)
    verts.append(pts[-1] + (pts[-1] - pts[-2]).normalized() * (0.02 if ponta else 0))
    for j in range(lados):
        faces.append((ini, (j + 1) % lados, j))
        base = (amostras - 1) * lados
        faces.append((fim, base + j, base + (j + 1) % lados))
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    _normais_para_fora(me)
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    for f in me.polygons:
        f.use_smooth = True
    if material:
        me.materials.append(material)
    if subdiv:
        s = o.modifiers.new('Suavizar', 'SUBSURF')
        s.levels = subdiv
        s.render_levels = subdiv
    return o


def torno(nome, perfil, material=None, lados=48, subdiv=2, tampa=True):
    """Sólido de revolução elíptico: perfil = [(z, raio_x, raio_y, desloc_y), ...] de cima para baixo."""
    verts, faces = [], []
    for z, rx, ry, dy in perfil:
        for j in range(lados):
            a = 2 * math.pi * j / lados
            verts.append((math.cos(a) * rx, math.sin(a) * ry + dy, z))
    n = len(perfil)
    for i in range(n - 1):
        for j in range(lados):
            a = i * lados + j
            b = i * lados + (j + 1) % lados
            faces.append((a, a + lados, b + lados, b))
    if tampa:
        verts.append((0, perfil[0][3], perfil[0][0]))
        verts.append((0, perfil[-1][3], perfil[-1][0]))
        t0, t1 = len(verts) - 2, len(verts) - 1
        for j in range(lados):
            faces.append((t0, j, (j + 1) % lados))
            base = (n - 1) * lados
            faces.append((t1, base + (j + 1) % lados, base + j))
    me = bpy.data.meshes.new(nome)
    me.from_pydata(verts, [], faces)
    _normais_para_fora(me)
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    for f in me.polygons:
        f.use_smooth = True
    if material:
        me.materials.append(material)
    if subdiv:
        s = o.modifiers.new('Suavizar', 'SUBSURF')
        s.levels = subdiv
        s.render_levels = subdiv
    return o


def colar(obj, alvo, afastar=0.005):
    """Gruda uma peça fina (boca, sobrancelha, bordado) na superfície de outro objeto."""
    m = obj.modifiers.new('Colar', 'SHRINKWRAP')
    m.target = alvo
    m.wrap_method = 'PROJECT'   # projeta reto no eixo Y (de frente), sem distorcer o desenho
    m.use_project_y = True
    m.use_project_x = False
    m.use_project_z = False
    m.use_negative_direction = True
    m.use_positive_direction = True
    m.wrap_mode = 'OUTSIDE_SURFACE'
    m.offset = afastar
    return obj


def forma_plana(nome, contorno, material=None, loc_y=-3.0):
    """Polígono plano no plano XZ (para colar no rosto com `colar`)."""
    vs = [(x, loc_y, z) for x, z in contorno]
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], [list(range(len(vs)))])
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    if material:
        me.materials.append(material)
    return o
