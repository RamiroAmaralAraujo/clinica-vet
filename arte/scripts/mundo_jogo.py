"""Prepara o mini mundo para o jogo.

- Recorta cada camada de arte/renders/mundo/camadas (sobra transparente fora) e salva em WebP em public/assets/mundo/.
- Monta as folhas de animação da Fabrine e do mascote (quadros das prévias da Meshy, mesmo recorte em todos).
- Gera src/data/mundoCamadas.ts com posição, tamanho e profundidade de cada camada e os pontos de tela.

Uso: python3 arte/scripts/mundo_jogo.py
"""
import json
import os

from PIL import Image

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CAMADAS = os.path.join(RAIZ, 'arte', 'renders', 'mundo', 'camadas')
PREVIAS = os.path.join(RAIZ, 'arte', 'meshy', 'previas')
SAIDA = os.path.join(RAIZ, 'public', 'assets', 'mundo')
TS = os.path.join(RAIZ, 'src', 'data', 'mundoCamadas.ts')

QUALIDADE = 86

# Folhas de animação: nome -> (arquivos de quadro, altura do quadro no jogo em px)
ALTURA_FABRINE = 150  # o jogo mostra a Fabrine com uns 100 px; a folha guarda 1,5x para ficar nítida no iPhone
ALTURA_MASCOTE = 110
FOLHAS = {
    'fabrine-parada': (['fabrine-parada.png'], 'fabrine'),
    'fabrine-andando': ([f'fabrine-andando-{i:02d}.png' for i in range(1, 9)], 'fabrine'),
    'fabrine-acenando': ([f'fabrine-acenando-{i:02d}.png' for i in range(1, 9)], 'fabrine'),
    'mascote-bola': (['mascote-com-bola.png'], 'mascote'),
    'mascote-abanando': ([f'mascote-abanando-{i:02d}.png' for i in range(1, 9)], 'mascote'),
    'mascote-andando': ([f'mascote-andando-{i:02d}.png' for i in range(1, 9)], 'mascote'),
}


def camadas():
    dados = json.load(open(os.path.join(CAMADAS, 'camadas.json')))
    out = {}
    for nome, info in sorted(dados['camadas'].items()):
        im = Image.open(os.path.join(CAMADAS, nome + '.png')).convert('RGBA')
        # sombra quase transparente vira transparente de vez (recorte menor)
        a = im.split()[3].point(lambda v: 0 if v < 6 else v)
        im.putalpha(a)
        bb = im.getbbox()
        im = im.crop(bb)
        im.save(os.path.join(SAIDA, f'{nome}.webp'), 'WEBP', quality=QUALIDADE, alpha_quality=90, method=5)
        c = {'x': info['x'] + bb[0], 'y': info['y'] + bb[1], 'w': im.width, 'h': im.height}
        if 'base' in info:
            c['base'] = info['base']
        out[nome] = c
    return dados['tamanho'], dados['pontos'], out


def folhas():
    grupos = {}
    for nome, (arqs, grupo) in FOLHAS.items():
        grupos.setdefault(grupo, []).extend((nome, a) for a in arqs)
    meta = {}
    for grupo, itens in grupos.items():
        ims = {a: Image.open(os.path.join(PREVIAS, a)).convert('RGBA') for _, a in itens}
        # o mesmo recorte para todos os quadros do personagem: o pé fica sempre no mesmo lugar
        caixas = [im.getbbox() for im in ims.values()]
        x0, y0 = min(b[0] for b in caixas), min(b[1] for b in caixas)
        x1, y1 = max(b[2] for b in caixas), max(b[3] for b in caixas)
        alt = ALTURA_FABRINE if grupo == 'fabrine' else ALTURA_MASCOTE
        esc = alt / (y1 - y0)
        fw, fh = round((x1 - x0) * esc), alt
        for nome, (arqs, g) in FOLHAS.items():
            if g != grupo:
                continue
            folha = Image.new('RGBA', (fw * len(arqs), fh))
            for i, a in enumerate(arqs):
                q = ims[a].crop((x0, y0, x1, y1)).resize((fw, fh), Image.LANCZOS)
                folha.alpha_composite(q, (i * fw, 0))
            folha.save(os.path.join(SAIDA, f'{nome}.webp'), 'WEBP', quality=90, alpha_quality=95, method=5)
            meta[nome] = {'w': fw, 'h': fh, 'quadros': len(arqs)}
    return meta


def icones():
    im = Image.open(os.path.join(PREVIAS, 'mapa', 'maca-vet.png')).convert('RGBA')
    im = im.crop(im.getbbox())
    im.thumbnail((200, 200), Image.LANCZOS)
    im.save(os.path.join(SAIDA, 'icone-maca.webp'), 'WEBP', quality=90, alpha_quality=95)


def main():
    os.makedirs(SAIDA, exist_ok=True)
    tam, pontos, cam = camadas()
    meta = folhas()
    icones()
    linhas = [
        '// Gerado por arte/scripts/mundo_jogo.py a partir dos renders do Blender (arte/blender/mundo_camadas.py). Não edite à mão.',
        '',
        'export interface Camada {',
        '  x: number; // canto de cima à esquerda no mapa (px)',
        '  y: number;',
        '  w: number;',
        '  h: number;',
        '  base?: number; // altura na tela do pé do objeto: quem tem base maior fica na frente',
        '}',
        '',
        f'export const TAMANHO_MAPA = {{ w: {tam[0]}, h: {tam[1]} }};',
        '',
        'export const CAMADAS: Record<string, Camada> = {',
    ]
    for n, c in cam.items():
        campos = ', '.join(f'{k}: {v}' for k, v in c.items())
        linhas.append(f"  '{n}': {{ {campos} }},")
    linhas += ['};', '', '/** Pontos do mapa em px (caminho da Fabrine e pontas dos ícones). */', 'export const PONTOS: Record<string, { x: number; y: number }> = {']
    for n, (x, y) in pontos.items():
        linhas.append(f"  '{n}': {{ x: {x}, y: {y} }},")
    linhas += ['};', '', '/** Folhas de animação (quadros lado a lado). */', 'export const FOLHAS: Record<string, { w: number; h: number; quadros: number }> = {']
    for n, m in meta.items():
        linhas.append(f"  '{n}': {{ w: {m['w']}, h: {m['h']}, quadros: {m['quadros']} }},")
    linhas += ['};', '']
    open(TS, 'w').write('\n'.join(linhas))
    total = sum(os.path.getsize(os.path.join(SAIDA, f)) for f in os.listdir(SAIDA))
    print(f'{len(cam)} camadas, {len(meta)} folhas, {total / 1e6:.1f} MB em {SAIDA}')


if __name__ == '__main__':
    main()
