"""Objetos do modo construção dos capítulos 5 a 10: recorta os renders de arte/meshy/construcao.py, põe a sombra no chão
e gera public/assets/mundo/obj-*.webp e src/data/construcaoArteHistoria.ts.

Uso: python arte/scripts/construcao_historia.py   (na raiz do projeto)
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ORIGEM = Path("arte/meshy/previas/construcao")
SAIDA = Path("public/assets/mundo")
E = 2  # px de textura por px lógico
PPU = 36.5  # px lógicos por unidade do mapa (a PROJECAO de construcaoArte.ts)
QUADRO, MEIO = 7.2, 1.7  # os mesmos de arte/meshy/construcao.py
# objeto: sombra (largura, fundo) no giro 0, altura, giros
OBJETOS = {
    "pipoca": (1.5, 1.2, 2.3, (0, 3)), "horta": (2.3, 2.2, 1.2, (0,)), "radio": (0.9, 0.9, 2.6, (0, 3)), "gangorra": (3.0, 0.7, 1.1, (0, 1)),
    "barco": (2.7, 1.1, 1.9, (0, 3)), "medalha": (2.2, 2.2, 2.7, (0, 3)), "coreto": (4.6, 4.2, 3.9, (0, 3)),
}
C, S = math.cos(math.radians(35)), math.sin(math.radians(35))
linhas = []
for nome, (larg, fundo, alto, giros) in OBJETOS.items():
    for giro in giros:
        e = PPU * E
        lado = round(QUADRO * e)
        img = Image.open(ORIGEM / f"{nome}-{giro}.png").convert("RGBA").resize((lado, lado), Image.LANCZOS)
        ox, oy = lado / 2, lado / 2 + MEIO * math.cos(math.radians(30)) * e
        w, d = (larg, fundo) if giro % 2 == 0 else (fundo, larg)
        sombra = Image.new("L", (lado, lado), 0)
        cantos = [(sx * w / 2 - 0.08, sy * d / 2 - 0.04) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        ImageDraw.Draw(sombra).polygon([(ox + (x * C - y * S) * e, oy - (x * S + y * C) * 0.5 * e) for x, y in cantos], fill=110)
        base = Image.new("RGBA", (lado, lado), (24, 30, 40, 0))
        base.putalpha(sombra.filter(ImageFilter.GaussianBlur(0.1 * e)))
        base.alpha_composite(img)
        x0, y0, x1, y1 = base.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox()
        x0, y0, x1, y1 = x0 // E * E, y0 // E * E, -(-x1 // E) * E, -(-y1 // E) * E
        base.crop((x0, y0, x1, y1)).save(SAIDA / f"obj-{nome}-{giro}.webp", quality=90, method=6)
        linhas.append(f"  '{nome}-{giro}': {{ dx: {round((x0 - ox) / E, 1)}, dy: {round((y0 - oy) / E, 1)}, w: {(x1 - x0) // E}, h: {(y1 - y0) // E}, alto: {round(alto * math.cos(math.radians(30)) * PPU, 1)} }},")
Path("src/data/construcaoArteHistoria.ts").write_text(
    "// GERADO por arte/scripts/construcao_historia.py a partir de arte/meshy/construcao.py. Não edite à mão.\n"
    "import type { ArteObjeto } from './construcaoArte';\n\nexport const ARTE_HISTORIA: Record<string, ArteObjeto> = {\n" + "\n".join(linhas) + "\n};\n"
)
print(len(linhas), "imagens")
