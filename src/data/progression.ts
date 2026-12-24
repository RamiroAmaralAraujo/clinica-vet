import type { ChainId } from './chains';

// Progressão do jogador. Cada nível pode liberar geradores, cadeias e casas do tabuleiro.
// Os capítulos da história não dependem do nível: ficam em src/data/historia.ts.

export interface LevelDef {
  level: number;
  xpToNext: number; // XP para passar deste nível para o próximo
  // Níveis de item que os pedidos podem pedir neste nível, em qualquer cadeia liberada.
  minOrderLevel: number;
  maxOrderLevel: number;
  maxItemsPerOrder: number;
  unlockChains: ChainId[];
  reward?: { coins?: number; energy?: number };
}

export const LEVELS: LevelDef[] = [
  { level: 1, xpToNext: 15, minOrderLevel: 2, maxOrderLevel: 3, maxItemsPerOrder: 1, unlockChains: ['curativos'] },
  { level: 2, xpToNext: 40, minOrderLevel: 2, maxOrderLevel: 4, maxItemsPerOrder: 2, unlockChains: ['remedios'], reward: { coins: 30, energy: 5 } },
  { level: 3, xpToNext: 80, minOrderLevel: 2, maxOrderLevel: 4, maxItemsPerOrder: 2, unlockChains: [], reward: { coins: 40, energy: 5 } },
  { level: 4, xpToNext: 130, minOrderLevel: 2, maxOrderLevel: 5, maxItemsPerOrder: 2, unlockChains: ['petshop'], reward: { coins: 60, energy: 7 } },
  { level: 5, xpToNext: 200, minOrderLevel: 3, maxOrderLevel: 5, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 80, energy: 10 } },
  { level: 6, xpToNext: 300, minOrderLevel: 3, maxOrderLevel: 5, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 100, energy: 12 } },
  { level: 7, xpToNext: 430, minOrderLevel: 3, maxOrderLevel: 6, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 120, energy: 15 } },
  { level: 8, xpToNext: 590, minOrderLevel: 3, maxOrderLevel: 6, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 150, energy: 15 } },
  { level: 9, xpToNext: 780, minOrderLevel: 3, maxOrderLevel: 6, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 180, energy: 17 } },
  { level: 10, xpToNext: 1000, minOrderLevel: 4, maxOrderLevel: 6, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 220, energy: 20 } },
  { level: 11, xpToNext: 1250, minOrderLevel: 4, maxOrderLevel: 7, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 260, energy: 20 } },
  { level: 12, xpToNext: 1500, minOrderLevel: 4, maxOrderLevel: 7, maxItemsPerOrder: 3, unlockChains: ['fisio'], reward: { coins: 300, energy: 22 } },
  { level: 13, xpToNext: 1750, minOrderLevel: 4, maxOrderLevel: 7, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 350, energy: 25 } },
  { level: 14, xpToNext: 2000, minOrderLevel: 4, maxOrderLevel: 7, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 400, energy: 25 } },
  { level: 15, xpToNext: 2250, minOrderLevel: 4, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 500, energy: 30 } },
  { level: 16, xpToNext: 2500, minOrderLevel: 4, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 600, energy: 30 } },
  { level: 17, xpToNext: 2750, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 650, energy: 30 } },
  { level: 18, xpToNext: 3000, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 700, energy: 30 } },
  { level: 19, xpToNext: 3250, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 750, energy: 30 } },
  { level: 20, xpToNext: 3500, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 800, energy: 30 } },
  { level: 21, xpToNext: 3800, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 850, energy: 30 } },
  { level: 22, xpToNext: 4100, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 900, energy: 30 } },
  { level: 23, xpToNext: 4400, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 950, energy: 30 } },
  { level: 24, xpToNext: 4700, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 1000, energy: 30 } },
  { level: 25, xpToNext: 5000, minOrderLevel: 5, maxOrderLevel: 8, maxItemsPerOrder: 3, unlockChains: [], reward: { coins: 1050, energy: 30 } },
];

/** Nível de antes (até 7, save v9) para o nível de agora com as mesmas coisas liberadas. */
export const NIVEL_ANTIGO = [1, 1, 2, 4, 5, 7, 11, 14];

export function levelDef(level: number): LevelDef {
  return LEVELS[Math.min(level, LEVELS.length) - 1];
}

export function unlockedChains(level: number): ChainId[] {
  return LEVELS.filter((l) => l.level <= level).flatMap((l) => l.unlockChains);
}
