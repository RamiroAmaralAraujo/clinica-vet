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
    g.state.board[0] = { kind: 'item', chain: 'curativos', level: 1 };
    g.state.board[1] = { kind: 'item', chain: 'curativos', level: 1 };
    g.state.board[2] = { kind: 'item', chain: 'remedios', level: 1 };
    expect(g.move(0, 1)).toBe('merged');
    expect(g.state.board[1]).toEqual({ kind: 'item', chain: 'curativos', level: 2 });
    expect(g.state.board[0]).toBeNull();
    expect(g.move(1, 2)).toBe('swapped');
    expect(g.move(2, 0)).toBe('moved');
  });

  it('não junta itens no nível máximo', () => {
    const g = new Game(undefined, fixedRng());
    g.state.board[0] = { kind: 'item', chain: 'curativos', level: 8 };
    g.state.board[1] = { kind: 'item', chain: 'curativos', level: 8 };
    expect(g.move(0, 1)).toBe('swapped');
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
    g.state.board[0] = { kind: 'item', chain: 'curativos', level: 3 };
    g.state.xp = 9; // falta 1 para o nível 2
    const events: string[] = [];
    g.on((e) => events.push(e.type));
    expect(g.completeOrder(order.id)).toBe(true);
    expect(g.state.board[0]).toBeNull();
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
});
