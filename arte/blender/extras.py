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


# ======================= PETS =======================

def _olhos(x, y, z, raio=0.22, cor_iris='#3a2416', sep=0.42):
    branco = mat('OlhoBranco', '#ffffff', rug=0.1, brilho=0.6)
    iris = mat(f'Iris{cor_iris}', cor_iris, rug=0.1, brilho=0.8)
    brilho = mat('BrilhoOlho', '#ffffff', emissao=3)
    pecas = []
    for lado in (-1, 1):
        cx = x + lado * sep
        pecas.append(esfera(f'Olho{lado}', (cx, y, z), raio, (1, 0.6, 1.15), branco))
        pecas.append(esfera(f'Iris{lado}', (cx, y - raio * 0.45, z - 0.02), raio * 0.72, (1, 0.5, 1.15), iris))
        pecas.append(esfera(f'Brilho{lado}', (cx - 0.07, y - raio * 0.82, z + 0.09), raio * 0.22, material=brilho))
        pecas.append(esfera(f'Brilho2{lado}', (cx + 0.06, y - raio * 0.82, z - 0.08), raio * 0.1, material=brilho))
    return pecas


def _bochechas(x, y, z, sep=0.62):
    m = mat('Bochecha', '#ff8fa3', rug=0.6, alfa=1)
    return [esfera(f'Bochecha{l}', (x + l * sep, y, z), 0.14, (1.2, 0.3, 0.7), m) for l in (-1, 1)]


def _boca(y, z, largura=0.16):
    m = mat('Boca', '#4a2018', rug=0.5)
    return [tubo_curva('Boca', [(-largura, y, z + 0.04), (-largura / 2, y - 0.02, z - 0.03), (0, y - 0.02, z), (largura / 2, y - 0.02, z - 0.03), (largura, y, z + 0.04)], 0.025, m)]


def cachorro():
    pelo = mat('PeloCaramelo', '#e39a52', rug=0.7, sss=0.15)
    claro = mat('PeloClaro', '#fff0dc', rug=0.7, sss=0.15)
    escuro = mat('PeloEscuro', '#8a4f24', rug=0.7, sss=0.1)
    nariz = mat('Nariz', '#2b1a12', rug=0.2, brilho=0.8)
    p = [esfera('Corpo', (0, 0.2, 0.9), 0.9, (1, 0.9, 1.0), pelo),
         esfera('Peito', (0, -0.3, 0.95), 0.6, (1, 0.6, 1.0), claro),
         esfera('Cabeca', (0, -0.1, 2.15), 1.0, (1.1, 0.95, 0.95), pelo),
         esfera('Focinho', (0, -0.85, 1.85), 0.48, (1.1, 0.8, 0.75), claro),
         esfera('Nariz', (0, -1.22, 1.98), 0.16, (1.3, 1, 0.9), nariz)]
    for l in (-1, 1):
        o = esfera(f'Orelha{l}', (l * 1.0, -0.1, 2.0), 0.42, (0.55, 0.35, 1.2), escuro, rot=(0, R(l * -20), 0))
        p.append(o)
        p.append(esfera(f'Pata{l}', (l * 0.45, -0.55, 0.2), 0.28, (1, 1.3, 0.7), claro))
    p.append(esfera('Rabo', (0, 1.0, 1.2), 0.18, (0.8, 1.6, 0.8), pelo, rot=(R(-40), 0, 0)))
    p += _olhos(0, -0.92, 2.35, 0.2, '#3a2416', 0.4) + _bochechas(0, -0.98, 2.0) + _boca(-1.2, 1.72, 0.12)
    p.append(toro('Coleira', (0, -0.05, 1.3), 0.55, 0.09, mat('ColeiraAzul', AZUL, rug=0.35, brilho=0.5), escala=(1.1, 1, 1)))
    p.append(cilindro('Medalha', (0, -0.65, 1.15), 0.14, 0.05, mat('Ouro', DOURADO, metal=0.9, rug=0.2), rot=(R(90), 0, 0)))
    return juntar('Cachorro', p)


def gato():
    pelo = mat('PeloCinza', '#b8bccb', rug=0.7, sss=0.15)
    branco = mat('PeloBranco', '#ffffff', rug=0.7, sss=0.15)
    rosa = mat('Rosa', '#ff9fb2', rug=0.5)
    p = [esfera('Corpo', (0, 0.2, 0.85), 0.85, (1, 0.9, 1.0), pelo),
         esfera('Peito', (0, -0.3, 0.9), 0.55, (1, 0.6, 1.0), branco),
         esfera('Cabeca', (0, -0.1, 2.05), 1.0, (1.15, 0.95, 0.9), pelo),
         esfera('Focinho', (0, -0.8, 1.8), 0.4, (1.2, 0.6, 0.7), branco),
         esfera('Nariz', (0, -1.05, 1.92), 0.09, (1.3, 1, 0.8), rosa)]
    for l in (-1, 1):
        p.append(cone(f'Orelha{l}', (l * 0.62, -0.1, 2.85), 0.38, 0.04, 0.7, pelo, rot=(0, R(l * 18), 0), bevel=0.05))
        p.append(cone(f'OrelhaDentro{l}', (l * 0.6, -0.22, 2.82), 0.24, 0.02, 0.5, rosa, rot=(0, R(l * 18), 0), bevel=0.03))
        p.append(esfera(f'Pata{l}', (l * 0.4, -0.55, 0.2), 0.25, (1, 1.3, 0.7), branco))
        for k in range(2):
            p.append(tubo_curva(f'Bigode{l}{k}', [(l * 0.35, -1.0, 1.82 + k * 0.1), (l * 0.8, -1.05, 1.85 + k * 0.15), (l * 1.2, -1.0, 1.78 + k * 0.25)], 0.012, mat('Bigode', '#ffffff')))
    p.append(tubo_curva('Rabo', [(0.4, 0.9, 0.4), (1.0, 0.9, 0.6), (1.2, 0.8, 1.3), (1.0, 0.7, 1.8)], 0.15, pelo))
    p += _olhos(0, -0.88, 2.25, 0.22, '#58b368', 0.42) + _bochechas(0, -0.92, 1.95) + _boca(-1.08, 1.68, 0.1)
    return juntar('Gato', p)


def coelho():
    pelo = mat('PeloBrancoCoelho', '#fbf6f2', rug=0.75, sss=0.2)
    rosa = mat('RosaOrelha', '#ffb6c6', rug=0.5)
    p = [esfera('Corpo', (0, 0.2, 0.85), 0.85, (1, 0.95, 1.0), pelo),
         esfera('Cabeca', (0, -0.1, 2.0), 0.95, (1.1, 0.95, 0.9), pelo),
         esfera('Focinho', (0, -0.78, 1.75), 0.35, (1.2, 0.6, 0.7), pelo),
         esfera('Nariz', (0, -1.0, 1.85), 0.1, (1.3, 1, 0.8), rosa)]
    for l in (-1, 1):
        p.append(esfera(f'Orelha{l}', (l * 0.38, 0, 3.25), 0.3, (0.8, 0.45, 2.1), pelo, rot=(0, R(l * 12), 0)))
        p.append(esfera(f'OrelhaDentro{l}', (l * 0.38, -0.1, 3.25), 0.2, (0.8, 0.3, 1.9), rosa, rot=(0, R(l * 12), 0)))
        p.append(esfera(f'Pata{l}', (l * 0.4, -0.55, 0.2), 0.25, (1, 1.4, 0.7), pelo))
    p.append(esfera('Rabo', (0, 0.95, 0.6), 0.3, material=pelo))
    p.append(caixa('Dentes', (0, -1.03, 1.58), (0.18, 0.05, 0.16), mat('Dente', '#ffffff', rug=0.2), bevel=0.03))
    p += _olhos(0, -0.85, 2.15, 0.2, '#6b3a52', 0.4) + _bochechas(0, -0.88, 1.85, 0.58)
    return juntar('Coelho', p)


def hamster():
    pelo = mat('PeloHamster', '#f3a85c', rug=0.75, sss=0.2)
    claro = mat('PeloHamsterClaro', '#fff3e2', rug=0.75, sss=0.2)
    rosa = mat('RosaHamster', '#ff9fb2', rug=0.5)
    p = [esfera('Corpo', (0, 0, 1.05), 1.15, (1.1, 1, 0.95), pelo),
         esfera('Barriga', (0, -0.55, 0.9), 0.8, (1, 0.6, 0.9), claro),
         esfera('Focinho', (0, -0.95, 1.4), 0.38, (1.4, 0.7, 0.8), claro),
         esfera('Nariz', (0, -1.2, 1.5), 0.08, material=rosa)]
    for l in (-1, 1):
        p.append(esfera(f'Orelha{l}', (l * 0.6, 0, 2.05), 0.25, (1, 0.5, 1), pelo))
        p.append(esfera(f'OrelhaDentro{l}', (l * 0.6, -0.1, 2.05), 0.16, (1, 0.4, 1), rosa))
        p.append(esfera(f'Bochecha{l}', (l * 0.75, -0.6, 1.3), 0.42, (1, 0.8, 0.8), claro))
        p.append(esfera(f'Maozinha{l}', (l * 0.25, -1.15, 1.1), 0.14, (1, 1, 0.8), rosa))
    p.append(esfera('Semente', (0, -1.3, 1.1), 0.15, (0.7, 0.5, 1.2), mat('Semente', '#5a3a22', rug=0.4, brilho=0.4)))
    p += _olhos(0, -0.95, 1.75, 0.17, '#1e1010', 0.38) + _bochechas(0, -1.05, 1.45, 0.55)
    return juntar('Hamster', p)


def papagaio():
    verde = mat('PenaVerde', '#3cc35a', rug=0.5, brilho=0.3)
    amarelo = mat('PenaAmarela', '#ffd23f', rug=0.5, brilho=0.3)
    azul = mat('PenaAzul', '#2f86e8', rug=0.5, brilho=0.3)
    bico = mat('Bico', '#3a3a44', rug=0.3, brilho=0.6)
    p = [esfera('Corpo', (0, 0.1, 1.1), 0.85, (0.95, 0.85, 1.25), verde),
         esfera('Barriga', (0, -0.35, 1.0), 0.6, (0.9, 0.5, 1.1), amarelo),
         esfera('Cabeca', (0, -0.15, 2.3), 0.8, (1, 0.95, 1.0), verde),
         esfera('Rosto', (0, -0.65, 2.25), 0.5, (1.2, 0.5, 0.9), mat('RostoBranco', '#ffffff', rug=0.6)),
         cone('Bico', (0, -1.0, 2.05), 0.25, 0.02, 0.55, bico, rot=(R(120), 0, 0), bevel=0.05),
         esfera('Topete', (0, 0, 3.1), 0.25, (0.6, 1, 1.3), amarelo)]
    for l in (-1, 1):
        p.append(esfera(f'Asa{l}', (l * 0.8, 0.2, 1.1), 0.5, (0.4, 0.8, 1.3), azul, rot=(0, R(l * 15), 0)))
        p.append(cilindro(f'Pe{l}', (l * 0.3, -0.2, 0.15), 0.12, 0.3, mat('Pe', '#7a7a86', rug=0.5), bevel=0.04))
    p.append(caixa('Rabo', (0, 0.8, 0.4), (0.5, 0.2, 1.2), azul, rot=(R(30), 0, 0), bevel=0.15))
    p += _olhos(0, -0.8, 2.45, 0.16, '#1e1010', 0.34)
    return juntar('Papagaio', p)


def tartaruga():
    casco = mat('Casco', '#3b9b4a', rug=0.4, brilho=0.5)
    placas = mat('PlacasCasco', '#7cd35d', rug=0.4, brilho=0.5)
    pele = mat('PeleTartaruga', '#a8e06a', rug=0.6, sss=0.1)
    p = [esfera('Casco', (0, 0.3, 0.75), 1.25, (1, 1.05, 0.7), casco),
         cilindro('Borda', (0, 0.3, 0.45), 1.3, 0.2, mat('BordaCasco', '#e7c46a', rug=0.5), bevel=0.08, escala=(1, 1.05, 1)),
         esfera('Cabeca', (0, -1.05, 1.2), 0.65, (1, 0.95, 0.95), pele),
         esfera('Pescoco', (0, -0.8, 0.8), 0.35, (1, 1, 1.2), pele)]
    random.seed(2)
    for i, (x, y) in enumerate([(0, 0.3), (-0.6, 0.0), (0.6, 0.0), (-0.55, 0.75), (0.55, 0.75), (0, 1.0), (0, -0.35)]):
        p.append(esfera(f'Placa{i}', (x, y, 1.3 - 0.25 * (abs(x) + abs(y - 0.3))), 0.3, (1, 1, 0.35), placas))
    for i, (x, y) in enumerate([(-0.9, -0.5), (0.9, -0.5), (-0.9, 1.0), (0.9, 1.0)]):
        p.append(esfera(f'Pata{i}', (x, y, 0.25), 0.3, (1, 1, 0.7), pele))
    p += _olhos(0, -1.55, 1.35, 0.15, '#1e1010', 0.28) + _bochechas(0, -1.6, 1.1, 0.4) + _boca(-1.65, 1.02, 0.1)
    return juntar('Tartaruga', p)


# ======================= VETERINÁRIA =======================

def veterinaria():
    pele = mat('Pele', '#f6c39c', rug=0.55, sss=0.3)
    cabelo = mat('Cabelo', '#6b3a1e', rug=0.5, brilho=0.3)
    jaleco = mat('Jaleco', '#ffffff', rug=0.5, brilho=0.15)
    roupa = mat('Uniforme', '#3fc1b0', rug=0.5, brilho=0.2)
    p = [cone('Jaleco', (0, 0, 1.3), 1.05, 0.6, 2.2, jaleco, bevel=0.2),
         esfera('Ombros', (0, 0, 2.3), 0.75, (1.25, 0.8, 0.55), jaleco),
         cone('Gola', (0, -0.3, 2.35), 0.35, 0.05, 0.4, roupa, rot=(R(180), 0, 0)),
         cilindro('Pescoco', (0, 0, 2.6), 0.22, 0.4, pele, bevel=0.05),
         esfera('Cabeca', (0, -0.05, 3.45), 0.95, (1, 0.95, 1.05), pele),
         esfera('CabeloTopo', (0, 0.08, 3.68), 0.98, (1.05, 1.0, 0.95), cabelo),
         esfera('Franja', (-0.25, -0.62, 3.98), 0.6, (1.25, 0.5, 0.42), cabelo, rot=(0, R(15), 0)),
         esfera('RaboDeCavalo', (0.0, 0.95, 3.3), 0.42, (0.8, 0.8, 1.6), cabelo, rot=(R(25), 0, 0)),
         esfera('Laco', (0, 0.85, 3.85), 0.2, (1.6, 0.7, 0.8), mat('Laco', VERMELHO, rug=0.3, brilho=0.5)),
         esfera('Nariz', (0, -0.98, 3.3), 0.09, material=pele)]
    for l in (-1, 1):
        p.append(esfera(f'Orelha{l}', (l * 0.93, -0.05, 3.35), 0.17, (0.5, 1, 1.2), pele))
        p.append(esfera(f'Mecha{l}', (l * 0.88, 0.05, 3.0), 0.38, (0.55, 0.75, 1.5), cabelo, rot=(0, R(l * 8), 0)))
        p.append(esfera(f'Brinco{l}', (l * 0.97, -0.1, 3.12), 0.07, material=mat('Ouro', DOURADO, metal=0.9, rug=0.2)))
        p.append(cilindro(f'Braco{l}', (l * 0.95, -0.1, 1.85), 0.24, 1.2, jaleco, rot=(R(-15), R(l * 12), 0), bevel=0.15))
        p.append(esfera(f'Mao{l}', (l * 1.05, -0.35, 1.2), 0.22, material=pele))
        p.append(tubo_curva(f'Sobrancelha{l}', [(l * 0.2, -0.88, 3.75), (l * 0.35, -0.9, 3.8), (l * 0.52, -0.83, 3.76)], 0.035, cabelo))
    p += _olhos(0, -0.82, 3.48, 0.24, '#3f8f5a', 0.37) + _bochechas(0, -0.86, 3.2, 0.55)
    p.append(tubo_curva('Sorriso', [(-0.22, -0.92, 3.08), (-0.1, -0.96, 2.98), (0.1, -0.96, 2.98), (0.22, -0.92, 3.08)], 0.04, mat('Labio', '#c0394f', rug=0.4)))
    est = mat('Estetoscopio', '#2f3a5a', rug=0.3, brilho=0.5)
    p.append(tubo_curva('Estetoscopio', [(-0.35, -0.35, 2.55), (-0.45, -0.7, 2.0), (-0.1, -0.85, 1.6), (0.3, -0.8, 1.8), (0.4, -0.5, 2.5)], 0.05, est))
    p.append(cilindro('Campanula', (-0.05, -0.9, 1.55), 0.16, 0.08, mat('Metal', METAL, metal=1, rug=0.2), rot=(R(90), 0, 0)))
    p.append(caixa('Cracha', (0.45, -0.88, 2.0), (0.32, 0.04, 0.22), mat('Cracha', AZUL, rug=0.4), bevel=0.03))
    return juntar('Veterinaria', p)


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


def clinica(reformada=False):
    """Fachada isométrica da clínica: antes (abandonada) e depois (reformada)."""
    random.seed(4)
    p = []
    calcada = mat('Calcada', '#d9d3cf', rug=0.8)
    rua = mat('Rua', '#6e7480', rug=0.97)
    grama = mat('Grama', '#7ccf5a', rug=0.8)
    p.append(caixa('Rua', (0, -5.2, -0.1), (16, 4, 0.2), rua, bevel=0))
    for i in range(6):
        p.append(caixa(f'Faixa{i}', (-6 + i * 2.6, -5.2, 0.01), (1.2, 0.2, 0.02), mat('FaixaRua', '#ffffff'), bevel=0))
    p.append(caixa('Calcada', (0, -2.4, 0.05), (16, 1.6, 0.3), calcada, bevel=0.04))
    p.append(caixa('Terreno', (0, 3.0, 0.0), (16, 9.2, 0.2), grama, bevel=0))
    parede = _tijolos('Tijolo', '#c8663f', '#b25836') if not reformada else _tijolos('TijoloNovo', '#f08a5d', '#e27a4f')
    p.append(caixa('Predio', (0, 2.0, 2.5), (9, 4.5, 5.0), parede, bevel=0.05))
    p.append(caixa('Platibanda', (0, 2.0, 5.15), (9.4, 4.9, 0.35), mat('Cimalha', '#f3eee6' if reformada else '#b9b2a8', rug=0.6), bevel=0.06))
    telhado = mat('TelhadoVerde', '#5bbf74' if reformada else '#8a9a83', rug=0.95)
    p.append(caixa('Telhado', (0, 2.0, 5.35), (9.0, 4.5, 0.1), telhado, bevel=0.02))
    vid = vidro('Vitrine', '#bfe9ff') if reformada else mat('VidroSujo', '#7e8f99', rug=0.6)
    for i, x in enumerate((-2.8, 2.8)):
        p.append(caixa(f'Janela{i}', (x, -0.27, 2.2), (2.4, 0.12, 2.2), vid, bevel=0.04))
        p.append(caixa(f'Moldura{i}', (x, -0.25, 2.2), (2.6, 0.1, 2.4), mat('Moldura', '#ffffff' if reformada else '#8b7d70', rug=0.5), bevel=0.04))
        if not reformada:
            for k in range(2):
                p.append(caixa(f'Tabua{i}{k}', (x, -0.38, 1.8 + k * 0.8), (2.7, 0.08, 0.3), mat('Tabua', '#a0703f', rug=0.8), rot=(0, R((-1) ** k * 12), 0), bevel=0.03))
    p.append(caixa('Porta', (0, -0.27, 1.25), (1.6, 0.12, 2.5), mat('PortaClinica', '#3fc1b0' if reformada else '#6d5a4a', rug=0.4, brilho=0.3), bevel=0.05))
    p.append(caixa('VidroPorta', (0, -0.35, 1.55), (1.0, 0.04, 1.3), vid, bevel=0.03))
    # letreiro
    placa_m = mat('Letreiro', '#ffffff' if reformada else '#c9c1b6', rug=0.4, brilho=0.4)
    p.append(caixa('Letreiro', (0, -0.4, 4.15), (5.0, 0.25, 1.0), placa_m, bevel=0.2))
    if reformada:
        p.append(_texto('CLÍNICA VET', (0, -0.56, 4.15), 0.62, mat('TextoLetreiro', '#2b8fd8', rug=0.3, brilho=0.5)))
        p.append(caixa('CruzLetreiroV', (-2.15, -0.56, 4.15), (0.18, 0.06, 0.6), mat('Cruz', VERMELHO), bevel=0.03))
        p.append(caixa('CruzLetreiroH', (-2.15, -0.57, 4.15), (0.6, 0.06, 0.18), mat('Cruz', VERMELHO), bevel=0.03))
        # toldo
        for i in range(10):
            c = '#ff6b81' if i % 2 == 0 else '#ffffff'
            p.append(caixa(f'Toldo{i}', (-4.05 + i * 0.9, -0.75, 3.35), (0.9, 1.2, 0.1), mat(f'Toldo{c}', c, rug=0.4, brilho=0.4), rot=(R(-25), 0, 0), bevel=0.03))
        for i, x in enumerate((-4.2, 4.2)):
            p.append(cilindro(f'Vaso{i}', (x, -1.1, 0.55), 0.4, 0.7, mat('Vaso', '#e8735a', rug=0.4, brilho=0.4), bevel=0.08))
            for k in range(5):
                p.append(esfera(f'Flor{i}{k}', (x + random.uniform(-0.3, 0.3), -1.1 + random.uniform(-0.3, 0.3), 1.05 + random.uniform(0, 0.4)), 0.22, material=mat(f'Flor{k}', ['#ff7aa8', '#ffd23f', '#ffffff', '#ff9f43', '#c77dff'][k], rug=0.6, sss=0.2)))
            p.append(esfera(f'Folhas{i}', (x, -1.1, 0.95), 0.5, (1, 1, 0.6), mat('Folhas', '#4cbb5a', rug=0.6)))
        p.append(esfera('PataPorta', (0, -0.4, 2.7), 0.25, (1, 0.3, 0.9), mat('PataDourada', DOURADO, metal=0.6, rug=0.3)))
    else:
        papelao = mat('Papelao', '#cfa36d', rug=0.8)
        for i, (x, y, s, r) in enumerate([(3.6, -1.1, 0.8, 10), (4.4, -0.9, 0.6, -15), (3.9, -1.2, 0.5, 30), (-4.0, -1.0, 0.7, 5)]):
            p.append(caixa(f'Caixote{i}', (x, y, 0.2 + s / 2 + (0.6 if i == 2 else 0)), (s, s, s), papelao, rot=(0, 0, R(r)), bevel=0.04))
        p.append(cilindro('Lixeira', (-3.2, -1.2, 0.65), 0.38, 0.9, mat('LixeiraVerde', '#4f7a5a', rug=0.5), bevel=0.05))
        p.append(esfera('SacoLixo', (-3.7, -1.4, 0.45), 0.4, (1, 1, 0.8), mat('SacoPreto', '#2f3138', rug=0.3, brilho=0.5)))
        lona = mat('Lona', '#9b8e74', rug=0.9)
        p.append(deformar_ruido(esfera('Lona', (4.2, 0.1, 0.4), 0.9, (1.3, 1, 0.6), lona), 0.15, 0.5))
    # poste e árvores
    p.append(cilindro('Poste', (-6.0, -2.6, 2.0), 0.1, 4.0, mat('Poste', '#3b4a6b', rug=0.4, brilho=0.4), bevel=0.02))
    p.append(esfera('Luminaria', (-6.0, -2.6, 4.1), 0.3, material=mat('Luz', '#fff2b0', emissao=4 if reformada else 0.2)))
    for i, (x, y) in enumerate([(6.3, 0.8), (-6.4, 1.5), (6.8, 3.5)]):
        p.append(cilindro(f'Tronco{i}', (x, y, 0.9), 0.18, 1.8, mat('Tronco', '#8a5a34', rug=0.7), bevel=0.04))
        for k in range(3):
            p.append(esfera(f'Copa{i}{k}', (x + random.uniform(-0.4, 0.4), y + random.uniform(-0.4, 0.4), 2.2 + k * 0.4), 0.9 - k * 0.15, material=mat('Copa', '#4cbb5a' if reformada else '#7a9a5a', rug=0.6, sss=0.1)))
    for i in range(6):
        p.append(esfera(f'Arbusto{i}', (-5 + i * 2.0 + random.uniform(-0.3, 0.3), 4.6, 0.4), 0.55, (1.3, 1, 0.8), mat('Arbusto', '#5cc46a' if reformada else '#83a066', rug=0.6)))
    return juntar('Clinica', p)


def clinica_antes():
    return clinica(False)


def clinica_depois():
    return clinica(True)


TRABALHOS = [
    ('gerador-curativos', 'geradores', armario_curativos, {}),
    ('gerador-remedios', 'geradores', farmacia, {}),
    ('gerador-petshop', 'geradores', prateleira_petshop, {}),
    ('pet-cachorro', 'pets', cachorro, {'giro': -12, 'elevacao': 12}),
    ('pet-gato', 'pets', gato, {'giro': -12, 'elevacao': 12}),
    ('pet-coelho', 'pets', coelho, {'giro': -12, 'elevacao': 12}),
    ('pet-hamster', 'pets', hamster, {'giro': -12, 'elevacao': 12}),
    ('pet-papagaio', 'pets', papagaio, {'giro': -12, 'elevacao': 12}),
    ('pet-tartaruga', 'pets', tartaruga, {'giro': -15, 'elevacao': 18}),
    ('vet-veterinaria', 'personagens', veterinaria, {'giro': -10, 'elevacao': 8, 'res': 768}),
    ('tile-caixa', 'tabuleiro', caixa_papelao, {'elevacao': 70, 'giro': 0, 'margem': 1.02}),
    ('tile-embalagem', 'tabuleiro', embalagem_plastico, {'elevacao': 70, 'giro': 0, 'margem': 1.02}),
    ('cena-clinica-antes', 'cenario', clinica_antes, {'elevacao': 30, 'giro': -35, 'res': 1024, 'amostras': 64, 'margem': 1.0}),
    ('cena-clinica-depois', 'cenario', clinica_depois, {'elevacao': 30, 'giro': -35, 'res': 1024, 'amostras': 64, 'margem': 1.0}),
]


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


TRABALHOS += [
    ('hud-moeda', 'hud', moeda, {'giro': -10, 'elevacao': 10, 'res': 256}),
    ('hud-energia', 'hud', raio, {'giro': -10, 'elevacao': 10, 'res': 256}),
    ('hud-estrela', 'hud', estrela, {'giro': -10, 'elevacao': 10, 'res': 256}),
]
