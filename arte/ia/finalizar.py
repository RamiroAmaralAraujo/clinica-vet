"""Prepara as ilustrações escolhidas para o jogo.

Entrada: arte/ia/escolhidas/<nome>-recorte.png (sem fundo, vindo do gerar.py).
Saída: arte/renders/personagens/fabrine.png, fabrine-rosto.png e arte/renders/pets/pet-<nome>.png.
Depois rode arte/scripts/otimizar.py para gerar as versões do jogo em public/assets.

Uso: python arte/ia/finalizar.py
"""
import json
import os

from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
RENDERS = os.path.join(RAIZ, 'arte', 'renders')

# Destino de cada personagem e, para a Fabrine, o recorte do rosto (frações da imagem: x0, y0, x1, y1).
SAIDAS = {
    'fabrine': ('personagens', 'fabrine'),
    'cachorro': ('pets', 'pet-cachorro'),
    'gato': ('pets', 'pet-gato'),
    'coelho': ('pets', 'pet-coelho'),
    'hamster': ('pets', 'pet-hamster'),
    'salsicha': ('pets', 'pet-salsicha'),
    'yorkshire': ('pets', 'pet-yorkshire'),
}
AJUSTES = os.path.join(AQUI, 'ajustes.json')


def limpar_borda(im):
    """Tira o halo claro que o recorte deixa em volta (cabelo e pelo): aperta o alfa e encolhe 1 px."""
    r, g, b, a = im.split()
    a = a.point(lambda v: 0 if v < 24 else min(255, int((v - 24) * 255 / 200)))
    a = a.filter(ImageFilter.MinFilter(3))
    return Image.merge('RGBA', (r, g, b, a))


def aparar(im, margem=0.03, quadrado=True, base=False):
    """Corta o espaço vazio em volta; com quadrado=True centraliza num quadrado (pets)."""
    caixa = im.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox()
    im = im.crop(caixa)
    if not quadrado:
        return im
    lado = int(max(im.size) * (1 + 2 * margem))
    q = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    x = (lado - im.width) // 2
    y = lado - im.height - int(lado * margem) if base else (lado - im.height) // 2
    q.paste(im, (x, y), im)
    return q


def main():
    ajustes = json.load(open(AJUSTES)) if os.path.exists(AJUSTES) else {}
    for nome, (pasta, destino) in SAIDAS.items():
        origem = os.path.join(AQUI, 'escolhidas', f'{nome}-recorte.png')
        if not os.path.exists(origem):
            continue
        im = limpar_borda(Image.open(origem).convert('RGBA'))
        os.makedirs(os.path.join(RENDERS, pasta), exist_ok=True)
        if nome == 'fabrine':
            # retrato inteiro (a base fica cortada na cintura, como nos diálogos)
            aparar(im, quadrado=False).save(os.path.join(RENDERS, pasta, destino + '.png'))
            x0, y0, x1, y1 = ajustes.get('fabrine_rosto', [0.22, 0.02, 0.78, 0.46])
            w, h = im.size
            rosto = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
            aparar(rosto, margem=0.0).save(os.path.join(RENDERS, pasta, destino + '-rosto.png'))
        else:
            aparar(im, base=True).save(os.path.join(RENDERS, pasta, destino + '.png'))
        print('ok', nome)


if __name__ == '__main__':
    main()
