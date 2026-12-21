"""Modelos 3D dos itens das cadeias de merge (Curativos, Remédios, Pet shop)."""
import math
import random

from lib import (aplicar, caixa, cilindro, cone, deformar_ruido, esfera, juntar, mat, toro, tubo_curva)

R = math.radians

# Paleta do projeto
BRANCO = '#fbf7f2'
CREME = '#f6e7cf'
VERMELHO = '#ef3f55'
AZUL = '#3b8fea'
VERDE = '#6cc93a'
AMBAR = '#e8902c'
ROXO = '#9b5de5'
DOURADO = '#ffc42e'
MARROM = '#8a5230'
PELE_BEGE = '#e9b98a'
METAL = '#c9ced8'
VIDRO = '#d9f1ff'


def vidro(nome='Vidro', cor=VIDRO):
    return mat(nome, cor, rug=0.05, brilho=0.6, transm=0.85)


# ======================= CURATIVOS =======================

def algodao():
    random.seed(3)
    m = mat('Algodao', '#f4f1f6', rug=0.85, brilho=0.0, sss=0.4)
    pecas = []
    for i, (x, y, z, r) in enumerate([(0, 0, 0.75, 0.75), (-0.62, 0.1, 0.55, 0.58), (0.62, -0.05, 0.55, 0.6),
                                       (0.1, 0.5, 0.5, 0.55), (0.0, -0.45, 0.45, 0.5), (0.3, 0.1, 1.15, 0.45)]):
        e = esfera(f'Tufo{i}', (x, y, z), r, material=m)
        deformar_ruido(e, 0.08, 0.35)
        pecas.append(e)
    return juntar('Algodao', pecas)


def gaze():
    m = mat('Gaze', '#fffdf8', rug=0.8, brilho=0.0, sss=0.2)
    dobra = mat('GazeSombra', '#efe6d8', rug=0.8, brilho=0.0)
    pecas = []
    for i in range(3):
        p = caixa(f'Compressa{i}', (0.05 * i, -0.04 * i, 0.12 + i * 0.22), (1.8, 1.8, 0.2), m, rot=(0, 0, R(8 * i - 8)), bevel=0.09)
        pecas.append(p)
    pecas.append(caixa('Dobra', (0.1, -0.1, 0.78), (1.4, 0.06, 0.02), dobra, rot=(0, 0, R(8)), bevel=0.01))
    pecas.append(caixa('Embalagem', (0.0, 0.0, -0.02), (2.0, 2.0, 0.08), mat('PapelAzul', '#9fd3f5', rug=0.5), bevel=0.04))
    return juntar('Gaze', pecas)


def esparadrapo():
    fita = mat('Fita', '#fbf4e6', rug=0.6, brilho=0.1)
    nucleo = mat('NucleoPlastico', VERMELHO, rug=0.3, brilho=0.5)
    pecas = [
        cilindro('Rolo', (0, 0, 0.45), 1.0, 0.9, fita, bevel=0.12),
        cilindro('Nucleo', (0, 0, 0.47), 0.55, 0.96, nucleo, bevel=0.05),
        cilindro('Furo', (0, 0, 0.5), 0.42, 1.0, mat('FuroEscuro', '#7a1a26', rug=0.6), bevel=0.02),
        caixa('Ponta', (1.15, -0.35, 0.08), (0.9, 0.9, 0.04), fita, rot=(0, 0, R(-20)), bevel=0.02),
    ]
    r = juntar('Esparadrapo', pecas)
    r.rotation_euler = (R(55), 0, R(-15))
    return r


def curativo_adesivo():
    pele = mat('CurativoPele', '#f2b77d', rug=0.45, brilho=0.3)
    almofada = mat('CurativoAlmofada', '#fff3e3', rug=0.7)
    furo = mat('Furinho', '#c98a4f', rug=0.6)
    pecas = [caixa('Fita', (0, 0, 0.12), (2.6, 0.95, 0.14), pele, bevel=0.42, segs=8),
             caixa('Almofada', (0, 0, 0.22), (0.9, 0.8, 0.1), almofada, bevel=0.08)]
    for i, x in enumerate([-0.95, -0.7, 0.7, 0.95]):
        for j, y in enumerate([-0.18, 0.18]):
            pecas.append(cilindro(f'Furo{i}{j}', (x, y, 0.2), 0.05, 0.02, furo, bevel=0))
    r = juntar('CurativoAdesivo', pecas)
    r.rotation_euler = (0, 0, R(-28))
    return r


def atadura():
    tecido = mat('Atadura', '#fffaf2', rug=0.75, brilho=0.05, sss=0.15)
    faixa = mat('FaixaVermelha', VERMELHO, rug=0.4, brilho=0.4)
    pecas = [
        cilindro('Rolo', (0, 0, 0.75), 0.85, 1.5, tecido, rot=(0, R(90), 0), bevel=0.15),
        cilindro('Faixa', (0.0, 0, 0.75), 0.87, 0.28, faixa, rot=(0, R(90), 0), bevel=0.04),
        cilindro('Miolo', (0.0, 0, 0.75), 0.25, 1.56, mat('Miolo', '#e8dccb', rug=0.8), rot=(0, R(90), 0), bevel=0.03),
    ]
    tira = tubo_curva('TiraSolta', [(0.2, -0.8, 0.2), (0.3, -1.4, 0.05), (0.6, -1.9, 0.04), (1.1, -2.1, 0.04)], 0.06, tecido)
    tira.data.bevel_depth = 0.0
    tira.data.extrude = 0.55
    tira.data.twist_mode = 'Z_UP'
    pecas.append(tira)
    return juntar('Atadura', pecas)


def tala():
    madeira = mat('TalaAzul', AZUL, rug=0.35, brilho=0.5)
    espuma = mat('Espuma', '#fff2e0', rug=0.85)
    tira = mat('Velcro', '#2e3d5c', rug=0.7)
    pecas = [caixa('Base', (0, 0, 0.18), (0.95, 3.0, 0.3), madeira, bevel=0.15),
             caixa('Acolchoado', (0, 0, 0.4), (0.8, 2.8, 0.18), espuma, bevel=0.08)]
    for i, y in enumerate([-0.8, 0.8]):
        pecas.append(caixa(f'Tira{i}', (0, y, 0.3), (1.05, 0.3, 0.42), tira, bevel=0.06))
    r = juntar('Tala', pecas)
    r.rotation_euler = (0, 0, R(-40))
    return r


def colar_elizabetano():
    plast = mat('ColarPlastico', '#7fd0f0', rug=0.15, brilho=0.6, alfa=1, transm=0.35)
    borda = mat('BordaColar', '#2b84c8', rug=0.3, brilho=0.5)
    pecas = [cone('Cone', (0, 0, 0.6), 1.6, 0.7, 1.1, plast, bevel=0.02, verts=64),
             toro('BordaMaior', (0, 0, 0.05), 1.58, 0.09, borda),
             toro('BordaMenor', (0, 0, 1.15), 0.7, 0.1, borda)]
    for o in pecas[:1]:
        m = o.modifiers.new('Espessura', 'SOLIDIFY')
        m.thickness = 0.06
    r = juntar('ColarElizabetano', pecas)
    r.rotation_euler = (R(-20), 0, 0)
    return r


def kit_sutura():
    caixa_m = mat('MaletaBranca', BRANCO, rug=0.3, brilho=0.6)
    vermelho = mat('CruzVermelha', VERMELHO, rug=0.3, brilho=0.5)
    alca = mat('Alca', '#3b3f4f', rug=0.4)
    pecas = [caixa('Maleta', (0, 0, 0.75), (2.6, 1.3, 1.5), caixa_m, bevel=0.25),
             caixa('Faixa', (0, 0, 0.75), (2.64, 1.34, 0.18), vermelho, bevel=0.05),
             caixa('CruzV', (0, -0.67, 0.85), (0.22, 0.05, 0.75), vermelho, bevel=0.04),
             caixa('CruzH', (0, -0.68, 0.85), (0.75, 0.05, 0.22), vermelho, bevel=0.04)]
    pecas.append(tubo_curva('Alca', [(-0.5, 0, 1.45), (-0.45, 0, 1.85), (0.45, 0, 1.85), (0.5, 0, 1.45)], 0.09, alca))
    for i, x in enumerate([-1.1, 1.1]):
        pecas.append(cilindro(f'Trava{i}', (x, -0.66, 1.2), 0.12, 0.08, mat('Dourado', DOURADO, metal=0.8, rug=0.25), rot=(R(90), 0, 0)))
    return juntar('KitSutura', pecas)


# ======================= REMÉDIOS =======================

def comprimido():
    m = mat('Comprimido', '#ffffff', rug=0.35, brilho=0.4)
    p1 = cilindro('Comprimido1', (0.25, 0.1, 0.3), 0.9, 0.55, m, bevel=0.25)
    risco = caixa('Risco', (0.25, 0.1, 0.58), (1.6, 0.06, 0.05), mat('Risco', '#d9dde6', rug=0.5), bevel=0.02)
    cap = mat('CapsulaVermelha', VERMELHO, rug=0.25, brilho=0.7)
    cap2 = mat('CapsulaBranca', '#fefefe', rug=0.25, brilho=0.7)
    a = cilindro('MeiaCapsulaA', (-0.85, -0.6, 0.38), 0.36, 0.7, cap, rot=(0, R(90), R(30)), bevel=0.3)
    b = cilindro('MeiaCapsulaB', (-0.25, -0.25, 0.38), 0.36, 0.7, cap2, rot=(0, R(90), R(30)), bevel=0.3)
    return juntar('Comprimido', [p1, risco, a, b])


def cartela():
    alu = mat('Aluminio', METAL, metal=0.9, rug=0.25)
    bolha = mat('Bolha', '#ffffff', rug=0.0, brilho=0.3, transm=0.95)
    pilula = mat('PilulaAzul', AZUL, rug=0.3, brilho=0.5)
    pecas = [caixa('Placa', (0, 0, 0.05), (2.2, 1.6, 0.1), alu, bevel=0.08)]
    for i in range(4):
        for j in range(2):
            x, y = -0.75 + i * 0.5, -0.35 + j * 0.7
            pecas.append(esfera(f'Bolha{i}{j}', (x, y, 0.12), 0.22, (1, 1, 0.65), bolha))
            if not (i == 3 and j == 0):
                pecas.append(esfera(f'Pilula{i}{j}', (x, y, 0.13), 0.19, (1, 1, 0.6), pilula))
    r = juntar('Cartela', pecas)
    r.rotation_euler = (R(-15), 0, R(-20))
    return r


def gotas():
    frasco = mat('FrascoGotas', '#8a4a1c', rug=0.1, brilho=0.7, transm=0.4)
    tampa = mat('TampaBranca', BRANCO, rug=0.35, brilho=0.4)
    bulbo = mat('Bulbo', VERDE, rug=0.4, brilho=0.4, sss=0.2)
    rotulo = mat('RotuloGotas', '#fff6e8', rug=0.6)
    pecas = [cilindro('Frasco', (0, 0, 0.8), 0.7, 1.6, frasco, bevel=0.25),
             cilindro('Rotulo', (0, 0, 0.75), 0.715, 0.8, rotulo, bevel=0.02),
             cilindro('Gargalo', (0, 0, 1.7), 0.35, 0.3, frasco, bevel=0.05),
             cilindro('Tampa', (0, 0, 1.95), 0.42, 0.35, tampa, bevel=0.1),
             esfera('Bulbo', (0, 0, 2.45), 0.38, (1, 1, 1.3), bulbo)]
    pecas.append(caixa('Gota', (0, -0.72, 0.75), (0.25, 0.02, 0.35), mat('GotaAzul', AZUL, rug=0.3), bevel=0.1))
    return juntar('Gotas', pecas)


def xarope():
    vidro_ambar = mat('VidroAmbar', '#c8641a', rug=0.05, brilho=0.8, transm=0.55)
    tampa = mat('TampaAzul', AZUL, rug=0.3, brilho=0.6)
    rotulo = mat('RotuloXarope', '#fff6e8', rug=0.6)
    cruz = mat('CruzRotulo', VERMELHO, rug=0.4)
    pecas = [cilindro('Corpo', (0, 0, 0.95), 0.9, 1.9, vidro_ambar, bevel=0.3),
             cone('Ombro', (0, 0, 2.05), 0.88, 0.38, 0.4, vidro_ambar, bevel=0.05),
             cilindro('Gargalo', (0, 0, 2.35), 0.36, 0.35, vidro_ambar, bevel=0.05),
             cilindro('Tampa', (0, 0, 2.65), 0.48, 0.45, tampa, bevel=0.12),
             cilindro('Rotulo', (0, 0, 0.95), 0.915, 1.0, rotulo, bevel=0.02),
             caixa('CruzV', (0, -0.92, 0.95), (0.16, 0.04, 0.55), cruz, bevel=0.03),
             caixa('CruzH', (0, -0.93, 0.95), (0.55, 0.04, 0.16), cruz, bevel=0.03)]
    return juntar('Xarope', pecas)


def pomada():
    tubo = mat('TuboPomada', '#ffffff', rug=0.3, brilho=0.5)
    faixa = mat('FaixaPomada', VERDE, rug=0.35, brilho=0.5)
    tampa = mat('TampaPomada', '#2f8a3b', rug=0.3, brilho=0.6)
    corpo = cilindro('Tubo', (0, 0, 0), 0.6, 2.4, tubo, rot=(0, R(90), 0), bevel=0.2)
    corpo.scale = (1, 1, 1)
    corpo.modifiers.new('Achatar', 'SIMPLE_DEFORM').deform_method = 'TAPER'
    corpo.modifiers['Achatar'].factor = -0.5
    corpo.modifiers['Achatar'].deform_axis = 'X'
    pecas = [corpo,
             cilindro('Faixa', (0.1, 0, 0), 0.61, 0.8, faixa, rot=(0, R(90), 0), bevel=0.03),
             cilindro('Bico', (1.35, 0, 0), 0.25, 0.3, tampa, rot=(0, R(90), 0), bevel=0.05),
             cilindro('Tampa', (1.65, 0, 0), 0.35, 0.45, tampa, rot=(0, R(90), 0), bevel=0.1),
             caixa('Selo', (-1.3, 0, 0), (0.2, 1.3, 0.25), tubo, bevel=0.05)]
    r = juntar('Pomada', pecas)
    r.location = (0, 0, 0.62)
    r.rotation_euler = (0, 0, R(-25))
    return r


def seringa():
    corpo = mat('CorpoSeringa', '#eaf6ff', rug=0.05, brilho=0.7, transm=0.75)
    liquido = mat('LiquidoVerde', '#5fd35f', rug=0.2, brilho=0.4, transm=0.3)
    emb = mat('Embolo', AZUL, rug=0.3, brilho=0.5)
    agulha = mat('Agulha', METAL, metal=1, rug=0.2)
    pecas = [cilindro('Corpo', (0, 0, 0), 0.42, 2.2, corpo, rot=(0, R(90), 0), bevel=0.08),
             cilindro('Liquido', (0.35, 0, 0), 0.36, 1.3, liquido, rot=(0, R(90), 0), bevel=0.04),
             cilindro('Aba', (-1.1, 0, 0), 0.7, 0.12, emb, rot=(0, R(90), 0), bevel=0.04, escala=(1, 0.45, 1)),
             cilindro('Haste', (-1.6, 0, 0), 0.12, 1.0, emb, rot=(0, R(90), 0), bevel=0.02),
             cilindro('Botao', (-2.1, 0, 0), 0.4, 0.12, emb, rot=(0, R(90), 0), bevel=0.04),
             cone('Ponta', (1.25, 0, 0), 0.3, 0.1, 0.3, corpo, rot=(0, R(90), 0), bevel=0.02),
             cilindro('Agulha', (1.8, 0, 0), 0.035, 0.9, agulha, rot=(0, R(90), 0), bevel=0)]
    r = juntar('Seringa', pecas)
    r.location = (0, 0, 0.7)
    r.rotation_euler = (0, R(-30), R(-25))
    return r


def vacina():
    vid = vidro('VidroVacina', '#e8f7ff')
    liquido = mat('LiquidoRoxo', ROXO, rug=0.15, brilho=0.4, transm=0.25)
    tampa = mat('TampaRoxa', ROXO, rug=0.3, brilho=0.6)
    alu = mat('Lacre', METAL, metal=1, rug=0.25)
    rotulo = mat('RotuloVacina', '#ffffff', rug=0.6)
    pecas = [cilindro('Frasco', (0, 0, 0.85), 0.62, 1.7, vid, bevel=0.2),
             cilindro('Liquido', (0, 0, 0.6), 0.55, 1.1, liquido, bevel=0.15),
             cilindro('Rotulo', (0, 0, 0.9), 0.63, 0.6, rotulo, bevel=0.02),
             cilindro('Gargalo', (0, 0, 1.8), 0.35, 0.25, vid, bevel=0.04),
             cilindro('Lacre', (0, 0, 2.0), 0.45, 0.25, alu, bevel=0.06),
             cilindro('Tampa', (0, 0, 2.2), 0.42, 0.2, tampa, bevel=0.08)]
    return juntar('Vacina', pecas)


def soro():
    bolsa_m = mat('Bolsa', '#e9f8ff', rug=0.08, brilho=0.6, transm=0.7)
    liq = mat('Soro', '#bfe8ff', rug=0.1, transm=0.4)
    tubo_m = mat('Equipo', '#ffffff', rug=0.2, brilho=0.4, transm=0.3)
    gancho = mat('Gancho', AZUL, rug=0.3, brilho=0.5)
    bolsa = esfera('Bolsa', (0, 0, 1.5), 1.0, (0.85, 0.32, 1.2), bolsa_m)
    l = esfera('Liquido', (0, 0, 1.25), 0.95, (0.8, 0.28, 0.85), liq)
    rot = caixa('Rotulo', (0, -0.3, 1.5), (0.9, 0.05, 0.6), mat('RotuloSoro', '#ffffff', rug=0.6), bevel=0.05)
    pecas = [bolsa, l, rot,
             caixa('Topo', (0, 0, 2.75), (0.8, 0.18, 0.2), gancho, bevel=0.06),
             cilindro('Saida', (0, 0, 0.25), 0.12, 0.35, tubo_m, bevel=0.02)]
    pecas.append(tubo_curva('Equipo', [(0, 0, 0.1), (0, -0.2, -0.2), (0.6, -0.5, -0.1), (1.1, -0.3, 0.0)], 0.06, tubo_m))
    r = juntar('Soro', pecas)
    r.location = (0, 0, 0.3)
    return r


# ======================= PET SHOP =======================

def petisco():
    m = mat('Biscoito', '#d99a55', rug=0.55, brilho=0.15)
    pecas = [caixa('Haste', (0, 0, 0.35), (2.0, 0.6, 0.45), m, bevel=0.2)]
    for i, (x, y) in enumerate([(-1.05, -0.3), (-1.05, 0.3), (1.05, -0.3), (1.05, 0.3)]):
        pecas.append(esfera(f'Ponta{i}', (x, y, 0.35), 0.42, (1, 1, 0.65), m))
    for i in range(10):
        pecas.append(esfera(f'Pinta{i}', (-0.8 + i * 0.18, (-1) ** i * 0.1, 0.58), 0.04, material=mat('Pinta', '#a8662e', rug=0.7)))
    r = juntar('Petisco', pecas)
    r.rotation_euler = (0, 0, R(-25))
    return r


def saquinho_racao():
    papel = mat('SacoRacao', '#ff9f43', rug=0.45, brilho=0.35)
    rot = mat('RotuloRacao', '#fff6e8', rug=0.6)
    pata = mat('PataRotulo', MARROM, rug=0.5)
    corpo = caixa('Saco', (0, 0, 1.0), (1.6, 0.8, 2.0), papel, bevel=0.3, segs=6)
    corpo.modifiers.new('Barriga', 'SIMPLE_DEFORM').deform_method = 'BEND'
    pecas = [corpo,
             caixa('Dobra', (0, 0, 2.1), (1.5, 0.35, 0.3), mat('DobraSaco', '#e5822a', rug=0.5), bevel=0.08),
             caixa('Rotulo', (0, -0.42, 0.95), (1.1, 0.04, 0.9), rot, bevel=0.06),
             esfera('Pata', (0, -0.45, 0.85), 0.18, (1, 0.3, 0.9), pata)]
    for i, (dx, dz) in enumerate([(-0.18, 0.18), (0, 0.25), (0.18, 0.18)]):
        pecas.append(esfera(f'Dedo{i}', (dx, -0.45, 0.85 + dz), 0.07, (1, 0.3, 1), pata))
    pecas.append(esfera('Racao1', (0.9, -0.5, 0.12), 0.14, (1, 1, 0.7), mat('Racao', '#9c5a2b', rug=0.7)))
    pecas.append(esfera('Racao2', (1.1, -0.25, 0.12), 0.13, (1, 1, 0.7), mat('Racao', '#9c5a2b', rug=0.7)))
    return juntar('SaquinhoRacao', pecas)


def pote_racao():
    pote = mat('PoteVermelho', VERMELHO, rug=0.3, brilho=0.6)
    interno = mat('PoteInterno', '#ffd0d6', rug=0.3, brilho=0.4)
    racao = mat('Racao', '#9c5a2b', rug=0.7)
    pecas = [cone('Pote', (0, 0, 0.4), 1.5, 1.15, 0.8, pote, bevel=0.15, verts=64),
             cilindro('Interno', (0, 0, 0.62), 1.25, 0.4, interno, bevel=0.05)]
    random.seed(5)
    for i in range(38):
        a = random.uniform(0, 6.28)
        rr = random.uniform(0, 1.05)
        pecas.append(esfera(f'Grao{i}', (math.cos(a) * rr, math.sin(a) * rr, 0.82 + random.uniform(0, 0.12) + (1.05 - rr) * 0.15), 0.16, (1, 1, 0.75), racao))
    pecas.append(esfera('Osso1', (0, -1.18, 0.4), 0.12, (2.2, 0.2, 0.8), mat('OssoPote', '#fff2e0', rug=0.5)))
    return juntar('PoteRacao', pecas)


def bolinha():
    feltro = mat('Feltro', '#c6ef3b', rug=0.9, brilho=0.0, sss=0.1)
    costura = mat('Costura', '#ffffff', rug=0.6)
    b = esfera('Bola', (0, 0, 1), 1.0, material=feltro)
    pts = []
    for i in range(41):
        t = i / 40 * 2 * math.pi
        pts.append((math.cos(t) * 1.005, math.sin(t) * 1.005, 1 + 0.45 * math.sin(2 * t)))
    c = tubo_curva('Costura', pts, 0.06, costura)
    return juntar('Bolinha', [b, c])


def coleira():
    couro = mat('Couro', ROXO, rug=0.4, brilho=0.5)
    ouro = mat('Ouro', DOURADO, metal=0.9, rug=0.2)
    pecas = [toro('Coleira', (0, 0, 0.3), 1.2, 0.22, couro, escala=(1, 1, 0.75)),
             caixa('Fivela', (-1.2, 0, 0.3), (0.2, 0.55, 0.45), ouro, bevel=0.06),
             toro('Argola', (0, -1.3, 0.1), 0.18, 0.05, ouro, rot=(R(90), 0, 0))]
    medalha = cilindro('Medalha', (0, -1.55, 0.25), 0.32, 0.08, ouro, rot=(R(70), 0, 0), bevel=0.03)
    pecas.append(medalha)
    for i in range(5):
        a = math.radians(90 + 40 * (i - 2))
        pecas.append(esfera(f'Rebite{i}', (math.cos(a) * 1.2, math.sin(a) * 1.2, 0.48), 0.06, material=ouro))
    return juntar('Coleira', pecas)


def caminha():
    tecido = mat('TecidoCama', '#5bb8e8', rug=0.8, sss=0.1)
    almofada = mat('Almofada', '#fff1e1', rug=0.85, sss=0.15)
    pecas = [toro('Borda', (0, 0, 0.5), 1.45, 0.5, tecido, escala=(1, 1, 0.9)),
             cilindro('Fundo', (0, 0, 0.18), 1.5, 0.36, tecido, bevel=0.15),
             cilindro('Almofada', (0, 0, 0.6), 1.1, 0.45, almofada, bevel=0.2)]
    deformar_ruido(pecas[0], 0.04, 0.4)
    pecas.append(esfera('Osso', (0.3, -0.2, 0.88), 0.14, (2.5, 0.9, 0.7), mat('OssoBrinquedo', '#ffb3c1', rug=0.4)))
    return juntar('Caminha', pecas)


def arranhador():
    corda = mat('Sisal', '#d9b37a', rug=0.95)
    pelucia = mat('Pelucia', '#b98be8', rug=0.9, sss=0.1)
    pecas = [caixa('Base', (0, 0, 0.15), (2.2, 2.2, 0.3), pelucia, bevel=0.12),
             cilindro('Poste', (0, 0, 1.3), 0.35, 2.0, corda, bevel=0.02),
             caixa('Plataforma', (0, 0, 2.4), (1.8, 1.8, 0.3), pelucia, bevel=0.12),
             cilindro('Poste2', (0.4, 0.3, 3.0), 0.25, 1.0, corda, bevel=0.02),
             cilindro('Topo', (0.4, 0.3, 3.55), 0.7, 0.2, pelucia, bevel=0.08)]
    for i in range(14):
        pecas.append(toro(f'Volta{i}', (0, 0, 0.4 + i * 0.13), 0.36, 0.04, corda))
    pecas.append(tubo_curva('Fio', [(-0.7, -0.7, 2.25), (-0.72, -0.72, 1.9), (-0.7, -0.75, 1.6)], 0.02, mat('Fio', '#ffffff', rug=0.6)))
    pecas.append(esfera('Pompom', (-0.7, -0.75, 1.45), 0.18, material=mat('Pompom', '#ff5e8a', rug=0.9, sss=0.2)))
    return juntar('Arranhador', pecas)


def casinha():
    import bpy
    parede = mat('ParedeCasinha', '#ffd27a', rug=0.5, brilho=0.2)
    telhado = mat('Telhado', VERMELHO, rug=0.4, brilho=0.4)
    porta = mat('Porta', '#5a2f17', rug=0.7)
    placa = mat('Placa', '#ffffff', rug=0.5)
    pecas = [caixa('Paredes', (0, 0, 0.9), (2.2, 2.0, 1.8), parede, bevel=0.1)]
    for lado in (-1, 1):
        pecas.append(caixa(f'Telhado{lado}', (lado * 0.62, 0, 2.2), (1.62, 2.45, 0.2), telhado, rot=(0, R(lado * 35), 0), bevel=0.08))
    # Oitões (triângulos da frente e de trás)
    for nome, y in (('OitaoFrente', -0.98), ('OitaoFundo', 0.98)):
        me = bpy.data.meshes.new(nome)
        me.from_pydata([(-1.1, y, 1.78), (1.1, y, 1.78), (0, y, 2.55)], [], [(0, 1, 2)])
        o = bpy.data.objects.new(nome, me)
        bpy.context.collection.objects.link(o)
        o.data.materials.append(parede)
        o.modifiers.new('Espessura', 'SOLIDIFY').thickness = 0.1
        pecas.append(o)
    pecas.append(cilindro('Porta', (0, -1.0, 0.75), 0.55, 0.06, porta, rot=(R(90), 0, 0), bevel=0.02))
    pecas.append(caixa('PortaBaixo', (0, -1.0, 0.4), (1.1, 0.06, 0.75), porta, bevel=0.02))
    pecas.append(caixa('Placa', (0, -1.06, 1.95), (0.8, 0.06, 0.28), placa, bevel=0.06))
    pecas.append(cilindro('Pote', (0.95, -1.4, 0.15), 0.3, 0.3, mat('PoteAzul', AZUL, rug=0.3, brilho=0.5), bevel=0.08))
    r = juntar('Casinha', pecas)
    r.rotation_euler = (0, 0, R(15))
    return r


ITENS = {
    'curativos': [algodao, gaze, esparadrapo, curativo_adesivo, atadura, tala, colar_elizabetano, kit_sutura],
    'remedios': [comprimido, cartela, gotas, xarope, pomada, seringa, vacina, soro],
    'petshop': [petisco, saquinho_racao, pote_racao, bolinha, coleira, caminha, arranhador, casinha],
}
