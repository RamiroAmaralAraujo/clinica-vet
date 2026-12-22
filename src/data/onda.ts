// Conteúdo da Onda certa: quantas áreas tratar e quais controles o aparelho tem em cada fase.
export type Controle = 'altura' | 'largura' | 'posicao';

import { folga } from './desafio';

export interface CfgOnda {
  areas: number;
  controles: Controle[];
  /** Quanto a onda do paciente sobe e desce sozinha (0: parada). */
  balanco: number;
  /** Erro máximo em cada controle, de 0 a 1. */
  tolerancia: number;
  /** Quanto ela alarga e estreita sozinha. */
  balancoLargura: number;
  /** Quanto tempo a onda precisa ficar encaixada, em segundos. */
  segura: number;
  /** O relógio, em vezes o tempo de três estrelas. */
  folga: number;
}

export function faseDaOnda(n: number): CfgOnda {
  return { ...aparelho(n), balancoLargura: n < 7 ? 0 : n < 15 ? 0.05 : 0.07, segura: Math.min(1.2, 0.7 + n * 0.03), folga: folga(n, 1.9, 1.5) };
}

function aparelho(n: number): Omit<CfgOnda, 'balancoLargura' | 'segura' | 'folga'> {
  if (n <= 2) return { areas: 3, controles: ['altura', 'largura'], balanco: 0, tolerancia: 0.07 };
  if (n <= 5) return { areas: 4, controles: ['altura', 'largura'], balanco: n === 5 ? 0.08 : 0, tolerancia: 0.06 };
  if (n <= 9) return { areas: 4, controles: ['altura', 'largura', 'posicao'], balanco: 0, tolerancia: 0.06 };
  if (n <= 14) return { areas: 5, controles: ['altura', 'largura', 'posicao'], balanco: n % 2 ? 0.08 : 0, tolerancia: 0.055 };
  return { areas: 5, controles: ['altura', 'largura', 'posicao'], balanco: 0.11, tolerancia: 0.055 };
}

export const ONDA = {
  /** Cada área começa pelo menos a esta distância do encaixe, em cada controle. */
  longe: 0.28,
  /** Segundos por área para três estrelas: base e o que cada dificuldade soma. */
  tempo: { base: 5.5, posicao: 3, balanco: 2 },
};
