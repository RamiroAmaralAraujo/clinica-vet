"""Gera .blend e PNG de cada modelo.  Uso: python gerar.py [filtro...]"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import itens  # noqa: E402

args = [a for a in sys.argv[1:] if not a.startswith('-')]
if '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]

trabalhos = []
for cadeia, funcs in itens.ITENS.items():
    for nivel, f in enumerate(funcs, 1):
        trabalhos.append((f'{cadeia}-{nivel}', 'itens', f, {}))

try:
    import extras  # geradores, pets, cenário e tiles
    trabalhos += extras.TRABALHOS
except ImportError:
    pass

import pets  # noqa: E402
import fabrine  # noqa: E402

PET = {'giro': -12, 'elevacao': 12, 'amostras': 48}
trabalhos += [
    ('pet-cachorro', 'pets', pets.cachorro, PET),
    ('pet-gato', 'pets', pets.gato, PET),
    ('pet-coelho', 'pets', pets.coelho, PET),
    ('pet-hamster', 'pets', pets.hamster, PET),
    ('pet-salsicha', 'pets', pets.salsicha, PET),
    ('pet-yorkshire', 'pets', pets.yorkshire, PET),
    # Fabrine: retrato da cintura para cima e close do rosto (diálogos e HUD)
    ('fabrine', 'personagens', fabrine.fabrine_busto, {'giro': -14, 'elevacao': 6, 'res': 768, 'amostras': 64,
                                                        'enquadrador': fabrine.enquadrar_busto}),
    ('fabrine-rosto', 'personagens', fabrine.fabrine_busto, {'giro': -14, 'elevacao': 6, 'res': 512, 'amostras': 64,
                                                              'enquadrador': lambda cam: fabrine.enquadrar_busto(cam, -1.25, 1.04)}),
]

for nome, sub, f, opts in trabalhos:
    if args and not any(a in nome for a in args):
        continue
    t = time.time()
    lib.limpar()
    lib._cache.clear()
    f()
    lib.salvar(nome, sub, **opts)
    print(f'{nome}: {time.time() - t:.1f}s', flush=True)
