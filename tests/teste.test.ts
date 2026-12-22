import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { dinheiroDeTeste, pularParaCapitulo } from '../src/core/teste';

const LIGADO = { ligado: true, moedas: 100_000_000, patinhas: 100 };
const DESLIGADO = { ...LIGADO, ligado: false };

describe('dinheiro de teste', () => {
  it('entra uma vez só, mesmo reabrindo o jogo', () => {
    const s = Game.newState(0);
    s.coins = 40;
    dinheiroDeTeste(s, LIGADO);
    const de_novo = migrate(JSON.parse(JSON.stringify(s)))!;
    dinheiroDeTeste(de_novo, LIGADO);
    expect(de_novo.coins).toBe(100_000_040);
    expect(de_novo.patinhas).toBe(100);
  });

  it('desligado, sai da carteira e volta ao que era', () => {
    const s = Game.newState(0);
    s.coins = 40;
    dinheiroDeTeste(s, LIGADO);
    s.coins -= 500; // gastou do dinheiro de teste
    dinheiroDeTeste(s, DESLIGADO);
    expect(s.coins).toBe(40);
    expect(s.patinhas).toBe(0);
    s.coins = 90;
    dinheiroDeTeste(s, DESLIGADO);
    expect(s.coins).toBe(90);
  });
});

describe('pular para um capítulo', () => {
  it('leva ao começo de cada capítulo, com as compras e a reforma feitas, e nunca volta', () => {
    for (let cap = 2; cap <= 10; cap++) {
      const g = new Game(undefined, () => 0.5, 0);
      expect(pularParaCapitulo(g, cap)).toBe(true);
      expect(g.chapter()).toBe(cap);
      expect(g.chapterProgress().done).toBe(cap === 2 ? g.state.coins : 0);
      expect(g.state.clinicaComprada).toBe(cap >= 3);
      expect(g.pendingScene()?.quando.capitulo).toBe(cap);
      expect(pularParaCapitulo(g, cap)).toBe(false);
      // sobra espaço para jogar
      expect(g.state.board.filter((c) => c?.kind === 'chest' || c?.kind === 'tool').length).toBeLessThanOrEqual(3);
      expect(g.emptyCells().length).toBeGreaterThan(20);
    }
  });
});
