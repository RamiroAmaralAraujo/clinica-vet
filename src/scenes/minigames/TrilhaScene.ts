// Trilha de voltagem: montar o fio do aparelho até o paciente com a soma exata. Regras em src/core/trilha.ts.
import * as Phaser from 'phaser';
import { bocas, Trilha, type Peca } from '../../core/trilha';
import { PATIENTS } from '../../data/patients';
import { CUSTO_DA_DICA, faseDaTrilha } from '../../data/trilha';
import { confettiFx, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const BASE = 962; // fim da placa
const PE = 452; // pés do paciente
const SOMA = 0xffb52e;
const TIRA = 0x4cc3f0;
const LUZ = 0xfff27a;
const comSinal = (v: number) => (v > 0 ? `+${v}` : `−${-v}`);

interface Visual {
  c: Phaser.GameObjects.Container;
  g: Phaser.GameObjects.Graphics;
  t: Phaser.GameObjects.Text;
  acesa: boolean;
}

export class TrilhaScene extends CenaMinigame {
  private t!: Trilha;
  private L = 108;
  private x0 = 0;
  private y0 = 0;
  private vis: Visual[] = [];
  private vagas: { x: number; y: number }[] = [];
  private pega = -1;
  private andou = 0;
  private fio!: Phaser.GameObjects.Graphics;
  private visor!: Phaser.GameObjects.Text;
  private recado!: Phaser.GameObjects.Text;
  private bateria!: Phaser.GameObjects.Text;
  private pet!: Phaser.GameObjects.Image;
  private dor!: Phaser.GameObjects.Image;
  private faisca!: Phaser.GameObjects.Image;
  private rota: { x: number; y: number }[] = [];
  private anda = 0;
  private fim = false;

  constructor() {
    super('trilha');
  }

  protected pecas() {
    return [];
  }

  protected montar() {
    Object.assign(this, { vis: [], vagas: [], pega: -1, rota: [], anda: 0, fim: false });
    const cfg = faseDaTrilha(this.grau);
    this.t = new Trilha(cfg, this.fase);
    this.L = Math.min(108, Math.floor(470 / cfg.linhas), Math.floor(540 / cfg.colunas));
    this.x0 = W / 2 - (cfg.colunas * this.L) / 2 + 26;
    this.y0 = BASE - cfg.linhas * this.L;
    this.veu(0x2a1650, 0.28);
    this.placa();

    // o paciente, com o eletrodo na pata, logo acima da saída do fio
    const xs = this.x0 + (this.t.saida + 0.5) * this.L;
    const quem = PATIENTS[(this.fase * 11) % PATIENTS.length];
    this.pet = this.add.image(Phaser.Math.Clamp(xs + 20, 170, 560), PE, quem.sprite).setOrigin(0.5, 1).setDisplaySize(250, 250).setDepth(5);
    this.tweens.add({ targets: this.pet, scaleY: this.pet.scaleY * 1.02, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.dor = this.add.image(xs, PE - 34, 'brilho').setDisplaySize(130, 130).setTint(0xff4d5e).setDepth(6);
    this.tweens.add({ targets: this.dor, alpha: 0.35, duration: 620, yoyo: true, repeat: -1 });
    const e = this.add.graphics().setDepth(7);
    e.lineStyle(12, 0x4a2a6a, 1).lineBetween(xs, this.y0 - 18, xs, PE - 34);
    e.fillStyle(0x4a2a6a, 1).fillRoundedRect(xs - 34, PE - 58, 68, 48, 16).fillStyle(0xffffff, 1).fillRoundedRect(xs - 28, PE - 52, 56, 36, 12).fillStyle(0xff7aa8, 1).fillCircle(xs, PE - 34, 10);

    panel(this, 60, 96, W - 120, 96, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    const teto = this.t.teto < Infinity;
    const [xa, xb] = teto ? [170, 360] : [190, 500];
    outlinedText(this, xa, 124, 'Precisa de', 22, '#ffffff', TXT.roxoEscuro).setDepth(41);
    outlinedText(this, xa, 160, `${this.t.alvo} volts`, 36, '#ffd23f', TXT.contorno).setDepth(41);
    outlinedText(this, xb, 124, 'No fio agora', 22, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.visor = outlinedText(this, xb, 160, '', 36, '#ffffff', TXT.contorno).setDepth(41);
    if (teto) {
      outlinedText(this, 550, 124, 'Choque acima de', 22, '#ffffff', TXT.roxoEscuro).setDepth(41);
      outlinedText(this, 550, 160, `${this.t.teto} volts`, 36, '#ff8f9d', TXT.contorno).setDepth(41);
    }
    this.bateria = outlinedText(this, W / 2, 986, '', 24, '#ffffff', TXT.contorno).setDepth(41);
    this.recado = outlinedText(this, W / 2, 218, '', 26, '#ffffff', TXT.contorno).setDepth(41);

    this.fio = this.add.graphics().setDepth(19);
    this.faisca = this.add.image(0, 0, 'faisca').setDisplaySize(64, 64).setTint(LUZ).setDepth(22).setVisible(false);
    this.bandeja();
    this.t.pecas.forEach((p, i) => {
      const g = this.add.graphics();
      const t = outlinedText(this, 0, 0, comSinal(p.volts), 32, '#ffffff', TXT.contorno);
      this.vis.push({ c: this.add.container(0, 0, [g, t]).setDepth(20), g, t, acesa: false });
      this.por(i, false);
    });
    button(this, W / 2 - 128, 1226, 236, 72, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    button(this, W / 2 + 128, 1226, 236, 72, 'Recolher', COR.roxo, COR.roxoBorda, () => this.recolher(), 28).setDepth(30);
    this.medir();
    this.aoArrastar((p, m, d) => this.arrastar(p, m, d));
  }

  // ------------------------------------------------------------- desenho

  private placa() {
    const { colunas, linhas } = this.t.cfg;
    const L = this.L;
    const w = colunas * L;
    const h = linhas * L;
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(0x1b1038, 0.35).fillRoundedRect(this.x0 - 20, this.y0 - 12, w + 40, h + 40, 32);
    g.fillStyle(0x55357a, 1).fillRoundedRect(this.x0 - 20, this.y0 - 20, w + 40, h + 40, 32);
    g.fillStyle(0x3d2560, 1).fillRoundedRect(this.x0 - 10, this.y0 - 10, w + 20, h + 20, 24);
    for (let i = 0; i < colunas * linhas; i++) {
      const { x, y } = this.meio(i);
      if (this.t.paredes.has(i)) {
        g.fillStyle(0x2a1746, 1).fillRoundedRect(x - L / 2 + 5, y - L / 2 + 5, L - 10, L - 10, 16);
        g.fillStyle(0x8f86a8, 1);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillCircle(x + a * L * 0.3, y + b * L * 0.3, 5);
        g.lineStyle(7, 0x5a4a78, 1).lineBetween(x - 16, y - 16, x + 16, y + 16).lineBetween(x + 16, y - 16, x - 16, y + 16);
      } else g.fillStyle(0x6b4a94, 1).fillRoundedRect(x - L / 2 + 5, y - L / 2 + 5, L - 10, L - 10, 16).fillStyle(0x7d5aa8, 1).fillRoundedRect(x - L / 2 + 9, y - L / 2 + 9, L - 18, L - 22, 13);
    }
    // aparelho, encostado na entrada
    const y = this.meio(this.t.entrada).y;
    const x = this.x0 - 14;
    g.lineStyle(14, 0x4a2a6a, 1).lineBetween(x - 34, y, x + 16, y);
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(x - 88, y - 62, 72, 124, 20);
    g.fillStyle(0xf3e7fe, 1).fillRoundedRect(x - 82, y - 56, 60, 112, 16);
    g.fillStyle(0x2b1e38, 1).fillRoundedRect(x - 75, y - 46, 46, 40, 9);
    g.fillStyle(0xffe14d, 1).fillPoints([[4, -20], [-9, 2], [-1, 2], [-5, 18], [9, -4], [1, -4]].map(([a, b]) => new Phaser.Math.Vector2(x - 52 + a, y - 26 + b * 0.8)), true);
    g.fillStyle(0x25d366, 1).fillCircle(x - 63, y + 20, 9).fillStyle(0xff5a6e, 1).fillCircle(x - 40, y + 20, 9);
    g.fillStyle(0xcdb8e6, 1).fillRoundedRect(x - 72, y + 38, 40, 8, 4);
  }

  private bandeja() {
    const n = this.t.pecas.filter((p) => !p.presa).length;
    const cols = Math.min(6, Math.max(n > 6 ? Math.ceil(n / 2) : n, 4));
    const g = this.add.graphics().setDepth(18);
    const linhas = Math.ceil(n / cols);
    g.fillStyle(0xcdb8e6, 1).fillRoundedRect(40, 1000, W - 80, 180, 28).fillStyle(0xfcf8ff, 1).fillRoundedRect(40, 994, W - 80, 180, 28);
    for (let k = 0; k < n; k++) {
      const naLinha = Math.min(cols, n - Math.floor(k / cols) * cols);
      const v = { x: W / 2 + ((k % cols) - (naLinha - 1) / 2) * 100, y: linhas === 1 ? 1084 : 1041 + Math.floor(k / cols) * 86 };
      this.vagas.push(v);
      g.fillStyle(0xe9dcf7, 1).fillRoundedRect(v.x - 38, v.y - 38, 76, 76, 16);
    }
  }

  private meio(casa: number) {
    const c = this.t.cfg.colunas;
    return { x: this.x0 + ((casa % c) + 0.5) * this.L, y: this.y0 + (Math.floor(casa / c) + 0.5) * this.L };
  }

  /** Posição e tamanho de repouso de uma peça. */
  private repouso(i: number) {
    const p = this.t.pecas[i];
    if (p.casa >= 0) return { ...this.meio(p.casa), scale: 1 };
    const k = this.t.pecas.filter((q, j) => !q.presa && j < i).length;
    return { ...this.vagas[k], scale: 78 / this.L };
  }

  private por(i: number, anima = true) {
    this.pintar(i);
    const alvo = this.repouso(i);
    const c = this.vis[i].c.setDepth(20);
    if (anima) this.tweens.add({ targets: c, ...alvo, duration: 130, ease: 'Back.Out' });
    else c.setPosition(alvo.x, alvo.y).setScale(alvo.scale);
  }

  private pintar(i: number) {
    const p: Peca = this.t.pecas[i];
    const { g, acesa } = this.vis[i];
    const m = this.L / 2;
    const r = m - 6;
    g.clear();
    g.fillStyle(p.presa ? 0x4a3a63 : 0x8e7ca3, 1).fillRoundedRect(-r, -r + 4, r * 2, r * 2, 16);
    g.fillStyle(p.presa ? 0xb9a9d0 : 0xffffff, 1).fillRoundedRect(-r, -r, r * 2, r * 2 - 2, 16);
    if (p.presa) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillStyle(0x6e5a8c, 1).fillCircle(a * (r - 11), b * (r - 11), 5);
    const pontas = bocas(p).map((l) => [[0, -m + 2], [m - 2, 0], [0, m - 2], [-m + 2, 0]][l]);
    const cor = p.volts > 0 ? SOMA : TIRA;
    for (const [larg, c] of [[34, 0x4a2a6a], [24, acesa ? LUZ : cor], [8, acesa ? 0xffffff : 0xffffff]] as [number, number][]) {
      g.lineStyle(larg, c, larg === 8 && !acesa ? 0.45 : 1);
      for (const [x, y] of pontas) g.lineBetween(0, 0, x, y);
      g.fillStyle(c, larg === 8 && !acesa ? 0.45 : 1).fillCircle(0, 0, larg / 2);
    }
    g.fillStyle(0x4a2a6a, 1).fillCircle(0, 0, 27).fillStyle(cor, 1).fillCircle(0, 0, 23);
  }

  // ------------------------------------------------------------- jogo

  protected comecar() {
    this.anuncio(`Some ${this.t.alvo} volts!`, 700, '#ffffff', 1100);
  }

  protected passo(s: number) {
    // a faísca corre pelo fio aceso
    if (this.rota.length < 2) return;
    this.anda = (this.anda + s * 4.2) % (this.rota.length - 1);
    const k = Math.floor(this.anda);
    const f = this.anda - k;
    const [a, b] = [this.rota[k], this.rota[k + 1]];
    this.faisca.setPosition(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f).setAngle(this.anda * 200);
  }

  private medir() {
    const { casas, volts, chegou, choque } = this.t.corrente();
    this.t.pecas.forEach((p, i) => {
      const acesa = p.casa >= 0 && casas.includes(p.casa) && i !== this.pega;
      if (this.vis[i].acesa === acesa) return;
      this.vis[i].acesa = acesa;
      this.pintar(i);
    });
    const certo = chegou && volts === this.t.alvo;
    this.visor.setText(`${volts < 0 ? '−' : ''}${Math.abs(volts)} volts`).setColor(certo ? '#7dff9e' : choque || volts > this.t.alvo ? '#ff9aa6' : '#ffffff');
    const d = this.t.alvo - volts;
    const v = Math.abs(d) === 1 ? 'volt' : 'volts';
    this.contarLimite(this.bateria, this.t.limite, this.t.movimentos);
    this.recado.setText(certo ? 'Na medida!' : choque ? `Choque! Nenhum ponto do fio pode passar de ${this.t.teto}` : chegou ? (d > 0 ? `Chegou, mas falta${d === 1 ? '' : 'm'} ${d} ${v}` : `Chegou, mas passou ${-d} ${v}`) : '');
    const e = this.meio(this.t.entrada);
    this.rota = [{ x: this.x0 - 30, y: e.y }, ...casas.map((c) => this.meio(c))];
    if (chegou) this.rota.push({ x: this.meio(this.t.saida).x, y: PE - 34 });
    this.anda = Math.min(this.anda, this.rota.length - 1.01);
    this.faisca.setVisible(this.rota.length > 1).setTint(choque ? 0xff4d5e : LUZ);
    this.fio.clear();
    if (chegou) this.fio.lineStyle(7, LUZ, 1).lineBetween(this.meio(this.t.saida).x, this.y0 - 12, this.meio(this.t.saida).x, PE - 8);
    return { chegou, certo, choque };
  }

  private arrastar(p: { x: number; y: number }, m: 'desce' | 'move' | 'sobe', d: number) {
    if (this.fim) return;
    if (m === 'desce') {
      this.andou = 0;
      this.pega = this.t.pecas.findIndex((q, i) => {
        if (q.presa) return false;
        const r = this.repouso(i);
        const l = q.casa >= 0 ? this.L / 2 : 46;
        return Math.abs(p.x - r.x) < l && Math.abs(p.y - r.y) < l;
      });
      if (this.pega >= 0) som('toque');
      return;
    }
    if (this.pega < 0) return;
    const i = this.pega;
    const c = this.vis[i].c;
    if (m === 'move') {
      this.andou += d;
      if (this.andou < 14) return;
      this.tweens.killTweensOf(c);
      c.setDepth(35).setScale(1.06).setPosition(p.x, p.y - 34); // acima do dedo, para dar para ver
      return;
    }
    this.pega = -1;
    if (this.andou < 14) {
      if (!this.t.girar(i)) return;
      som('juntar', 1);
      this.pintar(i);
      this.tweens.add({ targets: c, scale: { from: 0.86, to: 1 }, duration: 140, ease: 'Back.Out' });
    } else {
      const col = Math.floor((p.x - this.x0) / this.L);
      const lin = Math.floor((p.y - 34 - this.y0) / this.L);
      const dentro = col >= 0 && col < this.t.cfg.colunas && lin >= 0 && lin < this.t.cfg.linhas;
      const la = dentro ? this.t.em(lin * this.t.cfg.colunas + col) : -1;
      const foi = this.t.por(i, dentro ? lin * this.t.cfg.colunas + col : -1);
      som(foi && dentro ? 'juntar' : 'desfazer', 2);
      if (foi && la >= 0) this.por(la);
      this.por(i);
    }
    this.conferir();
  }

  private conferir() {
    const { chegou, certo, choque } = this.medir();
    if (certo) return this.vencer();
    if (this.t.perdeu) return this.perder();
    if (choque) this.cameras.main.shake(160, 0.006);
    if (chegou || choque) {
      som('erro');
      vibrar(15);
      this.tweens.add({ targets: this.recado, scale: { from: 1.25, to: 1 }, duration: 220 });
    }
  }

  private perder() {
    this.semMovimentos(this.t.limite, this.t.movimentos, `A bateria do aparelho acabou antes de chegar a ${this.t.alvo} volts. Some as peças de cabeça antes de encaixar!`, () => this.medir());
  }

  /** Tudo de volta para a bandeja, sem gastar bateria. */
  private recolher() {
    if (!this.jogando || this.fim) return;
    this.t.recolher();
    som('desfazer');
    this.t.pecas.forEach((_, k) => this.por(k));
    this.conferir();
  }

  private dica() {
    if (!this.jogando || this.fim) return;
    const i = this.t.dica();
    if (i < 0) return;
    som('premio');
    this.t.pecas.forEach((_, k) => this.por(k));
    const c = this.vis[i].c.setDepth(35);
    this.tweens.add({ targets: c, angle: 360, duration: 420, onComplete: () => c.setAngle(0).setDepth(20) });
    this.anuncio(`Dica: vale ${CUSTO_DA_DICA} movimentos`, 540, '#ffffff', 700);
    this.conferir();
  }

  private vencer() {
    this.fim = true;
    som('entregar');
    vibrar(30);
    this.tweens.killTweensOf(this.dor);
    this.dor.setTint(0x6dff9a).setAlpha(1);
    this.tweens.add({ targets: this.dor, displayWidth: 420, displayHeight: 420, alpha: 0, duration: 900 });
    this.tweens.killTweensOf(this.pet);
    this.tweens.add({ targets: this.pet, y: PE - 36, duration: 190, yoyo: true, repeat: 2, ease: 'Quad.Out' });
    heartsFx(this, this.pet.x, PE - 220, 10);
    confettiFx(this, W / 2, 420, 30, 60);
    this.time.delayedCall(1300, () => {
      const m = this.t.movimentos;
      this.terminar({ estrelas: this.t.estrelas(), texto: `${this.t.alvo} volts certinhos em ${m} movimentos.${this.t.estrelas() < 3 ? ` Com até ${this.t.limite.ate(3)}, são três estrelas!` : ' A dor foi embora!'}` });
    });
  }
}
