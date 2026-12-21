import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { BALANCE } from '../src/data/balance';
import { BAUS } from '../src/data/baus';
import { TAREFAS_REFORMA, texturaDaClinica } from '../src/data/reforma';

const fixo = (v = 0) => () => v; // 0 = nenhum sorteio "pelo alto" acontece (sem bolha, sem VIP)
const alto = () => 0.999; // sempre dá bolha e VIP

describe('Clínica: bolhas, baús, VIP e reforma', () => {
  it('merge com sorte solta uma bolha; ela não mexe, não entrega e estoura no tempo', () => {
    const g = new Game(undefined, alto, 0);
    g.state.board[28] = { kind: 'item', chain: 'curativos', level: 1 };
    g.state.board[29] = { kind: 'item', chain: 'curativos', level: 1 };
    const eventos: string[] = [];
    g.on((e) => eventos.push(e.type));
    expect(g.move(28, 29, 1000)).toBe('merged');
    expect(eventos).toContain('bubbleSpawned');
    const b = g.state.board.findIndex((c) => c?.kind === 'item' && !!c.bubbleUntil);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(g.move(b, 29)).toBe('invalid');
    expect(g.sell(b)).toBe(0);
    expect(g.popBubbles(1000 + BALANCE.bubbleSeconds * 1000 - 1)).toEqual([]);
    expect(g.popBubbles(1000 + BALANCE.bubbleSeconds * 1000)).toEqual([b]);
    expect(g.state.board[b]).toBeNull();
  });

  it('comprar a bolha cobra moedas e libera o item', () => {
    const g = new Game(undefined, fixo(), 0);
    g.state.board[28] = { kind: 'item', chain: 'curativos', level: 3, bubbleUntil: 5000 };
    const preco = g.bubblePrice(28);
    expect(preco).toBe(4 * BALANCE.bubblePricePerValue);
    g.state.coins = preco - 1;
    expect(g.buyBubble(28)).toBe(false);
    g.state.coins = preco;
    expect(g.buyBubble(28)).toBe(true);
    expect(g.state.coins).toBe(0);
    expect(g.state.board[28]).toEqual({ kind: 'item', chain: 'curativos', level: 3 });
  });

  it('presente abre na hora e solta seus itens um por toque; baú espera o tempo', () => {
    const g = new Game(undefined, fixo(), 0);
    g.giveChest('presente');
    const i = g.state.board.findIndex((c) => c?.kind === 'chest');
    expect(i).toBeGreaterThanOrEqual(0);
    for (let k = 0; k < BAUS.presente.itens; k++) {
      const r = g.tapChest(i, 0);
      expect(r.kind).toBe('dropped');
      if (r.kind === 'dropped') expect(r.emptied).toBe(k === BAUS.presente.itens - 1);
    }
    expect(g.state.board[i]).toBeNull();

    g.giveChest('bau');
    const j = g.state.board.findIndex((c) => c?.kind === 'chest');
    expect(g.tapChest(j, 0)).toEqual({ kind: 'started', seconds: BAUS.bau.segundos });
    expect(g.tapChest(j, 1000).kind).toBe('waiting');
    expect(g.chestSkipPrice(j, 1000)).toBe(2 * BALANCE.chestSkipCoinsPerMinute);
    g.state.coins = 100;
    expect(g.skipChest(j, 1000)).toBe(true);
    expect(g.tapChest(j, 1000).kind).toBe('dropped');
  });

  it('sem casa livre, o presente espera na fila e entra quando abre espaço', () => {
    const g = new Game(undefined, fixo(), 0);
    g.state.board = g.state.board.map((c, i) => (c === null && !g.isLocked(i) ? { kind: 'item', chain: 'curativos', level: 1 } : c));
    g.giveChest('presente');
    expect(g.state.pendingCells).toHaveLength(1);
    const livre = g.state.board.findIndex((c) => c?.kind === 'item' && !c.wrapped);
    g.sell(livre);
    expect(g.state.pendingCells).toHaveLength(0);
    expect(g.state.board[livre]?.kind).toBe('chest');
  });

  it('paciente VIP paga em dobro, dá presente e patinhas extras, e vai embora no tempo', () => {
    const g = new Game(undefined, alto, 0);
    g.state.level = BALANCE.vipFromLevel;
    g.state.orders = [];
    g.fillOrders(0);
    const vips = g.state.orders.filter((o) => o.vip);
    expect(vips).toHaveLength(1); // no máximo um por vez
    const vip = vips[0];
    const normal = g.orderReward({ ...vip, vip: false });
    const r = g.orderReward(vip);
    expect(r.coins).toBe(normal.coins * 2);
    expect(r.patinhas).toBe(normal.patinhas + 2);
    expect(r.gift).toBe(true);
    expect(g.expireOrders(vip.expiresAt! - 1)).toEqual([]);
    expect(g.expireOrders(vip.expiresAt!)).toEqual([vip]);
    expect(g.state.orders.some((o) => o.id === vip.id)).toBe(false);
    expect(g.state.orders).toHaveLength(BALANCE.ordersVisible);
  });

  it('pedidos dão patinhas e a reforma segue a ordem das tarefas', () => {
    const g = new Game(undefined, fixo(), 0);
    const order = g.state.orders[0];
    order.items = [{ chain: 'curativos', level: 2 }];
    g.state.board[28] = { kind: 'item', chain: 'curativos', level: 2 };
    g.completeOrder(order.id);
    expect(g.state.patinhas).toBe(1);
    expect(g.canRenovate()).toBe(false);
    g.state.patinhas = 100;
    g.state.clinicaComprada = true; // a reforma só existe depois da compra (tests/historia.test.ts)
    const antes = g.state.coins;
    const t = g.renovate();
    expect(t?.id).toBe(TAREFAS_REFORMA[0].id);
    expect(g.state.patinhas).toBe(100 - TAREFAS_REFORMA[0].patinhas);
    expect(g.state.coins).toBe(antes + TAREFAS_REFORMA[0].moedas);
    expect(g.nextRenovation()?.id).toBe(TAREFAS_REFORMA[1].id);
    expect(texturaDaClinica(0)).toBe('cena-clinica-antes');
    expect(texturaDaClinica(1)).toBe('cena-clinica-etapa-1');
    expect(texturaDaClinica(TAREFAS_REFORMA.length)).toBe('cena-clinica-depois');
  });

  it('subir de nível dá um baú', () => {
    const g = new Game(undefined, fixo(), 0);
    g.addXp(g.xpToNext());
    expect(g.state.board.some((c) => c?.kind === 'chest' && c.chest === 'bau')).toBe(true);
  });
});
