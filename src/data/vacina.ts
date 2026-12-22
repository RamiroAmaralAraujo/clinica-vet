// Conteúdo da Vacina na hora certa: os mimos que distraem e a dificuldade de cada fase.
export const MIMOS = ['petshop-1', 'petshop-4', 'combina-novelo'] as const; // petisco, bolinha e novelo
export const PACIENTES_DA_VACINA = ['cachorro', 'gato', 'coelho', 'yorkshire', 'hamster', 'salsicha'];

export const VACINA = {
  sustos: 3, // no terceiro, a fila para
  perfeito: 0.28, // parte do meio da área verde que vale "perfeito"
  acalma: 0.45, // quanto o mimo certo acalma
  irrita: 0.2, // quanto o mimo errado irrita
  devolve: 3, // perfeitas seguidas que devolvem um coração
  novoDesejo: [2.2, 3.8], // segundos até ele querer outra coisa
};

/** Fila, ponteiro e paciência de cada fase. Velocidade em idas por segundo; área em partes do mostrador. */
export function faseDaVacina(n: number) {
  return {
    pacientes: Math.min(8, 2 + Math.ceil(n / 2)),
    perigo: n < 3 ? 0 : Math.min(0.3, 0.12 + n * 0.008), // zona vermelha colada no verde: dois sustos
    velocidade: Math.min(1.05, 0.42 + n * 0.035),
    area: Math.max(0.17, 0.36 - n * 0.012),
    inquieto: Math.min(0.24, 0.09 + n * 0.008), // calma perdida por segundo
  };
}
