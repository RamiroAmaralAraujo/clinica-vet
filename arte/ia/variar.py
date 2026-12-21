"""Variações de um personagem já aprovado (outra expressão), sem mudar quem ele é.

Parte da imagem escolhida (arte/ia/escolhidas/<base>.png) e a refaz com pouca força (img2img, denoise baixo),
com a mesma semente e o mesmo texto do personagem, trocando só a expressão.

Uso (com o Python do ComfyUI):
    python arte/ia/variar.py fabrine surpresa --denoise 0.4 0.45 0.5
    python arte/ia/variar.py fabrine surpresa --rosto 270 270 630 640 --denoise 0.7 0.8

Com --rosto x0 y0 x1 y1 (pixels da imagem escolhida) só o rosto é refeito (o resto fica igual), e dá para
usar denoise alto para a expressão mudar de verdade sem mudar cabelo e roupa.

A expressão vem de EXPRESSOES abaixo. Saída: arte/ia/saida/<base>-<expressao>/ e folha em arte/ia/folhas/.
"""
import argparse
import json
import os
import shutil

from PIL import Image, ImageDraw, ImageFilter

from gerar import AQUI, MODELO, folha, gerar_uma, recortar

COMFY_ENTRADA = os.environ.get('COMFY_ENTRADA', r'C:\Users\RAMIRO\ComfyUI\input')

# Trecho do texto do personagem que descreve a expressão, e o que entra no lugar.
EXPRESSOES = {
    'surpresa': ('big bright warm smile showing teeth', '(shocked surprised face:1.6), (wide open mouth, open mouth gasp:1.6), (raised eyebrows high:1.5), (wide open eyes:1.4)'),
    'pensativa': ('big bright warm smile showing teeth', '(thoughtful pensive face:1.6), (eyes looking up and to the side:1.6), (one eyebrow raised:1.4), (small closed mouth, lips pressed together:1.5)'),
}
SEMENTES = {'fabrine': 1285983487}


def fluxo_img2img(pos, neg, semente, imagem, denoise, passos, cfg, prefixo, mascara=None):
    wf = {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': MODELO}},
        '2': {'class_type': 'CLIPTextEncode', 'inputs': {'text': pos, 'clip': ['1', 1]}},
        '3': {'class_type': 'CLIPTextEncode', 'inputs': {'text': neg, 'clip': ['1', 1]}},
        '4': {'class_type': 'LoadImage', 'inputs': {'image': imagem}},
        '9': {'class_type': 'VAEEncode', 'inputs': {'pixels': ['4', 0], 'vae': ['1', 2]}},
        '5': {'class_type': 'KSampler', 'inputs': {
            'seed': semente, 'steps': passos, 'cfg': cfg, 'sampler_name': 'dpmpp_sde', 'scheduler': 'karras',
            'denoise': denoise, 'model': ['1', 0], 'positive': ['2', 0], 'negative': ['3', 0], 'latent_image': ['9', 0]}},
        '6': {'class_type': 'VAEDecode', 'inputs': {'samples': ['5', 0], 'vae': ['1', 2]}},
        '7': {'class_type': 'SaveImage', 'inputs': {'filename_prefix': prefixo, 'images': ['6', 0]}},
    }
    if mascara:
        # só a área branca da máscara é refeita
        wf['10'] = {'class_type': 'LoadImageMask', 'inputs': {'image': mascara, 'channel': 'red'}}
        wf['11'] = {'class_type': 'SetLatentNoiseMask', 'inputs': {'samples': ['9', 0], 'mask': ['10', 0]}}
        wf['5']['inputs']['latent_image'] = ['11', 0]
    return wf


def fazer_mascara(base, caixa):
    im = Image.open(os.path.join(AQUI, 'escolhidas', f'{base}.png'))
    m = Image.new('RGB', im.size, (0, 0, 0))
    ImageDraw.Draw(m).ellipse(caixa, fill=(255, 255, 255))
    m = m.filter(ImageFilter.GaussianBlur(18))
    nome = f'clinica-{base}-mascara.png'
    m.save(os.path.join(COMFY_ENTRADA, nome))
    return nome


def colar_rosto(original, nova, mascara_nome):
    """Garante que fora do rosto fica exatamente a imagem original (a decodificação muda um pouco tudo)."""
    m = Image.open(os.path.join(COMFY_ENTRADA, mascara_nome)).convert('L')
    return Image.composite(nova, original, m)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('base')
    ap.add_argument('expressao', choices=list(EXPRESSOES))
    ap.add_argument('--denoise', type=float, nargs='*', default=[0.35, 0.42, 0.5])
    ap.add_argument('--passos', type=int, default=8)
    ap.add_argument('--cfg', type=float, default=2.5)
    ap.add_argument('--sementes', type=int, nargs='*', help='outras sementes (padrão: a do personagem)')
    ap.add_argument('--rosto', type=int, nargs=4, help='x0 y0 x1 y1 da área do rosto (só ela é refeita)')
    a = ap.parse_args()
    cfg = json.load(open(os.path.join(AQUI, 'personagens.json'), encoding='utf-8'))
    p = cfg['personagens'][a.base]
    antes, depois = EXPRESSOES[a.expressao]
    texto = p['prompt'].replace(antes, depois) if antes in p['prompt'] else p['prompt'] + ', ' + depois
    pos = ', '.join(x for x in (cfg['estilo'], texto, cfg.get('estilo_fim', '')) if x)
    neg = cfg['negativo'] + (', ' + p['negativo'] if p.get('negativo') else '')
    nome_img = f'clinica-{a.base}.png'
    shutil.copy(os.path.join(AQUI, 'escolhidas', f'{a.base}.png'), os.path.join(COMFY_ENTRADA, nome_img))
    nome = f'{a.base}-{a.expressao}'
    pasta = os.path.join(AQUI, 'saida', nome)
    os.makedirs(pasta, exist_ok=True)
    sementes = a.sementes or [SEMENTES.get(a.base, 1)]
    feitos = []
    mascara = fazer_mascara(a.base, a.rosto) if a.rosto else None
    original = Image.open(os.path.join(AQUI, 'escolhidas', f'{a.base}.png')).convert('RGB')
    for semente in sementes:
        for d in a.denoise:
            img = gerar_uma(fluxo_img2img(pos, neg, semente, nome_img, d, a.passos, a.cfg, f'clinica/{nome}', mascara))
            if mascara:
                img = colar_rosto(original, img, mascara)
            base = os.path.join(pasta, f'{nome}-{semente}-d{int(d * 100)}')
            img.save(base + '.png')
            recortar(img).save(base + '-recorte.png')
            feitos.append((f'{semente} denoise {d}', base + '-recorte.png'))
            print(nome, semente, d, flush=True)
    print('folha:', folha(nome, feitos), flush=True)


if __name__ == '__main__':
    main()
