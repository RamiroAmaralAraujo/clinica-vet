"""Leva as raças de cachorro para o jogo.

    python arte/ia/gerar.py raca-corgi raca-pug -n 2      # gera (o ComfyUI precisa estar aberto)
    python arte/ia/racas.py corgi=123456 pug=98765        # guarda a semente escolhida de cada uma e finaliza
    python arte/ia/racas.py                               # refaz as imagens do jogo com as já escolhidas

Escolhidas (sem fundo): arte/ia/escolhidas/racas/<id>.webp. Saída: public/assets/pets/pet-<id>.webp
e, em tamanho grande, public/assets/minigames/paciente-<id>.webp.
"""
import glob
import os
import sys

from PIL import Image

from finalizar import AQUI, RAIZ, aparar, limpar_borda

ESCOLHIDAS = os.path.join(AQUI, 'escolhidas', 'racas')
DESTINO = os.path.join(RAIZ, 'public', 'assets', 'pets')
MINIGAMES = os.path.join(RAIZ, 'public', 'assets', 'minigames')
LADO, GRANDE = 384, 800

os.makedirs(ESCOLHIDAS, exist_ok=True)
for a in sys.argv[1:]:
    nome, semente = a.split('=')
    im = Image.open(os.path.join(AQUI, 'saida', f'raca-{nome}', f'raca-{nome}-{semente}-recorte.png')).convert('RGBA')
    im.save(os.path.join(ESCOLHIDAS, f'{nome}.webp'), quality=92, method=6)
novas = {a.split('=')[0] + '.webp' for a in sys.argv[1:]}
for f in sorted(glob.glob(os.path.join(ESCOLHIDAS, '*.webp'))):
    if novas and os.path.basename(f) not in novas:
        continue
    grande = aparar(limpar_borda(Image.open(f).convert('RGBA')), base=True)
    # paciente em tamanho grande, para os minigames de tratamento
    grande.resize((GRANDE, GRANDE), Image.LANCZOS).save(os.path.join(MINIGAMES, 'paciente-' + os.path.basename(f)), quality=88, method=6)
    im = grande.resize((LADO, LADO), Image.LANCZOS)
    im.save(os.path.join(DESTINO, 'pet-' + os.path.basename(f)), quality=86, method=6)
print('ok')
