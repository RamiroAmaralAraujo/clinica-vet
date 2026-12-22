"""Leva para o jogo o mato alto do terreno e a árvore de Natal da praça (com as bolinhas soltas, que o bairro vai pendurando).

Entrada: arte/renders/mundo/construcao (python construcao_sprites.py -- enfeites, dentro de arte/blender).
Saída:   public/assets/mundo/enfeite-*.webp e src/data/enfeitesArte.ts.

Uso: python arte/scripts/enfeites_cidade.py
"""
import json
import os

from construcao_jogo import RENDERS, preparar
from mundo_jogo import QUALIDADE, RAIZ, SAIDA

TS = os.path.join(RAIZ, 'src', 'data', 'enfeitesArte.ts')


def main():
    proj = json.load(open(os.path.join(RENDERS, '_projecao.json')))
    cx, cy = proj['centro']
    linhas = []
    for arq in sorted(os.listdir(RENDERS)):
        if not arq.endswith('.json') or not arq.startswith(('mato-', 'natal')):
            continue
        nome = arq[:-7]  # sem o giro
        im, x, y, _ = preparar(arq[:-5])
        im.save(os.path.join(SAIDA, f'enfeite-{nome}.webp'), 'WEBP', quality=QUALIDADE, alpha_quality=90, method=5)
        linhas.append(f"  '{nome}': {{ x: {round((cx - x) * 2 / im.width, 4)}, y: {round((cy - y) * 2 / im.height, 4)} }},")
    pontos = ', '.join(f'{{ x: {round(x, 1)}, y: {round(y, 1)} }}' for x, y in proj['natal'])
    open(TS, 'w', encoding='utf-8', newline='\n').write('\n'.join([
        '// Gerado por arte/scripts/enfeites_cidade.py a partir de arte/blender/construcao_sprites.py. Não edite à mão.',
        '',
        '/** Enfeites da cidade: onde fica o pé na imagem (fração, para o setOrigin). As imagens vêm em 2x (ESCALA_ARTE). */',
        'export const ENFEITES: Record<string, { x: number; y: number }> = {', *linhas, '};',
        '',
        '/** Onde o bairro pendura cada bolinha na árvore de Natal, em px do mapa a partir do pé dela. */',
        f'export const BOLINHAS_NATAL = [{pontos}];', '']))
    print(len(linhas), 'enfeites')


if __name__ == '__main__':
    main()
