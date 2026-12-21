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
