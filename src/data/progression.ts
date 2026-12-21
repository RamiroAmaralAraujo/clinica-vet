import type { ChainId } from './chains';

// Progressão do jogador. Cada nível pode liberar geradores, cadeias, áreas e capítulos da história.
// A lore ainda não existe: "chapter" é só um gancho para a história entrar depois sem mudar o código.

export interface LevelDef {
  level: number;
  xpToNext: number; // XP para passar deste nível para o próximo
  // Nível máximo de item que os pedidos podem pedir neste nível, por cadeia liberada.
  maxOrderLevel: number;
  maxItemsPerOrder: number;
  unlockChains: ChainId[];
  chapter?: string; // id do capítulo da história que começa neste nível (lore futura)
  reward?: { coins?: number; energy?: number };
}

export const LEVELS: LevelDef[] = [
  { level: 1, xpToNext: 10, maxOrderLevel: 3, maxItemsPerOrder: 1, unlockChains: ['curativos'], chapter: 'cap1_reabertura' },
  { level: 2, xpToNext: 25, maxOrderLevel: 4, maxItemsPerOrder: 2, unlockChains: ['remedios'], reward: { coins: 20, energy: 20 } },
  { level: 3, xpToNext: 45, maxOrderLevel: 4, maxItemsPerOrder: 2, unlockChains: ['petshop'], reward: { coins: 30, energy: 30 } },
  { level: 4, xpToNext: 70, maxOrderLevel: 5, maxItemsPerOrder: 2, unlockChains: [], chapter: 'cap2_primeiro_mentor', reward: { coins: 50, energy: 40 } },
  { level: 5, xpToNext: 100, maxOrderLevel: 6, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 80, energy: 50 } },
  { level: 6, xpToNext: 140, maxOrderLevel: 7, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 120, energy: 60 } },
  { level: 7, xpToNext: 200, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], chapter: 'cap3_nova_clinica', reward: { coins: 200, energy: 80 } },
];

export function levelDef(level: number): LevelDef {
  return LEVELS[Math.min(level, LEVELS.length) - 1];
}

export function unlockedChains(level: number): ChainId[] {
  return LEVELS.filter((l) => l.level <= level).flatMap((l) => l.unlockChains);
}
