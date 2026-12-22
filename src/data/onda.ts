// Conteúdo da Onda certa: quantas áreas tratar e quais controles o aparelho tem em cada fase.
export type Controle = 'altura' | 'largura' | 'posicao';

export interface CfgOnda {
  areas: number;
  controles: Controle[];
  /** Quanto a onda do paciente sobe e desce sozinha (0: parada). */
  balanco: number;
  /** Erro máximo em cada controle, de 0 a 1. */
  tolerancia: number;
}

export function faseDaOnda(n: number): CfgOnda {
  if (n <= 2) return { areas: 3, controles: ['altura', 'largura'], balanco: 0, tolerancia: 0.07 };
  if (n <= 5) return { areas: 4, controles: ['altura', 'largura'], balanco: n === 5 ? 0.08 : 0, tolerancia: 0.06 };
  if (n <= 9) return { areas: 4, controles: ['altura', 'largura', 'posicao'], balanco: 0, tolerancia: 0.06 };
  if (n <= 14) return { areas: 5, controles: ['altura', 'largura', 'posicao'], balanco: n % 2 ? 0.08 : 0, tolerancia: 0.055 };
  return { areas: 5, controles: ['altura', 'largura', 'posicao'], balanco: 0.11, tolerancia: 0.055 };
}

export const ONDA = {
  /** Quanto tempo a onda precisa ficar encaixada, em segundos. */
  segura: 0.7,
  /** Cada área começa pelo menos a esta distância do encaixe, em cada controle. */
  longe: 0.28,
  /** Segundos por área para três estrelas: base e o que cada dificuldade soma. Duas estrelas é o dobro. */
  tempo: { base: 7, posicao: 4, balanco: 3 },
};
