// Conteúdo do Laser que alivia: tamanho do quadro e o que há nele em cada fase.
import { folga } from './desafio';

export interface CfgLaser {
  colunas: number;
  linhas: number;
  /** Espelhos que o feixe usa. */
  espelhos: number;
  /** Cristais que dividem o feixe em dois. */
  cristais: number;
  /** Espelhos a mais, fora do caminho. */
  falsos: number;
  /** Pontos doloridos. */
  dores: number;
  /** Mínimo de toques para resolver. */
  minimo: number;
  /** Casas em que a luz não pode encostar. */
  sensiveis: number;
  /** Quantas vezes o mínimo de toques a fase deixa gastar. */
  folga: number;
}

export function faseDoLaser(n: number): CfgLaser {
  return { ...quadro(n), sensiveis: n < 4 ? 0 : n < 8 ? 1 : n < 15 ? 2 : 3, folga: folga(n, 2.4, 1.6) };
}

function quadro(n: number): Omit<CfgLaser, 'sensiveis' | 'folga'> {
  if (n <= 2) return { colunas: 5, linhas: 5, espelhos: 1 + n, cristais: 0, falsos: 1, dores: 2, minimo: n };
  if (n <= 5) return { colunas: 5, linhas: 6, espelhos: 4, cristais: 0, falsos: 2, dores: 3, minimo: 2 };
  if (n <= 9) return { colunas: 6, linhas: 7, espelhos: 5, cristais: n % 2 ? 1 : 0, falsos: 3, dores: 4, minimo: 3 };
  if (n <= 14) return { colunas: 6, linhas: 7, espelhos: 6, cristais: 1, falsos: 3, dores: 5, minimo: 4 };
  return { colunas: 6, linhas: 7, espelhos: 6, cristais: 2, falsos: 4, dores: 6, minimo: 4 };
}
/** Uma dica vira um espelho certo e conta como estes toques. */
export const CUSTO_DA_DICA_DO_LASER = 3;
