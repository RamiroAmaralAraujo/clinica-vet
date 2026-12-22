"""Quadros dos pedestres, cães e carros da cidade, no mesmo ângulo e luz do mapa.

Uso (Blender 5.3):
    blender -b --gpu-backend opengl -P cidade_sprites.py -- <nome> <arquivo.glb> <tipo> <tamanho> [tingir]
      tipo   = pessoa | cao | carro
      tamanho = altura no mundo (pessoa, cao) ou comprimento (carro); todos saem na mesma escala de px
      tingir = cor hex que multiplica a textura (um segundo cão de outra cor)

Cada personagem sai nos dois sentidos da rua: "sobe" (anda para +x, sobe na tela) e "desce" (anda para -x).
Pessoas e cães: 8 quadros do ciclo de caminhada; carros: uma imagem por sentido.
SO_PONTOS=1 refaz só o .json, sem renderizar.
ACESSORIO=gorro|chapeu|touca põe um chapéu preso na cabeça (gorro de Natal, chapéu de palha, touca de lã).
SPRITE_SAIDA=pasta muda a pasta de saída.
Saída: arte/meshy/previas/cidade/<nome>-<sentido>[-NN].png e <nome>.json (pontos da mão e da coleira em px do quadro).
"""
import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402

R = math.radians
SAIDA = os.environ.get('SPRITE_SAIDA') or os.path.join(lib.RAIZ, 'arte', 'meshy', 'previas', 'cidade')
RES = 960
ESCALA_ORTO = 3.4   # unidades do mundo no quadro: igual para todos (a proporção entre eles se mantém)
QUADROS = 8
SENTIDOS = {'sobe': 90, 'desce': -90}  # o modelo da Meshy olha para -Y; +90° em Z faz olhar para +x


def usar_gpu(sc):
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'CUDA'
        pr.get_devices()
        for dv in pr.devices:
            dv.use = dv.type == 'CUDA'
        sc.cycles.device = 'GPU'
    except Exception as e:
        print('sem GPU:', e)


def preparar():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    usar_gpu(sc)
    sc.cycles.samples = int(os.environ.get('SPRITE_AMOSTRAS', '24'))
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('Ceu')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.62, 0.78, 1.0, 1)
    bg.inputs[1].default_value = 0.6
    d = bpy.data.lights.new('Sol', 'SUN')
    d.energy, d.angle, d.color = 3.8, R(6), (1.0, 0.9, 0.74)
    o = bpy.data.objects.new('Sol', d)
    o.rotation_euler = (R(46), 0, R(-40))
    sc.collection.objects.link(o)
    # um sol fraco de frente para o rosto não ficar escuro (os bonecos são pequenos no mapa)
    d2 = bpy.data.lights.new('Frente', 'SUN')
    d2.energy, d2.color = 1.0, (1.0, 0.97, 0.94)
    o2 = bpy.data.objects.new('Frente', d2)
    o2.rotation_euler = (R(60), 0, R(-35))
    sc.collection.objects.link(o2)
    cd = bpy.data.cameras.new('Cam')
    cd.type = 'ORTHO'
    cd.ortho_scale = ESCALA_ORTO
    cd.clip_end = 100
    cam = bpy.data.objects.new('Cam', cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    return cam


def tingir(malhas, cor):
    c = lib.hexcor(cor)
    vistos = set()
    for o in malhas:
        for slot in o.material_slots:
            m = slot.material
            if not m or m.name in vistos:
                continue
            vistos.add(m.name)
            nt = m.node_tree
            b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            if not b.inputs['Base Color'].is_linked:
                continue
            src = b.inputs['Base Color'].links[0].from_socket
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            nt.links.new(src, mix.inputs['A'])
            mix.inputs['B'].default_value = c
            nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])


def caixa(malhas):
    dg = bpy.context.evaluated_depsgraph_get()
    mn = Vector((1e9, 1e9, 1e9))
    mx = -mn
    for o in malhas:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            p = ev.matrix_world @ v.co
            mn = Vector(map(min, mn, p))
            mx = Vector(map(max, mx, p))
        ev.to_mesh_clear()
    return mn, mx


def osso(arm, *chaves):
    if not arm:
        return None
    for ch in chaves:
        for b in arm.pose.bones:
            if ch in b.name.lower():
                return b
    return None


# o chapéu sai do tamanho da testa; estes modelos têm cachos ou maria-chiquinhas que enganam a medida
AJUSTE_CHAPEU = {'pessoa-2': 1.08, 'pessoa-3': 0.8}


def chapeu(tipo, arm, malhas, ajuste=1.0):
    """Chapéu do tamanho da cabeça, preso no osso dela. A pessoa está de frente para -Y."""
    from lib import caixa as _c, cone, cilindro, esfera, mat, toro  # noqa: F401
    cabeca = next(b for b in arm.pose.bones if b.name.lower().split(':')[-1] == 'head')
    z0 = (arm.matrix_world @ cabeca.head).z
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in malhas:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        pts += [p for p in (ev.matrix_world @ v.co for v in me.vertices) if p.z > z0]
        ev.to_mesh_clear()
    topo = max(p.z for p in pts)
    alto = topo - z0
    # o miolo da cabeça na altura da testa, sem contar rabo de cavalo nem coque
    faixa = sorted((p for p in pts if z0 + alto * 0.5 < p.z < z0 + alto * 0.75), key=lambda p: p.x)
    xs = [p.x for p in faixa]
    k = max(1, len(xs) // 50)
    x0, x1 = xs[k], xs[-k]
    frente = min(p.y for p in faixa)
    r = (x1 - x0) / 2 * 0.92 * ajuste
    c = Vector(((x0 + x1) / 2, frente + r * 1.08, z0 + alto * 0.68))
    antes = set(bpy.data.objects)
    if tipo == 'gorro':
        verm, bran = mat('Gorro', '#e2342f', rug=0.7), mat('GorroB', '#fffdf8', rug=0.9)
        toro('Barra', c, r * 0.98, r * 0.22, bran)
        esfera('Copa', c + Vector((0, 0, r * 0.05)), r * 1.0, (1, 1, 0.92), verm)
        cone('Ponta', c + Vector((r * 0.12, r * 0.15, r * 0.95)), r * 0.74, r * 0.12, r * 0.85, verm, rot=(R(-14), R(12), 0), bevel=0.01)
        esfera('Pompom', c + Vector((r * 0.24, r * 0.28, r * 1.42)), r * 0.27, material=bran)
    elif tipo == 'chapeu':
        palha, fita = mat('Palha', '#f0cf85', rug=0.85), mat('Fita', '#e0558c', rug=0.6)
        cilindro('Aba', c, r * 1.75, r * 0.1, palha, bevel=r * 0.04, rot=(R(-6), 0, 0))
        esfera('Copa', c, r * 1.06, (1, 1, 0.86), palha)
        toro('Fita', c + Vector((0, 0, r * 0.14)), r * 1.03, r * 0.09, fita)
    else:
        la, barra = mat('La', '#3f9fd8', rug=0.95), mat('LaB', '#fff1d6', rug=0.95)
        esfera('Copa', c, r * 1.05, (1, 1, 1.0), la)
        toro('Barra', c, r * 1.0, r * 0.18, barra)
        esfera('Pompom', c + Vector((0, 0, r * 1.18)), r * 0.28, material=barra)
    bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o not in antes]:
        m = o.matrix_world.copy()
        o.parent, o.parent_type, o.parent_bone = arm, 'BONE', cabeca.name
        bpy.context.view_layer.update()
        o.matrix_world = m


def main():
    a = sys.argv[sys.argv.index('--') + 1:]
    nome, glb, tipo, tamanho = a[0], os.path.abspath(a[1]), a[2], float(a[3])
    cor = a[4] if len(a) > 4 else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=glb)
    for o in [o for o in sc.objects if o.type == 'MESH' and o.name.startswith('Icosphere')]:
        bpy.data.objects.remove(o, do_unlink=True)
    malhas = [o for o in sc.objects if o.type == 'MESH']
    arm = next((o for o in sc.objects if o.type == 'ARMATURE'), None)
    raiz = bpy.data.objects.new('Raiz', None)
    sc.collection.objects.link(raiz)
    for o in sc.objects:
        if o.parent is None and o is not raiz:
            o.parent = raiz
    if cor:
        tingir(malhas, cor)
    acao = arm.animation_data.action if arm and arm.animation_data and arm.animation_data.action else None
    ini, fim = (int(acao.frame_range[0]), int(acao.frame_range[1])) if acao else (1, 1)
    sc.frame_set(ini)
    mn, mx = caixa(malhas)
    ref = (mx.z - mn.z) if tipo != 'carro' else max(mx.x - mn.x, mx.y - mn.y)
    s = tamanho / ref
    raiz.scale = (s, s, s)
    # carros e cães vêm centrados na origem: o chão deles é a sola, não o meio do corpo
    bpy.context.view_layer.update()
    chao = min(0.0, caixa(malhas)[0].z)
    raiz.location.z = -chao
    if os.environ.get('ACESSORIO'):
        bpy.context.view_layer.update()
        chapeu(os.environ['ACESSORIO'], arm, malhas)
    so_pontos = bool(os.environ.get('SO_PONTOS'))
    cam = preparar()
    os.makedirs(SAIDA, exist_ok=True)
    quadros = [ini + round(i * (fim - ini) / QUADROS) for i in range(QUADROS)] if tipo != 'carro' else [ini]
    el, gi = R(30), R(-35)
    dirc = Vector((math.sin(gi) * math.cos(el), -math.cos(gi) * math.cos(el), math.sin(el)))
    cam.rotation_euler = (-dirc).to_track_quat('-Z', 'Y').to_euler()
    quadril = osso(arm, 'hips', 'pelvis', 'root')
    maos = {'esq': osso(arm, 'lefthand', 'left_hand', 'hand_l'), 'dir': osso(arm, 'righthand', 'right_hand', 'hand_r')}
    coleira = osso(arm, 'neck', 'head')
    pontos = {}
    for sentido, giro in SENTIDOS.items():
        raiz.rotation_euler = (0, 0, R(giro))
        for i, f in enumerate(quadros):
            sc.frame_set(f)
            bpy.context.view_layer.update()
            if quadril and tipo != 'carro':
                q = arm.matrix_world @ quadril.head
                alvo = Vector((q.x, q.y, 0))
            else:
                mn, mx = caixa(malhas)
                alvo = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, 0))
            # o pé fica no mesmo lugar do quadro: o chão (z=0) sob o quadril cai a 85% da altura da imagem
            cam.location = alvo + dirc * 30
            bpy.context.view_layer.update()
            cam.data.shift_y = 0.35 if tipo != 'carro' else 0.12
            bpy.context.view_layer.update()
            sc.render.filepath = os.path.join(SAIDA, f'{nome}-{sentido}' + (f'-{i + 1:02d}' if tipo != 'carro' else '') + '.png')
            if not so_pontos:
                bpy.ops.render.render(write_still=True)
            pts = {}
            for k, b in list(maos.items()) + [('coleira', coleira)]:
                if b is None:
                    continue
                w = arm.matrix_world @ b.head
                v = world_to_camera_view(sc, cam, w)
                pts[k] = (round(v.x * RES, 1), round((1 - v.y) * RES, 1), round(w.z, 3))
            pc = world_to_camera_view(sc, cam, alvo)
            pts['pe'] = (round(pc.x * RES, 1), round((1 - pc.y) * RES, 1))
            pontos.setdefault(sentido, []).append(pts)
    json.dump({'res': RES, 'escala_orto': ESCALA_ORTO, 'pontos': pontos}, open(os.path.join(SAIDA, nome + '.json'), 'w'), indent=1)
    print('pronto', nome, 'quadros', ini, fim)


if __name__ == '__main__':
    main()
