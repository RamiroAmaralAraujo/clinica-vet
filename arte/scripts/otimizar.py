"""Copia os renders de arte/renders para public/assets no tamanho usado no jogo."""
import os
import sys
from PIL import Image, ImageChops, ImageFilter

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
ORIGEM = os.path.join(RAIZ, 'arte', 'renders')
DESTINO = os.path.join(RAIZ, 'public', 'assets')
# O jogo desenha na resolução real da tela (até 2,5x o tamanho lógico), então as imagens têm
# folga de pixels para não ficarem borradas no iPhone.
TAMANHOS = {'itens': 192, 'geradores': 192, 'tabuleiro': 192, 'hud': 192, 'pets': 384, 'personagens': 800, 'cenario': 900, 'combina': 256, 'menu': 320}
ESPECIAIS = {'fabrine-rosto.png': 192}  # o rosto aparece pequeno, na barra de informações

# Itens e geradores ganham um contorno escuro e macio: as peças claras se destacam em qualquer fundo
# (padrão dos jogos de merge do gênero).
CONTORNO = {'itens', 'geradores'}
CONTORNO_ARQUIVOS = {'tile-presente.png', 'tile-bau.png'}


def contornar(im, tam, cor=(58, 30, 92), px=3, alfa=0.7):
    """Encolhe um pouco a peça e pinta um contorno de `px` pixels em volta dela."""
    miolo = tam - 2 * (px + 1)
    im = im.copy()
    im.thumbnail((miolo, miolo), Image.LANCZOS)
    tela = Image.new('RGBA', (tam, tam), (0, 0, 0, 0))
    tela.paste(im, ((tam - im.width) // 2, (tam - im.height) // 2))
    a = tela.getchannel('A')
    gordo = a.filter(ImageFilter.MaxFilter(2 * px + 1)).filter(ImageFilter.GaussianBlur(0.8))
    borda = Image.new('RGBA', (tam, tam), cor + (0,))
    borda.putalpha(gordo.point(lambda v: int(v * alfa)))
    return Image.alpha_composite(borda, tela)


# python otimizar.py hud pets  -> refaz só essas pastas
# python otimizar.py moedas-1.png -> só esses arquivos (não mexe nos outros)
ARQUIVOS = {a for a in sys.argv[1:] if a.endswith('.png')}
SO = set(sys.argv[1:]) - ARQUIVOS
for pasta, tam in TAMANHOS.items():
    if SO and pasta not in SO:
        continue
    os.makedirs(os.path.join(DESTINO, pasta), exist_ok=True)
    for nome in sorted(os.listdir(os.path.join(ORIGEM, pasta))):
        if not nome.endswith('.png') or (ARQUIVOS and nome not in ARQUIVOS):
            continue
        im = Image.open(os.path.join(ORIGEM, pasta, nome)).convert('RGBA')
        t = ESPECIAIS.get(nome, tam)
        if pasta in CONTORNO or nome in CONTORNO_ARQUIVOS:
            contornar(im, t).save(os.path.join(DESTINO, pasta, nome), optimize=True)
            continue
        im.thumbnail((t, t), Image.LANCZOS)
        im.save(os.path.join(DESTINO, pasta, nome), optimize=True)
print('ok')
