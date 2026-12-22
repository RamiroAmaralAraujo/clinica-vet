"""Recorta os cenários em quadrados pequenos para as figurinhas do álbum.

Uso: python arte/scripts/figurinhas.py   (na raiz do projeto)
"""
from pathlib import Path

from PIL import Image

CENARIO = Path("public/assets/cenario")
SAIDA = Path("public/assets/figurinhas")
LADO = 288
# nome da figurinha: altura (0 a 1) do centro do recorte no cenário
RECORTES = {"sitio": 0.45, "parque": 0.45, "hidro": 0.5, "petshop": 0.45, "clinica-noite": 0.45, "praca-festa": 0.45}

SAIDA.mkdir(parents=True, exist_ok=True)
for nome, centro in RECORTES.items():
    img = Image.open(CENARIO / f"fundo-{nome}.jpg").convert("RGB")
    w, h = img.size
    y = round(min(max(centro * h - w / 2, 0), h - w))
    img.crop((0, y, w, y + w)).resize((LADO, LADO), Image.LANCZOS).save(SAIDA / f"fig-{nome}.jpg", quality=86)
    print(f"fig-{nome}.jpg")
