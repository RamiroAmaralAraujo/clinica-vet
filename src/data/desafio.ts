// O que deixa o jogo mais desafiador em todos os minigames: energia por partida, subida da dificuldade, fases
// difíceis, sequência de vitórias, segunda chance e baú de estrelas. As contas ficam em src/core/minigames.ts.
import type { Premio } from './premios';

/** Energia (a mesma da clínica) para entrar numa partida, e quanto três estrelas devolvem. A primeira de cada jogo é grátis. */
export const PARTIDA = { custo: 10, devolve: 5 };

/** Lanche: cada compra no mesmo dia custa isto a mais que a anterior. */
export const LANCHE_SOBE = 120;

/** Fase difícil: a cada cinco, marcada em vermelho e com moedas em dobro. */
export const faseDificil = (n: number) => n % 5 === 0;

/**
 * O quanto a fase aperta, na escala das tabelas de cada jogo. Sobe mais depressa que o número da fase,
 * dá um salto na fase difícil e alivia na seguinte.
 */
export function dureza(n: number): number {
  if (n <= 1) return 1;
  return Math.round(1 + (n - 1) * 1.6) + (faseDificil(n) ? 3 : n % 5 === 1 ? -2 : 0);
}

/** Vitórias seguidas, em qualquer minigame: a partir de quantas, e a parte a mais de moedas. */
export const SEGUIDAS = [
  { de: 3, bonus: 0.25 },
  { de: 5, bonus: 0.5 },
  { de: 7, bonus: 1 },
];

/** Moedas para continuar uma partida perdida (uma vez por partida). */
export const SEGUNDA_CHANCE = 90;

/** A cada tantas estrelas somadas nos minigames, um baú com um destes prêmios. */
export const BAU_DE_ESTRELAS = {
  cada: 15,
  premios: [
    { moedas: 180, energia: 20 },
    { figurinhas: 2, energia: 20 },
    { patinhas: 8, moedas: 80 },
    { fichas: 1, ingressos: 3, moedas: 60 },
    { tesoura: 1, energia: 30 },
    { coringa: 1, moedas: 60 },
  ] as Premio[],
};

/** Folga dos limites de movimentos: quantas vezes o menor caminho a fase deixa gastar. Aperta com a dureza. */
export const folga = (dureza: number, solta = 2, justa = 1.4) => Math.max(justa, solta - dureza * 0.025);
