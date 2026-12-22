// Conteúdo da Cadeirinha sob medida: quantas chapas e cores de parafuso há em cada fase.
export interface CfgCadeirinha {
  chapas: number;
  cores: number;
  /** Parte dos parafusos que começa debaixo de outra chapa. */
  cobertos: number;
  /** Quantas bancadas sortear para ficar com a mais difícil. */
  sorteios: number;
  /** Furos para guardar parafuso que ainda não tem caixa. */
  vagas: number;
}

export function faseDaCadeirinha(n: number): CfgCadeirinha {
  return { ...bancada(n), vagas: n < 7 ? 4 : 3 };
}

function bancada(n: number): Omit<CfgCadeirinha, 'vagas'> {
  if (n <= 2) return { chapas: 3 + n, cores: 3, cobertos: 0.2, sorteios: 1 };
  if (n <= 5) return { chapas: 6, cores: 4, cobertos: 0.35, sorteios: 3 };
  if (n <= 9) return { chapas: 8, cores: 4 + (n % 2), cobertos: 0.45, sorteios: 5 };
  if (n <= 14) return { chapas: 10, cores: 5, cobertos: 0.5, sorteios: 6 };
  return { chapas: 12, cores: 6, cobertos: 0.55, sorteios: 4 };
}

export const CADEIRINHA = {
  area: { w: 600, h: 690 },
  /** Parafusos que cabem em cada caixa, e caixas abertas ao mesmo tempo. */
  caixa: 3,
  abertas: 2,
  /** Dicas por partida. */
  dicas: 3,
  /** Raio do parafuso, para saber o que está coberto. */
  raio: 24,
  /** Mais furos ocupados ao mesmo tempo (cada dica conta como um) para três e duas estrelas. */
  metas: { tres: 2, duas: 3 },
};
