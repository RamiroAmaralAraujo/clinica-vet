// Conteúdo do Quente e frio: os géis, o tamanho dos potes e quantos há em cada fase.
export interface GelDef {
  nome: string;
  cor: number;
  clara: number;
  /** Bolsa quente ou bolsa fria. */
  quente: boolean;
}

export const GEIS: GelDef[] = [
  { nome: 'pimenta', cor: 0xf0384f, clara: 0xff8a97, quente: true },
  { nome: 'menta', cor: 0x2f8bff, clara: 0x93c4ff, quente: false },
  { nome: 'mel', cor: 0xffc21f, clara: 0xffe48a, quente: true },
  { nome: 'eucalipto', cor: 0x2fbf5b, clara: 0x92e8ab, quente: false },
  { nome: 'laranja', cor: 0xff8420, clara: 0xffbd85, quente: true },
  { nome: 'lavanda', cor: 0x9a5cf0, clara: 0xcdaeff, quente: false },
  { nome: 'neve', cor: 0x8fe6f2, clara: 0xe0fbff, quente: false },
];

import { folga } from './desafio';

export interface CfgGel {
  geis: number;
  /** Potes vazios para ajudar. */
  vazios: number;
  /** As camadas de baixo começam escondidas. */
  misterio: boolean;
  /** Quantas vezes a menor solução achada dá para virar. */
  folga: number;
}

export function faseDoGel(n: number): CfgGel {
  const geis = n <= 2 ? 3 : n <= 5 ? 4 : n <= 9 ? 5 : n <= 14 ? 6 : 7;
  const misterio = n >= 6 && n % 2 === 0;
  // às cegas erra-se mais
  return { geis, vazios: 2, misterio, folga: folga(n, 1.75, 1.35) + (misterio ? 0.2 : 0) };
}

export const GEL = {
  /** Camadas que cabem num pote. */
  cabe: 4,
  /** Quantas viradas a dica custa. */
  dica: 3,
};
