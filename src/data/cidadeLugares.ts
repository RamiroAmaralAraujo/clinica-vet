// Onde fica cada coisa na cidade, em unidades do mundo (x para a direita, y para o fundo), dentro dos quarteirões de cidadeMapa.json.
// As imagens vêm de cidadeArte.ts. As casas comuns e as árvores enchem o resto: src/core/cidadePredios.ts.
import type { MinigameId } from './minigames';

export interface Lugar2D {
  x: number;
  y: number;
}

/** O prédio, a casa ou a praça de cada minigame. Os que abrem antes ficam mais perto da clínica. */
export const MARCOS: Record<MinigameId, Lugar2D> = {
  // em volta da clínica
  raiox: { x: 23.4, y: 28.5 },
  trilha: { x: 5.6, y: 28.5 },
  fisio: { x: -23.4, y: -24 },
  acupuntura: { x: -23.4, y: 3 },
  vacina: { x: -5.6, y: 28.5 },
  cadeirinha: { x: 35, y: 28.5 },
  esteira: { x: -35, y: -24 },
  sala: { x: 35, y: 3 },
  bandagem: { x: -23.4, y: -48 },
  // mais longe
  banho: { x: -35, y: -48 },
  racao: { x: -35, y: 3 },
  corrida: { x: -5.6, y: -48 },
  gel: { x: 5.6, y: 53.1 },
  ache: { x: 23.4, y: -24 },
  cavaletes: { x: 5.6, y: -48 },
  ambulancia: { x: 52.8, y: 28.5 },
  onda: { x: -23.4, y: 28.5 },
  desfazno: { x: 35, y: -24 },
  coral: { x: -52.8, y: -24 },
  laser: { x: 52.8, y: 3 },
  // os do Ramiro
  bugs: { x: -35, y: 28.5 },
  codigo: { x: -52.8, y: 3 },
  blocos: { x: -5.6, y: 53.1 },
  rota: { x: 23.4, y: 53.1 },
};

/** Terreno que a Rede compra no capítulo 5; até lá mora gente nele. */
export const TERRENO_DA_REDE = { x: 22.4, y: 2.9 };

// ---------------------------------------------------------------- a praça (as rodas e os canteiros estão desenhados no chão: arte/blender/cidade.py)

export const CHAFARIZ: Lugar2D = { x: 5.4, y: -19.6 };
/** Lugar da peça grande da festa: a árvore de Natal, a fogueira. Fora das festas, um canteiro de flores. */
export const PALCO_DA_FESTA: Lugar2D = { x: -5.4, y: -19.6 };

/** O que está sempre na praça: imagem do modo construção (obj-*), lugar e tamanho. */
export const PRACA: { obj: string; x: number; y: number; escala?: number }[] = [
  { obj: 'arvore-0', x: -8.6, y: -12.6 },
  { obj: 'arvore-alta-0', x: 8.8, y: -12.6 },
  { obj: 'arvore-0', x: 8.8, y: -26.6, escala: 0.9 },
  { obj: 'arvore-alta-0', x: -9.2, y: -26.6, escala: 0.9 },
  { obj: 'arbusto-0', x: -5.4, y: -12.7 },
  { obj: 'arbusto-0', x: 5.2, y: -12.7 },
  { obj: 'arbusto-0', x: -4.4, y: -26.6 },
  { obj: 'arbusto-0', x: 4.2, y: -26.6 },
  { obj: 'banco-0', x: -5.4, y: -15.7 },
  { obj: 'banco-0', x: 5.4, y: -15.6 },
  { obj: 'banco-1', x: 11.2, y: -19.6 },
];

/** Enfeites da praça que só aparecem no Natal. */
export const NATAL_NA_PRACA: { peca: string; x: number; y: number }[] = [
  { peca: 'natal-arco', x: 0, y: -11.1 },
  { peca: 'natal-bengalas', x: -2.2, y: -15.7 },
  { peca: 'natal-bengalas', x: 2.2, y: -15.7 },
  { peca: 'natal-bengalas', x: -2.2, y: -23.6 },
  { peca: 'natal-bengalas', x: 2.2, y: -23.6 },
  { peca: 'natal-presentes', x: -7.9, y: -21.3 },
  { peca: 'natal-presentes', x: -3.1, y: -21.9 },
  { peca: 'natal-boneco', x: -9.2, y: -17 },
  { peca: 'natal-treno', x: -6.4, y: -23.5 },
  { peca: 'natal-boneco', x: 8.8, y: -23.4 },
  { peca: 'natal-presentes', x: 8.8, y: -16.2 },
];

// ---------------------------------------------------------------- postes

/** Postes da rua principal e da praça. Os cordões das festas vão de um a outro. */
export const POSTES: Record<string, Lugar2D> = {
  'rua-0': { x: -10.6, y: -2.95 }, 'rua-1': { x: -6.4, y: -2.95 }, 'rua-2': { x: 6.4, y: -2.95 }, 'rua-3': { x: 10.6, y: -2.95 },
  'praca-0': { x: -11.2, y: -10.9 }, 'praca-1': { x: 11.2, y: -10.9 }, 'praca-2': { x: -11.2, y: -19.6 },
  'praca-3': { x: 0, y: -18 }, 'praca-4': { x: 11.2, y: -23.4 }, 'praca-5': { x: -11.2, y: -28.2 }, 'praca-6': { x: 0, y: -27.9 }, 'praca-7': { x: 11.2, y: -28.2 },
};
/** Cordões de luzinhas ou bandeirinhas nas festas, de poste a poste. */
export const CORDOES: [string, string][] = [
  ['rua-0', 'rua-1'], ['rua-2', 'rua-3'], ['rua-0', 'praca-0'], ['rua-3', 'praca-1'],
  ['praca-0', 'praca-3'], ['praca-1', 'praca-3'], ['praca-2', 'praca-3'], ['praca-3', 'praca-4'], ['praca-5', 'praca-3'], ['praca-3', 'praca-7'],
];

/** Cantos da cidade onde o bichinho perdido e as medalhas azuis se escondem: jardins da praça e dos minigames. */
export const ESCONDERIJOS: Lugar2D[] = [
  { x: -3.6, y: -13.6 }, // canteiro da praça
  { x: 7, y: -27.4 }, // o outro canteiro
  { x: 2.4, y: -23.2 }, // do lado do chafariz
  { x: MARCOS.acupuntura.x - 1.9, y: MARCOS.acupuntura.y - 3.2 },
  { x: MARCOS.coral.x + 4.2, y: MARCOS.coral.y - 1.9 },
  { x: MARCOS.corrida.x + 3.6, y: MARCOS.corrida.y - 3.5 },
  { x: MARCOS.ache.x - 3.6, y: MARCOS.ache.y - 3.3 },
  { x: MARCOS.cavaletes.x, y: MARCOS.cavaletes.y - 3.7 },
  { x: MARCOS.racao.x + 0.4, y: MARCOS.racao.y - 3.2 },
  { x: MARCOS.trilha.x + 1, y: MARCOS.trilha.y - 3.2 },
];
