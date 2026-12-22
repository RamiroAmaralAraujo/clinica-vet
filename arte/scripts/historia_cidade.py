"""Peças da história na cidade (arte/meshy/previas/historia/*.png) no tamanho do mapa, com a sombra no chão.

Uso: python arte/scripts/historia_cidade.py   (na raiz do projeto)
Gera public/assets/mundo/historia-*.webp e src/data/historiaCidade.ts.
"""
from pathlib import Path
import math

from PIL import Image, ImageDraw, ImageFilter

ORIGEM = Path("arte/meshy/previas/historia")
SAIDA = Path("public/assets/mundo")
ARTE = 2  # pixels do arquivo por px do mapa (ESCALA_ARTE)
# peça: metros no quadro, altura do meio do quadro, px do mapa por metro, pegada (largura, profundidade), chão no mapa
PECAS = {
    "rede-aberta": ("aberta", 6.2, 1.75, 80, (4.2, 3.5), (1560, 528)),
    "rede-fechada": ("fechada", 6.2, 1.75, 80, (4.2, 3.5), (1560, 528)),
    "rede-duque": ("duque", 6.2, 1.75, 80, (4.2, 3.5), (1560, 528)),
    "toldo": ("toldo", 3.6, 0.95, 52, (2.2, 1.6), (920, 896)),
    "reboque": ("reboque", 3.6, 0.8, 66, (2.1, 1.05), (806, 962)),
}
C, S = math.cos(math.radians(35)), math.sin(math.radians(35))


def tela(x, y, z, e):
    """Metros para px, a partir do ponto do chão no meio da peça."""
    return ((x * C - y * S) * e, -((x * S + y * C) * 0.5 + z * math.cos(math.radians(30))) * e)


linhas = []
for nome, (arq, quadro, meio, ppm, (larg, prof), (cx, cy)) in PECAS.items():
    e = ppm * ARTE
    lado = round(quadro * e)
    img = Image.open(ORIGEM / f"{arq}.png").convert("RGBA").resize((lado, lado), Image.LANCZOS)
    # o chão no meio da peça cai aqui dentro do quadro
    ox, oy = lado / 2, lado / 2 - tela(0, 0, meio, e)[1]
    sombra = Image.new("L", (lado, lado), 0)
    cantos = [tela(sx * larg / 2 - 0.12, sy * prof / 2 - 0.05, 0, e) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ImageDraw.Draw(sombra).polygon([(ox + x, oy + y) for x, y in cantos], fill=120)
    sombra = sombra.filter(ImageFilter.GaussianBlur(0.09 * e))
    base = Image.new("RGBA", (lado, lado), (24, 30, 40, 0))
    base.putalpha(sombra)
    base.alpha_composite(img)
    x0, y0, x1, y1 = base.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox()
    base.crop((x0, y0, x1, y1)).save(SAIDA / f"historia-{nome}.webp", quality=90, method=6)
    linhas.append(f"  '{nome}': {{ x: {round(cx + (x0 - ox) / ARTE, 1)}, y: {round(cy + (y0 - oy) / ARTE, 1)}, w: {round((x1 - x0) / ARTE, 1)}, h: {round((y1 - y0) / ARTE, 1)}, base: {cy} }},")
    print(nome, linhas[-1])
Path("src/data/historiaCidade.ts").write_text(
    "// GERADO por arte/scripts/historia_cidade.py. Não editar à mão.\n"
    "// Canto e tamanho (px do mapa) de cada peça da história, e a altura do chão dela, que decide a ordem do desenho.\n"
    "export const PECAS_DA_HISTORIA = {\n" + "\n".join(linhas) + "\n} as const;\nexport type PecaDaHistoria = keyof typeof PECAS_DA_HISTORIA;\n"
)
