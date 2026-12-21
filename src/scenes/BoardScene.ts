import * as Phaser from 'phaser';
import { BALANCE } from '../data/balance';
import { CHAINS, MAX_LEVEL, itemDef, itemSprite } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { PATIENTS } from '../data/patients';
import { Game, type GameEvent } from '../core/Game';
import { writeSave } from '../core/save';
import type { Cell, Order } from '../core/types';
import { COR, TXT } from '../ui/paleta';
import { FONT, goTo, hudPill, iconButton, outlinedText, panel } from '../ui/kit';

export const W = 720;
export const H = 1280;

const CELL = 90;
const GAP = 3;
const BOARD_X = (W - (CELL * BALANCE.boardCols + GAP * (BALANCE.boardCols - 1))) / 2;
const BOARD_Y = 330;
const ITEM_SIZE = 80;

type CellView = Phaser.GameObjects.Container;

export class BoardScene extends Phaser.Scene {
  private g!: Game;
  private cellViews: (CellView | null)[] = [];
  private lockViews: (Phaser.GameObjects.Container | null)[] = [];
  private selected: number | null = null;
  private selectTween?: Phaser.Tweens.Tween;
  private drag: { from: number; startX: number; startY: number; moved: boolean } | null = null;
  private busy = false; // trava toques durante animações curtas de entrega
  private popupQueue: (() => void)[] = [];
  private popupOpen = false;

  private bg!: Phaser.GameObjects.Image;
  private hud!: {
    level: Phaser.GameObjects.Text;
    levelIcon: Phaser.GameObjects.Image;
    xpBar: Phaser.GameObjects.Graphics;
    energy: Phaser.GameObjects.Text;
    energyTimer: Phaser.GameObjects.Text;
    energyIcon: Phaser.GameObjects.Image;
    coins: Phaser.GameObjects.Text;
    coinIcon: Phaser.GameObjects.Image;
  };
  private ordersLayer!: Phaser.GameObjects.Container;
  private info!: {
    icon: Phaser.GameObjects.Image;
    title: Phaser.GameObjects.Text;
    hint: Phaser.GameObjects.Text;
    sell: Phaser.GameObjects.Container;
    sellLabel: Phaser.GameObjects.Text;
  };
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('board');
  }

  init() {
    // a mesma cena é reaberta toda vez que o jogador volta do menu: zera o que é da visita anterior
    this.g = this.registry.get('game');
    this.cellViews = [];
    this.lockViews = [];
    this.selected = null;
    this.selectTween = undefined;
    this.drag = null;
    this.busy = false;
    this.popupQueue = [];
    this.popupOpen = false;
  }

  create() {
    this.cameras.main.fadeIn(220, 243, 231, 254);
    const stopListening = this.g.on((e) => this.onGameEvent(e));
    this.g.tickEnergy();

    this.createBackground();
    this.createHud();
    this.ordersLayer = this.add.container(0, 0);
    this.createBoardPanel();
    this.createInfoBar();
    this.sparks = this.add.particles(0, 0, 'faisca', {
      speed: { min: 140, max: 380 },
      lifespan: { min: 350, max: 750 },
      scale: { start: 0.55, end: 0 },
      rotate: { min: 0, max: 180 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    }).setDepth(60);

    this.renderAll();
    this.welcome();

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);

    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.updateHud() });
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.save() });
    const onVisibility = () => {
      if (document.hidden) this.save();
      else {
        this.g.tickEnergy();
        this.updateHud();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopListening();
      document.removeEventListener('visibilitychange', onVisibility);
      this.save();
    });
  }

  private save() {
    writeSave(this.g.state);
  }

  // =============================================================== fundo

  private createBackground() {
    const sky = this.add.graphics();
    sky.fillGradientStyle(0xd6f3fa, 0xd6f3fa, COR.lavanda, COR.lavanda, 1);
    sky.fillRect(0, 0, W, H);
    this.bg = this.add.image(W / 2, 195, this.clinicTexture()).setDisplaySize(980, 980).setAlpha(0.95);
    // véu claro para o fundo não brigar com os pedidos
    const veil = this.add.graphics();
    veil.fillGradientStyle(0xffffff, 0xffffff, COR.lavanda, COR.lavanda, 0.05, 0.05, 1, 1);
    veil.fillRect(0, 210, W, 160);
    // nuvenzinhas passando
    for (let i = 0; i < 3; i++) {
      const c = this.add.image(Phaser.Math.Between(0, W), 40 + i * 50, 'fumaca').setAlpha(0.7).setScale(1.4 - i * 0.3);
      this.tweens.add({ targets: c, x: c.x + W + 200, duration: 40000 + i * 9000, repeat: -1, onRepeat: () => (c.x = -150) });
    }
  }

  /** A fachada muda quando a clínica é reformada (capítulo 2 da história, nível 4). */
  private clinicTexture() {
    return this.g.state.level >= 4 ? 'cena-clinica-depois' : 'cena-clinica-antes';
  }

  // =============================================================== HUD

  private createHud() {
    const y = 52;
    // nível: estrela com número + barra de XP
    hudPill(this, 64, y, 150);
    const xpBar = this.add.graphics();
    const levelIcon = this.add.image(40, y, 'hud-estrela').setDisplaySize(78, 78);
    const level = outlinedText(this, 40, y + 3, '1', 30);
    // energia
    hudPill(this, 248, y, 170);
    const energyIcon = this.add.image(238, y, 'hud-energia').setDisplaySize(62, 62);
    const energy = outlinedText(this, 320, y, '100', 28, TXT.texto, '#ffffff').setOrigin(0.5);
    const energyTimer = this.add.text(320, y + 34, '', { fontFamily: FONT, fontSize: '16px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setStroke(TXT.roxoEscuro, 4);
    // moedas
    hudPill(this, 450, y, 170);
    const coinIcon = this.add.image(440, y, 'hud-moeda').setDisplaySize(62, 62);
    const coins = outlinedText(this, 522, y, '0', 28, TXT.texto, '#ffffff').setOrigin(0.5);
    // volta ao menu principal (onde ficam os outros minigames e os ajustes)
    iconButton(this, 668, y, 'casa', () => {
      if (this.busy || this.popupOpen) return;
      goTo(this, 'menu');
    });
    this.hud = { level, levelIcon, xpBar, energy, energyTimer, energyIcon, coins, coinIcon };
  }

  private updateHud() {
    const s = this.g.state;
    this.g.tickEnergy();
    this.hud.level.setText(String(s.level));
    const ratio = this.g.isMaxLevel() ? 1 : Math.min(1, s.xp / this.g.xpToNext());
    const b = this.hud.xpBar.clear();
    b.fillStyle(COR.lavandaMedia, 1).fillRoundedRect(84, 42, 112, 20, 10);
    if (ratio > 0) b.fillStyle(COR.ciano, 1).fillRoundedRect(84, 42, Math.max(20, 112 * ratio), 20, 10);
    b.fillStyle(0xffffff, 0.35).fillRoundedRect(88, 44, Math.max(12, 104 * ratio), 6, 3);
    this.hud.coins.setText(String(s.coins));
    this.hud.energy.setText(String(s.energy));
    const secs = this.g.secondsToNextEnergy();
    this.hud.energyTimer.setText(secs > 0 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : '');
  }

  private punch(target: Phaser.GameObjects.GameObject & { scale: number }) {
    this.tweens.add({ targets: target, scale: target.scale * 1.25, duration: 90, yoyo: true, ease: 'Quad.Out' });
  }

  // =============================================================== pedidos

  private renderOrders() {
    this.ordersLayer.removeAll(true);
    const cardW = 226;
    const gap = (W - cardW * 3) / 4;
    this.g.state.orders.forEach((order, i) => {
      this.ordersLayer.add(this.makeOrderCard(order, gap + i * (cardW + gap), 100, cardW));
    });
  }

  private makeOrderCard(order: Order, x: number, y: number, w: number) {
    const c = this.add.container(x, y);
    c.setData('orderId', order.id);
    const ready = this.g.canComplete(order);
    const match = this.g.matchOrder(order);
    const patient = PATIENTS.find((p) => p.id === order.patientId)!;

    // pet "em pé" atrás do balão, respirando
    const pet = this.add.image(62, 150, patient.sprite).setOrigin(0.5, 1).setDisplaySize(132, 132);
    this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.04, duration: 900 + (order.id % 3) * 120, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const name = outlinedText(this, 62, 160, order.petName, 18, '#ffffff', TXT.contorno);

    // balão do pedido
    const bw = 104;
    const bh = 128;
    const bx = w - bw - 4;
    const bubble = panel(this, bx, 14, bw, bh, ready ? 0xe6fbee : COR.fundo, ready ? COR.verde : COR.lavandaBorda, 18);
    c.add([pet, name, bubble]);
    const n = order.items.length;
    const size = n === 1 ? 74 : n === 2 ? 52 : 44;
    order.items.forEach((it, k) => {
      const iy = n === 1 ? 60 : 14 + 10 + size / 2 + k * (size + 2) - (n === 3 ? 6 : 0);
      const ix = bx + bw / 2 + (n === 3 && k === 2 ? 0 : 0);
      const img = this.add.image(ix, iy + (n === 1 ? 0 : 0), itemSprite(it.chain, it.level)).setDisplaySize(size, size);
      c.add(img);
      if (match[k] !== null) {
        const ok = this.add.circle(ix + size / 2 - 4, iy + size / 2 - 8, 11, COR.verde).setStrokeStyle(3, 0xffffff);
        c.add([ok, outlinedText(this, ix + size / 2 - 4, iy + size / 2 - 8, '✓', 14, '#ffffff', TXT.verdeEscuro)]);
      }
    });
    // recompensa
    const reward = this.g.orderReward(order);
    const rp = panel(this, bx + 6, 14 + bh - 6, bw - 12, 30, COR.lavanda, COR.lavandaBorda, 14);
    const coin = this.add.image(bx + 26, 14 + bh + 9, 'hud-moeda').setDisplaySize(26, 26);
    const rt = outlinedText(this, bx + 64, 14 + bh + 9, String(reward.coins), 18, TXT.texto, '#ffffff');
    c.add([rp, coin, rt]);

    if (ready) {
      const btn = this.add.container(bx + bw - 16, 22);
      const g = this.add.graphics();
      g.fillStyle(COR.verdeEscuro, 1).fillCircle(0, 3, 22);
      g.fillStyle(COR.verde, 1).fillCircle(0, 0, 22);
      g.fillStyle(0xffffff, 0.35).fillEllipse(-5, -9, 22, 10);
      btn.add([g, outlinedText(this, 0, 0, '✓', 24, '#ffffff', TXT.verdeEscuro)]);
      c.add(btn);
      this.tweens.add({ targets: btn, scale: 1.15, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const hit = this.add.rectangle(w / 2, 90, w, 190, 0, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => this.deliver(order, c));
      c.addAt(hit, 0);
    }
    return c;
  }

  /** Entrega: itens voam do tabuleiro até o pet, moedas voam até o contador. */
  private deliver(order: Order, card: Phaser.GameObjects.Container) {
    if (this.busy) return;
    const match = this.g.matchOrder(order);
    if (match.some((i) => i === null)) return;
    this.busy = true;
    const target = { x: card.x + 62, y: card.y + 90 };
    match.forEach((idx, k) => {
      const v = this.cellViews[idx!];
      v?.setVisible(false);
      const { x, y } = this.cellXY(idx!);
      const it = order.items[k];
      const fly = this.add.image(x, y, itemSprite(it.chain, it.level)).setDisplaySize(ITEM_SIZE, ITEM_SIZE).setDepth(50);
      this.flyArc(fly, target.x, target.y, 520, () => {
        fly.destroy();
        this.sparks.explode(10, target.x, target.y);
      }, k * 80);
    });
    this.time.delayedCall(560 + match.length * 80, () => {
      const before = this.g.state.coins;
      this.g.completeOrder(order.id);
      const gained = this.g.state.coins - before;
      this.coinShower(target.x, target.y, Math.min(8, 3 + Math.floor(gained / 10)));
      this.floatText(target.x, target.y - 40, `+${gained}`, '#ffd23f');
      this.selected = null;
      this.busy = false;
      this.renderAll();
      this.save();
    });
  }

  private coinShower(x: number, y: number, n: number) {
    const to = { x: this.hud.coinIcon.x, y: this.hud.coinIcon.y };
    for (let i = 0; i < n; i++) {
      const c = this.add.image(x, y, 'hud-moeda').setDisplaySize(40, 40).setDepth(70);
      const ox = Phaser.Math.Between(-60, 60);
      const oy = Phaser.Math.Between(-70, -20);
      this.tweens.add({
        targets: c, x: x + ox, y: y + oy, duration: 220, ease: 'Quad.Out', delay: i * 40,
        onComplete: () => this.flyArc(c, to.x, to.y, 420, () => { c.destroy(); this.punch(this.hud.coinIcon); }),
      });
    }
  }

  // =============================================================== tabuleiro

  private createBoardPanel() {
    const { boardCols: cols, boardRows: rows } = BALANCE;
    const bw = cols * CELL + (cols - 1) * GAP;
    const bh = rows * CELL + (rows - 1) * GAP;
    const g = this.add.graphics();
    g.fillStyle(COR.roxoBorda, 1).fillRoundedRect(BOARD_X - 12, BOARD_Y - 10, bw + 24, bh + 26, 26);
    g.fillStyle(COR.roxo, 1).fillRoundedRect(BOARD_X - 12, BOARD_Y - 12, bw + 24, bh + 22, 26);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = BOARD_X + c * (CELL + GAP);
        const y = BOARD_Y + r * (CELL + GAP);
        const light = (r + c) % 2 === 0;
        g.fillStyle(light ? COR.fundo : COR.lavanda, 1).fillRoundedRect(x, y, CELL, CELL, 14);
        g.fillStyle(0xffffff, 0.6).fillRoundedRect(x + 4, y + 3, CELL - 8, 8, 4);
      }
    }
  }

  private cellXY(i: number) {
    const col = i % BALANCE.boardCols;
    const row = Math.floor(i / BALANCE.boardCols);
    return { x: BOARD_X + col * (CELL + GAP) + CELL / 2, y: BOARD_Y + row * (CELL + GAP) + CELL / 2 };
  }

  private indexAt(x: number, y: number): number | null {
    const col = Math.floor((x - BOARD_X) / (CELL + GAP));
    const row = Math.floor((y - BOARD_Y) / (CELL + GAP));
    if (col < 0 || row < 0 || col >= BALANCE.boardCols || row >= BALANCE.boardRows) return null;
    return row * BALANCE.boardCols + col;
  }

  private renderLocks() {
    this.lockViews.forEach((v) => v?.destroy());
    this.lockViews = this.g.state.board.map((_, i) => {
      const lv = this.g.lockLevel(i);
      if (!lv) return null;
      const { x, y } = this.cellXY(i);
      const c = this.add.container(x, y);
      c.add(this.add.image(0, 0, 'tile-caixa').setDisplaySize(CELL + 2, CELL + 2));
      const badge = this.add.graphics();
      badge.fillStyle(0xb0783f, 0.9).fillRoundedRect(-22, -6, 44, 30, 12);
      c.add([badge, outlinedText(this, 0, 9, String(lv), 22, '#ffffff', '#7a4a1f')]);
      return c;
    });
  }

  private makeCellView(cell: Cell, i: number): CellView | null {
    if (!cell) return null;
    const { x, y } = this.cellXY(i);
    const c = this.add.container(x, y);
    if (cell.kind === 'generator') {
      const gen = GENERATORS.find((g) => g.id === cell.id)!;
      const gimg = this.add.image(0, -2, gen.sprite).setDisplaySize(ITEM_SIZE + 4, ITEM_SIZE + 4);
      c.add(gimg);
      c.setData('main', gimg);
      const b = this.add.graphics();
      b.fillStyle(COR.cianoEscuro, 1).fillCircle(CELL / 2 - 16, CELL / 2 - 16, 14);
      c.add([b, this.add.image(CELL / 2 - 16, CELL / 2 - 16, 'hud-energia').setDisplaySize(28, 28)]);
    } else {
      if (cell.wrapped) c.add(this.add.image(0, 0, 'tile-embalagem').setDisplaySize(CELL - 2, CELL - 2).setAlpha(0.9));
      const img = this.add.image(0, 0, itemSprite(cell.chain, cell.level)).setDisplaySize(ITEM_SIZE, ITEM_SIZE);
      c.add(img);
      c.setData('main', img);
      if (cell.wrapped) {
        img.setDisplaySize(ITEM_SIZE * 0.85, ITEM_SIZE * 0.85).setAlpha(0.8);
        c.add(this.add.image(0, 0, 'tile-embalagem').setDisplaySize(CELL - 2, CELL - 2).setAlpha(0.3));
      }
      if (cell.level === MAX_LEVEL) {
        const glow = this.add.image(0, 0, 'brilho').setDisplaySize(CELL * 1.2, CELL * 1.2).setTint(0xffe27a).setAlpha(0.6);
        c.addAt(glow, 0);
        this.tweens.add({ targets: glow, alpha: 0.25, duration: 900, yoyo: true, repeat: -1 });
      }
    }
    return c;
  }

  private renderBoard() {
    this.selectTween?.stop();
    this.cellViews.forEach((v) => v?.destroy());
    this.cellViews = this.g.state.board.map((cell, i) => this.makeCellView(cell, i));
    this.renderLocks();
    this.highlightSelected();
  }

  private highlightSelected() {
    if (this.selected === null) return;
    const v = this.cellViews[this.selected];
    if (!v) return;
    const ring = this.add.graphics();
    ring.lineStyle(5, COR.ciano, 1).strokeRoundedRect(-CELL / 2 + 2, -CELL / 2 + 2, CELL - 4, CELL - 4, 14);
    v.addAt(ring, 0);
    const img = v.getData('main') as Phaser.GameObjects.Image;
    this.selectTween = this.tweens.add({ targets: img, y: -6, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private renderAll() {
    this.renderBoard();
    this.renderOrders();
    this.updateHud();
    this.updateInfo();
  }

  // =============================================================== efeitos

  private flyArc(obj: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, tx: number, ty: number, ms: number, done: () => void, delay = 0) {
    const sx = obj.x;
    const sy = obj.y;
    const cx = (sx + tx) / 2;
    const cy = Math.min(sy, ty) - 120;
    const t = { v: 0 };
    this.tweens.add({
      targets: t, v: 1, duration: ms, delay, ease: 'Sine.InOut',
      onUpdate: () => {
        const u = 1 - t.v;
        obj.x = u * u * sx + 2 * u * t.v * cx + t.v * t.v * tx;
        obj.y = u * u * sy + 2 * u * t.v * cy + t.v * t.v * ty;
      },
      onComplete: done,
    });
  }

  private mergeFx(i: number) {
    const { x, y } = this.cellXY(i);
    const flash = this.add.image(x, y, 'brilho').setDisplaySize(CELL * 2.2, CELL * 2.2).setDepth(55).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: flash, alpha: 0, scale: flash.scale * 1.4, duration: 420, onComplete: () => flash.destroy() });
    const ring = this.add.circle(x, y, 20).setStrokeStyle(6, 0xfff3a0).setDepth(55);
    this.tweens.add({ targets: ring, radius: 70, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
    this.sparks.explode(14, x, y);
    const v = this.cellViews[i];
    if (v) {
      v.setScale(1.45, 0.6);
      this.tweens.add({ targets: v, scaleX: 1, scaleY: 1, duration: 420, ease: 'Elastic.Out', easeParams: [1.1, 0.5] });
    }
  }

  private unwrapFx(i: number) {
    const { x, y } = this.cellXY(i);
    for (let k = 0; k < 6; k++) {
      const shard = this.add.image(x, y, 'tile-embalagem').setDisplaySize(30, 30).setDepth(56).setAlpha(0.9);
      const a = (k / 6) * Math.PI * 2;
      this.tweens.add({ targets: shard, x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 90 + 40, angle: 200, alpha: 0, duration: 520, ease: 'Quad.Out', onComplete: () => shard.destroy() });
    }
  }

  private smokeFx(x: number, y: number) {
    for (let k = 0; k < 5; k++) {
      const s = this.add.image(x + Phaser.Math.Between(-30, 30), y + Phaser.Math.Between(-20, 20), 'fumaca').setScale(0.4).setDepth(56).setAlpha(0.9);
      this.tweens.add({ targets: s, scale: 1.1, alpha: 0, y: s.y - 40, duration: 700, delay: k * 50, onComplete: () => s.destroy() });
    }
  }

  private floatText(x: number, y: number, msg: string, color = '#ffffff') {
    const t = outlinedText(this, x, y, msg, 34, color, TXT.contorno).setDepth(80);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 900, ease: 'Quad.Out', onComplete: () => t.destroy() });
  }

  private toast(msg: string, ms = 1300) {
    const c = this.add.container(W / 2, BOARD_Y + 380).setDepth(90);
    const t = outlinedText(this, 0, 0, msg, 28, '#ffffff', TXT.contorno);
    const g = this.add.graphics();
    g.fillStyle(COR.texto, 0.85).fillRoundedRect(-t.width / 2 - 24, -32, t.width + 48, 64, 30);
    c.add([g, t]);
    c.setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, y: c.y - 40, delay: ms, duration: 350, onComplete: () => c.destroy() });
  }

  // =============================================================== popups (novo item, nível)

  private queuePopup(fn: () => void) {
    this.popupQueue.push(fn);
    if (!this.popupOpen) this.nextPopup();
  }

  private nextPopup() {
    const fn = this.popupQueue.shift();
    this.popupOpen = !!fn;
    fn?.();
  }

  /** Primeira vez no jogo: a Fabrine se apresenta e explica o básico. */
  private welcome() {
    const id = 'boas_vindas';
    if (this.g.state.seenChapters.includes(id)) return;
    this.g.state.seenChapters.push(id);
    this.save();
    this.queuePopup(() =>
      this.showFabrine('Oi! Eu sou a Fabrine, fisioterapeuta veterinária. Me ajuda a cuidar dos pacientes? Toque nos armários para criar itens, junte dois iguais e entregue os pedidos!'),
    );
  }

  /** Fala da Fabrine: retrato entrando pela esquerda e balão de fala. */
  private showFabrine(text: string) {
    const layer = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, COR.noite, 0.6).setInteractive();
    const bubbleW = W - 64;
    const msg = this.add
      .text(0, 0, text, { fontFamily: FONT, fontSize: '28px', color: TXT.texto, fontStyle: 'bold', wordWrap: { width: bubbleW - 56 }, lineSpacing: 6 })
      .setOrigin(0.5);
    const bubbleH = msg.height + 90;
    const by = 300;
    const bubble = this.add.container(W / 2, by);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.15).fillRoundedRect(-bubbleW / 2, -bubbleH / 2 + 8, bubbleW, bubbleH, 30);
    bg.fillStyle(COR.lavandaBorda, 1).fillRoundedRect(-bubbleW / 2, -bubbleH / 2 + 4, bubbleW, bubbleH, 30);
    bg.fillStyle(COR.fundo, 1).fillRoundedRect(-bubbleW / 2, -bubbleH / 2, bubbleW, bubbleH, 30);
    bg.fillStyle(COR.fundo, 1).fillTriangle(-150, bubbleH / 2 - 2, -90, bubbleH / 2 - 2, -150, bubbleH / 2 + 46);
    const nameTag = outlinedText(this, -bubbleW / 2 + 110, -bubbleH / 2, 'Fabrine', 30, '#ffffff', TXT.roxoEscuro);
    msg.setY(12);
    bubble.add([bg, msg, nameTag]);
    const portrait = this.add.image(-300, H - 110, 'fabrine').setOrigin(0.5, 1);
    portrait.setScale(720 / portrait.height); // ilustração em pé (retrato até a cintura)
    const tap = outlinedText(this, W - 170, by + bubbleH / 2 + 50, 'Toque para continuar', 24, '#ffffff', TXT.contorno).setAlpha(0);
    layer.add([dim, portrait, bubble, tap]);
    this.tweens.add({ targets: portrait, x: 240, duration: 450, ease: 'Back.Out' });
    this.tweens.add({ targets: portrait, scaleY: portrait.scaleY * 1.015, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 450 });
    bubble.setScale(0);
    this.tweens.add({ targets: bubble, scale: 1, duration: 320, delay: 250, ease: 'Back.Out' });
    this.tweens.add({ targets: tap, alpha: 1, delay: 900, duration: 300 });
    this.tweens.add({ targets: tap, alpha: 0.4, delay: 1200, duration: 700, yoyo: true, repeat: -1 });
    this.time.delayedCall(600, () =>
      dim.once('pointerup', () => {
        this.tweens.add({ targets: layer, alpha: 0, duration: 200, onComplete: () => { layer.destroy(); this.nextPopup(); } });
      }),
    );
  }

  private showPopup(title: string, texture: string, subtitle: string, size = 260) {
    const layer = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, COR.noite, 0.72).setInteractive();
    const rays = this.add.image(W / 2, 560, 'raios').setDisplaySize(900, 900).setAlpha(0.85);
    const glow = this.add.image(W / 2, 560, 'brilho').setDisplaySize(520, 520).setTint(0xfff0a0);
    const item = this.add.image(W / 2, 560, texture).setDisplaySize(size, size);
    layer.add([dim, rays, glow, item]);
    this.tweens.add({ targets: rays, angle: 360, duration: 12000, repeat: -1 });
    item.setScale(0);
    this.tweens.add({ targets: item, scale: (size / item.width), duration: 500, ease: 'Back.Out' });
    this.tweens.add({ targets: item, y: 548, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 500 });
    // título com letras pulando uma a uma
    const letters = [...title].map((ch) => outlinedText(this, 0, 300, ch, 56, '#ffe14d', TXT.roxoEscuro));
    const widths = letters.map((t) => (t.text === ' ' ? 18 : t.width - 8));
    let cx = W / 2 - widths.reduce((a, b) => a + b, 0) / 2;
    letters.forEach((t, k) => {
      t.setX(cx + widths[k] / 2).setScale(0);
      cx += widths[k];
      layer.add(t);
      this.tweens.add({ targets: t, scale: 1, duration: 260, delay: 150 + k * 45, ease: 'Back.Out' });
    });
    const sub = outlinedText(this, W / 2, 800, subtitle, 30, '#ffffff', TXT.contorno);
    const tap = outlinedText(this, W / 2, 1050, 'Toque para continuar', 24, '#ffffff', TXT.contorno).setAlpha(0);
    layer.add([sub, tap]);
    this.tweens.add({ targets: tap, alpha: 1, delay: 700, duration: 300 });
    this.tweens.add({ targets: tap, alpha: 0.4, delay: 1000, duration: 700, yoyo: true, repeat: -1 });
    this.time.delayedCall(250, () => this.sparks.explode(30, W / 2, 560));
    this.time.delayedCall(500, () =>
      dim.once('pointerup', () => {
        this.tweens.add({ targets: layer, alpha: 0, duration: 200, onComplete: () => { layer.destroy(); this.nextPopup(); } });
      }),
    );
  }

  // =============================================================== entrada

  private onDown(p: Phaser.Input.Pointer) {
    if (this.busy || this.popupOpen) return;
    const i = this.indexAt(p.x, p.y);
    if (i === null || this.g.isLocked(i)) {
      if (i !== null) this.toast(`Libera no nível ${this.g.lockLevel(i)}`);
      return;
    }
    if (!this.g.state.board[i]) return;
    this.drag = { from: i, startX: p.x, startY: p.y, moved: false };
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (!this.drag || !p.isDown) return;
    const d = this.drag;
    const cell = this.g.state.board[d.from];
    if (cell?.kind === 'item' && cell.wrapped) return;
    if (!d.moved && Phaser.Math.Distance.Between(p.x, p.y, d.startX, d.startY) < 12) return;
    if (!d.moved) this.selectTween?.stop();
    d.moved = true;
    this.cellViews[d.from]?.setPosition(p.x, p.y - 24).setDepth(40).setScale(1.15);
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
    if (result === 'invalid') {
      // volta para o lugar
      const v = this.cellViews[d.from];
      const home = this.cellXY(d.from);
      if (v) this.tweens.add({ targets: v, x: home.x, y: home.y, scale: 1, duration: 180, ease: 'Quad.Out', onComplete: () => this.renderAll() });
      return;
    }
    this.selected = to;
    this.renderAll();
    if (to !== null && (result === 'merged' || result === 'unwrapped')) {
      if (result === 'unwrapped') this.unwrapFx(to);
      this.mergeFx(to);
    }
    this.save();
  }

  private onTap(i: number) {
    const cell = this.g.state.board[i];
    if (cell?.kind === 'generator') {
      const r = this.g.tapGenerator(i);
      const gv = this.cellViews[i];
      if (gv) {
        gv.setScale(1.2, 0.82);
        this.tweens.add({ targets: gv, scaleX: 1, scaleY: 1, duration: 380, ease: 'Elastic.Out', easeParams: [1.2, 0.45] });
      }
      if (r.ok) {
        this.selected = i;
        this.renderAll();
        // item sai do gerador num arco até a casa livre
        const v = this.cellViews[r.index];
        const from = this.cellXY(i);
        const to = this.cellXY(r.index);
        if (v) {
          v.setPosition(from.x, from.y).setScale(0.3).setDepth(30);
          this.tweens.add({ targets: v, scale: 1, duration: 380, ease: 'Back.Out' });
          this.flyArc(v, to.x, to.y, 380, () => { v.setDepth(0); this.sparks.explode(5, to.x, to.y); });
        }
        this.punch(this.hud.energyIcon);
        this.save();
      } else {
        this.toast(r.reason === 'noEnergy' ? 'Sem energia! Espere recarregar.' : 'Tabuleiro cheio! Junte ou venda itens.');
      }
      return;
    }
    if (cell?.kind === 'item' && cell.wrapped) {
      this.selected = i;
      this.renderBoard();
      this.updateInfo();
      return;
    }
    this.selected = this.selected === i ? null : i;
    this.renderBoard();
    this.updateInfo();
  }

  // =============================================================== barra de informações

  private createInfoBar() {
    const y = BOARD_Y + BALANCE.boardRows * (CELL + GAP) + 16;
    panel(this, 16, y, W - 32, 96, COR.fundo, COR.lavandaBorda, 24);
    const icon = this.add.image(70, y + 48, 'fabrine-rosto').setDisplaySize(76, 76);
    const title = outlinedText(this, 120, y + 30, '', 24, '#ffffff', TXT.roxo).setOrigin(0, 0.5);
    const hint = this.add.text(120, y + 66, '', { fontFamily: FONT, fontSize: '20px', color: TXT.suave, fontStyle: 'bold', wordWrap: { width: 380 } }).setOrigin(0, 0.5);
    const sell = this.add.container(W - 110, y + 48);
    const g = this.add.graphics();
    g.fillStyle(COR.cianoEscuro, 1).fillRoundedRect(-80, -30, 160, 64, 20);
    g.fillStyle(COR.ciano, 1).fillRoundedRect(-80, -34, 160, 60, 20);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(-70, -30, 140, 14, 7);
    const sellLabel = outlinedText(this, 0, -4, 'Vender', 22, '#ffffff', TXT.cianoEscuro);
    sell.add([g, sellLabel]);
    sell.setSize(160, 64).setInteractive({ useHandCursor: true });
    sell.on('pointerup', () => {
      if (this.selected === null) return;
      const i = this.selected;
      const { x, y: cy } = this.cellXY(i);
      const v = this.g.sell(i);
      if (v > 0) {
        this.smokeFx(x, cy);
        this.floatText(x, cy - 20, `+${v}`, '#ffd23f');
        this.selected = null;
        this.renderAll();
        this.save();
      }
    });
    this.info = { icon, title, hint, sell, sellLabel };
  }

  private updateInfo() {
    const cell = this.selected === null ? null : this.g.state.board[this.selected];
    let title = 'Dra. Fabrine';
    let hint = 'Toque num gerador para criar itens.';
    let tex = 'fabrine-rosto';
    let sellValue = 0;
    if (cell?.kind === 'generator') {
      const gen = GENERATORS.find((g) => g.id === cell.id)!;
      title = gen.name;
      hint = `Toque para criar ${CHAINS[gen.chain].name.toLowerCase()}.`;
      tex = gen.sprite;
    } else if (cell?.kind === 'item') {
      const def = itemDef(cell.chain, cell.level);
      title = `${def.name} · Nv ${cell.level}`;
      tex = itemSprite(cell.chain, cell.level);
      if (cell.wrapped) hint = 'Embalado! Junte um igual em cima para liberar.';
      else {
        hint = cell.level < MAX_LEVEL ? `Junte 2 para criar: ${itemDef(cell.chain, cell.level + 1).name}.` : 'Nível máximo!';
        sellValue = def.sellValue;
      }
    }
    this.info.title.setText(title);
    this.info.hint.setText(hint);
    this.info.icon.setTexture(tex).setDisplaySize(76, 76);
    this.info.sell.setVisible(sellValue > 0);
    this.info.sellLabel.setText(`Vender +${sellValue}`);
  }

  // =============================================================== eventos do jogo

  private onGameEvent(e: GameEvent) {
    if (e.type === 'discovered') {
      if (e.level === 1) return; // itens básicos não abrem popup
      const def = itemDef(e.chain, e.level);
      this.time.delayedCall(450, () => this.queuePopup(() => this.showPopup('Novo item!', itemSprite(e.chain, e.level), `${def.name} · Nv ${e.level}`)));
    } else if (e.type === 'levelUp') {
      this.time.delayedCall(900, () =>
        this.queuePopup(() => {
          this.bg.setTexture(this.clinicTexture());
          this.showPopup(`Nível ${e.level}!`, 'hud-estrela', e.chapter ? 'Novo capítulo da história em breve' : 'Novas recompensas liberadas', 220);
        }),
      );
      if (e.chapter && !this.g.state.seenChapters.includes(e.chapter)) this.g.state.seenChapters.push(e.chapter);
    } else if (e.type === 'generatorUnlocked') {
      this.time.delayedCall(1200, () => this.queuePopup(() => this.showPopup('Novo gerador!', e.generator.sprite, e.generator.name)));
    } else if (e.type === 'cellsUnlocked') {
      this.time.delayedCall(1000, () => {
        for (const i of e.cells) {
          const { x, y } = this.cellXY(i);
          this.smokeFx(x, y);
          this.sparks.explode(8, x, y);
        }
      });
    }
  }
}
