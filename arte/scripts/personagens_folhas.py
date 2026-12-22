"""Folhas de animação da Dra. Fabrine e do mascote que andam pela cidade.

Entrada: arte/meshy/previas/quadros/<nome>-NN.png (640 px, feitos por arte/meshy/render_quadros.py).
Saída:   public/assets/mundo/<nome>.webp (grade de até COLUNAS quadros por linha) e src/data/folhasPersonagens.ts.

Todos os quadros de um personagem usam o mesmo recorte, com o chão na mesma altura: trocar de animação não faz o pé pular.

Uso: python arte/scripts/personagens_folhas.py
"""
import glob
import os

from PIL import Image

from mundo_jogo import CONTORNO_FABRINE, PREVIAS, RAIZ, SAIDA, colorir, contorno

QUADROS = os.path.join(PREVIAS, 'quadros')
TS = os.path.join(RAIZ, 'src', 'data', 'folhasPersonagens.ts')
COLUNAS = 8
PX_POR_METRO = 640 / 1.6  # do render

# px de textura por metro; a animação de referência diz onde fica a sola do pé
PERSONAGENS = {
    'fabrine': {'escala': 285, 'borda': CONTORNO_FABRINE, 'pe': 'fabrine-parada', 'anims': ['fabrine-parada', 'fabrine-andando', 'fabrine-acenando']},
    'mascote': {'escala': 209, 'borda': 0, 'pe': 'mascote-abanando', 'anims': ['mascote-bola', 'mascote-abanando', 'mascote-andando']},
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
        pe = max(b[3] for b in caixas[p['pe']])
        k = p['escala'] / PX_POR_METRO
        borda = p['borda'] + 2 if p['borda'] else 0
        iw, ih = round(2 * meia * k), round((y1 - y0) * k)
        w, h = iw + 2 * borda, ih + 2 * borda
        for a, l in ims.items():
            folha = Image.new('RGBA', (w * min(COLUNAS, len(l)), h * -(-len(l) // COLUNAS)))
            for i, im in enumerate(l):
                q = Image.new('RGBA', (w, h))
                q.alpha_composite(colorir(im.crop((meio - meia, y0, meio + meia, y1)).resize((iw, ih), Image.LANCZOS)), (borda, borda))
                if borda:
                    q = contorno(q, p['borda'])
                folha.alpha_composite(q, (i % COLUNAS * w, i // COLUNAS * h))
            folha.save(os.path.join(SAIDA, f'{a}.webp'), 'WEBP', quality=88, alpha_quality=90, method=5)
            linhas.append(f"  '{a}': {{ w: {w}, h: {h}, quadros: {len(l)}, pe: {round(((pe - y0) * k + borda) / h, 4)} }},")
            print(a, len(l), 'quadros', folha.size)
    linhas += ['};', '']
    open(TS, 'w', encoding='utf-8', newline='\n').write('\n'.join(linhas))


if __name__ == '__main__':
    main()
