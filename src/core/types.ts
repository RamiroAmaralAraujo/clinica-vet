import type { BauId } from '../data/baus';
import type { ChainId } from '../data/chains';

export type Cell =
  | null
  | { kind: 'item'; chain: ChainId; level: number; wrapped?: boolean; bubbleUntil?: number } // bubbleUntil: item numa bolha até essa hora (epoch ms)
  | { kind: 'generator'; id: string; nivel?: number } // nivel: melhoria do gerador (sem = 1)
  | { kind: 'chest'; chest: BauId; contents: OrderItem[]; openAt?: number } // openAt: hora em que o baú destranca
  | { kind: 'tool'; tool: ToolId }; // ferramenta de uso único: arraste em cima de um item

/** Tesoura: divide um item em dois do nível de baixo. Coringa: junta com qualquer item como se fosse igual a ele. */
export type ToolId = 'tesoura' | 'coringa';

export interface OrderItem {
  chain: ChainId;
  level: number;
}

export interface Order {
  id: number;
  patientId: string;
  petName: string;
  items: OrderItem[];
  vip?: boolean; // paciente VIP: paga em dobro, dá presente e tem tempo
  expiresAt?: number; // epoch ms em que o paciente VIP vai embora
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
  combina: ProgressoCombina; // minigame de combinar 3
  patinhas: number; // moeda da reforma, ganha nos pedidos
  reforma: string[]; // tarefas de reforma feitas (ids, em ordem)
  pendingCells: Cell[]; // presentes e baús esperando casa livre no tabuleiro
  clinicaComprada: boolean; // história: antes disso a Fabrine atende a domicílio
  inventario: OrderItem[]; // itens guardados na maleta, fora do tabuleiro
  inventarioVagas: number; // quantas vagas a maleta tem
  colecaoResgatada: string[]; // "cadeia:nível" cujo prêmio do livro de coleção já foi pego
  diarias: ProgressoDiarias; // tarefas do dia
  mundoVisto: number; // quantas tarefas de reforma o mini mundo já mostrou acontecendo
}

export interface ProgressoDiarias {
  dia: string; // "aaaa-mm-dd" do aparelho; mudou o dia, zera tudo
  feito: Record<string, number>; // quanto já andou cada tarefa
  resgatadas: string[]; // ids com prêmio já pego ("dia" = bônus das três)
  sequencia?: number; // dias seguidos com as três tarefas feitas
  ultimoCompleto?: string; // último dia ("aaaa-mm-dd") em que pegou o bônus das três
}

export interface ProgressoCombina {
  nivel: number; // maior fase liberada (começa em 1)
  estrelas: number[]; // melhor resultado de cada fase (índice 0 = fase 1)
}
