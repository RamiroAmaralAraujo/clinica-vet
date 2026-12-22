// Conta do "tranco" da câmera (o zoom rápido dos combos), sem nada de desenho.

export interface Tela {
  /** Zoom normal da câmera: nos celulares ele é maior que 1 (NITIDEZ, em src/ui/tela.ts). */
  zoom: number;
  largura: number;
  altura: number;
  /** Folga acima da área do jogo: a rolagem normal é -folga. */
  folga: number;
}

/** Câmera aproximada em `forca` (0,05 = 5%) sem sair do centro da tela. Com força 0 é a câmera normal. */
export function aproximar(t: Tela, forca: number) {
  const f = 1 + Math.max(0, forca);
  const sobra = (1 - 1 / f) / 2;
  return { zoom: t.zoom * f, x: t.largura * sobra, y: t.altura * sobra - t.folga };
}

/** Quanto a tela aproxima em cada cascata: nada até a segunda, e nunca mais de 5%. */
export function forcaDoCombo(cascata: number) {
  return cascata < 3 ? 0 : Math.min(0.05, 0.012 * cascata);
}
