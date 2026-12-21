// Presentes e baús que aparecem no tabuleiro e soltam vários itens.
export type BauId = 'presente' | 'bau';

export interface BauDef {
  id: BauId;
  nome: string;
  sprite: string; // textura em public/assets/tabuleiro
  segundos: number; // tempo para destrancar (0 = abre na hora)
  itens: number; // quantos itens solta
  nivelMax: number; // nível máximo dos itens (limitado pelo que o jogador já pede)
}

export const BAUS: Record<BauId, BauDef> = {
  presente: { id: 'presente', nome: 'Presente', sprite: 'tile-presente', segundos: 0, itens: 3, nivelMax: 2 },
  bau: { id: 'bau', nome: 'Baú de suprimentos', sprite: 'tile-bau', segundos: 120, itens: 5, nivelMax: 3 },
};
