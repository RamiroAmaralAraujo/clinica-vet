"""Prepara os objetos do modo construção para o jogo.

Recorta cada render de arte/blender/construcao_sprites.py, dá a mesma cor viva do resto do mapa, salva em WebP em
public/assets/mundo/obj-*.webp e gera src/data/construcaoArte.ts (tamanho, encaixe e a projeção do chão).

Uso: python3 arte/scripts/construcao_jogo.py
"""
import json
import os

from PIL import Image

from mundo_jogo import QUALIDADE, RAIZ, SAIDA, colorir

RENDERS = os.path.join(RAIZ, 'arte', 'renders', 'mundo', 'construcao')
TS = os.path.join(RAIZ, 'src', 'data', 'construcaoArte.ts')
E = 2  # px de textura por px lógico


def preparar(nome):
    """Imagem recortada e o canto dela no mapa, em px lógicos."""
    info = json.load(open(os.path.join(RENDERS, nome + '.json')))
    im = Image.open(os.path.join(RENDERS, nome + '.png')).convert('RGBA')
    # a sombra bem fraca some aos poucos: sem isto sobra um retângulo cinza em volta do objeto
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 10 else v if v > 60 else round((v - 10) * 1.2)))
    b = im.getbbox()
    b = (b[0] // E * E, b[1] // E * E, -(-b[2] // E) * E, -(-b[3] // E) * E)
    return colorir(im.crop(b)), info['x'] + b[0] // E, info['y'] + b[1] // E, info


def main():
    proj = json.load(open(os.path.join(RENDERS, '_projecao.json')))
    cx, cy = proj['centro']
    objs, chaos = [], []
    for arq in sorted(os.listdir(RENDERS)):
        nome = arq[:-5]
        if not arq.endswith('.json') or nome.startswith(('_', 'mato-', 'natal')):  # esses são de enfeites_cidade.py
            continue
        im, x, y, info = preparar(nome)
        chao = nome.startswith('chao-')
        im.save(os.path.join(SAIDA, f"{'' if chao else 'obj-'}{nome}.webp"), 'WEBP', quality=QUALIDADE, alpha_quality=90, method=5)
        w, h = im.width // E, im.height // E
        if chao:
            chaos.append(f"  '{nome}': {{ x: {x}, y: {y}, w: {w}, h: {h} }},")
        else:
            objs.append(f"  '{nome}': {{ dx: {round(x - cx, 1)}, dy: {round(y - cy, 1)}, w: {w}, h: {h}, alto: {round(info['alto'] * -proj['uz'], 1)} }},")
    p = {k: [round(v, 4) for v in proj[k]] for k in ('origem', 'ux', 'uy')}
    par = lambda v: f'{{ x: {v[0]}, y: {v[1]} }}'  # noqa: E731
    open(TS, 'w', encoding='utf-8', newline='\n').write('\n'.join([
        '// Gerado por arte/scripts/construcao_jogo.py a partir de arte/blender/construcao_sprites.py. Não edite à mão.',
        "import { ARTE_HISTORIA } from './construcaoArteHistoria';",
        '',
        '/** Projeção do chão: onde cai o ponto (0, 0) do mundo no mapa e quanto cada unidade anda na tela (px lógicos). */',
        f"export const PROJECAO = {{ origem: {par(p['origem'])}, ux: {par(p['ux'])}, uy: {par(p['uy'])} }};",
        '',
        'export interface ArteObjeto {',
        '  dx: number; // do meio da pegada até o canto de cima à esquerda da imagem (px lógicos)',
        '  dy: number;',
        '  w: number;',
        '  h: number;',
        '  alto: number; // altura do objeto na tela, para o balão ficar em cima dele',
        '}',
        '',
        '/** Imagens dos objetos: "<objeto>-<giro>". */',
        'export const ARTE_OBJETOS: Record<string, ArteObjeto> = {', *objs, '  ...ARTE_HISTORIA,', '};',
        '',
        '/** O terreno vazio, antes e depois do jardim. */',
        'export const CHAO: Record<string, { x: number; y: number; w: number; h: number }> = {', *chaos, '};', '']))
    print(len(objs), 'objetos', len(chaos), 'chãos')


if __name__ == '__main__':
    main()
