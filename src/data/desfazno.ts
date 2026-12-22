// Conteúdo do Desfaz-nó: quantos pontos e fios há no músculo em cada fase.
export interface CfgNo {
  pontos: number;
  fios: number;
  /** Pontos que não saem do lugar. */
  presos: number;
  /** Mínimo de cruzamentos no começo. */
  cruzamentos: number;
}

export function faseDoNo(n: number): CfgNo {
  if (n <= 2) return { pontos: 4 + n, fios: 5 + n, presos: 0, cruzamentos: n };
  if (n <= 5) return { pontos: 7, fios: 10, presos: 0, cruzamentos: 4 };
  if (n <= 9) return { pontos: 8, fios: 12, presos: n % 2, cruzamentos: 6 };
  if (n <= 14) return { pontos: 10, fios: 15, presos: 1 + (n % 2), cruzamentos: 9 };
  return { pontos: 12, fios: 19, presos: 2, cruzamentos: 13 };
}

export const NO = {
  area: { w: 580, h: 640 },
  /** Distância mínima entre pontos, e entre um ponto e um fio que não é dele, no desenho desfeito. */
  longe: 118,
  folga: 52,
  /** Um fio que passa mais perto que isto de um ponto alheio ainda conta como nó. */
  toca: 42,
  /** Quantos movimentos a dica custa. */
  dica: 3,
};
