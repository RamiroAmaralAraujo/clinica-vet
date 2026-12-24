import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { CARTAS } from '../src/data/cartas';

describe('cartas do bairro', () => {
  it('ids únicos, na ordem da história', () => {
    expect(new Set(CARTAS.map((c) => c.id)).size).toBe(CARTAS.length);
    const ordem = CARTAS.map((c) => c.quando.capitulo * 1000 + c.quando.atendidos);
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
  });
  it('chegam com os atendimentos do capítulo e entregam o presente uma vez só', () => {
    const g = new Game();
    expect(g.cartas.proxima()).toBeNull();
    pularParaCapitulo(g, 2);
    expect(g.cartas.proxima()).toBeNull();
    g.state.historia.atendidos = 4;
    const c = g.cartas.proxima()!;
    expect(c.id).toBe('lurdes-receita');
    const antes = (g.state.energy = 30);
    expect(g.cartas.abrir(c.id)).toEqual(c.premio);
    expect(g.state.energy).toBe(antes + 15);
    expect(g.cartas.abrir(c.id)).toBeNull();
    expect(g.cartas.proxima()).toBeNull();
  });
  it('não abre carta que ainda não chegou', () => {
    const g = new Game();
    expect(g.cartas.abrir('antonio-obrigado')).toBeNull();
  });
  it('quem pulou capítulos recebe as que ficaram para trás, e depois do final elas continuam', () => {
    const g = new Game();
    pularParaCapitulo(g, 10);
    expect(g.cartas.fechadas()).toBe(CARTAS.filter((c) => c.quando.capitulo < 10).length);
    g.state.historia.atendidos = 200;
    expect(g.cartas.fechadas()).toBe(CARTAS.length);
  });
  it('save antigo ganha a caixa de correio vazia', () => {
    const velho = JSON.parse(JSON.stringify(Game.newState()));
    velho.version = 12;
    delete velho.diversao.cartas;
    expect(migrate(velho)!.diversao.cartas).toEqual([]);
  });
});
