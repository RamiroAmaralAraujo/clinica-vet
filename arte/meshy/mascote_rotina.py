# Quadros da rotina do mascote na cidade: andar nos quatro sentidos da grade, deitar, dormir e chamar para brincar.
# O modelo e o esqueleto são os da Meshy; as poses deitado, dormindo e brincando são feitas aqui, girando os ossos.
# Mesma câmera, luz e chão do render_quadros.py: ao trocar de animação a pata não pula.
#
# Uso: blender -b --gpu-backend opengl -P mascote_rotina.py -- <pasta de saída> <animação> [só o quadro N]
#   animações: andando-xm andando-xp andando-ym andando-yp deitando deitado dormindo brincando bola
#   (xm = rumo a -x do mapa, xp = +x, ym = -y, yp = +y)
# O Toninho (corgi do Ramiro) tem as mesmas, com o nome na frente: toninho-andando-xm, toninho-deitado... e também toninho-abanando.
# Depois: python ../scripts/personagens_folhas.py
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index('--') + 1:]
saida, nome = os.path.abspath(args[0]), args[1]
quem, nome = ('toninho', nome[8:]) if nome.startswith('toninho-') else ('mascote', nome)
so = int(args[2]) if len(args) > 2 else None
RES, ESCALA, CENTRO_Z = 640, 1.6, 0.5  # os mesmos do render_quadros.py
SENTIDOS = {'xm': 0, 'xp': 180, 'ym': 90, 'yp': -90}  # o modelo olha para -x
QUADROS = {'andando': 12, 'deitando': 10, 'deitado': 16, 'dormindo': 16, 'brincando': 16, 'bola': 12, 'abanando': 24}
tipo, _, sentido = nome.partition('-')
ARQUIVO = 'bola-mascote' if tipo == 'bola' else f'{quem}-{nome}'  # mascote-bola já é ele com as patas em cima dela
R = math.radians
FRENTE = {'mascote': 0, 'toninho': -90}  # giro que deixa o modelo olhando para -x

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.fps = 24


def luz(n, energia, cor, rot):
    d = bpy.data.lights.new(n, 'SUN')
    d.energy, d.color = energia, cor
    o = bpy.data.objects.new(n, d)
    o.rotation_euler = [R(a) for a in rot]
    cena.collection.objects.link(o)


def preparar():
    elev, giro = R(30), R(-35)
    dirc = Vector((math.sin(giro) * math.cos(elev), -math.cos(giro) * math.cos(elev), math.sin(elev)))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale, cam.data.clip_end = ESCALA, 100
    cam.location = Vector((0, 0, CENTRO_Z)) + dirc * 20
    cam.rotation_euler = (-dirc).to_track_quat('-Z', 'Y').to_euler()
    cena.collection.objects.link(cam)
    cena.camera = cam
    luz('principal', 3.2, (1.0, 0.93, 0.82), (40, 0, -60))
    luz('preench', 1.2, (0.78, 0.86, 1.0), (55, 0, 60))
    luz('contra', 2.0, (1.0, 1.0, 1.0), (-60, 0, 170))
    cena.world = bpy.data.worlds.new('mundo')
    cena.world.use_nodes = True
    bg = cena.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.9, 0.88, 0.95, 1)
    bg.inputs[1].default_value = 0.6
    r = cena.render
    r.engine = 'CYCLES'
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'CUDA'
        pr.get_devices()
        for dv in pr.devices:
            dv.use = dv.type == 'CUDA'
        cena.cycles.device = 'GPU'
    except Exception as e:
        print('sem GPU:', e)
    cena.cycles.samples = 24
    cena.cycles.use_denoising = True
    r.use_persistent_data = True
    r.film_transparent = True
    r.resolution_x = r.resolution_y = RES
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
    cena.view_settings.view_transform = 'Standard'


def render(i):
    cena.render.filepath = os.path.join(saida, f'{ARQUIVO}-{i + 1:02d}.png')
    bpy.ops.render.render(write_still=True)


def material(n, cor, rug=0.45):
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[((int(cor[k:k + 2], 16) / 255) + 0.055) ** 2.4 / 1.055 ** 2.4 for k in (1, 3, 5)], 1)
    b.inputs['Roughness'].default_value = rug
    return m


def cao(glb):
    """O cachorro com a sola no chão, preso num suporte que gira."""
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, quem, f'{quem}-{glb}.glb'))
    for o in [o for o in cena.objects if o.type == 'MESH' and o.name.startswith('Icosphere')]:
        bpy.data.objects.remove(o, do_unlink=True)
    arm = next(o for o in cena.objects if o.type == 'ARMATURE')
    malha = next(o for o in cena.objects if o.type == 'MESH')
    cena.frame_set(0)
    ev = malha.evaluated_get(bpy.context.evaluated_depsgraph_get())
    base = min((ev.matrix_world @ v.co).z for v in ev.data.vertices)
    suporte = bpy.data.objects.new('suporte', None)
    cena.collection.objects.link(suporte)
    for o in [o for o in cena.objects if not o.parent and o is not suporte]:
        o.parent = suporte
    suporte.location.z = -base
    suporte.rotation_euler.z = R(FRENTE[quem])
    bpy.context.view_layer.update()
    return arm, malha, suporte


# ---------------------------------------------------------------- poses

def girar(arm, osso, graus, eixo='Y'):
    """Gira o osso (e o que está preso nele) em volta da própria cabeça, num eixo do mundo do modelo."""
    pb = arm.pose.bones[osso]
    a = arm.matrix_world
    h = a @ pb.head
    m = Matrix.Translation(h) @ Matrix.Rotation(R(graus), 4, eixo) @ Matrix.Translation(-h)
    pb.matrix = a.inverted() @ m @ a @ pb.matrix
    bpy.context.view_layer.update()


def mover(arm, osso, v):
    pb = arm.pose.bones[osso]
    a = arm.matrix_world
    pb.matrix = a.inverted() @ Matrix.Translation(Vector(v)) @ a @ pb.matrix
    bpy.context.view_layer.update()


# Eixo Y do modelo: positivo levanta o focinho e leva as patas para a frente; negativo faz o contrário.
DEITADO = {
    'desce': 0.235,
    'giros': [('clavicle.L', -38), ('clavicle.R', -38), ('frontLwr.L', 112), ('frontLwr.R', 112), ('frontHorselink.L', -6), ('frontHorselink.R', -6),
              ('frontFoot.L', -60), ('frontFoot.R', -60),
              ('rearLeg.L_01', 52), ('rearLeg.R_01', 52), ('rearLwr.L', -84), ('rearLwr.R', -84), ('rearHorselink.L', 104), ('rearHorselink.R', 104),
              ('rearFoot.L', -70), ('rearFoot.R', -70), ('tail1', -16)],
}
SONO = [('neck1', -58, 'Y'), ('neck2', -14, 'Y'), ('head', 62, 'F'), ('tail1', -40, 'Y'), ('tail2', -40, 'Y')]
# reverência de brincar: peito no chão, traseiro no alto
BRINCANDO = {
    'giros': [('root', -24), ('rearLeg.L_01', 24), ('rearLeg.R_01', 24), ('clavicle.L', -14), ('clavicle.R', -14), ('frontLwr.L', 118), ('frontLwr.R', 118),
              ('frontFoot.L', -60), ('frontFoot.R', -60), ('neck1', 26), ('head', 8, 'F')],
}


def suave(t):
    return t * t * (3 - 2 * t)


def pose(arm, giros, k=1.0, desce=0.0):
    if desce:
        mover(arm, 'root', (0, 0, -desce * k))
    for osso, g, *eixo in giros:
        girar(arm, osso, g * k, FOCINHO if eixo == ['F'] else 'Y')


def rabo(arm, graus):
    for o, f in (('tail1', 0.4), ('tail2', 0.8), ('tail4' if quem == 'mascote' else 'tail3', 0.8)):
        girar(arm, o, graus * f, 'Z')


def orelhas(arm, graus):
    for o in ('ear.L_01', 'ear.R_01'):
        girar(arm, o, graus)


# ---------------------------------------------------------------- o Toninho: pernas curtas, sem osso de pescoço

def apontar(arm, osso, filho, dire, k=1.0):
    """Gira o osso até ele apontar para `dire` (x, y, z; -x é a frente), do jeito que está (k = 0) até lá (k = 1)."""
    a = arm.matrix_world
    h = a @ arm.pose.bones[osso].head
    de = (a @ arm.pose.bones[filho].head - h).normalized()
    q = de.rotation_difference(Vector(dire).normalized())
    m = Matrix.Translation(h) @ Matrix.Identity(4).to_quaternion().slerp(q, k).to_matrix().to_4x4() @ Matrix.Translation(-h)
    pb = arm.pose.bones[osso]
    pb.matrix = a.inverted() @ m @ a @ pb.matrix
    bpy.context.view_layer.update()


PATAS_DA_FRENTE = [(f'frontUpr.{l}', f'frontLwr.{l}', f'frontHorselink.{l}', f'frontToe.{l}') for l in 'LR']
PATAS_DE_TRAS = [('rearUpr.L', 'rearLwr.L', 'rearFoot.L', 'rearToe.L'), ('rearLeg.R_01', 'rearLwr.R', 'rearFoot.R', 'rearToe.R')]


def patas(arm, quais, dires, k=1.0):
    for ossos in quais:
        for osso, filho, d in zip(ossos, ossos[1:], dires):
            apontar(arm, osso, filho, d, k)


def corgi_deitado(arm, k=1.0, desce=0.125):
    mover(arm, 'root', (0, 0, -desce * k))
    patas(arm, PATAS_DA_FRENTE, [(-0.35, 0, -0.75), (-1, 0, -0.22), (-1, 0, -0.05)], k)
    patas(arm, PATAS_DE_TRAS, [(-0.85, 0, -0.6), (0.95, 0, -0.35), (-1, 0, 0)], k)


def corgi_reverencia(arm, k):
    tras = [[(arm.matrix_world @ arm.pose.bones[b].head - arm.matrix_world @ arm.pose.bones[a].head) for a, b in zip(o, o[1:])] for o in PATAS_DE_TRAS]
    girar(arm, 'root', -20 * k)
    for o, d in zip(PATAS_DE_TRAS, tras):
        patas(arm, [o], d)
    patas(arm, PATAS_DA_FRENTE, [(-0.7, 0, -0.6), (-1, 0, -0.3), (-1, 0, -0.05)], k)
    girar(arm, 'head', 17 * k)


def corgi(arm, tipo, fase, i, n):
    if tipo == 'deitando':
        corgi_deitado(arm, suave((i + 1) / (n + 1)))
    elif tipo == 'deitado':
        corgi_deitado(arm, 1, 0.125 - 0.004 * math.sin(fase))
        girar(arm, 'head', 2.5 * math.sin(fase))
        rabo(arm, 22 * math.sin(2 * fase))
    elif tipo == 'dormindo':
        corgi_deitado(arm, 1, 0.125 - 0.005 * math.sin(fase))
        girar(arm, 'head', -9)
        girar(arm, 'tail1', 62, 'X')
        girar(arm, 'tail2', 34, 'X')
        girar(arm, 'tail3', 20, 'X')
        orelhas(arm, 10)
        girar(arm, 'spine_03', 1.0 * math.sin(fase))
    elif tipo == 'brincando':
        pulo = abs(math.sin(fase))
        corgi_reverencia(arm, 0.8 + 0.2 * (1 - pulo))
        rabo(arm, 34 * math.sin(2 * fase))
        orelhas(arm, -10 * pulo)


def fechar_olhos(malha):
    """Olhos fechados: o globo do olho ganha a cor do pelo, com o cílio na linha de baixo."""
    m = malha.data
    m.materials.append(material('Palpebra', '#b5651d' if quem == 'mascote' else '#cf6a28'))
    m.materials.append(material('Cilio', '#2e160a'))
    ev = malha.evaluated_get(bpy.context.evaluated_depsgraph_get())
    chao = bpy.data.objects['suporte'].location
    centros = [malha.matrix_world @ p.center - chao for p in ev.data.polygons]
    for p, c in zip(m.polygons, centros):
        for o in OLHOS:
            if (c - Vector(o)).length < RAIO_DO_OLHO:
                p.material_index = 2 if c.z < o[2] - RAIO_DO_OLHO / 4 else 1


# meio dos olhos na pose parada (o modelo olha um pouco para o lado da câmera)
OLHOS, RAIO_DO_OLHO = {
    'mascote': ([(-0.277, -0.133, 0.333), (-0.353, -0.059, 0.340)], 0.047),
    'toninho': ([(-0.401, -0.071, 0.089), (-0.389, 0.055, 0.080)], 0.03),
}[quem]
FOCINHO = Vector((-0.156, 0.12, 0)).normalized()  # eixo que baixa o focinho para onde ele está virado


def bola():
    """A bola de fisioterapia azul e roxa da referência do mascote, rolando uma volta para -x."""
    raio = 0.2
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=raio, location=(0, 0, raio))
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    azul, roxo, risco = material('BolaAzul', '#5cc4ee', 0.3), material('BolaRoxa', '#8a52c4', 0.3), material('BolaRisco', '#3f9fd0', 0.4)
    for m in (azul, roxo, risco):
        o.data.materials.append(m)
    for p in o.data.polygons:
        z = p.center.z / raio
        p.material_index = 1 if z < -0.2 else 0
    o.rotation_mode = 'XYZ'
    for k in range(6):  # os frisos da borracha
        z = -0.62 + k * 0.25
        if abs(z + 0.2) < 0.05:
            continue
        bpy.ops.mesh.primitive_torus_add(major_radius=raio * math.sqrt(1 - z * z), minor_radius=0.0035, location=(0, 0, raio + z * raio), major_segments=96)
        t = bpy.context.object
        bpy.ops.object.shade_smooth()
        t.data.materials.append(risco if z > -0.2 else material('BolaRiscoRoxo', '#6a3aa4', 0.4))
        t.parent = o
        t.matrix_parent_inverse = o.matrix_world.inverted()
    return o


def main():
    os.makedirs(saida, exist_ok=True)
    n = QUADROS[tipo]
    lista = range(n) if so is None else [so]
    if tipo == 'bola':
        o = bola()
        preparar()
        for i in lista:
            o.rotation_euler = (R(18), R(-360 * i / n), 0)
            render(i)
        return
    if tipo in ('andando', 'abanando'):
        arm, _, suporte = cao(tipo)
        suporte.rotation_euler.z = R(FRENTE[quem] + SENTIDOS.get(sentido, 0))
        ini, fim = arm.animation_data.action.frame_range
        preparar()
        for i in lista:
            f = ini + (fim - ini) * i / n
            cena.frame_set(int(f), subframe=f - int(f))
            render(i)
        return
    arm, malha, _ = cao('parado')
    preparar()
    arm.animation_data_clear()  # daqui em diante o esqueleto fica na pose do primeiro quadro
    bpy.context.view_layer.update()
    inicial = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}
    if tipo == 'dormindo':
        fechar_olhos(malha)
    for i in lista:
        for b in arm.pose.bones:
            b.matrix_basis = inicial[b.name]
        bpy.context.view_layer.update()
        fase = 2 * math.pi * i / n
        if quem == 'toninho':
            corgi(arm, tipo, fase, i, n)
        elif tipo == 'deitando':
            pose(arm, DEITADO['giros'], suave((i + 1) / (n + 1)), DEITADO['desce'])
        elif tipo == 'deitado':
            pose(arm, DEITADO['giros'], 1, DEITADO['desce'] - 0.006 * math.sin(fase))
            girar(arm, 'neck1', 2.5 * math.sin(fase))
            rabo(arm, 26 * math.sin(2 * fase))
        elif tipo == 'dormindo':
            pose(arm, DEITADO['giros'], 1, DEITADO['desce'] - 0.008 * math.sin(fase))
            pose(arm, SONO)
            girar(arm, 'spine_03', 1.2 * math.sin(fase))
        elif tipo == 'brincando':
            pulo = abs(math.sin(fase))
            pose(arm, BRINCANDO['giros'], 0.78 + 0.22 * (1 - pulo))
            rabo(arm, 40 * math.sin(2 * fase))
            orelhas(arm, -14 * pulo)
        render(i)


main()
