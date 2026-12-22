"""Contorno escuro e macio das peças (padrão dos itens do jogo)."""
from PIL import Image, ImageFilter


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
