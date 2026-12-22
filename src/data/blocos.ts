// Conteúdo do Memória cheia: os arquivos (peças) que chegam e o que cada fase pede.
import { folga } from './desafio';

/** Peças, em casas [x, y]. A cor vem da posição na lista. */
export const PECAS: [number, number][][] = [
  [[0, 0]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
  [[1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]],
  [[0, 0], [1, 0], [2, 0], [0, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
];
/** Quantas vezes cada tamanho de peça entra no sorteio: as pequenas são raras, e o blocão também. */
export const PESO_DA_PECA = (casas: number, dureza: number) => ({ 1: 0.35, 2: 1, 3: 1.3, 4: 1.2, 5: 0.5 + dureza * 0.02, 6: 0.6 + dureza * 0.02, 9: 0.25 + dureza * 0.02 })[casas] ?? 1;

export const CORES_DOS_BLOCOS = [0xf0384f, 0x2f8bff, 0xffb41f, 0x2fbf5b, 0x9a5cf0, 0xff7ab8, 0x22c3d6];

export interface CfgBlocos {
  /** Pastas esquecidas na memória: cada uma sai quando a linha ou a coluna dela se completa. */
  pastas: number;
  /** Casas ocupadas sem pasta, no começo. */
  lixo: number;
  folga: number;
  dureza: number;
}

export function faseDosBlocos(n: number): CfgBlocos {
  return { pastas: Math.min(16, 4 + Math.floor(n * 0.6)), lixo: Math.min(18, 2 + Math.floor(n * 0.8)), folga: folga(n, 1.9, 1.35), dureza: n };
}

export const MEMORIA_CHEIA = {
  lado: 8,
  /** Peças na bandeja por vez. */
  bandeja: 3,
};
