import { describe, expect, it } from 'vitest';
import { ENXOVAL, familiaCerta } from '../src/core/adocao';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { ADOCOES, PREMIO_ADOCAO, PREMIO_DE_PRIMEIRA, PREMIO_TODOS_ADOTADOS } from '../src/data/adocao';
import { PATIENTS } from '../src/data/patients';

const noCapitulo = (cap: number) => {
  const g = new Game();
  g.chapter = () => cap;
  return g;
};
const cuidarDeTudo = (g: Game) => {
  const a = g.adocao.atual()!;
  g.state.coins += a.enxoval;
  for (const i of [0, 1]) {
    g.state.board[0] = { kind: 'item', ...a.itens[i] };
    expect(g.adocao.cuidar(i)).toBe(true);
  }
  expect(g.adocao.cuidar(ENXOVAL)).toBe(true);
};

describe('cantinho da adoção', () => {
  it('cada bichinho tem uma família certa só, e os lugares variam', () => {
    for (const a of ADOCOES) {
      expect(a.familias.filter((f) => !f.porqueNao).length).toBe(1);
      expect(PATIENTS.some((p) => p.id === a.patientId)).toBe(true);
    }
    for (const lugar of [0, 1, 2]) expect(ADOCOES.filter((a) => familiaCerta(a) === lugar).length).toBeGreaterThanOrEqual(3);
    expect(new Set(ADOCOES.map((a) => a.id)).size).toBe(ADOCOES.length);
    const caps = ADOCOES.map((a) => a.desdeCapitulo);
    expect(caps).toEqual([...caps].sort((x, y) => x - y));
  });

  it('abre no capítulo 4 e pede os três cuidados antes da família', () => {
    expect(noCapitulo(3).adocao.atual()).toBeNull();
    const g = noCapitulo(4);
    const a = g.adocao.atual()!;
    g.state.coins = a.enxoval - 1;
    expect(g.adocao.cuidar(ENXOVAL)).toBe(false);
    expect(g.adocao.escolher(familiaCerta(a))).toBeNull();
    g.state.coins = 0;
    cuidarDeTudo(g);
    expect(g.state.coins).toBe(0);
    expect(g.state.board[0]).toBeNull();
    expect(g.adocao.cuidar(ENXOVAL)).toBe(false);
    expect(g.adocao.pronto()).toBe(true);
  });

  it('acertar de primeira rende mais; errar só tira o bônus', () => {
    const g = noCapitulo(4);
    cuidarDeTudo(g);
    expect(g.adocao.escolher(familiaCerta(g.adocao.atual()!))).toMatchObject({ certo: true, premio: PREMIO_DE_PRIMEIRA, todos: null });
    cuidarDeTudo(g);
    const certa = familiaCerta(g.adocao.atual()!);
    const errada = (certa + 1) % 3;
    expect(g.adocao.escolher(errada)).toMatchObject({ certo: false });
    expect(g.adocao.escolher(errada)).toBeNull();
    expect(g.adocao.escolher(certa)).toMatchObject({ certo: true, premio: PREMIO_ADOCAO });
    // o terceiro só chega no capítulo 5
    expect(g.adocao.atual()).toBeNull();
    expect(g.adocao.proximo()?.desdeCapitulo).toBe(5);
  });

  it('o último rende o prêmio de todos', () => {
    const g = noCapitulo(10);
    let r;
    while (g.adocao.atual()) {
      cuidarDeTudo(g);
      r = g.adocao.escolher(familiaCerta(g.adocao.atual()!));
    }
    expect(r).toMatchObject({ todos: PREMIO_TODOS_ADOTADOS });
    expect(g.adocao.adotados().length).toBe(ADOCOES.length);
    expect(g.adocao.pendente()).toBe(false);
  });

  it('save antigo ganha o cantinho vazio', () => {
    const antigo: any = { ...new Game().state, version: 16 };
    delete antigo.adocao;
    const s = migrate(antigo)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.adocao).toEqual({ feitas: [], cuidados: [], erradas: [] });
  });
});
