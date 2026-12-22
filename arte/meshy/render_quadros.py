# Renderiza muitos quadros de várias animações do mesmo personagem, no ângulo do mini mundo.
# Diferente do render_iso.py, o chão (z = 0) cai sempre no mesmo ponto da imagem: ao trocar de
# animação (parada, andando, acenando) o pé não pula.
#
# Uso: python render_quadros.py <arquivo.glb> <saida_prefixo> <quadros> [inicio fim] [--ciclo]
#   precisa do módulo `bpy` (pip install bpy); ou: blender -b -P render_quadros.py -- ...
#   inicio/fim em segundos (padrão: a animação toda); --ciclo não repete o último quadro (igual ao primeiro)
import math
import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
ciclo = '--ciclo' in args
args = [a for a in args if a != '--ciclo']
glb, saida, quadros = os.path.abspath(args[0]), os.path.abspath(args[1]), int(args[2])
RES = 640
ESCALA = 1.6  # metros no quadro
CENTRO_Z = 0.5

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.fps = 24
bpy.ops.import_scene.gltf(filepath=glb)
for o in [o for o in cena.objects if o.type == 'MESH' and o.name.startswith('Icosphere')]:
    bpy.data.objects.remove(o, do_unlink=True)
arm = next((o for o in cena.objects if o.type == 'ARMATURE'), None)
acao = arm.animation_data.action if arm and arm.animation_data else None
ini, fim = acao.frame_range if acao else (1, 1)
if len(args) > 4:
    ini, fim = ini + float(args[3]) * 24, ini + float(args[4]) * 24
# alguns modelos vêm centrados na origem: um suporte sobe tudo até a sola encostar no chão
cena.frame_set(int(ini))
dg = bpy.context.evaluated_depsgraph_get()
base = 0
for o in [o for o in cena.objects if o.type == 'MESH']:
    ev = o.evaluated_get(dg)
    base = min(base, min((ev.matrix_world @ v.co).z for v in ev.data.vertices))
suporte = bpy.data.objects.new('suporte', None)
cena.collection.objects.link(suporte)
for o in [o for o in cena.objects if not o.parent and o is not suporte]:
    o.parent = suporte
if base < -0.1:
    suporte.location.z = -base
print('BASE', base)
passos = quadros if ciclo else max(1, quadros - 1)
lista = [ini + (fim - ini) * i / passos for i in range(quadros)]

elev, giro = math.radians(30), math.radians(-35)
dirc = Vector((math.sin(giro) * math.cos(elev), -math.cos(giro) * math.cos(elev), math.sin(elev)))
cam_d = bpy.data.cameras.new('cam')
cam_d.type = 'ORTHO'
cam = bpy.data.objects.new('cam', cam_d)
cena.collection.objects.link(cam)
cam.location = Vector((0, 0, CENTRO_Z)) + dirc * 20
cam.rotation_euler = (-dirc).to_track_quat('-Z', 'Y').to_euler()
cam_d.ortho_scale = ESCALA
cam_d.clip_end = 100
cena.camera = cam


def luz(nome, energia, cor, rot):
    d = bpy.data.lights.new(nome, 'SUN')
    d.energy, d.color = energia, cor
    o = bpy.data.objects.new(nome, d)
    o.rotation_euler = [math.radians(a) for a in rot]
    cena.collection.objects.link(o)


# as mesmas luzes do render_iso.py
luz('principal', 3.2, (1.0, 0.93, 0.82), (40, 0, -60))
luz('preench', 1.2, (0.78, 0.86, 1.0), (55, 0, 60))
luz('contra', 2.0, (1.0, 1.0, 1.0), (-60, 0, 170))
mundo = bpy.data.worlds.new('mundo')
cena.world = mundo
mundo.use_nodes = True
bg = mundo.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (0.9, 0.88, 0.95, 1)
bg.inputs[1].default_value = 0.6

# Cycles: na placa de vídeo, se houver (menos de 1 s por quadro); sem ela, na CPU em uns 3 s por quadro
cena.render.engine = 'CYCLES'
cena.cycles.device = 'CPU'
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    pr.compute_device_type = 'CUDA'
    pr.get_devices()
    for dv in pr.devices:
        dv.use = dv.type == 'CUDA'
    if any(dv.use for dv in pr.devices):
        cena.cycles.device = 'GPU'
except Exception as e:
    print('sem GPU:', e)
cena.cycles.samples = 24
cena.cycles.use_denoising = True
cena.render.use_persistent_data = True
cena.render.film_transparent = True
cena.render.resolution_x = cena.render.resolution_y = RES
cena.render.image_settings.file_format = 'PNG'
cena.render.image_settings.color_mode = 'RGBA'
cena.view_settings.view_transform = 'Standard'

for i, f in enumerate(lista):
    cena.frame_set(int(f), subframe=f - int(f))
    cena.render.filepath = f'{saida}-{i + 1:02d}.png'
    bpy.ops.render.render(write_still=True)
