"""Gera as ilustrações dos personagens e pacientes com o ComfyUI rodando no PC.

O ComfyUI fica em C:\\Users\\RAMIRO\\ComfyUI e precisa estar aberto (porta 8188).
As descrições de cada personagem ficam em personagens.json (texto em inglês, que o modelo entende melhor).

Uso (com o Python do ComfyUI, que já tem rembg e pillow):
    python arte/ia/gerar.py                       # todos, 4 variações cada
    python arte/ia/gerar.py fabrine gato -n 6     # só alguns, 6 variações
    python arte/ia/gerar.py fabrine --sementes 11 42

Saída (fora do git): arte/ia/saida/<nome>/<nome>-<semente>.png (original) e
<nome>-<semente>-recorte.png (sem fundo). Folha para escolher: arte/ia/folhas/<nome>.jpg.
"""
import argparse
import io
import json
import os
import random
import time
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ_JOGO = os.path.abspath(os.path.join(AQUI, '..', '..'))
SERVIDOR = os.environ.get('COMFY', 'http://127.0.0.1:8188')
MODELO = os.environ.get('COMFY_MODELO', 'DreamShaperXL_Lightning.safetensors')


def fluxo(pos, neg, semente, largura, altura, passos, cfg, prefixo, lora=None):
    """Fluxo mínimo do ComfyUI (formato da API): modelo (+ LoRA opcional), textos, amostrador, decodificação e salvar."""
    wf = {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': MODELO}},
        '2': {'class_type': 'CLIPTextEncode', 'inputs': {'text': pos, 'clip': ['1', 1]}},
        '3': {'class_type': 'CLIPTextEncode', 'inputs': {'text': neg, 'clip': ['1', 1]}},
        '4': {'class_type': 'EmptyLatentImage', 'inputs': {'width': largura, 'height': altura, 'batch_size': 1}},
        '5': {'class_type': 'KSampler', 'inputs': {
            'seed': semente, 'steps': passos, 'cfg': cfg, 'sampler_name': 'dpmpp_sde', 'scheduler': 'karras',
            'denoise': 1.0, 'model': ['1', 0], 'positive': ['2', 0], 'negative': ['3', 0], 'latent_image': ['4', 0]}},
        '6': {'class_type': 'VAEDecode', 'inputs': {'samples': ['5', 0], 'vae': ['1', 2]}},
        '7': {'class_type': 'SaveImage', 'inputs': {'filename_prefix': prefixo, 'images': ['6', 0]}},
    }
    if lora:
        wf['8'] = {'class_type': 'LoraLoader', 'inputs': {'lora_name': lora['arquivo'], 'strength_model': lora['forca'],
                                                          'strength_clip': lora['forca'], 'model': ['1', 0], 'clip': ['1', 1]}}
        wf['2']['inputs']['clip'] = ['8', 1]
        wf['3']['inputs']['clip'] = ['8', 1]
        wf['5']['inputs']['model'] = ['8', 0]
    return wf


_abrir = urllib.request.build_opener(urllib.request.ProxyHandler({})).open  # o ComfyUI é local: sem proxy


def _post(caminho, dados):
    req = urllib.request.Request(SERVIDOR + caminho, data=json.dumps(dados).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(_abrir(req).read())


def _get(caminho):
    return _abrir(SERVIDOR + caminho).read()


def gerar_uma(wf, limite=900):
    pid = _post('/prompt', {'prompt': wf, 'client_id': 'clinica-vet'})['prompt_id']
    t0 = time.time()
    while time.time() - t0 < limite:
        hist = json.loads(_get(f'/history/{pid}'))
        if pid in hist:
            st = hist[pid].get('status', {})
            if st.get('status_str') == 'error':
                raise RuntimeError(json.dumps(st)[:800])
            for saida in hist[pid]['outputs'].values():
                for im in saida.get('images', []):
                    q = urllib.parse.urlencode({'filename': im['filename'], 'subfolder': im['subfolder'], 'type': im['type']})
                    return Image.open(io.BytesIO(_get(f'/view?{q}'))).convert('RGB')
        time.sleep(2)
    raise TimeoutError('o ComfyUI demorou demais')


_sessao = None


def recortar(img):
    """Tira o fundo (rembg). Para pelo e cabelo, o modelo isnet-general-use dá bordas melhores."""
    global _sessao
    from rembg import new_session, remove
    if _sessao is None:
        _sessao = new_session('isnet-general-use')
    return remove(img, session=_sessao)


def folha(nome, arquivos):
    """Junta as variações numa folha JPEG leve, com a semente escrita embaixo de cada uma."""
    lado = 480
    cols = 2 if len(arquivos) <= 4 else 3
    linhas = (len(arquivos) + cols - 1) // cols
    f = Image.new('RGB', (cols * lado, linhas * (lado + 28)), (243, 231, 254))
    d = ImageDraw.Draw(f)
    for k, (semente, cam) in enumerate(arquivos):
        im = Image.open(cam).convert('RGBA')
        im.thumbnail((lado, lado))
        x, y = (k % cols) * lado, (k // cols) * (lado + 28)
        f.paste(im, (x + (lado - im.width) // 2, y + (lado - im.height) // 2), im)
        d.text((x + 10, y + lado + 6), f'{nome} semente {semente}', fill=(43, 30, 56))
    os.makedirs(os.path.join(AQUI, 'folhas'), exist_ok=True)
    destino = os.path.join(AQUI, 'folhas', f'{nome}.jpg')
    f.save(destino, quality=82)
    return destino


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('nomes', nargs='*')
    ap.add_argument('-n', type=int, default=4, help='variações por personagem')
    ap.add_argument('--sementes', type=int, nargs='*')
    ap.add_argument('--passos', type=int, default=6)
    ap.add_argument('--cfg', type=float, default=2.5)
    ap.add_argument('--sem-recorte', action='store_true')
    a = ap.parse_args()
    cfg = json.load(open(os.path.join(AQUI, 'personagens.json'), encoding='utf-8'))
    nomes = a.nomes or list(cfg['personagens'])
    for nome in nomes:
        p = cfg['personagens'][nome]
        pos = ', '.join(x for x in (cfg['estilo'], p['prompt'], cfg.get('estilo_fim', '')) if x)
        neg = cfg['negativo'] + (', ' + p['negativo'] if p.get('negativo') else '')
        for tirar in p.get('permitir', []):  # ex.: rugas suaves em personagem mais velho
            neg = neg.replace(tirar, '')
        sementes = a.sementes or [random.randint(1, 2**31) for _ in range(a.n)]
        pasta = os.path.join(AQUI, 'saida', nome)
        os.makedirs(pasta, exist_ok=True)
        feitos = []
        for s in sementes:
            t = time.time()
            img = gerar_uma(fluxo(pos, neg, s, p.get('largura', 1024), p.get('altura', 1024), a.passos, a.cfg, f'clinica/{nome}', cfg.get('lora')))
            base = os.path.join(pasta, f'{nome}-{s}')
            img.save(base + '.png')
            final = base + '.png'
            if not a.sem_recorte:
                recortar(img).save(base + '-recorte.png')
                final = base + '-recorte.png'
            feitos.append((s, final))
            print(f'{nome} {s}: {time.time() - t:.0f}s', flush=True)
        print('folha:', folha(nome, feitos), flush=True)


if __name__ == '__main__':
    main()
