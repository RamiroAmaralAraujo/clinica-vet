# Arte da Corrida do mascote, vista de lado: o salsicha galopando, pulando e parado, e a rua (casas, lojas e árvores de frente).
#
# Uso: blender -b --gpu-backend opengl -P corrida.py -- <pasta de saída> [filtro...]
# Depois: python arte/scripts/minigames_jogo.py (rua) e a folha do mascote sai de arte/scripts/corrida_folha.py
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index('--') + 1:]
saida, filtro = os.path.abspath(args[0]), args[1:]
R = math.radians
cena = None


def nova():
    global cena
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene


def luz(n, energia, cor, rot):
    d = bpy.data.lights.new(n, 'SUN')
    d.energy, d.color = energia, cor
    o = bpy.data.objects.new(n, d)
    o.rotation_euler = [R(a) for a in rot]
    cena.collection.objects.link(o)


def preparar(escala, centro_z, res, elev=6):
    dirc = Vector((0, -math.cos(R(elev)), math.sin(R(elev))))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale, cam.data.clip_end = escala, 200
    cam.location = Vector((0, 0, centro_z)) + dirc * 60
    cam.rotation_euler = (-dirc).to_track_quat('-Z', 'Y').to_euler()
    cena.collection.objects.link(cam)
    cena.camera = cam
    luz('principal', 3.0, (1.0, 0.94, 0.84), (48, 0, -30))
    luz('preench', 1.1, (0.78, 0.86, 1.0), (60, 0, 50))
    luz('contra', 1.6, (1.0, 1.0, 1.0), (-60, 0, 170))
    cena.world = bpy.data.worlds.new('mundo')
    cena.world.use_nodes = True
    bg = cena.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.9, 0.88, 0.95, 1)
    bg.inputs[1].default_value = 0.65
    r = cena.render
    r.engine = 'CYCLES'
    cena.cycles.samples = 16
    cena.cycles.use_denoising = True
    r.use_persistent_data = True
    r.film_transparent = True
    r.resolution_x = r.resolution_y = res
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
    cena.view_settings.view_transform = 'Standard'


def render(nome):
    cena.render.filepath = os.path.join(saida, nome + '.png')
    bpy.ops.render.render(write_still=True)
    print('PRONTO', nome, flush=True)


def importar(glb):
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, glb))
    for o in [o for o in cena.objects if o.type == 'MESH' and o.name.startswith('Icosphere')]:
        bpy.data.objects.remove(o, do_unlink=True)
    sup = bpy.data.objects.new('suporte', None)
    cena.collection.objects.link(sup)
    for o in [o for o in cena.objects if not o.parent and o is not sup]:
        o.parent = sup
    return sup


# ---------------------------------------------------------------- mascote

def girar(arm, osso, graus, eixo='Y'):
    pb = arm.pose.bones[osso]
    a = arm.matrix_world
    h = a @ pb.head
    m = Matrix.Translation(h) @ Matrix.Rotation(R(graus), 4, eixo) @ Matrix.Translation(-h)
    pb.matrix = a.inverted() @ m @ a @ pb.matrix
    bpy.context.view_layer.update()


def mascote(na_bola=False, andando=False):
    """Eixo Y do modelo: positivo leva as patas para a frente. As poses são feitas com ele olhando para -x; o suporte vira depois."""
    sup = importar('mascote/mascote-parado.glb')
    arm = next(o for o in cena.objects if o.type == 'ARMATURE')
    malha = next(o for o in cena.objects if o.type == 'MESH')
    cena.frame_set(0)
    ev = malha.evaluated_get(bpy.context.evaluated_depsgraph_get())
    base = min((ev.matrix_world @ v.co).z for v in ev.data.vertices)
    preparar(1.7, 0.5, 640 if na_bola else 512)
    arm.animation_data_clear()
    bpy.context.view_layer.update()
    inicial = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}

    def quadro(nome, frente, tras, corpo, orelha, rabo, sobe, dif=10, dobra=0):
        sup.rotation_euler.z = 0
        sup.location.z = -base + sobe
        for b in arm.pose.bones:
            b.matrix_basis = inicial[b.name]
        bpy.context.view_layer.update()
        girar(arm, 'root', corpo)
        for lado, s in (('L', 1), ('R', -1)):
            girar(arm, f'clavicle.{lado}', frente + s * dif - corpo)
            girar(arm, f'rearLeg.{lado}_01', tras + s * dif - corpo)
            if dobra:
                girar(arm, f'frontLwr.{lado}', dobra)
                girar(arm, f'rearLwr.{lado}', -dobra)
            girar(arm, f'ear.{lado}_01', orelha)
        girar(arm, 'tail1', -rabo)
        girar(arm, 'neck1', -corpo * 0.7)
        sup.rotation_euler.z = R(180 - 16)
        render(nome)

    if na_bola:  # patas juntas, para caber em cima da bola de fisioterapia
        for i in range(8):
            f = 2 * math.pi * i / 8
            quadro(f'bola-{i + 1:02d}', -24, 26, 1.2 * math.sin(f), -6 - 5 * math.sin(f), 14 + 24 * math.sin(2 * f), 0, dif=5)
        quadro('bola-09', 26, -20, 14, -46, 40, 0, dif=14)  # escorregando
        return
    if andando:  # passo calmo, com as patas em diagonal: esteira aquática e cavaletes
        for i in range(8):
            f = 2 * math.pi * i / 8
            sup.rotation_euler.z = 0
            sup.location.z = -base + 0.012 * (1 - math.cos(2 * f)) / 2
            for b in arm.pose.bones:
                b.matrix_basis = inicial[b.name]
            bpy.context.view_layer.update()
            for lado, fase in (('L', 0), ('R', math.pi)):
                for cima, baixo, p, sinal in ((f'clavicle.{lado}', f'frontLwr.{lado}', f + fase, 1), (f'rearLeg.{lado}_01', f'rearLwr.{lado}', f + fase + math.pi, -1)):
                    girar(arm, cima, 21 * math.cos(p))
                    girar(arm, baixo, sinal * 34 * max(0, -math.sin(p)))
                girar(arm, f'ear.{lado}_01', -4 - 4 * math.sin(2 * f))
            girar(arm, 'tail1', -(12 + 16 * math.sin(f)))
            girar(arm, 'neck1', 2 * math.sin(2 * f))
            sup.rotation_euler.z = R(180 - 16)
            render(f'anda-{i + 1:02d}')
        return
    n = 10
    for i in range(n):
        f = 2 * math.pi * i / n
        quadro(f'corre-{i + 1:02d}', 42 * math.cos(f), -42 * math.cos(f - 0.5), 7 * math.sin(f), -18 - 16 * math.sin(f), 20 + 14 * math.cos(f), 0.045 * (1 + math.cos(2 * f)) / 2, dif=9)
    quadro('corre-11', 52, -50, 12, -42, 10, 0, dif=5)      # subindo
    quadro('corre-12', 30, 28, -9, -58, 40, 0, dif=5)       # descendo
    for i in range(8):
        f = 2 * math.pi * i / 8
        quadro(f'corre-{i + 13:02d}', 0, 0, 0.8 * math.sin(f), -3 * math.sin(f), 10 + 22 * math.sin(2 * f), 0, dif=0)


# ---------------------------------------------------------------- rua

RUA = {  # nome: (arquivo, largura em m, giro)
    'rua-predio': ('cidade/predio.glb', 7.0, 0),
    'rua-lojinha': ('cidade/lojinha.glb', 8.0, 0),
    'rua-padaria': ('cidade/padaria.glb', 8.0, 0),
    'rua-casa-amarela': ('cidade/casa-amarela.glb', 7.5, 0),
    'rua-casa-azul': ('cidade/casa-azul.glb', 7.5, 0),
    'rua-arvore': ('mapa/arvore-redonda.glb', 5.0, 0),
    'rua-arvore-alta': ('mapa/arvore-alta.glb', 3.2, 0),
    'rua-poste': ('mapa/poste-luz.glb', 1.2, 0),
    'rua-arbusto': ('mapa/arbusto-flores.glb', 2.0, 0),
    'rua-carro-vermelho': ('cidade/carro-vermelho.glb', 4.0, -90),
    'rua-carro-turquesa': ('cidade/carro-turquesa.glb', 4.0, -90),
    'rua-banco': ('mapa/banco-praca.glb', 2.6, 0),
}


def rua(nome):
    glb, larg, giro = RUA[nome]
    sup = importar(glb)
    sup.rotation_euler.z = R(giro)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in cena.objects if o.type == 'MESH' for c in o.bound_box]
    mn, mx = [Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min, max)]
    s = larg / (mx.x - mn.x)
    sup.scale = (s, s, s)
    sup.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    alto = (mx.z - mn.z) * s
    lado = max(alto, larg) * 1.12
    preparar(lado, alto / 2, 700 if alto > 3 else 400, elev=8)
    render(nome)


os.makedirs(saida, exist_ok=True)
quer = lambda n: not filtro or any(f in n for f in filtro)
if quer('corre'):
    nova()
    mascote()
if quer('anda'):
    nova()
    mascote(andando=True)
if quer('bola'):
    nova()
    mascote(na_bola=True)
for nome in RUA:
    if quer(nome):
        nova()
        rua(nome)
