"""Leva o cenário do capítulo 1 (arte/blender/domicilio.py) para o jogo: cor, consertos e WebP, mais os pontos do mapa.

Uso: python arte/scripts/domicilio_jogo.py
"""
import json
import os

from PIL import Image, ImageDraw, ImageFilter

from mundo_jogo import colorir

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RENDERS = os.path.join(RAIZ, 'arte', 'renders', 'mundo', 'domicilio')
SAIDA = os.path.join(RAIZ, 'public', 'assets', 'mundo')

# as malhas simplificadas têm furos que saem pretos: cada caixa (px do render) ganha a cor da parede em volta
FUROS = [
    ((1235, 330, 1385, 435), (214, 168, 84)),
    ((1245, 1420, 1410, 1500), (214, 168, 84)),
    ((410, 555, 675, 705), (142, 120, 116)),
    ((1055, 1065, 1155, 1180), (164, 200, 206)),
    ((1115, 1185, 1150, 1240), (160, 206, 180)),
]


def tapar(im):
    rgb = im.convert('RGB')
    escuro = rgb.convert('L').point(lambda v: 255 if v < 26 else 0)
    for caixa, cor in FUROS:
        so = Image.new('L', im.size, 0)
        so.paste(escuro.crop(caixa).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)), caixa[:2])
        rgb.paste(cor, mask=so.filter(ImageFilter.GaussianBlur(1)))
    return rgb


def main():
    miolo = tapar(Image.open(os.path.join(RENDERS, 'cenario.png')))
    cima, baixo = (Image.open(os.path.join(RENDERS, f'margem-{n}.png')).convert('RGB') for n in ('cima', 'baixo'))
    cenario = Image.new('RGB', (miolo.width, cima.height + miolo.height + baixo.height))
    for im, y in ((cima, 0), (miolo, cima.height), (baixo, cima.height + miolo.height)):
        cenario.paste(im, (0, y))
    cenario = colorir(cenario.convert('RGBA')).convert('RGB')
    cenario.save(os.path.join(SAIDA, 'domicilio.webp'), 'WEBP', quality=84, method=5)
    for n in ('x-mais', 'x-menos', 'y-mais', 'y-menos'):
        im = colorir(Image.open(os.path.join(RENDERS, f'carro-{n}.png')).convert('RGBA'))
        im.save(os.path.join(SAIDA, f'carro-prata-{n}.webp'), 'WEBP', quality=88, alpha_quality=92, method=5)
    p = json.load(open(os.path.join(RENDERS, 'pontos.json')))
    xy = lambda v: f'{{ x: {v[0]}, y: {v[1]} }}'  # noqa: E731
    linhas = [
        '// Gerado por arte/scripts/domicilio_jogo.py a partir do render do Blender (arte/blender/domicilio.py). Não edite à mão.',
        '',
        '/** Esquinas da estrada, da entrada (embaixo) até a saída (no alto), em px lógicos da tela. */',
        f"export const ESQUINAS = [{', '.join(xy(e) for e in p['esquinas'])}];",
        '',
        '/** Onde o carro para, a porta de cada casa e o ponto mais alto dela (para o balão). */',
        'export const PARADAS = {',
        *[f"  {n}: {{ carro: {xy(v['carro'])}, porta: {xy(v['porta'])}, alto: {xy(v['alto'])} }}," for n, v in p['paradas'].items()],
        '} as const;',
        '',
    ]
    open(os.path.join(RAIZ, 'src', 'data', 'domicilio.ts'), 'w', encoding='utf-8').write('\n'.join(linhas))


if __name__ == '__main__':
    main()
