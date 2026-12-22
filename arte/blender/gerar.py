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
    import extras  # geradores, cenário, tiles e ícones
    trabalhos += extras.TRABALHOS
except ImportError:
    pass


import combina  # noqa: E402  (peças do minigame Combina Pet)
trabalhos += combina.TRABALHOS

import recompensas  # noqa: E402  (cesta, moedas e ícones de prêmios)
trabalhos += recompensas.TRABALHOS

for nome, sub, f, opts in trabalhos:
    if args and not any(a in nome for a in args):
        continue
    t = time.time()
    lib.limpar()
    lib._cache.clear()
    f()
    lib.salvar(nome, sub, **opts)
    print(f'{nome}: {time.time() - t:.1f}s', flush=True)
