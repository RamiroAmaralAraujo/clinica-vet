"""Folhas de animação da Dra. Fabrine, do mascote e do Toninho que andam pela cidade.

Entrada: arte/meshy/previas/quadros/<nome>-NN.png (640 px, feitos por arte/meshy/render_quadros.py).
Saída:   public/assets/mundo/<nome>.webp (grade de até COLUNAS quadros por linha) e src/data/folhasPersonagens.ts.

Todos os quadros de um personagem usam o mesmo recorte, com o chão na mesma altura: trocar de animação não faz o pé pular.

Uso: python arte/scripts/personagens_folhas.py
"""
import glob
import math
import os

from PIL import Image

from mundo_jogo import PREVIAS, RAIZ, SAIDA, colorir

QUADROS = os.path.join(PREVIAS, 'quadros')
TS = os.path.join(RAIZ, 'src', 'data', 'folhasPersonagens.ts')
COLUNAS = 8
PX_POR_METRO = 640 / 1.6  # do render

CHAO = 320 + 0.5 * math.cos(math.radians(30)) * PX_POR_METRO  # altura, no render, do ponto do chão embaixo do meio do corpo

# px de textura por metro; 'pe' = animação que diz onde fica a sola do pé (None = o ponto do chão embaixo do corpo)
PERSONAGENS = {
    'fabrine': {'escala': 285, 'pe': 'fabrine-parada', 'anims': ['fabrine-parada', 'fabrine-andando', 'fabrine-acenando']},
    'mascote': {'escala': 209, 'pe': None, 'anims': [
        'mascote-bola', 'mascote-abanando', *[f'mascote-andando-{s}' for s in ('xm', 'xp', 'ym', 'yp')],
        'mascote-deitando', 'mascote-deitado', 'mascote-dormindo', 'mascote-brincando']},
    'toninho': {'escala': 200, 'pe': None, 'anims': [
        'toninho-abanando', *[f'toninho-andando-{s}' for s in ('xm', 'xp', 'ym', 'yp')],
        'toninho-deitando', 'toninho-deitado', 'toninho-dormindo', 'toninho-brincando']},
    'bola': {'escala': 209, 'pe': None, 'anims': ['bola-mascote']},
}


def main():
    linhas = [
        '// Gerado por arte/scripts/personagens_folhas.py. Não edite à mão.',
        '',
        '/** Folhas da Fabrine e do mascote: tamanho do quadro em px de textura, quantos quadros e a altura do pé (fração, para o setOrigin). */',
        'export const FOLHAS_PERSONAGENS: Record<string, { w: number; h: number; quadros: number; pe: number }> = {',
    ]
    for p in PERSONAGENS.values():
        ims = {a: [Image.open(f).convert('RGBA') for f in sorted(glob.glob(os.path.join(QUADROS, f'{a}-*.png')))] for a in p['anims']}
        caixas = {a: [im.getbbox() for im in l] for a, l in ims.items()}
        todas = [b for l in caixas.values() for b in l]
        meio = 320  # o eixo do personagem cai no meio do render
        meia = max(max(meio - b[0], b[2] - meio) for b in todas) + 1
        y0, y1 = min(b[1] for b in todas) - 1, max(b[3] for b in todas) + 1
        pe = max(b[3] for b in caixas[p['pe']]) if p['pe'] else CHAO
        k = p['escala'] / PX_POR_METRO
        w, h = round(2 * meia * k), round((y1 - y0) * k)
        for a, l in ims.items():
            folha = Image.new('RGBA', (w * min(COLUNAS, len(l)), h * -(-len(l) // COLUNAS)))
            for i, im in enumerate(l):
                q = colorir(im.crop((meio - meia, y0, meio + meia, y1)).resize((w, h), Image.LANCZOS))
                folha.alpha_composite(q, (i % COLUNAS * w, i // COLUNAS * h))
            folha.save(os.path.join(SAIDA, f'{a}.webp'), 'WEBP', quality=88, alpha_quality=90, method=5)
            linhas.append(f"  '{a}': {{ w: {w}, h: {h}, quadros: {len(l)}, pe: {round((pe - y0) * k / h, 4)} }},")
            print(a, len(l), 'quadros', folha.size)
    linhas += ['};', '']
    open(TS, 'w', encoding='utf-8', newline='\n').write('\n'.join(linhas))


if __name__ == '__main__':
    main()
