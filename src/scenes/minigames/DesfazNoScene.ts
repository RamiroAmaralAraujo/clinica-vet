// Desfaz-nó: massagem que arrasta os pontos do músculo até nenhum fio cruzar. Regras em src/core/desfazno.ts.
import * as Phaser from 'phaser';
import { DesfazNo } from '../../core/desfazno';
import { faseDoNo, NO } from '../../data/desfazno';
import { PATIENTS } from '../../data/patients';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const X0 = (W - NO.area.w) / 2;
const Y0 = 306;
const RAIO = 34;

export class DesfazNoScene extends CenaMinigame {
  private n!: DesfazNo;
  private fios!: Phaser.GameObjects.Graphics;
  private pontos: Phaser.GameObjects.Container[] = [];
  private pet!: Phaser.GameObjects.Image;
  private recado!: Phaser.GameObjects.Text;
  private conta!: Phaser.GameObjects.Text;
  private mao = -1;
  private de = { x: 0, y: 0 };
  private tensos: boolean[] = [];
  private tempo = 0;
  private fim = false;

  constructor() {
    super('desfazno');
  }

  private get quem() {
    return PATIENTS[(this.fase * 3 + 5) % PATIENTS.length].sprite.slice(4);
  }

  protected pecas() {
    return [`paciente-${this.quem}`];
  }

  protected montar() {
    Object.assign(this, { pontos: [], mao: -1, tempo: 0, fim: false });
    this.n = new DesfazNo(faseDoNo(this.grau), this.fase);
    this.tensos = this.n.tensos();
    panel(this, 60, 96, W - 120, 96, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.recado = outlinedText(this, W / 2, 126, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, W / 2, 165, '', 23, '#ffffff', TXT.roxoEscuro).setDepth(41);

    // toalha de massagem com o paciente
    const { w, h } = NO.area;
    const q = this.add.graphics().setDepth(2);
    const m = 58;
    q.fillStyle(0x1b1038, 0.35).fillRoundedRect(X0 - m, Y0 - m + 12, w + m * 2, h + m * 2, 48);
    q.fillStyle(0x4a2a6a, 1).fillRoundedRect(X0 - m, Y0 - m, w + m * 2, h + m * 2, 48);
    q.fillStyle(0xd8f3ee, 1).fillRoundedRect(X0 - m + 8, Y0 - m + 8, w + m * 2 - 16, h + m * 2 - 16, 40);
    q.lineStyle(8, 0xa5e0d6, 1).strokeRoundedRect(X0 - m + 24, Y0 - m + 24, w + m * 2 - 48, h + m * 2 - 48, 28);
    this.pet = this.add.image(W / 2, Y0 + h + 22, `mg-paciente-${this.quem}`).setOrigin(0.5, 1).setDepth(3).setAlpha(0.42);
    this.pet.setScale(Math.min((h + 30) / this.pet.height, (w + 40) / this.pet.width));
    this.fios = this.add.graphics().setDepth(6);
    this.n.pontos.forEach((p, i) => this.pontos.push(this.add.container(X0 + p.x, Y0 + p.y, [this.bolinha(p.preso)]).setDepth(8 + i * 0.01)));

    button(this, W / 2, 1172, 280, 78, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    this.desenhar();
    this.aoArrastar((p, q2) => this.arrastar(p, q2));
  }

  private bolinha(preso: boolean) {
    const g = this.add.graphics();
    g.fillStyle(0x1b1038, 0.25).fillEllipse(0, 12, RAIO * 2 + 8, RAIO * 1.8);
    g.fillStyle(0x4a2a6a, 1).fillCircle(0, 0, RAIO + 5).fillStyle(preso ? 0xb9a8cf : 0xff8fb3, 1).fillCircle(0, 0, RAIO).fillStyle(0xffffff, 0.4).fillEllipse(0, -RAIO * 0.52, RAIO * 1.2, RAIO * 0.55);
    if (preso) {
      // parafuso: este não anda
      g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-15, -4, 30, 8, 4).fillRoundedRect(-4, -15, 8, 30, 4);
      return g;
    }
    g.fillStyle(0xffffff, 1).fillEllipse(0, 7, 27, 21);
    for (const [x, y] of [[-15, -5], [-5.5, -13], [6, -13], [15, -5]]) g.fillCircle(x, y, 5.4);
    return g;
  }

  protected comecar() {
    this.anuncio('Desembarace os fios!', 262, '#ffffff', 1200);
  }

  protected passo(s: number) {
    this.tempo += s;
    if (!this.fim) this.desenhar();
  }

  /** Fio cruzado treme em vermelho, esticado demais fica fino e laranja, e solto fica liso e verde. */
  private desenhar() {
    const g = this.fios.clear();
    const { pontos, fios } = this.n;
    const longos = this.n.esticados();
    fios.forEach(([a, b], i) => {
      const [p, q] = [pontos[a], pontos[b]];
      const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const [nx, ny] = [-(q.y - p.y) / d, (q.x - p.x) / d];
      const k = Math.max(2, Math.round(d / 13));
      const linha = Array.from({ length: k + 1 }, (_, j) => {
        const t = j / k;
        const o = this.tensos[i] && !longos[i] ? Math.sin(t * d * 0.16 + this.tempo * 9 + i) * 5 * Math.sin(Math.PI * t) : 0;
        return new Phaser.Math.Vector2(X0 + p.x + (q.x - p.x) * t + nx * o, Y0 + p.y + (q.y - p.y) * t + ny * o);
      });
      g.lineStyle(longos[i] ? 14 : 20, 0x4a2a6a, 1).strokePoints(linha, false);
      g.lineStyle(longos[i] ? 7 : 12, longos[i] ? 0xff9a3c : this.tensos[i] ? 0xff4d5e : 0x35c95c, 1).strokePoints(linha, false);
      g.lineStyle(3, 0xffffff, 0.6).strokePoints(linha, false);
    });
    const presos = this.tensos.filter(Boolean).length;
    const so = longos.filter(Boolean).length;
    this.recado.setText(presos && so === presos ? 'Fio laranja: esticado demais!' : presos ? `Fios tensos: ${presos} de ${fios.length}` : 'Músculo soltinho!');
    this.contarLimite(this.conta, this.n.limite, this.n.movimentos);
  }

  private arrastar(p: { x: number; y: number }, m: 'desce' | 'move' | 'sobe') {
    if (this.fim) return;
    const [x, y] = [p.x - X0, p.y - Y0];
    if (m === 'desce') {
      let perto = 74;
      this.mao = -1;
      this.n.pontos.forEach((q, i) => {
        const d = Math.hypot(q.x - x, q.y - y);
        if (d < perto) [perto, this.mao] = [d, i];
      });
      if (this.mao < 0) return;
      const c = this.pontos[this.mao];
      if (this.n.pontos[this.mao].preso) {
        som('erro');
        this.tweens.add({ targets: c, angle: { from: -12, to: 12 }, duration: 60, yoyo: true, repeat: 1, onComplete: () => c.setAngle(0) });
        this.mao = -1;
        return;
      }
      this.de = { x: this.n.pontos[this.mao].x, y: this.n.pontos[this.mao].y };
      som('toque');
      c.setDepth(9);
      this.tweens.add({ targets: c, scale: 1.22, duration: 100 });
      return;
    }
    if (this.mao < 0) return;
    const c = this.pontos[this.mao];
    const q = this.n.pontos[this.mao];
    if (m === 'move') {
      this.n.levar(this.mao, x, y);
      c.setPosition(X0 + q.x, Y0 + q.y);
      this.conferir();
      return;
    }
    if (Math.hypot(q.x - this.de.x, q.y - this.de.y) > 12) this.n.movimentos++;
    this.tweens.add({ targets: c, scale: 1, duration: 140, ease: 'Back.Out' });
    c.setDepth(8 + this.mao * 0.01);
    this.mao = -1;
    this.conferir();
    if (this.n.desfeito) this.vencer();
    else this.acabou();
  }

  private conferir() {
    const antes = this.tensos.filter(Boolean).length;
    this.tensos = this.n.tensos();
    const agora = this.tensos.filter(Boolean).length;
    if (agora < antes) {
      som('juntar', Math.min(9, Math.round((1 - agora / this.tensos.length) * 9)));
      vibrar(8);
    }
  }

  private dica() {
    if (!this.jogando || this.fim || this.mao >= 0) return;
    const i = this.n.dica();
    if (i < 0) return;
    som('premio');
    const c = this.pontos[i];
    const p = this.n.pontos[i];
    c.removeAll(true).add(this.bolinha(true));
    this.tweens.add({ targets: c, x: X0 + p.x, y: Y0 + p.y, duration: 260, ease: 'Quad.Out' });
    floatText(this, X0 + p.x, Y0 + p.y - 50, 'Aqui!', '#ffffff', 38);
    this.conferir();
    if (this.n.desfeito) this.vencer();
    else this.acabou();
  }

  private acabou() {
    if (!this.n.perdeu) return;
    const n = this.tensos.filter(Boolean).length;
    this.desenhar();
    this.semMovimentos(this.n.limite, this.n.movimentos, `Acabaram os movimentos com ${n} ${n === 1 ? 'fio tenso' : 'fios tensos'}. Leve primeiro para a borda os pontos com menos fios!`, () => this.desenhar());
  }

  private vencer() {
    this.fim = true;
    this.desenhar();
    som('entregar');
    vibrar(30);
    this.tweens.add({ targets: this.pet, alpha: 1, duration: 400, delay: 500 });
    this.tweens.add({ targets: [this.fios, ...this.pontos], alpha: 0, duration: 400, delay: 650 });
    this.time.delayedCall(850, () => {
      heartsFx(this, W / 2, Y0 + 220, 12);
      confettiFx(this, W / 2, 420, 28, 60);
      this.tweens.add({ targets: this.pet, y: this.pet.y - 26, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.Out' });
    });
    this.time.delayedCall(1800, () => {
      const e = this.n.estrelas();
      this.terminar({ estrelas: e, texto: `Nó desfeito em ${this.n.movimentos} ${this.n.movimentos === 1 ? 'movimento' : 'movimentos'}.${e < 3 ? ` Com até ${this.n.limite.ate(e === 2 ? 3 : 2)}, vem mais uma estrela.` : ' Que mãos de massagista!'}` });
    });
  }
}
