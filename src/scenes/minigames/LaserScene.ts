// Laser que alivia: tocar nos espelhos até a luz passar por todos os pontos doloridos. Regras em src/core/laser.ts.
import * as Phaser from 'phaser';
import { Laser } from '../../core/laser';
import { CUSTO_DA_DICA_DO_LASER, faseDoLaser } from '../../data/laser';
import { PATIENTS } from '../../data/patients';
import { confettiFx, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const BASE = 1050; // fim do quadro
const FEIXE = 0xff4d8d;

export class LaserScene extends CenaMinigame {
  private l!: Laser;
  private L = 104;
  private x0 = 0;
  private y0 = 0;
  private feixe!: Phaser.GameObjects.Graphics;
  private brilho!: Phaser.GameObjects.Graphics;
  private espelhos: Phaser.GameObjects.Container[] = [];
  private dores: { g: Phaser.GameObjects.Graphics; luz: Phaser.GameObjects.Image; acesa: boolean }[] = [];
  private sensiveis: { g: Phaser.GameObjects.Graphics; ferida: boolean }[] = [];
  private conta!: Phaser.GameObjects.Text;
  private alivio!: Phaser.GameObjects.Text;
  private pet!: Phaser.GameObjects.Image;
  private tempo = 0;
  private fim = false;

  constructor() {
    super('laser');
  }

  private get quem() {
    return PATIENTS[(this.fase * 5 + 2) % PATIENTS.length].sprite.slice(4);
  }

  protected pecas() {
    return [`paciente-${this.quem}`];
  }

  protected montar() {
    Object.assign(this, { espelhos: [], dores: [], sensiveis: [], tempo: 0, fim: false });
    const cfg = faseDoLaser(this.grau);
    this.l = new Laser(cfg, this.fase);
    this.L = Math.min(108, Math.floor(610 / cfg.colunas), Math.floor(770 / cfg.linhas));
    const L = this.L;
    const [w, h] = [cfg.colunas * L, cfg.linhas * L];
    this.x0 = (W - w) / 2;
    this.y0 = BASE - 385 - h / 2;
    panel(this, 60, 96, W - 120, 96, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.alivio = outlinedText(this, W / 2, 126, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, W / 2, 165, '', 23, '#ffffff', TXT.roxoEscuro).setDepth(41);

    // quadro escuro com o paciente dentro, como numa sala de tratamento
    const q = this.add.graphics().setDepth(2);
    q.fillStyle(0x1b1038, 0.4).fillRoundedRect(this.x0 - 26, this.y0 - 18, w + 52, h + 52, 38);
    q.fillStyle(0x6e4592, 1).fillRoundedRect(this.x0 - 26, this.y0 - 26, w + 52, h + 52, 38);
    q.fillStyle(0x24143f, 1).fillRoundedRect(this.x0 - 12, this.y0 - 12, w + 24, h + 24, 28);
    this.pet = this.add.image(W / 2, this.y0 + h - 4, `mg-paciente-${this.quem}`).setOrigin(0.5, 1).setDepth(3).setAlpha(0.62);
    this.pet.setScale(Math.min((h * 0.94) / this.pet.height, (w * 0.98) / this.pet.width));
    const g = this.add.graphics().setDepth(4);
    for (let i = 0; i < cfg.colunas * cfg.linhas; i++) {
      const { x, y } = this.meio(i);
      g.lineStyle(2, 0xb98be6, 0.28).strokeRoundedRect(x - L / 2 + 4, y - L / 2 + 4, L - 8, L - 8, 14);
    }
    this.brilho = this.add.graphics().setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
    this.feixe = this.add.graphics().setDepth(10);
    this.l.dores.forEach((d) => {
      const { x, y } = this.meio(d);
      const luz = this.add.image(x, y, 'brilho').setDisplaySize(L * 1.5, L * 1.5).setTint(0xff4d5e).setDepth(7);
      this.dores.push({ g: this.add.graphics({ x, y }).setDepth(12), luz, acesa: false });
    });
    this.l.sensiveis.forEach((c) => {
      const { x, y } = this.meio(c);
      this.sensiveis.push({ g: this.add.graphics({ x, y }).setDepth(8), ferida: false });
      this.sensivel(this.sensiveis.length - 1);
    });
    this.aparelho();
    this.l.espelhos.forEach((e, i) => {
      const { x, y } = this.meio(e.casa);
      const c = this.add.container(x, y, [this.espelho(e.cristal)]).setDepth(14).setAngle(e.virado ? 90 : 0);
      c.setSize(L, L).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.tocar(i));
      this.espelhos.push(c);
    });
    button(this, W / 2, 1172, 280, 78, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    this.iluminar();
  }

  private meio(casa: number) {
    const c = this.l.cfg.colunas;
    return { x: this.x0 + ((casa % c) + 0.5) * this.L, y: this.y0 + (Math.floor(casa / c) + 0.5) * this.L };
  }

  /** Desenhado como "/"; virado, gira um quarto de volta. */
  private espelho(cristal: boolean) {
    const g = this.add.graphics();
    const r = this.L / 2 - 10;
    const m = r * 0.68;
    g.fillStyle(0x4a2a6a, 0.95).fillCircle(0, 0, r + 4).fillStyle(cristal ? 0xffe9a8 : 0xe3d0f7, 0.96).fillCircle(0, 0, r - 2).fillStyle(0xffffff, 0.45).fillEllipse(0, -r * 0.45, r * 1.2, r * 0.6);
    g.lineStyle(22, 0x4a2a6a, 1).lineBetween(-m, m, m, -m).fillStyle(0x4a2a6a, 1).fillCircle(-m, m, 11).fillCircle(m, -m, 11);
    g.lineStyle(12, cristal ? 0xffb52e : 0x42c9e0, 1).lineBetween(-m, m, m, -m);
    g.lineStyle(4, 0xffffff, 0.9).lineBetween(-m * 0.8, m * 0.8 - 3, m * 0.8, -m * 0.8 - 3);
    if (cristal) for (const [x, y] of [[-0.42, -0.42], [0.42, 0.42]]) g.fillStyle(0xff9a3c, 1).fillPoints([[0, -9], [7, 0], [0, 9], [-7, 0]].map(([a, b]) => new Phaser.Math.Vector2(x * r + a, y * r + b)), true);
    return g;
  }

  /** Pele sensível: um escudo, que fica vermelho quando a luz encosta. */
  private sensivel(i: number) {
    const { g, ferida } = this.sensiveis[i];
    const m = this.L / 2 - 6;
    g.clear().fillStyle(ferida ? 0xff2e4d : 0x7fd8f5, ferida ? 0.75 : 0.42).fillRoundedRect(-m, -m, m * 2, m * 2, 14).lineStyle(5, ferida ? 0xffd0d6 : 0xc9f1ff, 1).strokeRoundedRect(-m, -m, m * 2, m * 2, 14);
    const escudo = (k: number) => [[0, -24], [20, -16], [18, 6], [0, 24], [-18, 6], [-20, -16]].map(([x, y]) => new Phaser.Math.Vector2(x * k, y * k));
    g.fillStyle(0x4a2a6a, 1).fillPoints(escudo(1.25), true).fillStyle(0xffffff, 1).fillPoints(escudo(1), true);
    g.fillStyle(ferida ? 0xff2e4d : 0x2f9bff, 1).fillRect(-4, -12, 8, 17).fillCircle(0, 12, 4.5);
  }

  /** A caneta do laser, do lado de fora do quadro. */
  private aparelho() {
    const { casa, lado } = this.l.saida;
    const { x, y } = this.meio(casa);
    const g = this.add.graphics();
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-46, -30, 78, 60, 18).fillStyle(0xf3e7fe, 1).fillRoundedRect(-40, -24, 60, 48, 13);
    g.fillStyle(0xff7aa8, 1).fillRoundedRect(-28, -10, 26, 20, 8).fillStyle(0x4a2a6a, 1).fillRoundedRect(24, -15, 18, 30, 7).fillStyle(FEIXE, 1).fillCircle(39, 0, 7);
    const d = this.L / 2 + 12;
    this.add.container(x - [0, 1, 0, -1][lado] * d, y - [-1, 0, 1, 0][lado] * d, [g]).setAngle([-90, 0, 90, 180][lado]).setDepth(15).setScale(0.8);
  }

  protected comecar() {
    this.anuncio('Toque nos espelhos!', this.y0 + 200, '#ffffff', 1100);
  }

  protected passo(s: number) {
    this.tempo += s;
    this.brilho.setAlpha(0.65 + Math.sin(this.tempo * 7) * 0.25);
    for (const d of this.dores) if (!d.acesa) d.luz.setAlpha(0.55 + Math.sin(this.tempo * 4) * 0.35);
  }

  private iluminar() {
    const { trechos, acesas, feridas } = this.l.luz();
    const f = this.feixe.clear();
    const b = this.brilho.clear();
    const { colunas, linhas } = this.l.cfg;
    const px = (x: number) => this.x0 + (Phaser.Math.Clamp(x, -0.62, colunas - 0.38) + 0.5) * this.L;
    const py = (y: number) => this.y0 + (Phaser.Math.Clamp(y, -0.62, linhas - 0.38) + 0.5) * this.L;
    for (const t of trechos) {
      const p = [px(t.x1), py(t.y1), px(t.x2), py(t.y2)] as const;
      b.lineStyle(30, FEIXE, 0.35).lineBetween(...p);
      f.lineStyle(13, FEIXE, 1).lineBetween(...p).lineStyle(5, 0xffffff, 1).lineBetween(...p);
    }
    let novas = 0;
    this.dores.forEach((d, i) => {
      const acesa = acesas.includes(this.l.dores[i]);
      if (acesa && !d.acesa) novas++;
      if (acesa !== d.acesa) this.tweens.add({ targets: d.g, scale: { from: 1.5, to: 1 }, duration: 220, ease: 'Back.Out' });
      d.acesa = acesa;
      d.luz.setTint(acesa ? 0x6dff9a : 0xff4d5e).setAlpha(1);
      const r = this.L * 0.25;
      d.g.clear();
      d.g.fillStyle(0x4a2a6a, 1).fillCircle(0, 0, r + 6).fillStyle(acesa ? 0x25d366 : 0xff5a6e, 1).fillCircle(0, 0, r);
      if (acesa) d.g.lineStyle(8, 0xffffff, 1).strokePoints([new Phaser.Math.Vector2(-12, 1), new Phaser.Math.Vector2(-3, 10), new Phaser.Math.Vector2(13, -9)], false);
      else {
        // raiozinho de dor
        d.g.fillStyle(0xffffff, 1).fillPoints([[4, -17], [-10, 3], [-1, 3], [-4, 17], [10, -4], [1, -4]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
      }
    });
    this.sensiveis.forEach((s, i) => {
      const ferida = feridas.includes(this.l.sensiveis[i]);
      if (ferida === s.ferida) return;
      s.ferida = ferida;
      this.sensivel(i);
      if (ferida) this.tweens.add({ targets: s.g, scale: { from: 1.35, to: 1 }, duration: 240, ease: 'Back.Out' });
    });
    const n = this.l.dores.length;
    this.alivio.setText(feridas.length ? 'Cuidado: luz na pele sensível!' : acesas.length === n ? 'A dor passou!' : `Pontos aliviados: ${acesas.length} de ${n}`);
    this.contarLimite(this.conta, this.l.limite, this.l.toques, `   dá para resolver em ${this.l.ideal}`);
    return { novas, feriu: feridas.length > 0 };
  }

  private girar(i: number) {
    const alvo = this.l.espelhos[i].virado ? 90 : 0;
    this.tweens.add({ targets: this.espelhos[i], angle: alvo, duration: 130, ease: 'Back.Out' });
    const { novas, feriu } = this.iluminar();
    som(feriu ? 'erro' : novas ? 'juntar' : 'toque', 2 + novas * 2);
    vibrar(10);
    if (this.l.resolvido) this.vencer();
    else if (this.l.perdeu) this.semMovimentos(this.l.limite, this.l.toques, `Acabaram os movimentos com ${this.l.luz().acesas.length} de ${this.l.dores.length} pontos aliviados. Siga a luz com os olhos antes de virar o espelho!`, () => this.iluminar());
  }

  private tocar(i: number) {
    if (!this.jogando || this.fim) return;
    this.l.virar(i);
    this.girar(i);
  }

  private dica() {
    if (!this.jogando || this.fim) return;
    const i = this.l.dica();
    if (i < 0) return;
    const c = this.espelhos[i];
    const luz = this.add.image(c.x, c.y, 'brilho').setDisplaySize(230, 230).setTint(0xfff27a).setDepth(13);
    this.tweens.add({ targets: luz, alpha: 0, duration: 800, onComplete: () => luz.destroy() });
    this.anuncio(`Dica: vale ${CUSTO_DA_DICA_DO_LASER} toques`, 232, '#ffffff', 700).setScale(0.6);
    this.girar(i);
  }

  private vencer() {
    this.fim = true;
    som('entregar');
    vibrar(30);
    this.tweens.add({ targets: this.pet, alpha: 1, duration: 350 });
    this.tweens.add({ targets: [...this.espelhos, this.feixe, this.brilho, ...this.dores.flatMap((d) => [d.g, d.luz])], alpha: 0, duration: 450, delay: 550 });
    this.time.delayedCall(700, () => {
      heartsFx(this, W / 2, this.y0 + 240, 12);
      confettiFx(this, W / 2, 420, 28, 60);
      this.tweens.add({ targets: this.pet, y: this.pet.y - 28, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.Out' });
    });
    this.time.delayedCall(1700, () => {
      const t = this.l.toques;
      const e = this.l.estrelas();
      this.terminar({ estrelas: e, texto: `${this.l.dores.length} pontos aliviados em ${t} ${t === 1 ? 'toque' : 'toques'}.${e < 3 ? ` Com até ${this.l.limite.ate(3)}, são três estrelas!` : ' Luz na medida!'}` });
    });
  }
}
