"""Prepara os personagens da história (e as expressões extras da Fabrine) direto para o jogo.

Entrada: arte/ia/escolhidas/<id>-recorte.png (sem fundo, vindo do gerar.py ou do variar.py).
Saída: public/assets/personagens/<id>.png (800 px de altura) e <id>-rosto.png (192x192, rosto e ombros).
O recorte do rosto vem de ajustes.json ("<id>_rosto": [x0, y0, x1]: quadrado de x0 a x1 na largura, a partir de y0 na altura).

Uso: python arte/ia/finalizar_historia.py lurdes antonio bia teo fabrine-surpresa fabrine-pensativa
"""
import json
import os
import sys

from PIL import Image

from finalizar import AJUSTES, AQUI, RAIZ, aparar, limpar_borda

DESTINO = os.path.join(RAIZ, 'public', 'assets', 'personagens')
ALTURA = 800
ROSTO = 192


def main():
    ajustes = json.load(open(AJUSTES)) if os.path.exists(AJUSTES) else {}
    os.makedirs(DESTINO, exist_ok=True)
    for nome in sys.argv[1:]:
        im = limpar_borda(Image.open(os.path.join(AQUI, 'escolhidas', f'{nome}-recorte.png')).convert('RGBA'))
        im = aparar(im, quadrado=False)
        corpo = im.resize((round(im.width * ALTURA / im.height), ALTURA), Image.LANCZOS)
        corpo.save(os.path.join(DESTINO, f'{nome}.png'), optimize=True)
        # recorte quadrado: x0 e x1 em frações da largura, y0 em fração da altura
        x0, y0, x1 = ajustes.get(f'{nome}_rosto', [0.1, 0.0, 0.9])[:3]
        w, h = im.size
        lado = int((x1 - x0) * w)
        topo = int(y0 * h)
        quadro = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
        quadro.paste(im.crop((int(x0 * w), topo, int(x0 * w) + lado, topo + lado)), (0, 0))
        rosto = quadro
        rosto.resize((ROSTO, ROSTO), Image.LANCZOS).save(os.path.join(DESTINO, f'{nome}-rosto.png'), optimize=True)
        print('ok', nome, corpo.size)


if __name__ == '__main__':
    main()
