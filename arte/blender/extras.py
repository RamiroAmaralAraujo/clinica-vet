"""Geradores, pets, veterinária, peças do tabuleiro e cenário isométrico da clínica."""
import math
import random

import bpy

from lib import caixa, cilindro, cone, deformar_ruido, esfera, juntar, mat, toro, tubo_curva, hexcor
from itens import AMBAR, AZUL, BRANCO, DOURADO, METAL, ROXO, VERDE, VERMELHO, vidro

R = math.radians


# ======================= GERADORES =======================

def armario_curativos():
    corpo = mat('ArmarioBranco', BRANCO, rug=0.3, brilho=0.6)
    vermelho = mat('ArmarioVermelho', VERMELHO, rug=0.3, brilho=0.6)
    vid = vidro('VidroArmario', '#cdefff')
    pecas = [caixa('Corpo', (0, 0, 1.3), (2.4, 1.2, 2.6), corpo, bevel=0.18),
             caixa('Topo', (0, 0, 2.7), (2.6, 1.35, 0.3), vermelho, bevel=0.1),
             caixa('Base', (0, 0, 0.1), (2.5, 1.3, 0.2), vermelho, bevel=0.06)]
    for lado in (-1, 1):
        pecas.append(caixa(f'Porta{lado}', (lado * 0.58, -0.62, 1.35), (1.05, 0.08, 2.2), vid, bevel=0.06))
        pecas.append(cilindro(f'Puxador{lado}', (lado * 0.15, -0.72, 1.35), 0.07, 0.4, mat('Metal', METAL, metal=1, rug=0.2), bevel=0.02))
    # conteúdo atrás do vidro
    pecas.append(cilindro('RoloDentro', (-0.55, -0.1, 1.9), 0.3, 0.5, mat('Rolo', '#fffaf2', rug=0.7), rot=(0, R(90), 0)))
    pecas.append(caixa('CaixaDentro', (0.55, -0.1, 1.9), (0.7, 0.5, 0.5), mat('CaixaAzul', '#9fd3f5', rug=0.5), bevel=0.06))
    pecas.append(caixa('Prateleira', (0, -0.1, 1.55), (2.2, 0.9, 0.06), corpo, bevel=0.02))
    pecas.append(esfera('AlgodaoDentro', (-0.5, -0.1, 1.15), 0.35, material=mat('Algodao', '#f4f1f6', rug=0.85)))
    pecas.append(caixa('CruzV', (0, -0.69, 2.7), (0.18, 0.04, 0.22), corpo, bevel=0.02))
    pecas.append(caixa('CruzH', (0, -0.7, 2.7), (0.5, 0.04, 0.08), corpo, bevel=0.02))
    # algodão saindo por cima
    pecas.append(esfera('Saindo1', (-0.4, 0, 3.0), 0.35, material=mat('Algodao', '#f4f1f6', rug=0.85)))
    pecas.append(cilindro('GazeSaindo', (0.5, 0, 3.0), 0.3, 0.45, mat('Gaze', '#fffdf8', rug=0.8), rot=(0, R(90), 0)))
    return juntar('ArmarioCurativos', pecas)


def farmacia():
    madeira = mat('Madeira', '#d48a4c', rug=0.5, brilho=0.3)
    fundo = mat('FundoEstante', '#fff1dd', rug=0.6)
    pecas = [caixa('Costas', (0, 0.4, 1.4), (2.6, 0.15, 2.8), fundo, bevel=0.04)]
    for lado in (-1, 1):
        pecas.append(caixa(f'Lateral{lado}', (lado * 1.25, 0, 1.4), (0.15, 0.95, 2.8), madeira, bevel=0.05))
    for i, z in enumerate((0.08, 1.0, 1.9, 2.8)):
        pecas.append(caixa(f'Prateleira{i}', (0, 0, z), (2.6, 1.0, 0.15), madeira, bevel=0.05))
    cores = [AZUL, AMBAR, VERDE, ROXO, VERMELHO, '#ffffff']
    random.seed(7)
    for f, z in enumerate((0.15, 1.08)):
        x = -0.9
        while x < 0.95:
            c = random.choice(cores)
            h = random.uniform(0.45, 0.75)
            r = random.uniform(0.14, 0.22)
            pecas.append(cilindro(f'Frasco{f}{x:.1f}', (x, -0.05, z + h / 2), r, h, mat(f'F{c}', c, rug=0.2, brilho=0.6, transm=0.3), bevel=0.06))
            pecas.append(cilindro(f'Tampa{f}{x:.1f}', (x, -0.05, z + h + 0.06), r * 0.8, 0.12, mat('TampaBranca', BRANCO, rug=0.4), bevel=0.04))
            x += r * 2 + 0.12
    pecas.append(caixa('CaixaRemedio', (-0.5, -0.05, 2.2), (0.8, 0.5, 0.5), mat('CaixaRemedio', '#ffffff', rug=0.4), bevel=0.06))
    pecas.append(caixa('CruzCaixa', (-0.5, -0.31, 2.2), (0.25, 0.02, 0.08), mat('Cruz', VERMELHO), bevel=0.01))
    pecas.append(caixa('CruzCaixa2', (-0.5, -0.32, 2.2), (0.08, 0.02, 0.25), mat('Cruz', VERMELHO), bevel=0.01))
    pecas.append(esfera('Pilula', (0.5, -0.1, 2.1), 0.22, (1.6, 1, 1), mat('PilulaVermelha', VERMELHO, rug=0.25, brilho=0.7)))
    # placa com cruz no topo
    pecas.append(caixa('Placa', (0, 0.1, 3.3), (1.4, 0.15, 0.7), mat('PlacaVerde', '#2fb67a', rug=0.3, brilho=0.6), bevel=0.15))
    pecas.append(caixa('PlacaCruzV', (0, 0.0, 3.3), (0.15, 0.06, 0.45), mat('Branco', BRANCO), bevel=0.03))
    pecas.append(caixa('PlacaCruzH', (0, -0.01, 3.3), (0.45, 0.06, 0.15), mat('Branco', BRANCO), bevel=0.03))
    return juntar('Farmacia', pecas)


def prateleira_petshop():
    madeira = mat('MadeiraClara', '#f0b878', rug=0.5, brilho=0.2)
    pecas = []
    for lado in (-1, 1):
        pecas.append(caixa(f'Lateral{lado}', (lado * 1.25, 0, 1.2), (0.15, 1.0, 2.4), madeira, bevel=0.05))
    for i, z in enumerate((0.08, 1.2, 2.35)):
        pecas.append(caixa(f'Prateleira{i}', (0, 0, z), (2.6, 1.05, 0.15), madeira, bevel=0.05))
    saco = mat('SacoRacao', '#ff9f43', rug=0.45, brilho=0.35)
    saco2 = mat('SacoRacao2', '#4fc3f7', rug=0.45, brilho=0.35)
    pecas.append(caixa('Saco1', (-0.6, 0, 0.65), (0.8, 0.5, 1.0), saco, bevel=0.15))
    pecas.append(caixa('Saco2', (0.35, 0, 0.6), (0.75, 0.5, 0.9), saco2, bevel=0.15))
    pecas.append(esfera('Bola', (0.95, -0.1, 0.45), 0.3, material=mat('Feltro', '#c6ef3b', rug=0.9)))
    pecas.append(toro('Coleira', (-0.5, -0.1, 1.4), 0.35, 0.08, mat('Couro', ROXO, rug=0.4, brilho=0.5), rot=(R(70), 0, 0)))
    pecas.append(esfera('Osso', (0.45, -0.1, 1.42), 0.13, (3, 1, 1), mat('Biscoito', '#d99a55', rug=0.55)))
    # toldo listrado
    for i in range(6):
        c = VERMELHO if i % 2 == 0 else BRANCO
        pecas.append(caixa(f'Toldo{i}', (-1.15 + i * 0.46, -0.35, 2.75), (0.46, 1.1, 0.12), mat(f'Toldo{c}', c, rug=0.4, brilho=0.4), rot=(R(-20), 0, 0), bevel=0.03))
    pecas.append(cilindro('PataPlaca', (0, -0.55, 3.15), 0.35, 0.08, mat('Dourado', DOURADO, metal=0.6, rug=0.25), rot=(R(80), 0, 0), bevel=0.03))
    return juntar('PrateleiraPetshop', pecas)


# Pets e a Fabrine ficam em pets.py e fabrine.py (estilo de animação, com pelo e cabelo).


# ======================= TABULEIRO =======================

def caixa_papelao():
    """Casa bloqueada do tabuleiro (fica de fora até o nível indicado)."""
    papelao = mat('Papelao', '#e2b67c', rug=0.7, brilho=0.05)
    fita = mat('Fita', '#f3d9ae', rug=0.35, brilho=0.4)
    p = [caixa('Caixa', (0, 0, 0.45), (2.0, 2.0, 0.9), papelao, bevel=0.1),
         caixa('Fita', (0, 0, 0.91), (0.45, 2.02, 0.02), fita, bevel=0.01),
         caixa('FitaFrente', (0, -1.0, 0.6), (0.45, 0.02, 0.65), fita, bevel=0.01),
         caixa('Vinco', (0, 0, 0.905), (2.0, 0.04, 0.01), mat('Vinco', '#c99a62', rug=0.8), bevel=0)]
    return juntar('CaixaPapelao', p)


def embalagem_plastico():
    """Casa com item embalado: precisa juntar algo ao lado para liberar."""
    plast = mat('Plastico', '#cfeeff', rug=0.05, brilho=0.6, transm=0.8)
    p = [caixa('Plastico', (0, 0, 0.35), (1.9, 1.9, 0.7), plast, bevel=0.3, segs=6),
         caixa('Fechamento', (0, 0, 0.72), (1.5, 0.15, 0.08), mat('Lacre', '#9fd8f5', rug=0.2, brilho=0.5), bevel=0.03)]
    random.seed(9)
    for i in range(10):
        p.append(esfera(f'Bolha{i}', (random.uniform(-0.7, 0.7), random.uniform(-0.7, 0.7), 0.72), 0.08, (1, 1, 0.5), mat('BrilhoPlastico', '#ffffff', rug=0.0, brilho=1, transm=0.5)))
    return juntar('EmbalagemPlastico', p)


def presente():
    """Presente do tabuleiro: caixa lavanda com laço roxo (solta itens ao tocar)."""
    caixa_m = mat('PresenteCaixa', '#7fd8ea', rug=0.35, brilho=0.4)
    tampa_m = mat('PresenteTampa', '#9be3f0', rug=0.3, brilho=0.45)
    fita = mat('PresenteFita', '#8859B1', rug=0.25, brilho=0.6)
    p = [caixa('Caixa', (0, 0, 0.6), (1.6, 1.6, 1.2), caixa_m, bevel=0.1),
         caixa('Tampa', (0, 0, 1.28), (1.8, 1.8, 0.32), tampa_m, bevel=0.1),
         caixa('FitaV', (0, 0, 0.73), (0.34, 1.84, 1.5), fita, bevel=0.04),
         caixa('FitaH', (0, 0, 0.73), (1.84, 0.34, 1.5), fita, bevel=0.04)]
    for lado in (-1, 1):
        p.append(toro(f'Laco{lado}', (lado * 0.38, 0, 1.68), 0.38, 0.13, fita, rot=(R(90), R(lado * 30), 0), escala=(1, 1, 0.75)))
    p.append(esfera('No', (0, 0, 1.55), 0.2, (1, 1, 0.8), fita))
    return juntar('Presente', p)


def bau():
    """Baú de suprimentos: madeira com faixas roxas e fecho dourado (abre depois de um tempo)."""
    madeira = mat('BauMadeira', '#b8733a', rug=0.55, brilho=0.25)
    tampa_m = mat('BauTampa', '#c98a4b', rug=0.5, brilho=0.3)
    faixa = mat('BauFaixa', '#6E4592', rug=0.3, brilho=0.5)
    ouro = mat('BauOuro', DOURADO, metal=0.7, rug=0.25)
    p = [caixa('Corpo', (0, 0, 0.5), (2.0, 1.4, 1.0), madeira, bevel=0.1),
         caixa('Tampa', (0, 0, 1.22), (2.06, 1.46, 0.62), tampa_m, bevel=0.26, segs=6),
         caixa('Junta', (0, 0, 0.98), (2.08, 1.48, 0.08), mat('BauJunta', '#7a4a22', rug=0.6), bevel=0.03)]
    for x in (-0.72, 0.72):
        p.append(caixa(f'Faixa{x}', (x, 0, 0.5), (0.24, 1.46, 1.04), faixa, bevel=0.04))
        p.append(caixa(f'FaixaTampa{x}', (x, 0, 1.22), (0.24, 1.52, 0.66), faixa, bevel=0.2, segs=6))
    p.append(caixa('Fecho', (0, -0.74, 0.98), (0.46, 0.14, 0.56), ouro, bevel=0.06))
    p.append(esfera('Pata', (0, -0.83, 0.98), 0.11, (1, 0.4, 1), mat('BauPata', '#ffffff', rug=0.3)))
    return juntar('Bau', p)


# ======================= CENÁRIO =======================

def _tijolos(nome, cor1, cor2, escala=1.4):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.inputs['Color1'].default_value = hexcor(cor1)
    br.inputs['Color2'].default_value = hexcor(cor2)
    br.inputs['Mortar'].default_value = hexcor('#f2e2cf')
    br.inputs['Scale'].default_value = escala
    br.inputs['Mortar Size'].default_value = 0.025
    # Coordenada (x + y, z): os tijolos ficam deitados na frente e nas laterais.
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    soma = nt.nodes.new('ShaderNodeMath')
    junta = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    nt.links.new(sep.outputs['X'], soma.inputs[0])
    nt.links.new(sep.outputs['Y'], soma.inputs[1])
    nt.links.new(soma.outputs[0], junta.inputs['X'])
    nt.links.new(sep.outputs['Z'], junta.inputs['Y'])
    nt.links.new(junta.outputs[0], br.inputs['Vector'])
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.8
    return m


def _texto(txt, loc, tam, material, rot=(R(90), 0, 0)):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    t = bpy.context.object
    t.data.body = txt
    t.data.size = tam
    t.data.align_x = 'CENTER'
    t.data.align_y = 'CENTER'
    t.data.extrude = 0.03
    t.data.bevel_depth = 0.01
    t.data.materials.append(material)
    return t


# Tarefas de reforma da clínica, na ordem em que o jogador faz (iguais a src/data/reforma.ts).
REFORMA = ['lixo', 'janelas', 'porta', 'pintura', 'letreiro', 'toldo', 'jardim']


def clinica(feitas=(), venda=False):
    """Fachada isométrica da clínica. `feitas` = tarefas de reforma já concluídas (vazio = abandonada).
    `venda` = com a placa de vende-se na calçada (capítulo 2 da história)."""
    f = set(feitas)
    random.seed(4)
    p = []
    if venda:
        madeira = mat('PlacaMadeira', '#a0703f', rug=0.8)
        for dx in (-1.2, 1.2):
            p.append(caixa(f'PlacaPoste{dx}', (2.2 + dx, -2.5, 1.2), (0.18, 0.18, 2.4), madeira, bevel=0.03))
        p.append(caixa('PlacaVenda', (2.2, -2.62, 2.3), (3.6, 0.12, 1.7), mat('PlacaVermelha', '#e2463f', rug=0.4, brilho=0.4), bevel=0.1))
        p.append(caixa('PlacaMiolo', (2.2, -2.69, 2.3), (3.3, 0.04, 1.4), mat('PlacaBranca', '#fff8e8', rug=0.5), bevel=0.06))
        p.append(_texto('VENDE-SE', (2.2, -2.73, 2.3), 0.66, mat('PlacaTexto', '#c22f2a', rug=0.4)))
    calcada = mat('Calcada', '#d9d3cf', rug=0.8)
    rua = mat('Rua', '#6e7480', rug=0.97)
    grama = mat('Grama', '#7ccf5a', rug=0.8)
    p.append(caixa('Rua', (0, -5.2, -0.1), (16, 4, 0.2), rua, bevel=0))
    for i in range(6):
        p.append(caixa(f'Faixa{i}', (-6 + i * 2.6, -5.2, 0.01), (1.2, 0.2, 0.02), mat('FaixaRua', '#ffffff'), bevel=0))
    p.append(caixa('Calcada', (0, -2.4, 0.05), (16, 1.6, 0.3), calcada, bevel=0.04))
    p.append(caixa('Terreno', (0, 3.0, 0.0), (16, 9.2, 0.2), grama, bevel=0))
    pintada = 'pintura' in f
    parede = _tijolos('TijoloPintado', '#efe2fb', '#e4d2f6') if pintada else _tijolos('Tijolo', '#c8663f', '#b25836')
    p.append(caixa('Predio', (0, 2.0, 2.5), (9, 4.5, 5.0), parede, bevel=0.05))
    p.append(caixa('Platibanda', (0, 2.0, 5.15), (9.4, 4.9, 0.35), mat('Cimalha', '#f3eee6' if pintada else '#b9b2a8', rug=0.6), bevel=0.06))
    telhado = mat('TelhadoVerde', '#6E4592' if pintada else '#8a9a83', rug=0.95)
    p.append(caixa('Telhado', (0, 2.0, 5.35), (9.0, 4.5, 0.1), telhado, bevel=0.02))
    janelas = 'janelas' in f
    vid = vidro('Vitrine', '#bfe9ff') if janelas else mat('VidroSujo', '#7e8f99', rug=0.6)
    for i, x in enumerate((-2.8, 2.8)):
        p.append(caixa(f'Janela{i}', (x, -0.27, 2.2), (2.4, 0.12, 2.2), vid, bevel=0.04))
        p.append(caixa(f'Moldura{i}', (x, -0.25, 2.2), (2.6, 0.1, 2.4), mat('Moldura', '#ffffff' if janelas else '#8b7d70', rug=0.5), bevel=0.04))
        if not janelas:
            for k in range(2):
                p.append(caixa(f'Tabua{i}{k}', (x, -0.38, 1.8 + k * 0.8), (2.7, 0.08, 0.3), mat('Tabua', '#a0703f', rug=0.8), rot=(0, R((-1) ** k * 12), 0), bevel=0.03))
    porta = 'porta' in f
    vidro_porta = vidro('VitrinePorta', '#bfe9ff') if porta else mat('VidroSujoPorta', '#7e8f99', rug=0.6)
    p.append(caixa('Porta', (0, -0.27, 1.25), (1.6, 0.12, 2.5), mat('PortaClinica', '#8859B1' if porta else '#6d5a4a', rug=0.4, brilho=0.3), bevel=0.05))
    p.append(caixa('VidroPorta', (0, -0.35, 1.55), (1.0, 0.04, 1.3), vidro_porta, bevel=0.03))
    if porta:
        p.append(esfera('PataPorta', (0, -0.4, 2.7), 0.25, (1, 0.3, 0.9), mat('PataDourada', DOURADO, metal=0.6, rug=0.3)))
    # letreiro
    letreiro = 'letreiro' in f
    placa_m = mat('Letreiro', '#ffffff' if letreiro else '#c9c1b6', rug=0.4, brilho=0.4)
    p.append(caixa('Letreiro', (0, -0.4, 4.15), (5.0, 0.25, 1.0), placa_m, bevel=0.2))
    if letreiro:
        p.append(_texto('CLÍNICA VET', (0, -0.56, 4.15), 0.62, mat('TextoLetreiro', '#6E4592', rug=0.3, brilho=0.5)))
        p.append(caixa('CruzLetreiroV', (-2.15, -0.56, 4.15), (0.18, 0.06, 0.6), mat('Cruz', '#42C9E0'), bevel=0.03))
        p.append(caixa('CruzLetreiroH', (-2.15, -0.57, 4.15), (0.6, 0.06, 0.18), mat('Cruz', '#42C9E0'), bevel=0.03))
    if 'toldo' in f:
        for i in range(10):
            c = '#8859B1' if i % 2 == 0 else '#ffffff'  # toldo nas cores da FisioVet
            p.append(caixa(f'Toldo{i}', (-4.05 + i * 0.9, -0.75, 3.35), (0.9, 1.2, 0.1), mat(f'Toldo{c}', c, rug=0.4, brilho=0.4), rot=(R(-25), 0, 0), bevel=0.03))
    jardim = 'jardim' in f
    if jardim:
        for i, x in enumerate((-4.2, 4.2)):
            p.append(cilindro(f'Vaso{i}', (x, -1.1, 0.55), 0.4, 0.7, mat('Vaso', '#e8735a', rug=0.4, brilho=0.4), bevel=0.08))
            for k in range(5):
                p.append(esfera(f'Flor{i}{k}', (x + random.uniform(-0.3, 0.3), -1.1 + random.uniform(-0.3, 0.3), 1.05 + random.uniform(0, 0.4)), 0.22, material=mat(f'Flor{k}', ['#ff7aa8', '#ffd23f', '#ffffff', '#ff9f43', '#c77dff'][k], rug=0.6, sss=0.2)))
            p.append(esfera(f'Folhas{i}', (x, -1.1, 0.95), 0.5, (1, 1, 0.6), mat('Folhas', '#4cbb5a', rug=0.6)))
    if 'lixo' not in f:
        papelao = mat('Papelao', '#cfa36d', rug=0.8)
        for i, (x, y, s, r) in enumerate([(3.6, -1.1, 0.8, 10), (4.4, -0.9, 0.6, -15), (3.9, -1.2, 0.5, 30), (-4.0, -1.0, 0.7, 5)]):
            p.append(caixa(f'Caixote{i}', (x, y, 0.2 + s / 2 + (0.6 if i == 2 else 0)), (s, s, s), papelao, rot=(0, 0, R(r)), bevel=0.04))
        p.append(cilindro('Lixeira', (-3.2, -1.2, 0.65), 0.38, 0.9, mat('LixeiraVerde', '#4f7a5a', rug=0.5), bevel=0.05))
        p.append(esfera('SacoLixo', (-3.7, -1.4, 0.45), 0.4, (1, 1, 0.8), mat('SacoPreto', '#2f3138', rug=0.3, brilho=0.5)))
        lona = mat('Lona', '#9b8e74', rug=0.9)
        p.append(deformar_ruido(esfera('Lona', (4.2, 0.1, 0.4), 0.9, (1.3, 1, 0.6), lona), 0.15, 0.5))
    # poste e árvores (ficam verdes e com a luz acesa quando o jardim é feito)
    p.append(cilindro('Poste', (-6.0, -2.6, 2.0), 0.1, 4.0, mat('Poste', '#3b4a6b', rug=0.4, brilho=0.4), bevel=0.02))
    p.append(esfera('Luminaria', (-6.0, -2.6, 4.1), 0.3, material=mat('Luz', '#fff2b0', emissao=4 if jardim else 0.2)))
    for i, (x, y) in enumerate([(6.3, 0.8), (-6.4, 1.5), (6.8, 3.5)]):
        p.append(cilindro(f'Tronco{i}', (x, y, 0.9), 0.18, 1.8, mat('Tronco', '#8a5a34', rug=0.7), bevel=0.04))
        for k in range(3):
            p.append(esfera(f'Copa{i}{k}', (x + random.uniform(-0.4, 0.4), y + random.uniform(-0.4, 0.4), 2.2 + k * 0.4), 0.9 - k * 0.15, material=mat('Copa', '#4cbb5a' if jardim else '#7a9a5a', rug=0.6, sss=0.1)))
    for i in range(6):
        p.append(esfera(f'Arbusto{i}', (-5 + i * 2.0 + random.uniform(-0.3, 0.3), 4.6, 0.4), 0.55, (1.3, 1, 0.8), mat('Arbusto', '#5cc46a' if jardim else '#83a066', rug=0.6)))
    return juntar('Clinica', p)


def clinica_antes():
    return clinica(())


def clinica_depois():
    return clinica(REFORMA)


def clinica_venda():
    return clinica((), venda=True)


def _etapa(k):
    return lambda: clinica(REFORMA[:k])


TRABALHOS = [
    ('gerador-curativos', 'geradores', armario_curativos, {}),
    ('gerador-remedios', 'geradores', farmacia, {}),
    ('gerador-petshop', 'geradores', prateleira_petshop, {}),
    ('tile-caixa', 'tabuleiro', caixa_papelao, {'elevacao': 70, 'giro': 0, 'margem': 1.02}),
    ('tile-embalagem', 'tabuleiro', embalagem_plastico, {'elevacao': 70, 'giro': 0, 'margem': 1.02}),
    ('tile-presente', 'tabuleiro', presente, {}),
    ('tile-bau', 'tabuleiro', bau, {}),
    ('cena-clinica-antes', 'cenario', clinica_antes, {'elevacao': 30, 'giro': -35, 'res': 1024, 'amostras': 64, 'margem': 1.0}),
    ('cena-clinica-depois', 'cenario', clinica_depois, {'elevacao': 30, 'giro': -35, 'res': 1024, 'amostras': 64, 'margem': 1.0}),
]
TRABALHOS.append(('cena-clinica-venda', 'cenario', clinica_venda, {'elevacao': 30, 'giro': -35, 'res': 1024, 'amostras': 64, 'margem': 1.0}))
# etapas intermediárias da reforma (1 a 6 tarefas feitas)
TRABALHOS += [(f'cena-clinica-etapa-{k}', 'cenario', _etapa(k), {'elevacao': 30, 'giro': -35, 'res': 1024, 'amostras': 64, 'margem': 1.0}) for k in range(1, len(REFORMA))]


# ======================= ÍCONES DO HUD =======================

def _poligono(nome, pts2d, espessura, material, bevel=0.06):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([(x, 0, y) for x, y in pts2d], [], [list(range(len(pts2d)))])
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    s = o.modifiers.new('Espessura', 'SOLIDIFY')
    s.thickness = espessura
    s.offset = 0
    b = o.modifiers.new('Chanfro', 'BEVEL')
    b.width = bevel
    b.segments = 4
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_smooth()
    return o


def moeda():
    ouro = mat('OuroMoeda', '#ffc42e', metal=0.85, rug=0.22, brilho=0.4)
    escuro = mat('OuroEscuro', '#e49b12', metal=0.85, rug=0.3)
    p = [cilindro('Moeda', (0, 0, 0), 1.0, 0.28, ouro, rot=(R(90), 0, 0), bevel=0.08, verts=64),
         toro('Aro', (0, -0.14, 0), 0.78, 0.05, escuro, rot=(R(90), 0, 0))]
    p.append(esfera('Almofada', (0, -0.15, -0.15), 0.26, (1.1, 0.3, 0.85), escuro))
    for i, (x, z) in enumerate([(-0.3, 0.12), (-0.11, 0.3), (0.11, 0.3), (0.3, 0.12)]):
        p.append(esfera(f'Dedo{i}', (x, -0.15, z), 0.11, (1, 0.3, 1.15), escuro))
    r = juntar('Moeda', p)
    r.rotation_euler = (0, 0, R(-20))
    return r


def raio():
    m = mat('RaioAmarelo', '#ffd84a', rug=0.25, brilho=0.6)
    pts = [(0.25, 1.2), (-0.55, -0.05), (-0.02, -0.05), (-0.3, -1.2), (0.6, 0.2), (0.05, 0.2), (0.45, 1.2)]
    o = _poligono('Raio', pts, 0.35, m)
    fundo = cilindro('Fundo', (0, 0.25, 0), 1.25, 0.25, mat('FundoAzul', '#3b8fea', rug=0.25, brilho=0.6), rot=(R(90), 0, 0), bevel=0.1, verts=64)
    r = juntar('Raio', [o, fundo])
    r.rotation_euler = (0, 0, R(-15))
    return r


def estrela():
    m = mat('EstrelaRoxa', '#b66cff', rug=0.2, brilho=0.7)
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = 1.2 if i % 2 == 0 else 0.55
        pts.append((math.cos(a) * rr, math.sin(a) * rr))
    o = _poligono('Estrela', pts, 0.5, m, bevel=0.12)
    r = juntar('Estrela', [o])
    r.rotation_euler = (0, 0, R(-15))
    return r


def maleta():
    """Maleta da Fabrine (botão do inventário): couro vinho, fecho dourado e cruz branca."""
    couro = mat('MaletaCouro', '#8a1f3d', rug=0.45, brilho=0.35)
    escuro = mat('MaletaEscuro', '#641329', rug=0.5, brilho=0.3)
    ouro = mat('MaletaOuro', DOURADO, metal=0.7, rug=0.25)
    branco = mat('MaletaCruz', '#ffffff', rug=0.4, brilho=0.3)
    p = [caixa('Corpo', (0, 0, 0.6), (2.2, 1.1, 1.2), couro, bevel=0.22, segs=6),
         caixa('Tampa', (0, 0, 1.3), (2.0, 0.9, 0.5), couro, bevel=0.24, segs=6),
         caixa('Faixa', (0, 0, 1.12), (2.24, 1.14, 0.12), escuro, bevel=0.04),
         toro('Alca', (0, 0, 1.62), 0.42, 0.09, escuro, rot=(R(90), 0, 0), escala=(1.2, 1, 0.8)),
         caixa('Fecho', (0, -0.57, 1.12), (0.42, 0.1, 0.3), ouro, bevel=0.05),
         cilindro('CruzFundo', (0, -0.56, 0.55), 0.4, 0.08, mat('MaletaCiano', '#42C9E0', rug=0.3, brilho=0.5), rot=(R(90), 0, 0), bevel=0.03),
         caixa('CruzV', (0, -0.62, 0.55), (0.16, 0.06, 0.5), branco, bevel=0.03),
         caixa('CruzH', (0, -0.62, 0.55), (0.5, 0.06, 0.16), branco, bevel=0.03)]
    return juntar('Maleta', p)


def martelo():
    """Martelo da reforma (botão das tarefas)."""
    cabo = mat('MarteloCabo', '#c98a4b', rug=0.5, brilho=0.3)
    ferro = mat('MarteloFerro', '#9aa3b5', metal=0.8, rug=0.3)
    faixa = mat('MarteloFaixa', '#8859B1', rug=0.3, brilho=0.5)
    p = [cilindro('Cabo', (0, 0, 0), 0.16, 2.2, cabo, bevel=0.08),
         cilindro('Pega', (0, 0, -0.75), 0.2, 0.7, faixa, bevel=0.08),
         caixa('Cabeca', (0, 0, 1.15), (1.5, 0.6, 0.62), ferro, bevel=0.14, segs=5),
         caixa('Bico', (-0.9, 0, 1.15), (0.36, 0.7, 0.72), ferro, bevel=0.12, segs=5)]
    r = juntar('Martelo', p)
    r.rotation_euler = (0, R(35), 0)
    return r


def chave():
    """Chave dourada da clínica (compra da clínica)."""
    ouro = mat('ChaveOuro', '#ffc42e', metal=0.85, rug=0.22, brilho=0.4)
    p = [toro('Argola', (0, 0, 0.9), 0.5, 0.17, ouro, rot=(R(90), 0, 0)),
         cilindro('Haste', (0, 0, -0.35), 0.14, 1.7, ouro, bevel=0.05),
         caixa('Dente1', (0.26, 0, -0.95), (0.4, 0.2, 0.26), ouro, bevel=0.05),
         caixa('Dente2', (0.2, 0, -0.55), (0.3, 0.2, 0.2), ouro, bevel=0.05)]
    r = juntar('Chave', p)
    r.rotation_euler = (0, R(-30), 0)
    return r


TRABALHOS += [
    ('hud-maleta', 'hud', maleta, {'res': 256}),
    ('hud-martelo', 'hud', martelo, {'giro': -10, 'elevacao': 10, 'res': 256}),
    ('hud-chave', 'hud', chave, {'giro': -10, 'elevacao': 10, 'res': 256}),
    ('hud-moeda', 'hud', moeda, {'giro': -10, 'elevacao': 10, 'res': 256}),
    ('hud-energia', 'hud', raio, {'giro': -10, 'elevacao': 10, 'res': 256}),
    ('hud-estrela', 'hud', estrela, {'giro': -10, 'elevacao': 10, 'res': 256}),
]


# ======================= FERRAMENTAS DO TABULEIRO =======================

def tesoura():
    """Tesoura (divide um item em dois do nível de baixo): lâminas prateadas e cabo ciano."""
    aco = mat('TesouraAco', '#d7dde8', metal=0.85, rug=0.2)
    cabo = mat('TesouraCabo', '#42C9E0', rug=0.3, brilho=0.5)
    p = []
    for lado in (-1, 1):
        p.append(caixa(f'Lamina{lado}', (lado * 0.12, 0, 0.75), (0.22, 0.12, 1.7), aco, rot=(0, R(lado * 14), 0), bevel=0.06))
        p.append(toro(f'Cabo{lado}', (lado * 0.48, 0, -0.55), 0.36, 0.13, cabo, rot=(R(90), 0, 0), escala=(1, 1, 1.25)))
    p.append(cilindro('Pino', (0, -0.08, 0.05), 0.12, 0.3, mat('TesouraPino', DOURADO, metal=0.7, rug=0.25), rot=(R(90), 0, 0)))
    r = juntar('Tesoura', p)
    r.rotation_euler = (0, R(-30), 0)
    return r


def coringa():
    """Coringa (vira qualquer item): caixinha roxa com estrela dourada e brilho."""
    roxo = mat('CoringaRoxo', '#8859B1', rug=0.3, brilho=0.5)
    claro = mat('CoringaTampa', '#7d4fb0', rug=0.45, brilho=0.3)
    ouro = mat('CoringaOuro', '#ffc42e', metal=0.6, rug=0.25, brilho=0.5)
    p = [caixa('Caixa', (0, 0, 0.6), (1.7, 1.7, 1.2), roxo, bevel=0.18, segs=5),
         caixa('Tampa', (0, 0, 1.28), (1.86, 1.86, 0.32), claro, bevel=0.12, segs=5)]
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = 0.62 if i % 2 == 0 else 0.27
        pts.append((math.cos(a) * rr, math.sin(a) * rr + 0.62))
    est = _poligono('Estrela', pts, 0.18, ouro, bevel=0.05)
    est.location = (0, -0.9, 0)
    p.append(est)
    p.append(_texto('?', (0, -0.87, 1.27), 0.32, mat('CoringaInterrog', '#ffffff', rug=0.3), rot=(R(90), 0, 0)))
    return juntar('Coringa', p)


TRABALHOS += [
    ('item-tesoura', 'itens', tesoura, {}),
    ('item-coringa', 'itens', coringa, {}),
]
