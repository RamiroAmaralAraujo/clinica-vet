"""Monta uma prévia do mapa inteiro empilhando as camadas como o jogo faz (chão atrás, depois pela base).

Uso: py -3 arte/scripts/mundo_previa.py [estado]
  estado = depois (padrão: tudo reformado) ou antes (terreno largado)
Saída: arte/renders/mundo/previa-cidade-<estado>.png (em 1x, com o retângulo da área da câmera).
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageEnhance

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CAMADAS = os.path.join(RAIZ, 'arte', 'renders', 'mundo', 'camadas')

DEPOIS_FORA = ('-velha', '-seca', '-seco', 'chao-seco', 'entulho')
ANTES_FORA = ('-nova', '-verde', '-flor', 'chao-verde', 'parquinho', 'piscina', 'banco', 'van')


def main():
    estado = sys.argv[1] if len(sys.argv) > 1 else 'depois'
    fora = DEPOIS_FORA if estado == 'depois' else ANTES_FORA
    d = json.load(open(os.path.join(CAMADAS, 'camadas.json')))
    e = d.get('escala', 1)
    w, h = d['tamanho']
    tela = Image.new('RGBA', (w * e, h * e), (160, 210, 245, 255))
    itens = []
    for nome, c in d['camadas'].items():
        if any(f in nome for f in fora):
            continue
        ordem = -1e9 if nome == 'cidade-chao' else -1e8 if nome.startswith('chao-') else c.get('base', 0)
        itens.append((ordem, nome, c))
    for _, nome, c in sorted(itens):
        im = Image.open(os.path.join(CAMADAS, nome + '.png')).convert('RGBA')
        tela.alpha_composite(im, (round(c['x'] * e), round(c['y'] * e)))
    tela = ImageEnhance.Color(tela).enhance(1.2)
    tela = ImageEnhance.Contrast(tela).enhance(1.06)
    tela = tela.resize((w, h), Image.LANCZOS)
    a = d.get('area_camera')
    if a:
        ImageDraw.Draw(tela).rectangle((a['x'], a['y'], a['x'] + a['w'], a['y'] + a['h']), outline=(255, 40, 120, 255), width=3)
    saida = os.path.join(RAIZ, 'arte', 'renders', 'mundo', f'previa-cidade-{estado}.png')
    tela.convert('RGB').save(saida)
    print(saida)


if __name__ == '__main__':
    main()
