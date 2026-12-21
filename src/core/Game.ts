// Toda a regra do jogo, sem nada de desenho. A cena só chama estes métodos e redesenha.
import { BALANCE, LOCKED_CELLS, START_WRAPPED } from '../data/balance';
import { CHAINS, MAX_LEVEL, type ChainId } from '../data/chains';
import { GENERATORS, type GeneratorDef } from '../data/generators';
import { PATIENTS, PET_NAMES } from '../data/patients';
import { LEVELS, levelDef, unlockedChains } from '../data/progression';
import { defaultRng, pick, randInt, type Rng } from './rng';
import type { Cell, Order, OrderItem, SaveData } from './types';

export const SAVE_VERSION = 4;

export type GameEvent =
  | { type: 'levelUp'; level: number; chapter?: string }
  | { type: 'generatorUnlocked'; generator: GeneratorDef }
  | { type: 'discovered'; chain: ChainId; level: number }
  | { type: 'orderCompleted'; order: Order; coins: number; xp: number }
  | { type: 'cellsUnlocked'; cells: number[] };

export type TapResult =
  | { ok: true; index: number }
  | { ok: false; reason: 'noEnergy' | 'boardFull' | 'notGenerator' };

export type MoveResult = 'moved' | 'merged' | 'swapped' | 'unwrapped' | 'invalid';

export class Game {
  state: SaveData;
  private rng: Rng;
  private listeners: ((e: GameEvent) => void)[] = [];

  constructor(state?: SaveData, rng: Rng = defaultRng, now = Date.now()) {
    this.rng = rng;
    this.state = state ?? Game.newState(now);
    this.relocateFromLocked();
    this.ensureGeneratorsPlaced();
    this.fillOrders();
  }

  static newState(now = Date.now()): SaveData {
    const cells = BALANCE.boardCols * BALANCE.boardRows;
    const board = Array<Cell>(cells).fill(null);
    for (const w of START_WRAPPED) board[w.index] = { kind: 'item', chain: w.chain, level: w.level, wrapped: true };
    return {
      version: SAVE_VERSION,
      board,
      energy: BALANCE.energyStart,
      energyUpdatedAt: now,
      coins: BALANCE.coinsStart,
      xp: 0,
      level: 1,
      orders: [],
      nextOrderId: 1,
      discovered: [],
      ordersCompleted: 0,
      seenChapters: [],
      combina: { nivel: 1, estrelas: [] },
    };
  }

  /** Escuta os eventos do jogo. Devolve a função que para de escutar (usada quando a tela fecha). */
  on(fn: (e: GameEvent) => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((f) => f !== fn);
    };
  }

  private emit(e: GameEvent) {
    for (const fn of this.listeners) fn(e);
  }

  // ---------- Energia ----------

  /** Aplica a recarga desde a última atualização (funciona com o app fechado). */
  tickEnergy(now = Date.now()) {
    const s = this.state;
    if (s.energy >= BALANCE.energyMax) {
      s.energyUpdatedAt = now;
      return;
    }
    const period = BALANCE.energyRegenSeconds * 1000;
    const gained = Math.floor((now - s.energyUpdatedAt) / period);
    if (gained > 0) {
      s.energy = Math.min(BALANCE.energyMax, s.energy + gained);
      s.energyUpdatedAt += gained * period;
      if (s.energy >= BALANCE.energyMax) s.energyUpdatedAt = now;
    }
  }

  /** Segundos até a próxima unidade de energia (0 se cheia). */
  secondsToNextEnergy(now = Date.now()): number {
    if (this.state.energy >= BALANCE.energyMax) return 0;
    const period = BALANCE.energyRegenSeconds * 1000;
    return Math.ceil((period - (now - this.state.energyUpdatedAt)) / 1000);
  }

  // ---------- Tabuleiro ----------

  /** Nível que libera a casa, ou 0 se ela já está livre para este jogador. */
  lockLevel(i: number): number {
    const lv = LOCKED_CELLS[i] ?? 0;
    return lv > this.state.level ? lv : 0;
  }

  isLocked(i: number): boolean {
    return this.lockLevel(i) > 0;
  }

  emptyCells(): number[] {
    const out: number[] = [];
    this.state.board.forEach((c, i) => c === null && !this.isLocked(i) && out.push(i));
    return out;
  }

  /** Casa livre mais próxima de `from` (distância de Manhattan). */
  nearestEmpty(from: number): number | null {
    const cols = BALANCE.boardCols;
    const fx = from % cols;
    const fy = Math.floor(from / cols);
    let best: number | null = null;
    let bestD = Infinity;
    for (const i of this.emptyCells()) {
      const d = Math.abs((i % cols) - fx) + Math.abs(Math.floor(i / cols) - fy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  /** Saves antigos podem ter itens em casas que agora estão bloqueadas: move para a casa livre mais próxima. */
  private relocateFromLocked() {
    const b = this.state.board;
    b.forEach((c, i) => {
      if (c && this.isLocked(i)) {
        b[i] = null;
        const to = this.nearestEmpty(i);
        if (to !== null) b[to] = c;
      }
    });
  }

  private ensureGeneratorsPlaced() {
    for (const g of GENERATORS) {
      if (g.unlockLevel > this.state.level) continue;
      const placed = this.state.board.some((c) => c?.kind === 'generator' && c.id === g.id);
      if (placed) continue;
      // Geradores ficam na última linha, da esquerda para a direita.
      const lastRow = (BALANCE.boardRows - 1) * BALANCE.boardCols;
      let idx: number | null = null;
      for (let i = lastRow; i < this.state.board.length; i++) {
        if (this.state.board[i] === null && !this.isLocked(i)) {
          idx = i;
          break;
        }
      }
      idx ??= this.nearestEmpty(lastRow);
      if (idx === null) continue; // tabuleiro cheio: tenta de novo depois
      this.state.board[idx] = { kind: 'generator', id: g.id };
      this.emit({ type: 'generatorUnlocked', generator: g });
    }
  }

  /** Toque num gerador: gasta energia e cria um item numa casa livre próxima. */
  tapGenerator(index: number, now = Date.now()): TapResult {
    const cell = this.state.board[index];
    if (cell?.kind !== 'generator') return { ok: false, reason: 'notGenerator' };
    const gen = GENERATORS.find((g) => g.id === cell.id)!;
    this.tickEnergy(now);
    if (this.state.energy < gen.energyCost) return { ok: false, reason: 'noEnergy' };
    const target = this.nearestEmpty(index);
    if (target === null) return { ok: false, reason: 'boardFull' };

    const wasFull = this.state.energy >= BALANCE.energyMax;
    this.state.energy -= gen.energyCost;
    if (wasFull) this.state.energyUpdatedAt = now;

    let r = this.rng();
    let level = gen.drops[0].level;
    for (const d of gen.drops) {
      if (r < d.chance) {
        level = d.level;
        break;
      }
      r -= d.chance;
    }
    this.state.board[target] = { kind: 'item', chain: gen.chain, level };
    this.discover(gen.chain, level);
    return { ok: true, index: target };
  }

  /** Arrastar de `from` para `to`. Dois itens iguais viram o próximo nível. */
  move(from: number, to: number): MoveResult {
    if (from === to || this.isLocked(to) || this.isLocked(from)) return 'invalid';
    const b = this.state.board;
    const a = b[from];
    const c = b[to];
    if (!a) return 'invalid';
    if (a.kind === 'item' && a.wrapped) return 'invalid'; // item embalado não sai do lugar
    if (c === null) {
      b[to] = a;
      b[from] = null;
      return 'moved';
    }
    if (
      a.kind === 'item' &&
      c.kind === 'item' &&
      a.chain === c.chain &&
      a.level === c.level &&
      a.level < MAX_LEVEL
    ) {
      const unwrapped = !!c.wrapped;
      b[to] = { kind: 'item', chain: a.chain, level: a.level + 1 };
      b[from] = null;
      this.discover(a.chain, a.level + 1);
      return unwrapped ? 'unwrapped' : 'merged';
    }
    if (c.kind === 'item' && c.wrapped) return 'invalid'; // não dá para trocar de lugar com item embalado
    b[to] = a;
    b[from] = c;
    return 'swapped';
  }

  /** Vende um item por moedas. Geradores não podem ser vendidos. */
  sell(index: number): number {
    const cell = this.state.board[index];
    if (cell?.kind !== 'item' || cell.wrapped) return 0;
    const value = CHAINS[cell.chain].items[cell.level - 1].sellValue;
    this.state.board[index] = null;
    this.state.coins += value;
    return value;
  }

  private discover(chain: ChainId, level: number) {
    const key = `${chain}:${level}`;
    if (!this.state.discovered.includes(key)) {
      this.state.discovered.push(key);
      this.emit({ type: 'discovered', chain, level });
    }
  }

  // ---------- Pedidos ----------

  fillOrders() {
    while (this.state.orders.length < BALANCE.ordersVisible) {
      this.state.orders.push(this.makeOrder());
    }
  }

  private makeOrder(): Order {
    const def = levelDef(this.state.level);
    const chains = unlockedChains(this.state.level);
    const count = randInt(1, def.maxItemsPerOrder, this.rng);
    const items: OrderItem[] = [];
    for (let i = 0; i < count; i++) {
      // Pedidos variam entre nível 2 e o máximo do nível atual do jogador.
      items.push({ chain: pick(chains, this.rng), level: randInt(2, def.maxOrderLevel, this.rng) });
    }
    return {
      id: this.state.nextOrderId++,
      patientId: pick(PATIENTS, this.rng).id,
      petName: pick(PET_NAMES, this.rng),
      items,
    };
  }

  /** Para cada item do pedido, a casa do tabuleiro que o atende (ou null). */
  matchOrder(order: Order): (number | null)[] {
    const used = new Set<number>();
    return order.items.map((it) => {
      const idx = this.state.board.findIndex(
        (c, i) => !used.has(i) && c?.kind === 'item' && !c.wrapped && c.chain === it.chain && c.level === it.level,
      );
      if (idx === -1) return null;
      used.add(idx);
      return idx;
    });
  }

  canComplete(order: Order): boolean {
    return this.matchOrder(order).every((i) => i !== null);
  }

  orderReward(order: Order) {
    const base = order.items.reduce((sum, it) => sum + 2 ** (it.level - 1), 0);
    return { coins: base * BALANCE.orderCoinMultiplier, xp: Math.max(1, Math.round(base * BALANCE.orderXpMultiplier)) };
  }

  completeOrder(orderId: number): boolean {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const match = this.matchOrder(order);
    if (match.some((i) => i === null)) return false;
    for (const i of match) this.state.board[i!] = null;
    const reward = this.orderReward(order);
    this.state.coins += reward.coins;
    this.state.ordersCompleted++;
    this.state.orders = this.state.orders.filter((o) => o.id !== orderId);
    this.emit({ type: 'orderCompleted', order, ...reward });
    this.addXp(reward.xp);
    this.fillOrders();
    return true;
  }

  // ---------- Progressão ----------

  xpToNext(): number {
    return levelDef(this.state.level).xpToNext;
  }

  isMaxLevel(): boolean {
    return this.state.level >= LEVELS.length;
  }

  addXp(amount: number) {
    this.state.xp += amount;
    while (!this.isMaxLevel() && this.state.xp >= this.xpToNext()) {
      this.state.xp -= this.xpToNext();
      this.state.level++;
      const opened = Object.entries(LOCKED_CELLS).filter(([, lv]) => lv === this.state.level).map(([i]) => Number(i));
      if (opened.length) this.emit({ type: 'cellsUnlocked', cells: opened });
      const def = levelDef(this.state.level);
      if (def.reward?.coins) this.state.coins += def.reward.coins;
      if (def.reward?.energy) this.state.energy += def.reward.energy; // pode passar do máximo
      this.emit({ type: 'levelUp', level: this.state.level, chapter: def.chapter });
      this.ensureGeneratorsPlaced();
    }
  }
}
