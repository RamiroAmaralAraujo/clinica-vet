import { EDICAO, NOVIDADES } from '../data/novidades';
import type { Game } from './Game';

const marca = `novidades_${EDICAO}`;

/** Quem já jogava vê as novidades uma vez. Para quem está começando tudo é novo: não aparece. */
export function temNovidades(g: Game): boolean {
  if (g.state.seenChapters.includes(marca)) return false;
  if (g.state.ordersCompleted > 0) return true;
  verNovidades(g);
  return false;
}

export function verNovidades(g: Game) {
  if (!g.state.seenChapters.includes(marca)) g.state.seenChapters.push(marca);
}

/** Primeiro o que já dá para usar; depois o que a história ainda vai abrir. */
export const listaDeNovidades = (g: Game) => {
  const cap = g.chapter();
  const lista = NOVIDADES.filter((n) => !n.apagao || g.state.apagao.fase !== 'antes');
  return [...lista.filter((n) => n.desdeCapitulo <= cap), ...lista.filter((n) => n.desdeCapitulo > cap)];
};
