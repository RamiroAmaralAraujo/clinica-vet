"""Copia os renders de arte/renders para public/assets no tamanho usado no jogo."""
import os
from PIL import Image

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
ORIGEM = os.path.join(RAIZ, 'arte', 'renders')
DESTINO = os.path.join(RAIZ, 'public', 'assets')
TAMANHOS = {'itens': 192, 'geradores': 192, 'tabuleiro': 192, 'hud': 96, 'pets': 256, 'personagens': 800, 'cenario': 900, 'combina': 160, 'menu': 320}
ESPECIAIS = {'fabrine-rosto.png': 192}  # o rosto aparece pequeno, na barra de informações

for pasta, tam in TAMANHOS.items():
    os.makedirs(os.path.join(DESTINO, pasta), exist_ok=True)
    for nome in sorted(os.listdir(os.path.join(ORIGEM, pasta))):
        if not nome.endswith('.png'):
            continue
        im = Image.open(os.path.join(ORIGEM, pasta, nome)).convert('RGBA')
        t = ESPECIAIS.get(nome, tam)
        im.thumbnail((t, t), Image.LANCZOS)
        im.save(os.path.join(DESTINO, pasta, nome), optimize=True)
print('ok')
