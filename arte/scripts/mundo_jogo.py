"""Prepara o mini mundo para o jogo.

- Recorta cada camada de arte/renders/mundo/camadas (sobra transparente fora) e salva em WebP em public/assets/mundo/.
  Os renders saem em 2x (ESCALA_ARTE px de textura por px lógico do mapa); posições e tamanhos no .ts ficam em px lógicos.
- Dá mais cor a tudo (saturação e contraste), como pede o guia de estilo: cores vivas e alegres.
- Fecha os furos das malhas simplificadas (telhados de laje e paredes que saem pretos).
- Monta as folhas de animação dos pedestres, passeios com cães e carros, a partir de arte/blender/cidade_sprites.py.
  As da Fabrine e do mascote ficam em personagens_folhas.py.
- Gera src/data/mundoCamadas.ts com camadas, pontos, folhas, área da câmera e as pontas da guia.

Uso: py -3 arte/scripts/mundo_jogo.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

from variar import CAES, CARROS, GENTE, regras_do_carro, trocar, RAMIRO

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CAMADAS = os.path.join(RAIZ, 'arte', 'renders', 'mundo', 'camadas')
PREVIAS = os.path.join(RAIZ, 'arte', 'meshy', 'previas')
CIDADE = os.path.join(PREVIAS, 'cidade')
SAIDA = os.path.join(RAIZ, 'public', 'assets', 'mundo')
TS = os.path.join(RAIZ, 'src', 'data', 'mundoCamadas.ts')

QUALIDADE = 86
SATURACAO = 1.2
CONTRASTE = 1.06
MAX_LADO = 4096  # maior textura que o iPhone aceita

# Alturas das folhas em px de textura (o jogo divide por ESCALA_ARTE)
ALTURA_PEDESTRE = 150  # adulto de referência (pedestre-2); os outros guardam a proporção do Blender
ESCALA_CARRO = 0.71    # carros um pouco menores que a escala dos pedestres: cabem na faixa da rua do mapa

# Personagens da cidade: (nome, é carro?)
CIDADE_NOMES = [('pedestre-1', False), ('pedestre-2', False), ('pedestre-3', False), ('pedestre-4', False),
                ('passeio-1-pessoa', False), ('passeio-1-cao', False), ('passeio-2-pessoa', False), ('passeio-2-cao', False),
                # de chapéu e, na festa de Natal, de gorro (o nome com "-natal" só aparece nela)
                ('pedestre-1-chapeu', False), ('pedestre-4-chapeu', False), ('pedestre-3-touca', False),
                ('pedestre-1-natal', False), ('pedestre-2-natal', False), ('pedestre-3-natal', False), ('pedestre-4-natal', False), ('passeio-1-natal-pessoa', False),
                ('ramiro', False),  # o namorado da Fabrine, na calçada da clínica
                ('carro-1', True), ('carro-2', True), ('carro-3', True)]
SENTIDOS = ('desce', 'sobe')


def colorir(im):
    """Mais saturação e contraste, sem mexer na transparência."""
    a = im.getchannel('A')
    rgb = ImageEnhance.Color(im.convert('RGB')).enhance(SATURACAO)
    rgb = ImageEnhance.Contrast(rgb).enhance(CONTRASTE)
    out = rgb.convert('RGBA')
    out.putalpha(a)
    return out


def tapar_furos(im):
    """Pinta os buracos pretos com a cor do que está em volta, um pouco mais escura (parece laje na sombra)."""
    a = np.asarray(im).astype(np.float32)
    rgb, alfa = a[..., :3], a[..., 3]
    furo = Image.fromarray(((rgb.max(axis=2) < 14) & (alfa > 200)).astype(np.uint8) * 255)
    # abre e fecha: só buraco de verdade, não fresta nem contorno de janela
    furo = furo.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(9))
    if not furo.getbbox():
        return im
    m = np.asarray(furo.filter(ImageFilter.GaussianBlur(1))).astype(np.float32)[..., None] / 255
    peso = Image.fromarray(((m[..., 0] < 0.05) & (alfa > 200)).astype(np.uint8) * 255)
    borra = ImageFilter.GaussianBlur(45)
    p = np.asarray(peso.filter(borra)).astype(np.float32)[..., None] / 255 + 1e-3
    base = np.asarray(peso)[..., None] / 255
    cor = np.dstack([np.asarray(Image.fromarray((rgb[..., k] * base[..., 0]).astype(np.uint8)).filter(borra)) for k in range(3)]) / p
    r, g, b = cor[..., 0:1], cor[..., 1:2], cor[..., 2:3]
    m = m * ((b > 0.5 * g) | (r > 1.15 * g))  # no meio do verde é sombra de árvore, não furo
    out = a.copy()
    out[..., :3] = rgb * (1 - m) + np.clip(cor * 0.8, 0, 255) * m
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def camadas():
    dados = json.load(open(os.path.join(CAMADAS, 'camadas.json')))
    e = dados.get('escala', 1)
    out = {}
    for nome, info in sorted(dados['camadas'].items()):
        if nome == 'entulho':
            continue  # virou o mato alto de enfeites_cidade.py
        im = Image.open(os.path.join(CAMADAS, nome + '.png')).convert('RGBA')
        # sombra quase transparente vira transparente de vez (recorte menor)
        a = im.getchannel('A').point(lambda v: 0 if v < 6 else v)
        im.putalpha(a)
        bb = im.getbbox()
        # recorte em múltiplos da escala: a posição em px lógicos fica inteira
        bb = (bb[0] // e * e, bb[1] // e * e, -(-bb[2] // e) * e, -(-bb[3] // e) * e)
        im = colorir(tapar_furos(im.crop(bb)))
        assert max(im.size) <= MAX_LADO, f'{nome} passou de {MAX_LADO} px: {im.size}'
        im.save(os.path.join(SAIDA, f'{nome}.webp'), 'WEBP', quality=QUALIDADE, alpha_quality=90, method=5)
        c = {'x': info['x'] + bb[0] // e, 'y': info['y'] + bb[1] // e, 'w': im.width // e, 'h': im.height // e}
        if 'base' in info:
            c['base'] = info['base']
        out[nome] = c
    return dados['mapa'], dados['pontos'], out, e, dados['area_camera']


def variantes(nome, carro):
    """(nome da folha, regras de cor) de cada figurante: ele mesmo e as versões com outras cores (variar.py).

    De chapéu ou gorro, a roupa também muda: senão a mesma pessoa aparece duas vezes na rua."""
    if carro:
        return [(nome, None)] + [(f'{nome}-{cor}', regras_do_carro(nome, cor)) for cor in CARROS[nome][1]]
    if nome == 'ramiro':
        return [(nome, RAMIRO)]
    if nome == 'passeio-1-natal-pessoa':
        return [(nome, GENTE['passeio-1-pessoa']['b']), ('passeio-2-natal-pessoa', None)]
    extra = next((k for k in ('-natal', '-chapeu', '-touca') if nome.endswith(k)), None)
    if extra:
        base = GENTE[nome.replace(extra, '')]
        return [(nome, None), (f'{nome}-b', base['b'])] if extra == '-natal' else [(nome, base['c'])]
    if nome.startswith('passeio-'):  # a letra vem antes de -pessoa e -cao: os dois formam o par
        n, parte = nome.rsplit('-', 1)
        cores = (GENTE if parte == 'pessoa' else CAES)[nome]
        return [(nome, None)] + [(f'{n}-{k}-{parte}', r) for k, r in cores.items()]
    return [(nome, None)] + [(f'{nome}-{k}', r) for k, r in GENTE.get(nome, {}).items()]


def _quadros(nome, sentido, carro):
    if carro:
        return [f'{nome}-{sentido}.png']
    return [f'{nome}-{sentido}-{i:02d}.png' for i in range(1, 9)]


def _escala_pedestre():
    """Fator que deixa o adulto de referência (pedestre-2) com ALTURA_PEDESTRE px; vale para todos (mesma câmera)."""
    ims = [Image.open(os.path.join(CIDADE, a)).convert('RGBA') for a in _quadros('pedestre-2', 'sobe', False)]
    pe = json.load(open(os.path.join(CIDADE, 'pedestre-2.json')))['pontos']['sobe'][0]['pe']
    topo = min(im.getbbox()[1] for im in ims)
    return ALTURA_PEDESTRE / (pe[1] - topo)


def folhas_cidade():
    """Pedestres, cães e carros: um recorte por personagem, igual nos dois sentidos.

    ORIGEM diz onde fica, no quadro, o ponto do chão sob o personagem (o meio do carro): use como setOrigin e
    como ponto de profundidade. GUIA dá a mão e a coleira em px de textura a partir desse ponto."""
    meta, guia, origem = {}, {}, {}
    ref = _escala_pedestre()
    for nome, carro in CIDADE_NOMES:
        k_esc = ref * (ESCALA_CARRO if carro else 1.0)
        ims = {s: [Image.open(os.path.join(CIDADE, a)).convert('RGBA') for a in _quadros(nome, s, carro)] for s in SENTIDOS}
        pts = json.load(open(os.path.join(CIDADE, nome + '.json')))
        pe_x, pe_y = pts['pontos']['sobe'][0]['pe']
        caixas = [im.getbbox() for lst in ims.values() for im in lst]
        x0, y0 = min(b[0] for b in caixas) - 2, min(b[1] for b in caixas) - 2
        x1, y1 = max(b[2] for b in caixas) + 2, max(max(b[3] for b in caixas) + 2, pe_y + 2)
        fw = round((x1 - x0) * k_esc)
        fh = round((y1 - y0) * k_esc)
        for s in SENTIDOS:
            lst = ims[s]
            folha = Image.new('RGBA', (fw * len(lst), fh))
            for i, im in enumerate(lst):
                q = colorir(im.crop((x0, y0, x1, y1)).resize((fw, fh), Image.LANCZOS))
                folha.alpha_composite(q, (i * fw, 0))
            for novo, regras in variantes(nome, carro):
                chave = f'{novo}-{s}'
                pronta = trocar(folha, regras) if regras else folha
                pronta.save(os.path.join(SAIDA, f'{chave}.webp'), 'WEBP', quality=90, alpha_quality=95, method=5)
                meta[chave] = {'w': fw, 'h': fh, 'quadros': len(lst)}
                origem[chave] = {'x': round((pe_x - x0) / (x1 - x0), 3), 'y': round((pe_y - y0) / (y1 - y0), 3)}
                # ponta da guia: a mão do lado da câmera (sobe = direita, desce = esquerda) ou o pescoço do cão
                if nome.startswith('passeio-'):
                    k = 'coleira' if nome.endswith('-cao') else ('dir' if s == 'sobe' else 'esq')
                    ps = [p[k] for p in pts['pontos'][s] if k in p]
                    mx = sum(p[0] for p in ps) / len(ps)
                    my = sum(p[1] for p in ps) / len(ps)
                    guia[chave] = {'x': round((mx - pe_x) * k_esc, 1), 'y': round((my - pe_y) * k_esc, 1)}
    return meta, guia, origem


def icones():
    im = Image.open(os.path.join(PREVIAS, 'mapa', 'maca-vet.png')).convert('RGBA')
    im = colorir(im.crop(im.getbbox()))
    im.thumbnail((400, 400), Image.LANCZOS)
    im.save(os.path.join(SAIDA, 'icone-maca.webp'), 'WEBP', quality=90, alpha_quality=95)


def main():
    os.makedirs(SAIDA, exist_ok=True)
    mapa, pontos, cam, escala, area = camadas()
    meta, guia, origem = folhas_cidade()
    icones()
    linhas = [
        '// Gerado por arte/scripts/mundo_jogo.py a partir dos renders do Blender (arte/blender/mundo_camadas.py). Não edite à mão.',
        '',
        '/** Px de textura por px lógico do mapa: as imagens do mundo vêm em 2x (nítidas em tela retina). */',
        f'export const ESCALA_ARTE = {escala};',
        '',
        'export interface Camada {',
        '  x: number; // canto de cima à esquerda no mapa (px lógicos)',
        '  y: number;',
        '  w: number; // tamanho na tela (px lógicos); a imagem tem w * ESCALA_ARTE px',
        '  h: number;',
        '  base?: number; // altura na tela do pé do objeto: quem tem base maior fica na frente',
        '}',
        '',
        '/** A cidade inteira, em px lógicos. O (0, 0) fica perto da clínica: ela cresce para os quatro lados. */',
        f"export const MAPA = {{ x: {mapa['x']}, y: {mapa['y']}, w: {mapa['w']}, h: {mapa['h']} }};",
        '',
        '/** Região do mapa que a câmera pode mostrar (px lógicos); a cidade continua além dela por todos os lados. */',
        f"export const AREA_CAMERA = {{ x: {area['x']}, y: {area['y']}, w: {area['w']}, h: {area['h']} }};",
        '',
        'export const CAMADAS: Record<string, Camada> = {',
    ]
    for n, c in cam.items():
        campos = ', '.join(f'{k}: {v}' for k, v in c.items())
        linhas.append(f"  '{n}': {{ {campos} }},")
    linhas += ['};', '',
               '/** Pontos do mapa em px lógicos: caminho da Fabrine e pontas dos ícones (ruas e calçadas estão em src/core/cidade.ts). */',
               'export const PONTOS: Record<string, { x: number; y: number }> = {']
    for n, (x, y) in pontos.items():
        linhas.append(f"  '{n}': {{ x: {x}, y: {y} }},")
    linhas += ['};', '',
               '/** Folhas de animação (quadros lado a lado), em px de textura: na tela, divida por ESCALA_ARTE. */',
               'export const FOLHAS: Record<string, { w: number; h: number; quadros: number }> = {']
    for n, m in meta.items():
        linhas.append(f"  '{n}': {{ w: {m['w']}, h: {m['h']}, quadros: {m['quadros']} }},")
    linhas += ['};', '',
               '/** Pedestres, cães e carros: onde fica no quadro o ponto do chão sob eles (fração da largura e da altura; use em setOrigin). */',
               'export const ORIGEM: Record<string, { x: number; y: number }> = {']
    for n, p in origem.items():
        linhas.append(f"  '{n}': {{ x: {p['x']}, y: {p['y']} }},")
    linhas += ['};', '',
               '/** Onde prender a guia dos passeios: mão da pessoa e coleira do cão, em px de textura a partir do ponto de ORIGEM (y negativo = para cima). */',
               'export const GUIA: Record<string, { x: number; y: number }> = {']
    for n, p in guia.items():
        linhas.append(f"  '{n}': {{ x: {p['x']}, y: {p['y']} }},")
    linhas += ['};', '']
    open(TS, 'w', encoding='utf-8', newline='\n').write('\n'.join(linhas))
    total = sum(os.path.getsize(os.path.join(SAIDA, f)) for f in os.listdir(SAIDA))
    print(f'{len(cam)} camadas, {len(meta)} folhas, {total / 1e6:.1f} MB em {SAIDA}')


if __name__ == '__main__':
    main()
