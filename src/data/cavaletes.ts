// Conteúdo da Pista de cavaletes: ritmo, quantidade de barras e quanto vale cada passo.
export interface CfgCavaletes {
  barras: number;
  /** Quantos pixels a pista anda por segundo. */
  velocidade: number;
  /** Menor e maior tempo entre duas barras, em segundos. */
  intervalo: [number, number];
  /** Chance de uma barra vir logo atrás da outra. */
  dupla: number;
  /** Quantas vezes a pista fica mais rápida na segunda metade. */
  acelera: number;
  /** Tropeços até ele se cansar. */
  folego: number;
}

export function faseDosCavaletes(n: number): CfgCavaletes {
  const k = Math.min(n - 1, 24);
  return {
    barras: 10 + Math.min(14, k),
    velocidade: 250 + k * 9,
    intervalo: [Math.max(0.95, 1.7 - k * 0.04), Math.max(1.3, 2.3 - k * 0.05)],
    dupla: n < 4 ? 0 : Math.min(0.4, 0.1 + k * 0.015),
    acelera: n < 4 ? 1 : Math.min(1.3, 1.14 + k * 0.01),
    folego: n < 10 ? 5 : 4,
  };
}

export const CAVALETES = {
  /** Distância entre as patas da frente e as de trás, em pixels da pista. */
  corpo: 194,
  /** Erro máximo, em segundos, para um passo perfeito e para um bom. */
  perfeito: 0.075,
  bom: 0.17,
  /** Duas batidas nunca ficam mais perto que isto, para dar tempo ao dedo. */
  respiro: 0.27,
  /** Acertos seguidos que devolvem um pouco de fôlego. */
  recupera: 10,
  /** Tempo até a primeira barra. */
  entrada: 2.4,
  valor: { perfeito: 1, bom: 0.7 },
  /** Toques longe de qualquer barra: os primeiros são de graça, os outros descontam. */
  vazio: { livres: 4, desconto: 0.3 },
  /** Parte do máximo para uma, duas e três estrelas. */
  metas: [0.45, 0.68, 0.86],
};
