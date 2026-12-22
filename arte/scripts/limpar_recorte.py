"""Tira de um retrato os restos chapados do fundo que ficaram colados na borda do recorte.

Uso: python arte/scripts/limpar_recorte.py arquivo.png R G B [tolerancia]
Começa pelo lado de fora e só avança por pixels parecidos com a cor dada; depois suaviza a borda nova.
"""
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

arq, r, g, b, *tol = sys.argv[1:]
tol = int(tol[0]) if tol else 14
im = Image.open(arq).convert('RGBA')
a = np.asarray(im).copy()
h, w = a.shape[:2]
resto = np.abs(a[..., :3].astype(int) - [int(r), int(g), int(b)]).max(axis=2) <= tol
fora = a[..., 3] < 40
fila = deque((y, x) for y in range(h) for x in range(w) if fora[y, x])
tirado = np.zeros((h, w), bool)
while fila:
    y, x = fila.popleft()
    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
        if 0 <= ny < h and 0 <= nx < w and not fora[ny, nx] and (resto[ny, nx] or a[ny, nx, 3] < 200):
            fora[ny, nx] = tirado[ny, nx] = True
            fila.append((ny, nx))
perto = np.asarray(Image.fromarray((tirado * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
alfa = np.where(fora, 0, a[..., 3]).astype('uint8')
suave = np.asarray(Image.fromarray(alfa).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)))
a[..., 3] = np.where(perto, np.minimum(alfa, suave), alfa)
Image.fromarray(a).save(arq)
print(arq, int(tirado.sum()), 'pixels tirados')
