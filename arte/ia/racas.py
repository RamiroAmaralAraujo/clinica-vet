"""Leva as raças de cachorro para o jogo.

    python arte/ia/gerar.py raca-corgi raca-pug -n 2      # gera (o ComfyUI precisa estar aberto)
    python arte/ia/racas.py corgi=123456 pug=98765        # guarda a semente escolhida de cada uma e finaliza
    python arte/ia/racas.py                               # refaz as imagens do jogo com as já escolhidas

Escolhidas (sem fundo): arte/ia/escolhidas/racas/<id>.webp. Saída: public/assets/pets/pet-<id>.webp.
"""
import glob
import os
import sys

from PIL import Image

from finalizar import AQUI, RAIZ, aparar, limpar_borda

ESCOLHIDAS = os.path.join(AQUI, 'escolhidas', 'racas')
DESTINO = os.path.join(RAIZ, 'public', 'assets', 'pets')
LADO = 384

os.makedirs(ESCOLHIDAS, exist_ok=True)
for a in sys.argv[1:]:
    nome, semente = a.split('=')
    im = Image.open(os.path.join(AQUI, 'saida', f'raca-{nome}', f'raca-{nome}-{semente}-recorte.png')).convert('RGBA')
    im.save(os.path.join(ESCOLHIDAS, f'{nome}.webp'), quality=92, method=6)
for f in sorted(glob.glob(os.path.join(ESCOLHIDAS, '*.webp'))):
    im = aparar(limpar_borda(Image.open(f).convert('RGBA')), base=True).resize((LADO, LADO), Image.LANCZOS)
    im.save(os.path.join(DESTINO, 'pet-' + os.path.basename(f)), quality=86, method=6)
print('ok')
