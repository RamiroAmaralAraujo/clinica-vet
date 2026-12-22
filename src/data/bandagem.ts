// Conteúdo da Bandagem colorida: o tamanho da pata e quantas faixas há em cada fase.
import { folga } from './desafio';

export interface CfgBandagem {
  /** A pata é uma perna em cima de um pé mais comprido. */
  perna: { largura: number; altura: number };
  pe: { largura: number; altura: number };
  faixas: number;
  /** Quantas vezes o número de faixas o rolo aguenta de gestos. */
  folga: number;
}

const PATAS: Pick<CfgBandagem, 'perna' | 'pe'>[] = [
  { perna: { largura: 3, altura: 3 }, pe: { largura: 5, altura: 2 } },
  { perna: { largura: 3, altura: 4 }, pe: { largura: 5, altura: 3 } },
  { perna: { largura: 4, altura: 4 }, pe: { largura: 6, altura: 3 } },
  { perna: { largura: 4, altura: 5 }, pe: { largura: 6, altura: 3 } },
  { perna: { largura: 5, altura: 4 }, pe: { largura: 7, altura: 4 } },
];

export function faseDaBandagem(n: number): CfgBandagem {
  return { ...pata(n), folga: folga(n, 2.6, 1.8) };
}

function pata(n: number): Omit<CfgBandagem, 'folga'> {
  if (n <= 2) return { ...PATAS[0], faixas: 3 };
  if (n <= 5) return { ...PATAS[1], faixas: 4 };
  if (n <= 9) return { ...PATAS[2], faixas: 5 };
  if (n <= 14) return { ...PATAS[3], faixas: n % 2 ? 6 : 5 };
  return { ...PATAS[4], faixas: n % 2 ? 7 : 6 };
}

export const BANDAGEM = {
  /** Quantos gestos a dica custa. */
  dica: 3,
};
