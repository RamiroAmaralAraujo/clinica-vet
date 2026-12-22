"""Gera os fundos pintados das telas (sem personagens) com o ComfyUI rodando no PC.

Uso (com o Python do ComfyUI):
    python arte/ia/cenarios.py                        # todos, 4 variações cada
    python arte/ia/cenarios.py fundo-sala -n 6
    python arte/ia/cenarios.py fundo-sala --sementes 11 42

Saída (fora do git): arte/ia/saida/<nome>/<nome>-<semente>.png e folha em arte/ia/folhas/<nome>.jpg.
Para entregar a escolhida: python arte/ia/cenarios.py fundo-sala --entregar 42
(gera public/assets/cenario/<nome>.jpg, 720x1280, e guarda o original em arte/ia/escolhidas/).
"""
import argparse
import os
import random
import shutil
import time

from PIL import Image

from gerar import AQUI, RAIZ_JOGO, folha, fluxo, gerar_uma

LARGURA, ALTURA = 768, 1344
ESTILO = ('(stylized 3d cartoon environment:1.3), painted mobile game background, (pixar disney animation movie style:1.2), '
          'soft warm light, vibrant saturated colors, cozy, charming, clean render, high quality, vertical composition')
NEGATIVO = ('(photo, photograph, photorealistic, realistic, hyperrealistic:1.5), dslr, film grain, (people, person, character, human, '
            'animal, dog, puppy, cat, pet, creature:1.7), (text, letters, words, sign, signage, logo, watermark, signature:1.5), frame, border, blurry, '
            'low quality, jpeg artifacts, deformed, scary, horror, dark gloomy')
# Coisas a evitar só em alguns cenários.
NEGATIVO_EXTRA = {
    'fundo-quitanda': '(signs, signboard, shop sign, letters, logo, brand, chalkboard, poster:1.5), (stacked awnings, several awnings, two floors, tall building:1.4), brick wall, street corner',
    'fundo-consultorio': '(table, chair, stool, bed, hospital bed, dentist chair, recliner, armchair, massage table, headrest, pillow:1.4), (kitchen, stove, oven, fridge, food, fruit, dishes, pans:1.5)',
}
CENARIOS = {
    'fundo-bairro': 'cozy residential street of a small brazilian town at late afternoon, colorful little houses with red clay tile roofs, '
                    'green trees, sidewalk, warm orange and lilac sunset sky, the lower third calm, simple and darker, empty street',
    'fundo-sala': 'cozy living room of a family home, comfortable sofa with cushions, round rug, (an empty round cushion on the floor:1.2), potted plants, '
                  'window with warm golden sunlight, wooden floor, homey and welcoming',
    'fundo-clinica-dentro': 'reception of a renovated veterinary clinic, clean and cheerful, (lavender walls:1.3) with cyan accents, '
                            'reception counter, potted plants, light clean floor, bright and welcoming, empty waiting chairs',
    'fundo-clinica-velha': 'the reception of an old abandoned small veterinary clinic, peeling lavender wall paint, cobwebs in the corners, '
                           'stacked cardboard boxes, stained floor, dusty window with soft light beams coming in, sad but cute and cozy, not scary',
    # --- capítulos e telas novas ---
    'fundo-sitio': 'brazilian countryside farm at golden morning, small white farmhouse with red clay tile roof, wooden fence, lush green pasture, '
                   'winding dirt path, one big leafy mango tree, rolling hills, soft golden sky, the lower third calm and simple grass, empty scene',
    'fundo-praca-festa': 'wide open round town square at night during a small town festival, (many strings of colorful triangular bunting flags across the sky:1.4), '
                         'strings of warm glowing light bulbs, (a small low round stone fountain far away in the background:1.1), '
                         '(little wooden market stalls with striped awnings on both sides:1.2), low colorful brazilian colonial houses with clay roofs, trees, '
                         'starry purple night sky, the lower third calm empty stone plaza floor, empty scene',
    # a mesa de exame entra depois, feita no Blender (arte/blender/objetos_cena.py): o modelo só sabe desenhar cadeira de gente
    'fundo-consultorio': 'bright cheerful veterinary clinic room, (wide empty open floor in the center:1.4), white and cyan cabinets along the walls, '
                         'shelves with medicine bottles, rolled bandages and cotton jars, small counter with a sink, potted plant, '
                         '(lavender walls:1.3), big window with daylight, light clean tile floor, the lower third calm empty floor',
    'fundo-hidro': 'indoor hydrotherapy room, (small turquoise swimming pool with clear water:1.3), gentle entry ramp with handrail, a few colorful floating toy balls, '
                   'big bright windows, green potted plants, lavender and cyan tiles, sunny and fresh, the lower third calm',
    'fundo-fisio': 'colorful physiotherapy gym room, big round exercise balls, soft foam floor mats, small foam ramps, little orange training cones, '
                   '(lavender walls:1.3), cyan accents, big window with daylight, tidy and cheerful, the lower third calm empty mat floor',
    'fundo-clinica-noite': 'cozy reception of a small clinic at night, (large window with rain drops and moonlight:1.3), deep blue night outside, warm glowing table lamp '
                           'on the reception counter, lavender walls, potted plants, empty armchair with a blanket, blue and orange light contrast, '
                           'the lower third calm empty floor',
    'fundo-parque': 'neighbourhood park on a sunny day, winding path, small blue lake, big round green trees, colorful flower beds, '
                    '(a small colorful fabric play tunnel far away on the grass:1.1), blue sky with fluffy clouds, the lower third calm simple grass, empty scene',
    'fundo-petshop': 'cheerful pet shop interior, wooden shelves full of colorful balls and rope toys, plain blank food bags in solid colors, soft round pet beds, '
                     'lavender walls, cyan accents, warm light, clean wooden floor, the lower third calm empty floor',
    'fundo-bairro-chuva': 'cozy cobblestone residential street of a small brazilian town in soft rain at dusk, colorful little houses with red clay tile roofs, '
                          '(warm lit windows:1.2), (puddles on the street reflecting the lights:1.3), wet cobblestones, green trees, purple and blue evening sky, '
                          'the lower third calm, empty street',
    # --- história longa (capítulos 1 a 10) ---
    'fundo-estrada': 'winding country road at golden sunset, (one small vintage silver car parked on the roadside seen from behind:1.3), green hills, wooden fence, '
                     'purple and orange sky, warm light, the lower third calm road, empty scene',
    'fundo-padaria': 'cozy small bakery interior, wooden shelves full of golden bread loaves and pastries, glass counter, brick oven with warm glow, checkered floor, '
                     'morning sunlight, the lower third calm empty floor',
    'fundo-quitanda': '(small single-story brazilian neighbourhood greengrocer house:1.3), plain cream painted wall and terracotta tile roof, (one single wide green and white striped awning:1.3), '
                      'wooden crates full of colorful fruits and vegetables under the awning, hanging bananas, blue sky with soft clouds, a leafy tree, front view, '
                      'the lower third calm empty sunny sidewalk',
    'fundo-rede': 'large modern cold corporate veterinary hospital lobby, white and steel blue surfaces, glass walls, long rows of identical empty chairs, bright white ceiling lights, '
                  'shiny floor, tidy and impersonal, the lower third calm shiny floor',
    'fundo-camara': 'small town city hall assembly room, wooden benches and a long wooden table with microphones, tall arched windows with sunlight, green plants, '
                    'warm wood panels, solemn but welcoming, the lower third calm empty wooden floor',
    'fundo-rio': 'small brazilian riverside village at golden morning, colorful wooden houses on stilts, wide calm river, (one small wooden boat tied to a little pier:1.3), '
                 'lush green trees, soft mist, warm sky, the lower third calm simple wooden pier, empty scene',
    'fundo-radio': 'cozy tiny neighbourhood radio studio inside a house, (vintage microphone on a wooden desk:1.3), sound mixer with warm lights, foam panels, shelves of vinyl records, '
                   'pink and purple accents, potted plant, window with evening light, the lower third calm empty wooden floor',
    # --- minigames ---
    'fundo-banho': 'cheerful pet grooming bathroom, shiny cyan and white wall tiles, (lavender painted wall:1.2), wooden shelf with plain colorful shampoo bottles, '
                   'folded towels, round window with daylight, soap bubbles floating in the air, potted plant, (wide empty tile floor in the lower half:1.4), front view, tidy',
    'fundo-raiox': 'cozy radiology room of a small veterinary clinic, dim violet and blue light, glowing cyan light panel on the wall, small control desk with round buttons, '
                   'lavender walls, potted plant, clean shiny floor, magical and friendly, (empty center:1.3), the lower third calm empty floor',
    'fundo-escritorio': 'cozy home office of a computer programmer, (big desk with two large glowing computer monitors with plain dark blue screens:1.3), colorful keyboard, coffee mug, '
                        'desk lamp, gaming chair, shelf with potted plants and toys, small round blue dog bed on the floor, lavender walls, window with evening light, string lights, '
                        '(wide empty wooden floor in the lower half:1.4), front view, tidy and warm',
    'fundo-espera': 'cheerful waiting room of a small veterinary clinic seen from the front, (large empty floor:1.4), lavender walls with cyan wainscot, window with daylight, '
                    'potted plants in the corners, blank picture frames, soft rug, bright and welcoming, the lower half calm empty floor',
    'fundo-cozinha': 'cozy kitchen for preparing pet food, wooden counter in front, lavender cabinets, cyan tiles, jars with grains, window with morning sun, potted herbs, '
                     '(wide empty wooden counter top in the lower half:1.4), front view, tidy and bright',
    'fundo-coral': 'small outdoor wooden theater stage in a park at golden evening, (red velvet curtains open on both sides:1.3), strings of warm light bulbs, '
                   'round trees behind, purple and orange sky, (large empty wooden stage floor in the lower half:1.4), front view, empty stage',
}


def entregar(nome, semente):
    origem = os.path.join(AQUI, 'saida', nome, f'{nome}-{semente}.png')
    os.makedirs(os.path.join(AQUI, 'escolhidas'), exist_ok=True)
    shutil.copy(origem, os.path.join(AQUI, 'escolhidas', f'{nome}.png'))
    im = Image.open(origem).convert('RGB')
    escala = 1280 / im.height
    im = im.resize((round(im.width * escala), 1280), Image.LANCZOS)
    x = (im.width - 720) // 2
    im = im.crop((x, 0, x + 720, 1280))
    destino = os.path.join(RAIZ_JOGO, 'public', 'assets', 'cenario', f'{nome}.jpg')
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    im.save(destino, quality=85, optimize=True, progressive=True)
    print('entregue:', destino, flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('nomes', nargs='*')
    ap.add_argument('-n', type=int, default=4)
    ap.add_argument('--sementes', type=int, nargs='*')
    ap.add_argument('--passos', type=int, default=7)
    ap.add_argument('--cfg', type=float, default=2.5)
    ap.add_argument('--entregar', type=int, help='semente escolhida (entrega em vez de gerar)')
    a = ap.parse_args()
    nomes = a.nomes or list(CENARIOS)
    if a.entregar:
        for nome in nomes:
            entregar(nome, a.entregar)
        return
    for nome in nomes:
        pos = ESTILO + ', ' + CENARIOS[nome]
        neg = ', '.join(x for x in (NEGATIVO, NEGATIVO_EXTRA.get(nome)) if x)
        sementes = a.sementes or [random.randint(1, 2**31) for _ in range(a.n)]
        pasta = os.path.join(AQUI, 'saida', nome)
        os.makedirs(pasta, exist_ok=True)
        feitos = []
        for s in sementes:
            t = time.time()
            img = gerar_uma(fluxo(pos, neg, s, LARGURA, ALTURA, a.passos, a.cfg, f'clinica/{nome}'))
            cam = os.path.join(pasta, f'{nome}-{s}.png')
            img.save(cam)
            feitos.append((s, cam))
            print(f'{nome} {s}: {time.time() - t:.0f}s', flush=True)
        print('folha:', folha(nome, feitos), flush=True)


if __name__ == '__main__':
    main()
