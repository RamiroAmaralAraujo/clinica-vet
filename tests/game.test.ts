import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { BALANCE } from '../src/data/balance';

const fixedRng = (v = 0) => () => v; // 0 => sempre o primeiro sorteio (nível 1)

function genIndex(g: Game, id: string) {
  return g.state.board.findIndex((c) => c?.kind === 'generator' && c.id === id);
}

describe('Game', () => {
  it('começa com o gerador de curativos e 3 pedidos', () => {
    const g = new Game(undefined, fixedRng());
    expect(genIndex(g, 'armario_curativos')).toBeGreaterThanOrEqual(0);
    expect(genIndex(g, 'farmacia')).toBe(-1);
    expect(g.state.orders).toHaveLength(3);
  });

  it('gerador gasta energia e cria item nível 1', () => {
    const g = new Game(undefined, fixedRng(), 0);
    const r = g.tapGenerator(genIndex(g, 'armario_curativos'), 0);
    expect(r.ok).toBe(true);
    expect(g.state.energy).toBe(BALANCE.energyStart - 1);
    if (r.ok) expect(g.state.board[r.index]).toEqual({ kind: 'item', chain: 'curativos', level: 1 });
  });

  it('dois iguais viram o próximo nível; diferentes trocam de lugar', () => {
    const g = new Game(undefined, fixedRng());
    g.state.board[28] = { kind: 'item', chain: 'curativos', level: 1 };
    g.state.board[29] = { kind: 'item', chain: 'curativos', level: 1 };
    g.state.board[30] = { kind: 'item', chain: 'remedios', level: 1 };
    expect(g.move(28, 29)).toBe('merged');
    expect(g.state.board[29]).toEqual({ kind: 'item', chain: 'curativos', level: 2 });
    expect(g.state.board[28]).toBeNull();
    expect(g.move(29, 30)).toBe('swapped');
    expect(g.move(30, 28)).toBe('moved');
  });

  it('não junta itens no nível máximo', () => {
    const g = new Game(undefined, fixedRng());
    g.state.board[28] = { kind: 'item', chain: 'curativos', level: 8 };
    g.state.board[29] = { kind: 'item', chain: 'curativos', level: 8 };
    expect(g.move(28, 29)).toBe('swapped');
  });

  it('energia recarrega com o tempo, inclusive com o app fechado', () => {
    const g = new Game(undefined, fixedRng(), 0);
    g.state.energy = 10;
    g.state.energyUpdatedAt = 0;
    g.tickEnergy(BALANCE.energyRegenSeconds * 1000 * 5 + 500);
    expect(g.state.energy).toBe(15);
    g.tickEnergy(10 ** 9);
    expect(g.state.energy).toBe(BALANCE.energyMax);
  });

  it('atender pedido consome itens, paga e sobe de nível liberando a farmácia', () => {
    const g = new Game(undefined, fixedRng());
    const order = g.state.orders[0];
    order.items = [{ chain: 'curativos', level: 3 }];
    g.state.board[28] = { kind: 'item', chain: 'curativos', level: 3 };
    g.state.xp = g.xpToNext() - 1; // falta 1 para o nível 2
    const events: string[] = [];
    g.on((e) => events.push(e.type));
    expect(g.completeOrder(order.id)).toBe(true);
    expect(g.state.board[28]).toBeNull();
    expect(g.state.level).toBe(2);
    expect(genIndex(g, 'farmacia')).toBeGreaterThanOrEqual(0);
    expect(events).toContain('levelUp');
    expect(events).toContain('generatorUnlocked');
    expect(g.state.orders).toHaveLength(3);
  });

  it('não atende pedido sem os itens', () => {
    const g = new Game(undefined, fixedRng());
    const order = g.state.orders[0];
    order.items = [{ chain: 'curativos', level: 5 }];
    expect(g.completeOrder(order.id)).toBe(false);
  });

  it('casas bloqueadas não recebem itens e abrem no nível certo', () => {
    const g = new Game(undefined, fixedRng());
    expect(g.isLocked(0)).toBe(true);
    expect(g.lockLevel(7)).toBe(5);
    expect(g.emptyCells()).not.toContain(0);
    g.state.board[14] = { kind: 'item', chain: 'curativos', level: 1 };
    expect(g.move(14, 7)).toBe('invalid');
    const opened: number[] = [];
    g.on((e) => e.type === 'cellsUnlocked' && opened.push(...e.cells));
    g.state.level = 4;
    g.addXp(g.xpToNext());
    expect(g.state.level).toBe(5);
    expect(opened).toEqual([7, 13]);
    expect(g.isLocked(7)).toBe(false);
  });

  it('item embalado não se move e sai da embalagem ao receber um igual', () => {
    const g = new Game(undefined, fixedRng());
    expect(g.state.board[19]).toEqual({ kind: 'item', chain: 'curativos', level: 1, wrapped: true });
    g.state.board[20] = { kind: 'item', chain: 'curativos', level: 1 };
    expect(g.move(19, 20)).toBe('invalid');
    g.state.board[28] = { kind: 'item', chain: 'remedios', level: 1 };
    expect(g.move(28, 19)).toBe('invalid');
    expect(g.sell(19)).toBe(0);
    expect(g.move(20, 19)).toBe('unwrapped');
    expect(g.state.board[19]).toEqual({ kind: 'item', chain: 'curativos', level: 2 });
  });

  it('save antigo com item em casa bloqueada é corrigido', () => {
    const old = Game.newState();
    old.board = old.board.map(() => null);
    old.board[0] = { kind: 'item', chain: 'curativos', level: 4 };
    const g = new Game(old, fixedRng());
    expect(g.state.board[0]).toBeNull();
    expect(g.state.board.some((c) => c?.kind === 'item' && c.level === 4)).toBe(true);
  });

  it('quem para de escutar não recebe mais eventos', () => {
    const g = new Game(undefined, fixedRng(), 0);
    let ouvindo = 0;
    let parou = 0;
    g.on(() => ouvindo++);
    const parar = g.on(() => parou++);
    parar();
    g.addXp(10_000); // sobe de nível: dispara eventos
    expect(ouvindo).toBeGreaterThan(0);
    expect(parou).toBe(0);
  });
});
