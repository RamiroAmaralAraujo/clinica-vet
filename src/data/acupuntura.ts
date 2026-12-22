// Conteúdo dos Pontos de acupuntura: tamanho do desenho e quantas agulhas se perdem em cada fase.
export interface CfgAcupuntura {
  pontos: number;
  /** Quantos caminhos além do traço que passa por todos os pontos uma vez. */
  voltas: number;
  /** Caminhos que precisam ser feitos duas vezes. */
  duplos: number;
  /** Caminhos de mão única. */
  setas: number;
  /** O traço tem de terminar num ponto marcado. */
  final: boolean;
  /** Quantas agulhas há para gastar: acabou, perdeu. */
  agulhas: number;
}

export function faseDaAcupuntura(n: number): CfgAcupuntura {
  return { ...desenho(n), final: n >= 6, agulhas: Math.max(8, 14 - Math.floor(n / 3)) };
}

function desenho(n: number): Omit<CfgAcupuntura, 'final' | 'agulhas'> {
  if (n <= 2) return { pontos: 4 + (n > 1 ? 1 : 0), voltas: 1, duplos: 0, setas: 0 };
  if (n <= 5) return { pontos: 6, voltas: 2, duplos: 0, setas: 0 };
  if (n <= 9) return { pontos: 7, voltas: 3, duplos: n % 2, setas: 0 };
  if (n <= 14) return { pontos: 8, voltas: 4, duplos: 1, setas: n % 2 ? 2 : 1 };
  return { pontos: 9, voltas: 5, duplos: 1 + (n % 2), setas: 2 };
}
/** Voltar um passo gasta 1; recomeçar e pedir dica gastam mais. Que parte das agulhas dá para gastar em cada estrela. */
export const CUSTO = { recomeco: 3, dica: 3 };
export const GASTOS = { tres: 0.3, duas: 0.65 };
/** Lugares possíveis no corpo do paciente: colunas e linhas da malha. */
export const MALHA = { colunas: 5, linhas: 5 };
