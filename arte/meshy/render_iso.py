# Renderiza um GLB da Meshy no ângulo isométrico do mini mundo.
# Uso: blender -b --gpu-backend opengl -P render_iso.py -- <arquivo.glb> <saida_prefixo> <quadros> [escala_fixa]
#   quadros = 0 -> uma imagem parada (<prefixo>.png)
#   quadros = N -> N quadros espaçados da animação (<prefixo>-01.png ...)
# Câmera ortográfica, elevação 30°, giro -35°, fundo transparente, 1024 px.
import bpy, sys, math
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
import os
glb, saida, quadros = os.path.abspath(args[0]), os.path.abspath(args[1]), int(args[2])
escala_fixa = float(args[3]) if len(args) > 3 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)

# A Meshy às vezes inclui uma "Icosphere" auxiliar: fica fora do quadro e do render
for o in [o for o in cena.objects if o.type == "MESH" and o.name.startswith("Icosphere")]:
    bpy.data.objects.remove(o, do_unlink=True)
malhas = [o for o in cena.objects if o.type == "MESH"]
arm = next((o for o in cena.objects if o.type == "ARMATURE"), None)

# Faixa da animação
acao = None
if arm and arm.animation_data and arm.animation_data.action:
    acao = arm.animation_data.action
ini, fim = (int(acao.frame_range[0]), int(acao.frame_range[1])) if acao else (1, 1)

# Quadros a renderizar
if quadros <= 0:
    lista = [(ini + fim) // 2]  # quadro do meio: o 0 às vezes ainda abre os braços
else:
    total = fim - ini  # ciclo: o último quadro repete o primeiro
    lista = [ini + round(i * total / quadros) for i in range(quadros)]

def caixa(frames):
    mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
    dg = bpy.context.evaluated_depsgraph_get()
    for f in frames:
        cena.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        for o in malhas:
            ev = o.evaluated_get(dg)
            m = ev.to_mesh()
            for v in m.vertices:
                p = ev.matrix_world @ v.co
                mn = Vector(map(min, mn, p)); mx = Vector(map(max, mx, p))
            ev.to_mesh_clear()
    return mn, mx

mn, mx = caixa(lista)
# Centro fixo no eixo vertical do personagem (x=y=0): o ponto do pé fica igual em todos os quadros
centro = Vector((0, 0, (mn.z + mx.z) / 2))
alt = mx.z - mn.z
larg = 2 * max(abs(mn.x), abs(mx.x), abs(mn.y), abs(mx.y))

# Câmera: parte da frente do modelo (-Y), gira -35° em Z e sobe 30°
elev, giro = math.radians(30), math.radians(-35)
dirc = Vector((math.sin(giro) * math.cos(elev), -math.cos(giro) * math.cos(elev), math.sin(elev)))  # igual a arte/blender/lib.py
cam_d = bpy.data.cameras.new("cam"); cam_d.type = "ORTHO"
cam = bpy.data.objects.new("cam", cam_d); cena.collection.objects.link(cam)
cam.location = centro + dirc * 20
cam.rotation_euler = (-dirc).to_track_quat("-Z", "Y").to_euler()
cam_d.ortho_scale = escala_fixa or max(alt, larg) * 1.3
cam_d.clip_end = 100
cena.camera = cam
print(f"ESCALA {cam_d.ortho_scale:.4f} CAIXA {mn} {mx} FAIXA {ini}-{fim}")

# Luz de estúdio: principal quente no alto à esquerda, preenchimento frio, contraluz
def luz(nome, energia, cor, rot):
    d = bpy.data.lights.new(nome, "SUN"); d.energy = energia; d.color = cor
    o = bpy.data.objects.new(nome, d); o.rotation_euler = [math.radians(a) for a in rot]
    cena.collection.objects.link(o)
luz("principal", 3.2, (1.0, 0.93, 0.82), (40, 0, -60))
luz("preench", 1.2, (0.78, 0.86, 1.0), (55, 0, 60))
luz("contra", 2.0, (1.0, 1.0, 1.0), (-60, 0, 170))
mundo = bpy.data.worlds.new("mundo"); cena.world = mundo
mundo.use_nodes = True
bg = mundo.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.9, 0.88, 0.95, 1); bg.inputs[1].default_value = 0.6

for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
    try:
        cena.render.engine = eng; break
    except Exception:
        pass
cena.render.film_transparent = True
cena.render.resolution_x = cena.render.resolution_y = 1024
cena.render.image_settings.file_format = "PNG"
cena.render.image_settings.color_mode = "RGBA"
try:
    cena.view_settings.view_transform = "Standard"
except Exception:
    pass

for i, f in enumerate(lista):
    cena.frame_set(f)
    cena.render.filepath = saida + (".png" if quadros <= 0 else f"-{i+1:02d}.png")
    bpy.ops.render.render(write_still=True)
