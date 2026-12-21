"""Fabrine em versão "mini" (chibi, corpo inteiro) para andar no mapa 2.5D da clínica.

Uso (com o Python do ComfyUI):
    python arte/ia/mundo.py                          # as 3 poses, 4 variações cada
    python arte/ia/mundo.py fabrine-mini-frente -n 6
    python arte/ia/mundo.py --entregar fabrine-mini-frente 1234   # escolhida -> arte/ia/mundo/<pose>.png (512 px)
    python arte/ia/mundo.py --folha                  # folha de comparação com todas as variações

Variações (fora do git): arte/ia/saida/<pose>/<pose>-<semente>.png (original) e -recorte.png (sem fundo).
"""
import argparse
import os
import random
import time

from PIL import Image, ImageDraw

from gerar import AQUI, fluxo, gerar_uma, recortar

LARGURA, ALTURA = 832, 1216
PASTA = os.path.join(AQUI, 'mundo')

ESTILO = ('(cute chibi 3d cartoon character:1.5), (pixar disney animation movie style:1.3), (3d cartoon character render:1.3), '
          '(huge head, tiny body, short stubby legs, big head proportions:1.4), (full body:1.4), big expressive glossy eyes, '
          'smooth stylized skin, stylized casual mobile game character, soft smooth shading, gentle rim light, vibrant saturated colors')
FABRINE = ('cute young woman veterinarian, fair skin, (very long straight sleek hair reaching the waist:1.3), (dark brown roots with honey blonde caramel ombre ends:1.3), '
           'side part, (big warm dark brown eyes:1.2), light freckles on the nose and cheeks, small smile, '
           '(burgundy wine red v-neck scrub top:1.4) and (burgundy wine red long scrub pants:1.3), v-neck short sleeve, '
           'stethoscope with light blue tubing around her neck, (plain white sneakers:1.3)')
FIM = ('(full body shot, wide shot, toy figurine:1.3), single character standing small in the center with empty space around, '
       '(feet and white sneakers visible:1.3), (plain solid white background:1.3), high quality')
NEGATIVO = ('(photo, photograph, photorealistic, realistic, real person, cosplay:1.6), (realistic skin, skin texture:1.3), (realistic proportions, tall, long legs, adult proportions:1.3), '
            'room, interior, floor pattern, scenery, text, letters, watermark, logo, signature, frame, border, blurry, low quality, '
            'deformed, bad anatomy, extra fingers, extra limbs, extra legs, missing legs, mutated, cross-eyed, two heads, '
            'multiple characters, (cropped, close-up, portrait, upper body, cut off legs:1.4), cut off feet,  cut off head, white coat, lab coat, lilac clothes, purple clothes, '
            '(teal shirt, blue shirt, cyan clothes, turquoise top:1.4), (orange shoes, colored shoes:1.2), green eyes, blue eyes, '
            'red hair, ginger hair, (gray background, gradient background:1.2)')
POSES = {
    'fabrine-mini-frente': '(three quarter view facing down left:1.2), standing, smiling happily, (waving hello with one hand raised:1.3)',
    'fabrine-mini-andando': '(three quarter view facing down right:1.2), (walking, mid stride, one foot forward:1.3), arms swinging, cheerful',
    'fabrine-mini-costas': '(seen from behind:1.4), (back view, three quarter rear view, walking away toward the upper left:1.3), '
                           'long hair falling down her back, back of the scrubs, (face not visible:1.2)',
}


def gerar(pose, sementes, passos, cfg):
    pos = ', '.join([ESTILO, FABRINE, POSES[pose], FIM])
    pasta = os.path.join(AQUI, 'saida', pose)
    os.makedirs(pasta, exist_ok=True)
    for s in sementes:
        t = time.time()
        img = gerar_uma(fluxo(pos, NEGATIVO, s, LARGURA, ALTURA, passos, cfg, f'clinica/{pose}'))
        img.save(os.path.join(pasta, f'{pose}-{s}.png'))
        recortar(img).save(os.path.join(pasta, f'{pose}-{s}-recorte.png'))
        print(f'{pose} {s}: {time.time() - t:.0f}s', flush=True)


def aparar(im):
    """Corta o vazio em volta e deixa 512 px de altura, com uma margem pequena."""
    im = im.convert('RGBA')
    alfa = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    im = im.crop(alfa.getbbox())
    escala = 492 / im.height
    im = im.resize((max(1, round(im.width * escala)), 492), Image.LANCZOS)
    final = Image.new('RGBA', (im.width + 20, 512), (0, 0, 0, 0))
    final.paste(im, (10, 10), im)
    return final


def entregar(pose, semente):
    os.makedirs(PASTA, exist_ok=True)
    rec = Image.open(os.path.join(AQUI, 'saida', pose, f'{pose}-{semente}-recorte.png'))
    destino = os.path.join(PASTA, f'{pose}.png')
    aparar(rec).save(destino, optimize=True)
    print('entregue:', destino, flush=True)


def folha_comparacao(escolhidas):
    """Uma linha por pose com todas as variações recortadas; a escolhida ganha moldura ciano."""
    lado, rot = 300, 26
    linhas = []
    for pose in POSES:
        pasta = os.path.join(AQUI, 'saida', pose)
        if not os.path.isdir(pasta):
            continue
        recs = sorted(f for f in os.listdir(pasta) if f.endswith('-recorte.png'))
        linhas.append((pose, recs))
    cols = max(len(r) for _, r in linhas)
    f = Image.new('RGB', (cols * lado, len(linhas) * (lado + rot)), (243, 231, 254))
    d = ImageDraw.Draw(f)
    for i, (pose, recs) in enumerate(linhas):
        for k, nome in enumerate(recs):
            im = Image.open(os.path.join(AQUI, 'saida', pose, nome)).convert('RGBA')
            im = im.crop(im.getchannel('A').getbbox())
            im.thumbnail((lado - 16, lado - 16))
            x, y = k * lado, i * (lado + rot)
            semente = nome[len(pose) + 1:-len('-recorte.png')]
            if escolhidas.get(pose) == semente:
                d.rectangle([x + 2, y + 2, x + lado - 3, y + lado - 3], outline=(66, 201, 224), width=5)
            f.paste(im, (x + (lado - im.width) // 2, y + (lado - im.height) // 2), im)
            d.text((x + 8, y + lado + 6), f'{pose} {semente}', fill=(43, 30, 56))
    os.makedirs(PASTA, exist_ok=True)
    destino = os.path.join(PASTA, 'folha-fabrine-mini.png')
    f.save(destino, optimize=True)
    print('folha:', destino, flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('poses', nargs='*')
    ap.add_argument('-n', type=int, default=4)
    ap.add_argument('--sementes', type=int, nargs='*')
    ap.add_argument('--passos', type=int, default=7)
    ap.add_argument('--cfg', type=float, default=2.5)
    ap.add_argument('--entregar', nargs=2, metavar=('POSE', 'SEMENTE'))
    ap.add_argument('--folha', nargs='*', metavar='POSE=SEMENTE', help='monta a folha; marca as escolhidas')
    a = ap.parse_args()
    if a.entregar:
        entregar(a.entregar[0], int(a.entregar[1]))
        return
    if a.folha is not None:
        folha_comparacao(dict(x.split('=') for x in a.folha))
        return
    for pose in a.poses or list(POSES):
        gerar(pose, a.sementes or [random.randint(1, 2**31) for _ in range(a.n)], a.passos, a.cfg)


if __name__ == '__main__':
    main()
