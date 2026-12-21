import * as Phaser from 'phaser';
import { BALANCE } from '../data/balance';
import { CHAINS, MAX_LEVEL, itemDef } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { PATIENTS } from '../data/patients';
import { Game, type GameEvent } from '../core/Game';
import { writeSave } from '../core/save';
import type { Cell, Order } from '../core/types';

export const W = 720;
export const H = 1280;

const CELL = 92;
const BOARD_X = (W - CELL * BALANCE.boardCols) / 2;
const BOARD_Y = 340;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Cor do quadrado do protótipo: mesma cor da cadeia, do mais claro (nível 1) ao mais escuro (nível 8). */
function shade(color: number, level: number): number {
  const hsv = Phaser.Display.Color.RGBToHSV(
    (color >> 16) & 0xff,
    (color >> 8) & 0xff,
    color & 0xff,
  ) as { h: number; s: number; v: number };
  const t = (level - 1) / (MAX_LEVEL - 1);
  const sat = 0.25 + t * 0.75;
  const val = 1 - t * 0.55;
  return Phaser.Display.Color.HSVToRGB(hsv.h, sat, val).color;
}

export class BoardScene extends Phaser.Scene {
  private g!: Game;
  private cellViews: (Phaser.GameObjects.Container | null)[] = [];
  private selected: number | null = null;
  private hud!: {
    level: Phaser.GameObjects.Text;
    xpBar: Phaser.GameObjects.Rectangle;
    coins: Phaser.GameObjects.Text;
    energy: Phaser.GameObjects.Text;
    energyTimer: Phaser.GameObjects.Text;
  };
  private ordersLayer!: Phaser.GameObjects.Container;
  private infoText!: Phaser.GameObjects.Text;
  private sellBtn!: Phaser.GameObjects.Container;
  private sellLabel!: Phaser.GameObjects.Text;
  private drag: { from: number; startX: number; startY: number; moved: boolean } | null = null;

  constructor() {
    super('board');
  }

  init(data: { game: Game }) {
    this.g = data.game;
  }

  create() {
    this.cameras.main.setBackgroundColor('#fdf6ec');
    this.g.on((e) => this.onGameEvent(e));
    this.g.tickEnergy();

    this.createHud();
    this.ordersLayer = this.add.container(0, 0);
    this.createBoardBackground();
    this.createBottomBar();
    this.renderAll();

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);

    // Atualiza a energia a cada segundo e salva a cada 5 s por segurança.
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.updateHud() });
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.save() });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.save();
      else {
        this.g.tickEnergy();
        this.updateHud();
      }
    });
  }

  private save() {
    writeSave(this.g.state);
  }

  // ---------- HUD ----------

  private createHud() {
    this.add.rectangle(0, 0, W, 90, 0xffffff).setOrigin(0).setStrokeStyle(2, 0xeadfce);
    this.add.circle(52, 45, 30, 0x8b5cf6);
    const level = this.add.text(52, 45, '1', { fontFamily: FONT, fontSize: '30px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.rectangle(92, 45, 160, 18, 0xe5e7eb).setOrigin(0, 0.5);
    const xpBar = this.add.rectangle(92, 45, 160, 18, 0x8b5cf6).setOrigin(0, 0.5);
    const coins = this.add.text(290, 45, '🪙 0', { fontFamily: FONT, fontSize: '30px', color: '#78350f' }).setOrigin(0, 0.5);
    const energy = this.add.text(450, 45, '⚡ 100', { fontFamily: FONT, fontSize: '30px', color: '#1e3a8a' }).setOrigin(0, 0.5);
    const energyTimer = this.add.text(450, 78, '', { fontFamily: FONT, fontSize: '16px', color: '#64748b' }).setOrigin(0, 0.5);
    // Botão de menu (abre o menu em HTML).
    const menu = this.add.text(680, 45, '⚙️', { fontSize: '34px' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menu.on('pointerup', () => window.dispatchEvent(new CustomEvent('open-menu')));
    this.hud = { level, xpBar, coins, energy, energyTimer };
  }

  private updateHud() {
    const s = this.g.state;
    this.g.tickEnergy();
    this.hud.level.setText(String(s.level));
    const ratio = this.g.isMaxLevel() ? 1 : s.xp / this.g.xpToNext();
    this.hud.xpBar.width = 160 * Math.min(1, ratio);
    this.hud.coins.setText(`🪙 ${s.coins}`);
    this.hud.energy.setText(`⚡ ${s.energy}`);
    const secs = this.g.secondsToNextEnergy();
    this.hud.energyTimer.setText(secs > 0 ? `+1 em ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : 'cheia');
  }

  // ---------- Pedidos ----------

  private renderOrders() {
    this.ordersLayer.removeAll(true);
    const cardW = 216;
    const gap = (W - cardW * 3) / 4;
    this.g.state.orders.forEach((order, i) => {
      const x = gap + i * (cardW + gap);
      this.ordersLayer.add(this.makeOrderCard(order, x, 106, cardW, 220));
    });
  }

  private makeOrderCard(order: Order, x: number, y: number, w: number, h: number) {
    const c = this.add.container(x, y);
    const ready = this.g.canComplete(order);
    const match = this.g.matchOrder(order);
    const bg = this.add.rectangle(0, 0, w, h, 0xffffff).setOrigin(0).setStrokeStyle(3, ready ? 0x16a34a : 0xeadfce);
    const patient = PATIENTS.find((p) => p.id === order.patientId)!;
    const face = this.add.text(16, 14, patient.emoji, { fontSize: '44px' });
    const name = this.add.text(76, 20, order.petName, { fontFamily: FONT, fontSize: '22px', color: '#334155', fontStyle: 'bold' });
    const species = this.add.text(76, 48, patient.species, { fontFamily: FONT, fontSize: '16px', color: '#94a3b8' });
    c.add([bg, face, name, species]);

    const size = 56;
    const totalW = order.items.length * size + (order.items.length - 1) * 8;
    order.items.forEach((it, k) => {
      const ix = (w - totalW) / 2 + k * (size + 8);
      const sq = this.add.rectangle(ix, 84, size, size, shade(CHAINS[it.chain].color, it.level)).setOrigin(0);
      const lv = this.add.text(ix + size / 2, 84 + size / 2, String(it.level), { fontFamily: FONT, fontSize: '24px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
      lv.setStroke('#00000055', 4);
      c.add([sq, lv]);
      if (match[k] !== null) {
        c.add(this.add.text(ix + size - 4, 84 + 4, '✔', { fontSize: '18px', color: '#16a34a' }).setOrigin(1, 0));
      }
    });

    const reward = this.g.orderReward(order);
    const btnColor = ready ? 0x16a34a : 0xcbd5e1;
    const btn = this.add.rectangle(16, h - 62, w - 32, 48, btnColor).setOrigin(0);
    const label = this.add.text(w / 2, h - 38, ready ? 'Atender' : `🪙${reward.coins}  ⭐${reward.xp}`, {
      fontFamily: FONT, fontSize: '20px', color: ready ? '#fff' : '#475569', fontStyle: 'bold',
    }).setOrigin(0.5);
    c.add([btn, label]);
    if (ready) {
      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerup', () => {
        this.g.completeOrder(order.id);
        this.selected = null;
        this.renderAll();
        this.save();
      });
    }
    return c;
  }

  // ---------- Tabuleiro ----------

  private createBoardBackground() {
    const { boardCols: cols, boardRows: rows } = BALANCE;
    this.add.rectangle(BOARD_X - 8, BOARD_Y - 8, cols * CELL + 16, rows * CELL + 16, 0xe7d9c3).setOrigin(0);
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const light = (r + col) % 2 === 0;
        this.add.rectangle(BOARD_X + col * CELL, BOARD_Y + r * CELL, CELL, CELL, light ? 0xf8efe1 : 0xf1e4cf).setOrigin(0);
      }
    }
  }

  private cellXY(i: number) {
    const col = i % BALANCE.boardCols;
    const row = Math.floor(i / BALANCE.boardCols);
    return { x: BOARD_X + col * CELL + CELL / 2, y: BOARD_Y + row * CELL + CELL / 2 };
  }

  private indexAt(x: number, y: number): number | null {
    const col = Math.floor((x - BOARD_X) / CELL);
    const row = Math.floor((y - BOARD_Y) / CELL);
    if (col < 0 || row < 0 || col >= BALANCE.boardCols || row >= BALANCE.boardRows) return null;
    return row * BALANCE.boardCols + col;
  }

  private makeCellView(cell: Cell, i: number) {
    if (!cell) return null;
    const { x, y } = this.cellXY(i);
    const c = this.add.container(x, y);
    const s = CELL - 10;
    if (cell.kind === 'generator') {
      const gen = GENERATORS.find((g) => g.id === cell.id)!;
      const color = CHAINS[gen.chain].color;
      const box = this.add.rectangle(0, 0, s, s, 0x334155).setStrokeStyle(6, color);
      const t = this.add.text(0, -8, gen.short, { fontFamily: FONT, fontSize: '22px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
      const e = this.add.text(0, 20, `⚡${gen.energyCost}`, { fontFamily: FONT, fontSize: '16px', color: '#fde68a' }).setOrigin(0.5);
      c.add([box, t, e]);
    } else {
      const def = itemDef(cell.chain, cell.level);
      const box = this.add.rectangle(0, 0, s, s, shade(CHAINS[cell.chain].color, cell.level));
      if (cell.level === MAX_LEVEL) box.setStrokeStyle(4, 0xfacc15);
      const lv = this.add.text(0, -12, String(cell.level), { fontFamily: FONT, fontSize: '32px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
      lv.setStroke('#00000055', 5);
      const nm = this.add.text(0, 24, def.short, { fontFamily: FONT, fontSize: '15px', color: '#fff' }).setOrigin(0.5);
      nm.setStroke('#00000066', 3);
      c.add([box, lv, nm]);
    }
    if (this.selected === i) {
      c.add(this.add.rectangle(0, 0, CELL - 2, CELL - 2).setStrokeStyle(4, 0x0ea5e9));
    }
    return c;
  }

  private renderBoard() {
    this.cellViews.forEach((v) => v?.destroy());
    this.cellViews = this.g.state.board.map((cell, i) => this.makeCellView(cell, i));
  }

  private renderAll() {
    this.renderBoard();
    this.renderOrders();
    this.updateHud();
    this.updateInfo();
  }

  private pop(i: number) {
    const v = this.cellViews[i];
    if (!v) return;
    v.setScale(0.6);
    this.tweens.add({ targets: v, scale: 1, duration: 180, ease: 'Back.Out' });
  }

  // ---------- Entrada (toque e arrastar) ----------

  private onDown(p: Phaser.Input.Pointer) {
    const i = this.indexAt(p.x, p.y);
    if (i === null || !this.g.state.board[i]) return;
    this.drag = { from: i, startX: p.x, startY: p.y, moved: false };
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (!this.drag || !p.isDown) return;
    const d = this.drag;
    if (!d.moved && Phaser.Math.Distance.Between(p.x, p.y, d.startX, d.startY) < 12) return;
    d.moved = true;
    const v = this.cellViews[d.from];
    if (v) {
      v.setPosition(p.x, p.y - 20).setDepth(10).setScale(1.1);
    }
  }

  private onUp(p: Phaser.Input.Pointer) {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (!d.moved) {
      this.onTap(d.from);
      return;
    }
    const to = this.indexAt(p.x, p.y);
    const result = to === null ? 'invalid' : this.g.move(d.from, to);
    if (result !== 'invalid') this.selected = to;
    this.renderAll();
    if (result === 'merged' && to !== null) this.pop(to);
    this.save();
  }

  private onTap(i: number) {
    const cell = this.g.state.board[i];
    if (cell?.kind === 'generator') {
      const r = this.g.tapGenerator(i);
      if (r.ok) {
        this.renderAll();
        this.pop(r.index);
        this.save();
      } else {
        this.toast(r.reason === 'noEnergy' ? 'Sem energia! Espere recarregar.' : 'Tabuleiro cheio! Junte ou venda itens.');
      }
      this.selected = i;
      this.updateInfo();
      return;
    }
    this.selected = this.selected === i ? null : i;
    this.renderBoard();
    this.updateInfo();
  }

  // ---------- Barra de baixo ----------

  private createBottomBar() {
    const y = BOARD_Y + BALANCE.boardRows * CELL + 20;
    this.infoText = this.add.text(24, y + 30, '', { fontFamily: FONT, fontSize: '22px', color: '#334155', wordWrap: { width: 470 } }).setOrigin(0, 0.5);
    this.sellBtn = this.add.container(600, y + 30);
    const bg = this.add.rectangle(0, 0, 200, 56, 0xf59e0b).setInteractive({ useHandCursor: true });
    this.sellLabel = this.add.text(0, 0, 'Vender', { fontFamily: FONT, fontSize: '22px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
    this.sellBtn.add([bg, this.sellLabel]);
    bg.on('pointerup', () => {
      if (this.selected === null) return;
      const v = this.g.sell(this.selected);
      if (v > 0) {
        this.toast(`+${v} 🪙`);
        this.selected = null;
        this.renderAll();
        this.save();
      }
    });
  }

  private updateInfo() {
    const cell = this.selected === null ? null : this.g.state.board[this.selected];
    let text = 'Toque num gerador para criar itens. Arraste dois iguais para juntar.';
    let sellValue = 0;
    if (cell?.kind === 'generator') {
      const gen = GENERATORS.find((g) => g.id === cell.id)!;
      text = `${gen.name}: toque para criar ${CHAINS[gen.chain].name.toLowerCase()} (⚡${gen.energyCost}).`;
    } else if (cell?.kind === 'item') {
      const def = itemDef(cell.chain, cell.level);
      const next = cell.level < MAX_LEVEL ? ` → junte 2 para ${itemDef(cell.chain, cell.level + 1).name}` : ' (nível máximo)';
      text = `${def.name} (nv ${cell.level})${next}`;
      sellValue = def.sellValue;
    }
    this.infoText.setText(text);
    this.sellBtn.setVisible(sellValue > 0);
    this.sellLabel.setText(`Vender +${sellValue}🪙`);
  }

  // ---------- Eventos do jogo ----------

  private onGameEvent(e: GameEvent) {
    if (e.type === 'levelUp') {
      this.time.delayedCall(250, () => {
        this.toast(`Nível ${e.level}!`, 1600);
        if (e.chapter && !this.g.state.seenChapters.includes(e.chapter)) {
          this.g.state.seenChapters.push(e.chapter);
          // A lore entra aqui depois: por enquanto só avisa que um capítulo começou.
          this.time.delayedCall(1700, () => this.toast('Novo capítulo da história (em breve)', 1600));
        }
      });
    } else if (e.type === 'generatorUnlocked') {
      this.time.delayedCall(600, () => this.toast(`Novo gerador: ${e.generator.name}`, 1800));
    }
  }

  private toast(msg: string, ms = 1200) {
    const t = this.add.text(W / 2, BOARD_Y + 300, msg, {
      fontFamily: FONT, fontSize: '30px', color: '#fff', backgroundColor: '#1e293bdd', padding: { x: 24, y: 14 },
    }).setOrigin(0.5).setDepth(100);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, delay: ms, duration: 400, onComplete: () => t.destroy() });
  }
}
