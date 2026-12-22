// Os minigames da cidade: cada um tem um ícone no mapa e uma tela própria (src/scenes/minigames).
// As regras de prêmio e progresso ficam em src/core/minigames.ts; as de cada jogo, em src/core/<jogo>.ts.

export type MinigameId = 'banho';

export interface MinigameDef {
  id: MinigameId;
  nome: string;
  icone: string; // textura do ícone no mapa
  /** Como se joga, numa frase (aparece no cartão de início). */
  como: string;
  /** Capítulo em que abre. */
  desdeCapitulo: number;
  /** Ponta do balão no mapa da cidade. */
  lugar: { x: number; y: number };
  fundo: string;
  /** Jogo de recorde: não tem fases, vale a melhor pontuação. */
  recorde?: boolean;
}

export const MINIGAMES: MinigameDef[] = [
  {
    id: 'banho', nome: 'Banho e tosa', icone: 'mg-esponja', desdeCapitulo: 2, lugar: { x: 650, y: 335 }, fundo: 'fundo-banho',
    como: 'Esfregue até sumir a sujeira, enxágue, seque e escolha o laço que o bichinho pediu.',
  },
];

export const minigame = (id: MinigameId) => MINIGAMES.find((m) => m.id === id)!;
/** Nome da tela do Phaser de um minigame. */
export const cenaDoMinigame = (id: MinigameId) => `mg-${id}`;

/** O que uma partida rende: a primeira vitória numa fase paga bem; repetir paga pouco. */
export const PAGA = { primeira: { base: 20, estrela: 15 }, repetir: { base: 5, estrela: 5 } };
/** Extra da primeira vitória do dia em cada minigame. */
export const BONUS_DO_DIA = { patinhas: 2, ingressos: 1 };
