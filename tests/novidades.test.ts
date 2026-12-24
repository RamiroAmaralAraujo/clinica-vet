import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { listaDeNovidades, temNovidades, verNovidades } from '../src/core/novidades';
import { NOVIDADES } from '../src/data/novidades';

describe('novidades', () => {
  it('quem está começando não vê, nem depois', () => {
    const g = new Game();
    expect(temNovidades(g)).toBe(false);
    g.state.ordersCompleted = 5;
    expect(temNovidades(g)).toBe(false);
  });

  it('quem já jogava vê uma vez só', () => {
    const g = new Game();
    g.state.ordersCompleted = 5;
    expect(temNovidades(g)).toBe(true);
    verNovidades(g);
    expect(temNovidades(g)).toBe(false);
  });

  it('o que já abriu vem primeiro', () => {
    const g = new Game();
    g.chapter = () => 4;
    expect(listaDeNovidades(g).some((n) => n.apagao)).toBe(false); // ainda não viu a luz cair
    g.state.apagao.fase = 'conserto';
    const caps = listaDeNovidades(g).map((n) => n.desdeCapitulo);
    expect(caps).toHaveLength(NOVIDADES.length);
    const abertas = caps.filter((c) => c <= 4).length;
    expect(caps.slice(0, abertas).every((c) => c <= 4)).toBe(true);
  });
});
