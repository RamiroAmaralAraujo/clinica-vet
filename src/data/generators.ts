import type { ChainId } from './chains';

export interface GeneratorDef {
  id: string;
  name: string;
  short: string;
  chain: ChainId;
  energyCost: number;
  // Chance de sair cada nível ao tocar (soma 1).
  drops: { level: number; chance: number }[];
  unlockLevel: number; // nível do jogador que libera o gerador
  sprite: string;
}

export const GENERATORS: GeneratorDef[] = [
  {
    id: 'armario_curativos',
    name: 'Armário de curativos',
    short: 'ARM',
    chain: 'curativos',
    energyCost: 1,
    drops: [{ level: 1, chance: 0.85 }, { level: 2, chance: 0.15 }],
    unlockLevel: 1,
    sprite: 'gerador-curativos',
  },
  {
    id: 'farmacia',
    name: 'Farmácia',
    short: 'FARM',
    chain: 'remedios',
    energyCost: 1,
    drops: [{ level: 1, chance: 0.85 }, { level: 2, chance: 0.15 }],
    unlockLevel: 2,
    sprite: 'gerador-remedios',
  },
  {
    id: 'prateleira_petshop',
    name: 'Prateleira do pet shop',
    short: 'PET',
    chain: 'petshop',
    energyCost: 1,
    drops: [{ level: 1, chance: 0.85 }, { level: 2, chance: 0.15 }],
    unlockLevel: 3,
    sprite: 'gerador-petshop',
  },
];

/**
 * Melhorias dos geradores: cada nível solta itens melhores. Compradas com moedas,
 * a partir de um nível do jogador. O nível 1 usa os `drops` do próprio gerador.
 */
export interface GeneratorUpgrade {
  nivel: number;
  preco: number; // moedas para chegar neste nível
  nivelJogador: number; // nível do jogador que libera
  drops: { level: number; chance: number }[];
}

export const GENERATOR_UPGRADES: GeneratorUpgrade[] = [
  { nivel: 2, preco: 120, nivelJogador: 3, drops: [{ level: 1, chance: 0.6 }, { level: 2, chance: 0.33 }, { level: 3, chance: 0.07 }] },
  { nivel: 3, preco: 300, nivelJogador: 5, drops: [{ level: 1, chance: 0.4 }, { level: 2, chance: 0.42 }, { level: 3, chance: 0.18 }] },
];

export const GENERATOR_MAX_LEVEL = 1 + GENERATOR_UPGRADES.length;
