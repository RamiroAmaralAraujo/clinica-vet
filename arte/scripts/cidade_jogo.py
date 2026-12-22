"""Leva a cidade para o jogo: o chão em pedaços e as peças soltas (lugares dos minigames, casas, chafariz e enfeites de Natal).

Entrada: arte/renders/mundo/solo (chao_cidade.py) e arte/renders/mundo/pecas (cidade_pecas.py), de arte/blender.
Saída:   public/assets/mundo/solo-*.webp, public/assets/mundo/cidade-*.webp e src/data/cidadeArte.ts.
Onde cada peça fica no mapa é com src/data/cidadeLugares.ts.

Uso: python arte/scripts/cidade_jogo.py
"""
import json
import os
import re

from PIL import Image

from construcao_jogo import E, RENDERS
from mundo_jogo import CAMADAS, QUALIDADE, RAIZ, SAIDA, colorir, tapar_furos
from variar import CASAS, trocar

MUNDO = os.path.join(RAIZ, 'arte', 'renders', 'mundo')
TS = os.path.join(RAIZ, 'src', 'data', 'cidadeArte.ts')
FORA = {'casa-lojinha-a'}  # deste lado o modelo tem a vitrine quebrada
SOBRA = 5  # igual a chao_cidade.py


def peca(nome):
    pasta = os.path.join(MUNDO, 'pecas')
    info = json.load(open(os.path.join(pasta, nome + '.json')))
    im = Image.open(os.path.join(pasta, nome + '.png')).convert('RGBA')
    # a sombra bem fraca some aos poucos: sem isto sobra um retângulo cinza em volta da peça
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 12 else v if v > 60 else round((v - 12) * 1.25)))
    b = im.getbbox()
    b = (b[0] // E * E, b[1] // E * E, -(-b[2] // E) * E, -(-b[3] // E) * E)
    im = im.crop(b)
    if nome.startswith('casa-'):
        im = tapar_furos(im)
    return colorir(im), info['x'] + b[0] // E, info['y'] + b[1] // E, info


def main():
    proj = json.load(open(os.path.join(RENDERS, '_projecao.json')))
    cx, cy = proj['centro']
    mapa = json.load(open(os.path.join(CAMADAS, 'camadas.json')))['mapa']
    for f in os.listdir(SAIDA):  # as imagens da rodada anterior
        if re.match(r'(solo|cidade)-.*\.webp$', f):
            os.remove(os.path.join(SAIDA, f))
    linhas, solo, px = [], [], 0
    for arq in sorted(os.listdir(os.path.join(MUNDO, 'pecas'))):
        if not arq.endswith('.json'):
            continue
        nome = arq[:-5]
        if nome in FORA:
            continue
        im, x, y, info = peca(nome)
        w, h = im.width // E, im.height // E
        for novo, regras in [(nome, None)] + [(f'casa-{n[:-1]}{letra}', r) for (n, letra), r in CASAS.items() if f'casa-{n}' == nome]:
            pronta = trocar(im, regras) if regras else im
            pronta.save(os.path.join(SAIDA, f'cidade-{novo}.webp'), 'WEBP', quality=QUALIDADE, alpha_quality=90, method=5)
            px += im.width * im.height
            linhas.append(f"  '{novo}': {{ dx: {round(x - cx, 1)}, dy: {round(y - cy, 1)}, w: {w}, h: {h}, alto: {round(info['alto'] * -proj['uz'], 1)} }},")
    nomes = sorted(f[5:-4] for f in os.listdir(os.path.join(MUNDO, 'solo')) if f.endswith('.png'))
    nc, nl = (max(int(n.split('-')[k]) for n in nomes) + 1 for k in (0, 1))
    lw, lh = mapa['w'] / nc, mapa['h'] / nl
    for n in nomes:
        i, j = map(int, n.split('-'))
        im = colorir(Image.open(os.path.join(MUNDO, 'solo', f'solo-{n}.png')).convert('RGBA')).convert('RGB')
        im.save(os.path.join(SAIDA, f'solo-{n}.webp'), 'WEBP', quality=84, method=5)
        px += im.width * im.height
        solo.append(f"  'solo-{n}': {{ x: {mapa['x'] + lw * i - SOBRA:g}, y: {mapa['y'] + lh * j - SOBRA:g}, w: {lw + 2 * SOBRA:g}, h: {lh + 2 * SOBRA:g} }},")
    open(TS, 'w', encoding='utf-8', newline='\n').write('\n'.join([
        '// Gerado por arte/scripts/cidade_jogo.py a partir de arte/blender/cidade_pecas.py e chao_cidade.py. Não edite à mão.',
        "import type { ArteObjeto } from './construcaoArte';",
        '',
        '/** O chão da cidade em pedaços (px lógicos). Um passa por cima da beirada do outro. */',
        'export const SOLO: Record<string, { x: number; y: number; w: number; h: number }> = {', *solo, '};',
        '',
        '/** Peças soltas da cidade: do pé (no meio da pegada) até o canto da imagem, tamanho e altura, em px lógicos. */',
        'export const ARTE_CIDADE: Record<string, ArteObjeto> = {', *linhas, '};', '']))
    print(len(linhas), 'peças,', len(solo), 'pedaços de chão,', round(px * 4 / 1e6), 'MB na memória do celular (antes da redução da publicação)')


if __name__ == '__main__':
    main()
