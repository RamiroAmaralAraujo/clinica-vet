// Conteúdo da Trilha de voltagem: tamanho da placa e das sobras em cada fase.
export interface CfgTrilha {
  colunas: number;
  linhas: number;
  /** Peças no caminho certo: mínimo e máximo. */
  caminho: [number, number];
  /** Peças do caminho que já vêm presas na placa. */
  presas: number;
  /** Peças a mais na bandeja, que levam ao valor errado. */
  sobras: number;
  paredes: number;
}

export function faseDaTrilha(n: number): CfgTrilha {
  if (n <= 2) return { colunas: 4, linhas: 3, caminho: [4, 5], presas: 1, sobras: n, paredes: 2 };
  if (n <= 5) return { colunas: 4, linhas: 4, caminho: [5, 7], presas: 1, sobras: 2, paredes: 3 };
  if (n <= 9) return { colunas: 5, linhas: 4, caminho: [6, 8], presas: 2, sobras: 3, paredes: 4 };
  if (n <= 14) return { colunas: 5, linhas: 4, caminho: [7, 9], presas: 2, sobras: 3, paredes: 3 };
  return { colunas: 5, linhas: 5, caminho: [8, 10], presas: 3, sobras: n % 2 ? 4 : 3, paredes: 5 };
}

/** Volts que uma peça pode somar ou tirar. */
export const VOLTS = [1, 2, 3, 4, 5, -1, -2, -3];
/** Uma dica põe uma peça certa no lugar e conta como estes movimentos. */
export const CUSTO_DA_DICA = 3;
