// Quente e frio: virar gel de um pote no outro até separar as cores. Regras em src/core/gel.ts.
import * as Phaser from 'phaser';
import { QuenteFrio } from '../../core/gel';
import { faseDoGel, GEIS, GEL } from '../../data/gel';
import { PATIENTS } from '../../data/patients';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const POTE = { w: 104, camada: 60, fundo: 14 };
const ALTO = POTE.camada * GEL.cabe + POTE.fundo + 26;

interface Pote {
  c: Phaser.GameObjects.Container;
  gel: Phaser.GameObjects.Graphics;
  tampa: Phaser.GameObjects.Container | null;
  x: number;
  y: number;
}

export class QuenteFrioScene extends CenaMinigame {
  private q!: QuenteFrio;
  private potes: Pote[] = [];
  private jato!: Phaser.GameObjects.Graphics;
  private pet!: Phaser.GameObjects.Image;
  private recado!: Phaser.GameObjects.Text;
  private conta!: Phaser.GameObjects.Text;
  private escolhido = -1;
  private virando = false;
  private fim = false;

  constructor() {
    super('gel');
  }

  protected pecas() {
    return [];
  }

  protected montar() {
    Object.assign(this, { potes: [], escolhido: -1, virando: false, fim: false });
    this.q = new QuenteFrio(faseDoGel(this.grau), this.fase);
    panel(this, 60, 96, W - 120, 96, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.recado = outlinedText(this, W / 2, 126, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, W / 2, 165, '', 23, '#ffffff', TXT.roxoEscuro).setDepth(41);

    // duas prateleiras e o paciente esperando a bolsa
    const n = this.q.potes.length;
    const cima = Math.ceil(n / 2);
    const g = this.add.graphics().setDepth(2);
    for (const y of [676, 1040]) {
      g.fillStyle(0x1b1038, 0.3).fillRoundedRect(24, y + 8, W - 48, 34, 14);
      g.fillStyle(0x4a2a6a, 1).fillRoundedRect(24, y, W - 48, 34, 14).fillStyle(0xc98a5a, 1).fillRoundedRect(30, y + 6, W - 60, 22, 9).fillStyle(0xffffff, 0.25).fillRoundedRect(40, y + 9, W - 80, 6, 3);
    }
    this.pet = this.add.image(W / 2, 400, PATIENTS[(this.fase * 17 + 3) % PATIENTS.length].sprite).setOrigin(0.5, 1).setDisplaySize(172, 172).setDepth(1);
    this.jato = this.add.graphics().setDepth(21);
    for (let i = 0; i < n; i++) {
      const emCima = i < cima;
      const [k, total] = emCima ? [i, cima] : [i - cima, n - cima];
      const passo = Math.min(150, 640 / total);
      this.potes.push(this.pote(i, W / 2 + (k - (total - 1) / 2) * passo, emCima ? 676 : 1040));
    }
    const y = 1172;
    button(this, 140, y, 200, 78, 'Voltar', COR.roxo, COR.roxoBorda, () => this.voltar(), 28).setDepth(30);
    button(this, W / 2, y, 200, 78, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    button(this, W - 140, y, 200, 78, 'Do início', COR.roxo, COR.roxoBorda, () => this.doInicio(), 28).setDepth(30);
    this.atualizar();
  }

  /** Pote de vidro; o ponto de apoio é o fundo. */
  private pote(i: number, x: number, y: number): Pote {
    const w = POTE.w;
    const vidro = this.add.graphics();
    vidro.fillStyle(0x4a2a6a, 1).fillRoundedRect(-w / 2 - 6, -ALTO, w + 12, ALTO, { tl: 14, tr: 14, bl: 34, br: 34 });
    vidro.fillStyle(0xeaf6ff, 1).fillRoundedRect(-w / 2, -ALTO + 6, w, ALTO - 12, { tl: 9, tr: 9, bl: 28, br: 28 });
    const gel = this.add.graphics();
    const brilho = this.add.graphics();
    brilho.fillStyle(0xffffff, 0.45).fillRoundedRect(-w / 2 + 10, -ALTO + 30, 13, ALTO - 74, 7);
    brilho.fillStyle(0x4a2a6a, 1).fillRoundedRect(-w / 2 - 14, -ALTO - 10, w + 28, 26, 12).fillStyle(0xffffff, 1).fillRoundedRect(-w / 2 - 8, -ALTO - 4, w + 16, 14, 7);
    const c = this.add.container(x, y, [vidro, gel, brilho]).setDepth(10);
    c.setSize(w + 26, ALTO + 40).setInteractive(new Phaser.Geom.Rectangle(0, -ALTO / 2, w + 26, ALTO + 40), Phaser.Geom.Rectangle.Contains);
    c.on('pointerdown', () => this.tocar(i));
    return { c, gel, tampa: null, x, y };
  }

  private pintar(i: number, camadas = this.q.potes[i]) {
    const g = this.potes[i].gel.clear();
    const { w, camada, fundo } = POTE;
    const escondidas = this.q.ocultas[i];
    camadas.forEach((cor, k) => {
      const y = -fundo - camada * (k + 1) + 4;
      const oculta = k < escondidas;
      const d = GEIS[cor];
      const cantos = { tl: 0, tr: 0, bl: k ? 0 : 24, br: k ? 0 : 24 };
      g.fillStyle(oculta ? 0x8e7ca3 : d.cor, 1).fillRoundedRect(-w / 2 + 5, y, w - 10, camada + (k ? 1 : 3), cantos);
      if (oculta) return this.interrogacao(g, y + camada / 2);
      // bolhinhas e um sinal de quente ou frio, para não depender só da cor
      g.fillStyle(d.clara, 0.9).fillCircle(-28, y + 18, 5).fillCircle(31, y + 42, 6).fillCircle(26, y + 14, 3.5);
      this.sinal(g, cor, 0, y + camada / 2, 15);
    });
    const n = camadas.length;
    if (n) {
      const cor = camadas[n - 1];
      const y = -fundo - camada * n + 4;
      g.fillStyle(GEIS[cor].clara, 1).fillEllipse(0, y + 2, w - 10, 15);
    }
  }

  private interrogacao(g: Phaser.GameObjects.Graphics, y: number) {
    g.lineStyle(7, 0xffffff, 0.95).beginPath().arc(0, y - 8, 10, Math.PI, Math.PI * 2.45).strokePath().lineBetween(1, y + 1, 1, y + 7);
    g.fillStyle(0xffffff, 0.95).fillCircle(1, y + 17, 4.5);
  }

  /** Cada gel tem o seu desenho. */
  private sinal(g: Phaser.GameObjects.Graphics, cor: number, x: number, y: number, r: number) {
    const v = (a: number, d: number) => new Phaser.Math.Vector2(x + Math.cos(a) * d, y + Math.sin(a) * d);
    g.fillStyle(0xffffff, 0.92);
    if (cor === 0) g.fillCircle(x, y + r * 0.3, r * 0.68).fillTriangle(x - r * 0.62, y + r * 0.1, x + r * 0.62, y + r * 0.1, x + r * 0.1, y - r); // chama
    else if (cor === 1) g.fillEllipse(x - r * 0.4, y, r * 0.8, r * 1.7).fillEllipse(x + r * 0.4, y, r * 0.8, r * 1.7); // folhas
    else if (cor === 2) g.fillPoints(Array.from({ length: 6 }, (_, k) => v((k * Math.PI) / 3, r)), true); // favo
    else if (cor === 3) g.fillPoints([v(-Math.PI / 2, r * 1.05), v(0, r * 0.6), v(Math.PI / 2, r * 1.05), v(Math.PI, r * 0.6)], true);
    else if (cor === 4) g.fillPoints(Array.from({ length: 16 }, (_, k) => v((k * Math.PI) / 8, k % 2 ? r * 0.66 : r * 1.05)), true); // sol
    else if (cor === 5) for (let k = 0; k < 5; k++) g.fillCircle(v(-Math.PI / 2 + (k * Math.PI * 2) / 5, r * 0.62).x, v(-Math.PI / 2 + (k * Math.PI * 2) / 5, r * 0.62).y, r * 0.42); // flor
    else {
      g.lineStyle(5, 0x2f6fa8, 0.9); // floco
      for (let k = 0; k < 3; k++) g.lineBetween(v((k * Math.PI) / 3, r).x, v((k * Math.PI) / 3, r).y, v((k * Math.PI) / 3 + Math.PI, r).x, v((k * Math.PI) / 3 + Math.PI, r).y);
    }
  }

  protected comecar() {
    this.anuncio('Toque num pote e depois no outro!', 262, '#ffffff', 1500).setScale(0.8);
  }

  private atualizar() {
    this.potes.forEach((_, i) => this.pintar(i));
    this.potes.forEach((p, i) => {
      const pronto = this.q.pronto(i);
      if (pronto && !p.tampa) this.tampar(i);
      if (!pronto && p.tampa) {
        p.tampa.destroy();
        p.tampa = null;
      }
    });
    const n = this.q.cfg.geis;
    const feitos = this.q.potes.filter((_, i) => this.q.pronto(i)).length;
    this.recado.setText(feitos === n ? 'Géis prontos!' : this.q.preso ? 'Travou: volte uma virada' : `Potes prontos: ${feitos} de ${n}`);
    this.contarLimite(this.conta, this.q.limite, this.q.viradas);
  }

  private tampar(i: number) {
    const p = this.potes[i];
    const d = GEIS[this.q.potes[i][0]];
    const g = this.add.graphics();
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-POTE.w / 2 - 14, -40, POTE.w + 28, 44, 16).fillStyle(d.cor, 1).fillRoundedRect(-POTE.w / 2 - 7, -33, POTE.w + 14, 30, 11).fillStyle(0xffffff, 0.4).fillRoundedRect(-POTE.w / 2 + 4, -29, POTE.w - 8, 8, 4);
    p.tampa = this.add.container(0, -ALTO - 90, [g]);
    p.c.add(p.tampa);
    this.tweens.add({ targets: p.tampa, y: -ALTO + 14, duration: 260, ease: 'Bounce.Out' });
    if (!this.jogando) return;
    som('moeda');
    vibrar(16);
    floatText(this, p.x, p.y - ALTO - 40, d.quente ? 'Quentinho!' : 'Geladinho!', d.quente ? '#ffb27a' : '#a8e6ff', 34);
    this.tweens.add({ targets: this.pet, y: 378, duration: 150, yoyo: true, ease: 'Quad.Out' });
  }

  private erguer(i: number, sobe: boolean) {
    const p = this.potes[i];
    this.tweens.add({ targets: p.c, y: p.y - (sobe ? 34 : 0), duration: 120, ease: 'Quad.Out' });
  }

  private tocar(i: number) {
    if (!this.jogando || this.virando || this.fim) return;
    if (this.escolhido < 0) {
      if (!this.q.potes[i].length || this.q.pronto(i)) return;
      this.escolhido = i;
      som('toque');
      this.erguer(i, true);
      return;
    }
    const de = this.escolhido;
    this.escolhido = -1;
    if (de === i) {
      som('toque');
      return this.erguer(de, false);
    }
    if (this.q.pode(de, i)) return void this.virar(de, i);
    this.erguer(de, false);
    som('erro');
    const p = this.potes[i];
    this.tweens.add({ targets: p.c, x: { from: p.x - 7, to: p.x + 7 }, duration: 50, yoyo: true, repeat: 1, onComplete: () => p.c.setX(p.x) });
    // tocou em outro pote com gel: já fica com ele na mão
    if (this.q.potes[i].length && !this.q.pronto(i)) {
      this.escolhido = i;
      this.erguer(i, true);
    }
  }

  /** O pote vai até o outro, inclina e o gel escorre. */
  private virar(de: number, para: number) {
    this.virando = true;
    const [a, b] = [this.potes[de], this.potes[para]];
    const antes = [...this.q.potes[de]];
    const havia = this.q.potes[para].length;
    const cor = antes[antes.length - 1];
    const n = this.q.virar(de, para);
    const lado = a.x < b.x || (a.x === b.x && a.x < W / 2) ? 1 : -1;
    a.c.setDepth(20);
    const gira = lado * 74;
    // com o pote inclinado, a boca fica logo acima do outro
    const rad = Phaser.Math.DegToRad(gira);
    const [bx, by] = [b.x - lado * 8, b.y - ALTO - 46];
    const [cx, cy] = [bx - Math.sin(rad) * ALTO, by + Math.cos(rad) * ALTO];
    this.tweens.add({
      targets: a.c, x: cx, y: cy, angle: gira, duration: 230, ease: 'Quad.InOut',
      onComplete: () => {
        som('agua');
        const t = { v: 0 };
        this.tweens.add({
          targets: t, v: 1, duration: 130 + n * 70,
          onUpdate: () => {
            const nivel = b.y - POTE.fundo - POTE.camada * (havia + n * t.v);
            this.jato.clear().fillStyle(GEIS[cor].cor, 1).fillRoundedRect(b.x - 9, by - 4, 18, nivel - by + 8, 9);
            const g = this.potes[para].gel;
            this.pintar(para, this.q.potes[para].slice(0, havia));
            g.fillStyle(GEIS[cor].cor, 1).fillRect(-POTE.w / 2 + 5, nivel - b.y + 4, POTE.w - 10, POTE.camada * n * t.v + 1);
          },
          onComplete: () => {
            this.jato.clear();
            this.pintar(de);
            this.pintar(para);
            this.tweens.add({
              targets: a.c, x: a.x, y: a.y, angle: 0, duration: 210, ease: 'Quad.InOut',
              onComplete: () => {
                a.c.setDepth(10);
                this.virando = false;
                this.atualizar();
                if (this.q.resolvido) this.vencer();
                else if (this.q.perdeu) this.perder();
                else if (this.q.preso) som('erro');
              },
            });
          },
        });
      },
    });
  }

  private soltar() {
    if (this.escolhido >= 0) this.erguer(this.escolhido, false);
    this.escolhido = -1;
  }

  private voltar() {
    if (!this.jogando || this.virando || this.fim) return;
    this.soltar();
    if (!this.q.desfazer()) return;
    som('desfazer');
    this.atualizar();
  }

  private doInicio() {
    if (!this.jogando || this.virando || this.fim) return;
    this.soltar();
    if (!this.q.doInicio()) return;
    som('desfazer');
    this.atualizar();
  }

  private perder() {
    const feitos = this.q.potes.filter((_, i) => this.q.pronto(i)).length;
    this.semMovimentos(this.q.limite, this.q.viradas, `Os géis esquentaram com ${feitos} de ${this.q.cfg.geis} potes prontos. Guarde um pote vazio para as horas de aperto!`, () => this.atualizar());
  }

  private dica() {
    if (!this.jogando || this.virando || this.fim) return;
    this.soltar();
    const d = this.q.dica();
    if (!d) {
      som('erro');
      this.anuncio('Daqui não dá: volte uma virada!', 262, TXT.dourado, 1100).setScale(0.8);
      return;
    }
    som('premio');
    this.virar(...d);
  }

  private vencer() {
    this.fim = true;
    som('entregar');
    vibrar(30);
    confettiFx(this, W / 2, 420, 28, 60);
    heartsFx(this, W / 2, 290, 12);
    this.tweens.add({ targets: this.pet, y: 366, duration: 170, yoyo: true, repeat: 2, ease: 'Quad.Out' });
    this.time.delayedCall(1300, () => {
      const e = this.q.estrelas();
      this.terminar({ estrelas: e, texto: `${this.q.cfg.geis} géis separados em ${this.q.viradas} viradas.${e < 3 ? ` Com até ${this.q.limite.ate(e === 2 ? 3 : 2)}, vem mais uma estrela.` : ' Nenhuma gota fora!'}` });
    });
  }
}
