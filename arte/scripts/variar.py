"""Troca as cores das pessoas, dos cães e dos carros da cidade: mais gente e mais carros diferentes com os mesmos modelos.

Cada regra pega um pedaço das cores da imagem (matiz de `de` a `ate`, em graus, com saturação e brilho mínimos e máximos)
e leva para outra cor, guardando as sombras.
"""
import numpy as np
from PIL import Image


def _hsv(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = np.where(mx - mn < 1e-6, 1e-6, mx - mn)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h % 360, np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0), mx


def _rgb(h, s, v):
    k = (np.array([5.0, 3.0, 1.0]) + h[..., None] / 60) % 6
    return v[..., None] * (1 - s[..., None] * np.clip(np.minimum(k, 4 - k), 0, 1))


def _dentro(x, a, b, borda):
    return np.clip((x - a) / borda + 0.5, 0, 1) * np.clip((b - x) / borda + 0.5, 0, 1)


def trocar(im, regras):
    """`regras`: lista de dict(de, ate, s=(min, max), v=(min, max), h=novo matiz, ks=fator da saturação, kv=fator do brilho, alt=(topo, base) da figura)."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    rgb = a[..., :3]
    h, s, v = _hsv(rgb)
    out = rgb.copy()
    y = np.linspace(0, 1, a.shape[0])[:, None]
    for r in regras:
        meio = (r['de'] + r['ate']) / 2
        d = (h - meio + 180) % 360 - 180
        larg = (r['ate'] - r['de']) / 2
        m = _dentro(d, -larg, larg, 8) * _dentro(s, *r.get('s', (0.25, 1.5)), 0.12) * _dentro(v, *r.get('v', (-1, 2)), 0.12)
        if 'alt' in r:
            m = m * _dentro(y, *r['alt'], 0.03)
        novo = _rgb(np.full_like(h, r['h']) + d * 0.3 if 'h' in r else h, np.clip(s * r.get('ks', 1), 0, 1), np.clip(v * r.get('kv', 1), 0, 1))
        if 'tinta' in r:
            novo = v[..., None] * np.array(r['tinta'], np.float32)
        out = out * (1 - m[..., None]) + novo * m[..., None]
    a[..., :3] = np.clip(out, 0, 1)
    return Image.fromarray((a * 255 + 0.5).astype(np.uint8), 'RGBA')


# ---------------------------------------------------------------- receitas

PELE = dict(de=8, ate=40, s=(0.2, 0.62), v=(0.35, 2))
MORENA, NEGRA = dict(PELE, ks=1.18, kv=0.74), dict(PELE, ks=1.25, kv=0.52)

# o Ramiro tem a pele clara; a do modelo da Meshy saiu alaranjada
RAMIRO = [dict(de=0, ate=40, s=(0.3, 1.5), v=(0.42, 2), h=22, ks=0.66, kv=1.06)]

# nome da variante: regras. As cores de origem são as dos modelos da Meshy (arte/meshy/README.md)
GENTE = {
    'pedestre-1': {  # avó: casaco lilás, saia verde-água
        'b': [dict(de=255, ate=330, s=(0.12, 1.5), h=350, ks=2.0, kv=0.95), dict(de=165, ate=205, h=225, ks=1.0, kv=0.9)],
        'c': [dict(de=255, ate=330, s=(0.12, 1.5), h=150, ks=1.7, kv=0.92), dict(de=165, ate=205, h=285, ks=0.8), MORENA],
    },
    'pedestre-2': {  # rapaz: moletom amarelo, calça azul, tênis vermelho
        'b': [dict(de=33, ate=68, s=(0.64, 1.5), h=212, ks=0.85, kv=0.95), dict(de=195, ate=235, h=30, ks=0.35, kv=1.25)],
        'c': [dict(de=33, ate=68, s=(0.64, 1.5), h=352, ks=0.85, kv=0.92), dict(de=195, ate=235, h=230, ks=0.7, kv=0.6)],
        'd': [dict(de=33, ate=68, s=(0.64, 1.5), h=150, ks=0.75, kv=0.82), dict(de=195, ate=235, h=40, ks=0.6, kv=1.3)],
    },
    'pedestre-3': {  # menina: camiseta laranja, jardineira azul, mochila turquesa
        'b': [dict(de=165, ate=195, s=(0.35, 1.5), h=330, ks=0.8, kv=1.05), dict(de=200, ate=235, h=275, ks=0.75), dict(de=14, ate=36, s=(0.72, 1.5), h=52)],
        'c': [dict(de=165, ate=195, s=(0.35, 1.5), h=45, ks=1.0, kv=1.2), dict(de=200, ate=235, h=0, ks=0.95), dict(de=14, ate=36, s=(0.72, 1.5), h=190, ks=0.7), MORENA],
    },
    'pedestre-4': {  # moço: camisa verde, cabelo ruivo, bermuda bege
        'b': [dict(de=70, ate=150, h=265, ks=0.9, kv=1.25), dict(de=-12, ate=34, s=(0.64, 1.5), alt=(0, 0.45), h=24, ks=0.7, kv=0.42)],
        'c': [dict(de=70, ate=150, h=22, ks=1.1, kv=1.6), dict(de=-12, ate=34, s=(0.64, 1.5), alt=(0, 0.45), h=20, ks=0.5, kv=0.24), NEGRA],
        'd': [dict(de=70, ate=150, h=195, ks=1.0, kv=1.45), dict(de=-12, ate=34, s=(0.64, 1.5), alt=(0, 0.45), h=44, ks=0.8, kv=1.05)],
    },
    'passeio-1-pessoa': {  # moça: rabo de cavalo loiro, blusa rosa, calça roxa
        'b': [dict(de=295, ate=358, s=(0.35, 1.5), h=190, ks=0.85), dict(de=255, ate=300, h=225, ks=0.8, kv=0.85), dict(de=20, ate=40, s=(0.6, 1.5), h=22, ks=0.75, kv=0.36), dict(de=37, ate=70, s=(0.12, 1.5), alt=(0, 0.42), h=22, ks=0.75, kv=0.36), MORENA],
        'c': [dict(de=295, ate=358, s=(0.35, 1.5), h=95, ks=0.75), dict(de=255, ate=300, h=330, ks=0.7, kv=0.95), dict(de=20, ate=40, s=(0.6, 1.5), h=14, ks=1.0, kv=0.72), dict(de=37, ate=70, s=(0.12, 1.5), alt=(0, 0.42), h=14, ks=1.0, kv=0.72)],
    },
    'passeio-2-pessoa': {  # senhor: boné e camisa azuis, calça marrom
        'b': [dict(de=190, ate=230, h=0, ks=1.15, kv=0.9)],
        'c': [dict(de=190, ate=230, h=135, ks=0.8, kv=0.85), NEGRA],
    },
}
CAES = {  # o poodle branco tinge fácil
    'passeio-1-cao': {'b': [dict(de=-20, ate=380, s=(-1, 0.42), tinta=(0.42, 0.27, 0.19))], 'c': [dict(de=-20, ate=380, s=(-1, 0.42), tinta=(0.42, 0.42, 0.5))]},
    'passeio-2-cao': {'b': [dict(de=15, ate=50, s=(0.3, 1.5), h=20, ks=0.95, kv=0.62)], 'c': [dict(de=15, ate=50, s=(0.3, 1.5), h=38, ks=0.4, kv=1.05)]},
}
CARROS = {
    'carro-1': ((352, 372), {'azul': (214, 0.92, 0.95), 'verde': (138, 0.75, 0.78), 'rosa': (332, 0.6, 1.1), 'roxo': (268, 0.7, 0.95), 'laranja': (24, 1.0, 1.05)}),
    'carro-2': ((30, 60), {'verde': (150, 0.62, 0.85), 'azul': (200, 0.72, 0.95), 'vermelho': (2, 0.88, 0.9), 'lilas': (276, 0.5, 0.98)}),
    'carro-3': ((165, 200), {'amarelo': (46, 0.95, 1.25), 'vinho': (345, 0.85, 0.85), 'creme': (40, 0.32, 1.3), 'azul': (222, 0.95, 1.05), 'grafite': (230, 0.22, 0.55)}),
}

# casas com outra pintura (peça de origem, letra nova): paredes e telhado trocam de cor
CASAS = {
    ('casa-azul-b', 'c'): [dict(de=165, ate=225, s=(0.12, 1.5), h=345, ks=0.95, kv=1.12), dict(de=-14, ate=14, s=(0.6, 1.5), h=262, ks=0.62, kv=0.85)],
    ('casa-azul-a', 'd'): [dict(de=165, ate=225, s=(0.12, 1.5), h=48, ks=1.15, kv=1.15), dict(de=-14, ate=14, s=(0.6, 1.5), h=165, ks=0.85, kv=0.72)],
    ('casa-amarela-a', 'c'): [dict(de=34, ate=56, s=(0.45, 1.5), v=(0.45, 2), h=268, ks=0.45, kv=1.0), dict(de=185, ate=225, s=(0.4, 1.5), h=352, ks=0.85, kv=1.15)],
    ('casa-amarela-b', 'd'): [dict(de=34, ate=56, s=(0.45, 1.5), v=(0.45, 2), h=172, ks=0.5, kv=1.0), dict(de=185, ate=225, s=(0.4, 1.5), h=24, ks=0.95, kv=1.25)],
    ('predio-a', 'c'): [dict(de=2, ate=24, s=(0.5, 1.5), v=(0.5, 2), h=208, ks=0.68, kv=0.95)],
    ('predio-b', 'd'): [dict(de=2, ate=24, s=(0.5, 1.5), v=(0.5, 2), h=44, ks=0.72, kv=1.05)],
    ('lojinha-b', 'c'): [dict(de=100, ate=185, s=(0.1, 1.5), v=(0.5, 2), h=335, ks=1.0, kv=1.05), dict(de=100, ate=185, s=(0.1, 0.5), alt=(-1, 0.6), h=335, ks=1.0)],
    ('padaria-a', 'c'): [dict(de=0, ate=20, s=(0.62, 1.5), v=(0.5, 2), alt=(-1, 0.52), h=205, ks=0.72, kv=0.95)],
}


def regras_do_carro(nome, cor):
    (de, ate), cores = CARROS[nome]
    h, ks, kv = cores[cor]
    return [dict(de=de, ate=ate, s=(0.42, 1.5), h=h, ks=ks, kv=kv, alt=(0.2, 1.2) if nome == "carro-2" else (-1, 2))]
