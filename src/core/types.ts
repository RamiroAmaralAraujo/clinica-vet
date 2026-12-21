import type { ChainId } from '../data/chains';

export type Cell =
  | null
  | { kind: 'item'; chain: ChainId; level: number; wrapped?: boolean }
  | { kind: 'generator'; id: string };

export interface OrderItem {
  chain: ChainId;
  level: number;
}

export interface Order {
  id: number;
  patientId: string;
  petName: string;
  items: OrderItem[];
}

export interface SaveData {
  version: number;
  board: Cell[]; // cols * rows, linha por linha
  energy: number;
  energyUpdatedAt: number; // epoch ms da última atualização da energia
  coins: number;
  xp: number;
  level: number;
  orders: Order[];
  nextOrderId: number;
  discovered: string[]; // "cadeia:nível" já criados (livro de coleção)
  ordersCompleted: number;
  seenChapters: string[]; // capítulos da história já mostrados (lore futura)
}
