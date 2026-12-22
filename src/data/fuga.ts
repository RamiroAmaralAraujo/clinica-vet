// Conteúdo da fuga surpresa: quem foge, onde se esconde, de quanto em quanto tempo e o que rende achar.
import { ESCONDERIJOS, MARCOS, type Lugar2D } from './cidadeLugares';
import type { Premio } from './premios';

export type Fujao = 'mascote' | 'toninho';

export const FUJOES: Record<Fujao, { fugiu: string; chama: string; correu: string[]; achou: string; premio: Premio }> = {
  mascote: {
    fugiu: 'O Meu filho fugiu do quarteirão!',
    chama: 'Meu filho? Cadê você, meu filho?!',
    correu: ['Opa! Ele achou que era pega-pega!', 'Escapou! Viu um passarinho!'],
    achou: 'Meu filho! Que susto você me deu!',
    premio: { moedas: 80, energia: 15, patinhas: 2 },
  },
  toninho: {
    fugiu: 'O Toninho fugiu do quarteirão!',
    chama: 'O Ramiro vai enlouquecer! Toniiinho!',
    correu: ['Perninha curta, mas como corre!', 'Escapou! Sentiu cheiro de pão!'],
    achou: 'Toninho! O Ramiro já ia programar um alarme!',
    premio: { moedas: 80, energia: 15, patinhas: 2 },
  },
};

const HORA = 3_600_000;
export const FUGA = {
  /** A primeira fuga vem logo depois de conhecer a cidade. */
  primeira: 90_000,
  /** Tempo até a próxima, sorteado entre os dois. */
  espera: [2 * HORA, 6 * HORA] as [number, number],
  /** Quantas vezes ele ainda corre quando é achado. */
  saltos: [1, 2] as [number, number],
  /** A cada tantas vezes achado, um prêmio a mais. */
  especial: { cada: 5, premio: { ingressos: 2, figurinhas: 1 } as Premio },
};

/** Só foge para longe: o começo da busca nunca é na frente da clínica (unidades do mundo). */
export const DISTANCIA_DA_FUGA = 26;

const perto = (id: keyof typeof MARCOS, dx: number, dy: number): Lugar2D => ({ x: MARCOS[id].x + dx, y: MARCOS[id].y + dy });

/** Os cantos da cidade em que eles se escondem. Os primeiros são os do bichinho perdido e das medalhas, na mesma ordem. */
export const ESCONDERIJOS_DA_FUGA: Lugar2D[] = [
  ...ESCONDERIJOS,
  perto('raiox', -4.4, -4.9),
  perto('ambulancia', -4.4, -4.9),
  perto('laser', -4.6, -4.9),
  perto('sala', 4.4, -4.9),
  perto('desfazno', -4.4, -4.9),
  perto('fisio', 4.4, -4.9),
  perto('esteira', -4.4, -4.9),
  perto('banho', -4.4, -4.9),
  perto('bandagem', 4.4, -4.9),
  perto('gel', -4.4, -4.9),
  perto('onda', -4.4, -4.9),
];

/** O termômetro da busca, do mais perto para o mais longe (px do mapa). */
export const PISTAS = [
  { ate: 260, nome: 'Pelando!', cor: 0xe5405e },
  { ate: 560, nome: 'Quente', cor: 0xff8420 },
  { ate: 1000, nome: 'Morno', cor: 0xffc42e },
  { ate: 1700, nome: 'Frio', cor: 0x54b8f0 },
  { ate: Infinity, nome: 'Gelado', cor: 0x2f6fd8 },
];
