"""Figurinhas do álbum: recortes quadrados dos cenários e peças do mapa sem a sobra da sombra.

Uso: python arte/scripts/figurinhas.py   (na raiz do projeto)
"""
from pathlib import Path

import numpy as np
from PIL import Image

CENARIO = Path("public/assets/cenario")
SAIDA = Path("public/assets/figurinhas")
LADO = 288
# nome da figurinha: altura (0 a 1) do centro do recorte no cenário
RECORTES = {"sitio": 0.45, "parque": 0.45, "hidro": 0.5, "petshop": 0.45, "clinica-noite": 0.45, "praca-festa": 0.45}

SAIDA.mkdir(parents=True, exist_ok=True)
for nome, centro in RECORTES.items():
    if not (CENARIO / f"fundo-{nome}.jpg").exists():
        print(f"fundo-{nome}.jpg ainda não existe")
        continue
    img = Image.open(CENARIO / f"fundo-{nome}.jpg").convert("RGB")
    w, h = img.size
    y = round(min(max(centro * h - w / 2, 0), h - w))
    img.crop((0, y, w, y + w)).resize((LADO, LADO), Image.LANCZOS).save(SAIDA / f"fig-{nome}.webp", quality=86)
    print(f"fig-{nome}.webp")

# peças do mapa: a sombra (quase transparente) vai longe, então o recorte segue só o que é opaco
MUNDO = Path("public/assets/mundo")
OBJETOS = {"banco": "obj-banco-0", "casinha-nova": "obj-casinha-0", "parquinho": "obj-parquinho-0", "piscina": "obj-piscina-0", "clinica-nova": "obj-clinica-nova-0"}  # do modo construção
PECAS = ["mascote-bola", *OBJETOS, "van", "cidade-casa-1", "cidade-praca-arv-1", "cidade-loja-1", "poste-0", "cidade-fonte"]
for nome in PECAS:
    img = Image.open(MUNDO / f"{OBJETOS.get(nome, nome)}.webp").convert("RGBA")
    ys, xs = np.where(np.asarray(img)[:, :, 3] > 200)
    img = img.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    img.thumbnail((LADO, LADO), Image.LANCZOS)
    img.save(SAIDA / f"fig-{nome}.webp", quality=88)
    print(f"fig-{nome}.webp", img.size)
