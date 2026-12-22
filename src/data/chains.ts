// Cadeias de merge. Cada cadeia tem 8 níveis: dois itens iguais do nível N viram um item do nível N+1.
// A cor é provisória (protótipo com quadrados coloridos); "sprite" será preenchido quando a arte existir.

export type ChainId = 'curativos' | 'remedios' | 'petshop' | 'fisio';

export interface ItemDef {
  level: number; // 1..8
  name: string;
  short: string; // rótulo curto para o quadrado do protótipo
  sellValue: number; // moedas ao vender
  sprite?: string;
}

export interface ChainDef {
  id: ChainId;
  name: string;
  color: number; // cor base do protótipo
  items: ItemDef[];
}

export const CHAINS: Record<ChainId, ChainDef> = {
  curativos: {
    id: 'curativos',
    name: 'Curativos',
    color: 0xe94f64,
    items: [
      { level: 1, name: 'Algodão', short: 'Algod', sellValue: 1 },
      { level: 2, name: 'Gaze', short: 'Gaze', sellValue: 2 },
      { level: 3, name: 'Esparadrapo', short: 'Espar', sellValue: 4 },
      { level: 4, name: 'Curativo adesivo', short: 'Curat', sellValue: 8 },
      { level: 5, name: 'Atadura', short: 'Atad', sellValue: 16 },
      { level: 6, name: 'Tala', short: 'Tala', sellValue: 32 },
      { level: 7, name: 'Colar elizabetano', short: 'Colar', sellValue: 64 },
      { level: 8, name: 'Kit de sutura', short: 'Sutur', sellValue: 128 },
    ],
  },
  remedios: {
    id: 'remedios',
    name: 'Remédios',
    color: 0x3b82f6,
    items: [
      { level: 1, name: 'Comprimido', short: 'Compr', sellValue: 1 },
      { level: 2, name: 'Cartela de comprimidos', short: 'Cartl', sellValue: 2 },
      { level: 3, name: 'Gotas', short: 'Gotas', sellValue: 4 },
      { level: 4, name: 'Xarope', short: 'Xarop', sellValue: 8 },
      { level: 5, name: 'Pomada', short: 'Pomad', sellValue: 16 },
      { level: 6, name: 'Seringa', short: 'Serin', sellValue: 32 },
      { level: 7, name: 'Vacina', short: 'Vacin', sellValue: 64 },
      { level: 8, name: 'Bolsa de soro', short: 'Soro', sellValue: 128 },
    ],
  },
  petshop: {
    id: 'petshop',
    name: 'Pet shop',
    color: 0x22c55e,
    items: [
      { level: 1, name: 'Petisco', short: 'Petis', sellValue: 1 },
      { level: 2, name: 'Saquinho de ração', short: 'Sachê', sellValue: 2 },
      { level: 3, name: 'Pote de ração', short: 'Pote', sellValue: 4 },
      { level: 4, name: 'Bolinha', short: 'Bola', sellValue: 8 },
      { level: 5, name: 'Coleira', short: 'Colei', sellValue: 16 },
      { level: 6, name: 'Caminha', short: 'Cama', sellValue: 32 },
      { level: 7, name: 'Arranhador', short: 'Arran', sellValue: 64 },
      { level: 8, name: 'Casinha', short: 'Casa', sellValue: 128 },
    ],
  },
  fisio: {
    id: 'fisio',
    name: 'Fisioterapia',
    color: 0x8859b1,
    items: [
      { level: 1, name: 'Elásticos', short: 'Elást', sellValue: 1 },
      { level: 2, name: 'Bola de massagem', short: 'Massa', sellValue: 2 },
      { level: 3, name: 'Faixa elástica', short: 'Faixa', sellValue: 4 },
      { level: 4, name: 'Disco de equilíbrio', short: 'Disco', sellValue: 8 },
      { level: 5, name: 'Cones com barra', short: 'Cones', sellValue: 16 },
      { level: 6, name: 'Bola amendoim', short: 'Amend', sellValue: 32 },
      { level: 7, name: 'Laser terapêutico', short: 'Laser', sellValue: 64 },
      { level: 8, name: 'Esteira aquática', short: 'Estei', sellValue: 128 },
    ],
  },
};

export const MAX_LEVEL = 8;

/** Chave da textura do item (arquivo public/assets/itens/<cadeia>-<nível>.png). */
export function itemSprite(chain: ChainId, level: number): string {
  return `${chain}-${level}`;
}

export function itemDef(chain: ChainId, level: number): ItemDef {
  return CHAINS[chain].items[level - 1];
}
