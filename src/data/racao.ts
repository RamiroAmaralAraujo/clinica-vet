// Conteúdo da Hora da ração: a fome de cada paciente e o jeito que a ração cai.

/** Fome mínima e máxima, em partes do pote. */
export const FOME: Record<string, [number, number]> = {
  hamster: [0.2, 0.34], coelho: [0.3, 0.46], yorkshire: [0.34, 0.5], gato: [0.42, 0.6], salsicha: [0.5, 0.7], cachorro: [0.62, 0.82],
};

/** Como a ração sai do saco: sempre igual, cada vez mais rápido, ou aos trancos. */
export type Jorro = 'calmo' | 'acelera' | 'trancos';
/** O que complica um pote: a faixa sobe e desce, o pote vaza depois de cheio, ou a faixa some quando a ração cai. */
export type Truque = 'nenhum' | 'balanca' | 'furado' | 'some';
export const RACAO = {
  erros: 3, // potes errados que encerram a partida
  balanco: { quanto: 0.06, ritmo: 1.7 }, // a faixa que balança: partes do pote e radianos por segundo
  furo: { vaza: 0.06, espera: 1 }, // o pote furado perde ração (potes por segundo) até a medida, um pouco depois
  resto: 0.22, // segundos de ração que ainda caem depois de soltar o dedo
  perfeito: 0.3, // parte do meio da faixa que vale "na medida"
  pontos: { perfeito: 3, bom: 2, completou: 1 },
  metas: [0.34, 0.6, 0.82], // parte dos pontos para cada estrela
};

export function faseDaRacao(n: number) {
  const jorros: Jorro[] = n <= 2 ? ['calmo'] : n <= 5 ? ['calmo', 'acelera'] : ['calmo', 'acelera', 'trancos'];
  return {
    pacientes: Math.min(7, 3 + Math.ceil(n / 3)),
    faixa: Math.max(0.032, 0.07 - n * 0.0025), // meia largura da faixa certa
    vazao: Math.min(0.66, 0.28 + n * 0.02), // potes por segundo
    jorros,
    truques: (['balanca', 'furado', 'some'] as Truque[]).slice(0, n < 3 ? 0 : n < 6 ? 1 : n < 9 ? 2 : 3),
    enrolados: Math.min(0.85, 0.3 + n * 0.03), // parte dos potes com truque
  };
}
