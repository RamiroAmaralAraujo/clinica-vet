// Pontos de acupuntura: ligar todos os pontos num traço só, sem repetir caminho. Regras em src/core/acupuntura.ts.
import * as Phaser from 'phaser';
import { Acupuntura } from '../../core/acupuntura';
import { faseDaAcupuntura, MALHA } from '../../data/acupuntura';
import { PATIENTS } from '../../data/patients';
import { confettiFx, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const PASSO = { x: 122, y: 158 };
const TOPO = 318;
const PE = 1076; // pés do paciente
const DEDO = 58; // até onde o dedo alcança um ponto

export class AcupunturaScene extends CenaMinigame {
  private a!: Acupuntura;
  private linhas!: Phaser.GameObjects.Graphics;
  private elastico!: Phaser.GameObjects.Graphics;
  private pontos: { c: Phaser.GameObjects.Container; agulha: Phaser.GameObjects.Graphics; g: Phaser.GameObjects.Graphics }[] = [];
  private pet!: Phaser.GameObjects.Image;
  private recado!: Phaser.GameObjects.Text;
  private conta!: Phaser.GameObjects.Text;
  private fim = false;
  private nota = 0;

  constructor() {
    super('acupuntura');
  }

  private get quem() {
    return PATIENTS[(this.fase * 7) % PATIENTS.length].sprite.slice(4);
  }

  protected pecas() {
    return [`paciente-${this.quem}`];
  }

  protected montar() {
    Object.assign(this, { pontos: [], fim: false, nota: 0 });
    this.a = new Acupuntura(faseDaAcupuntura(this.grau), this.fase);
    this.veu(0x2a1650, 0.32);
    panel(this, 60, 96, W - 120, 96, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.recado = outlinedText(this, W / 2, 126, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, W / 2, 165, '', 24, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.add.ellipse(W / 2, PE - 6, 520, 80, 0x1b1038, 0.3).setDepth(3);
    this.pet = this.add.image(W / 2, PE, `mg-paciente-${this.quem}`).setOrigin(0.5, 1).setDepth(4);
    this.pet.setScale(Math.min(800 / this.pet.height, 690 / this.pet.width));
    this.linhas = this.add.graphics().setDepth(10);
    this.elastico = this.add.graphics().setDepth(11);
    this.a.pontos.forEach((_, i) => {
      const { x, y } = this.lugar(i);
      const g = this.add.graphics();
      const agulha = this.add.graphics().setVisible(false);
      agulha.lineStyle(9, 0x4a2a6a, 1).lineBetween(2, -4, 26, -66).lineStyle(4, 0xe8eef6, 1).lineBetween(2, -4, 26, -66);
      agulha.lineStyle(15, 0x4a2a6a, 1).lineBetween(17, -44, 27, -70).lineStyle(9, 0xffc42e, 1).lineBetween(18, -46, 26, -67);
      this.pontos.push({ c: this.add.container(x, y, [g, agulha]).setDepth(12 + y / 1000), g, agulha });
    });
    const y = 1172;
    button(this, 140, y, 200, 78, 'Voltar', COR.roxo, COR.roxoBorda, () => this.voltar(), 28).setDepth(30);
    button(this, W / 2, y, 200, 78, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    button(this, W - 140, y, 200, 78, 'Limpar', COR.roxo, COR.roxoBorda, () => this.limpar(), 28).setDepth(30);
    this.desenhar();
    this.aoArrastar((p, m) => this.arrastar(p, m));
  }

  private lugar(i: number) {
    const p = this.a.pontos[i];
    return { x: W / 2 + (p.x - (MALHA.colunas - 1) / 2) * PASSO.x, y: TOPO + p.y * PASSO.y };
  }

  protected comecar() {
    this.anuncio('Num traço só!', 640, '#ffffff', 1100);
  }

  // ------------------------------------------------------------- desenho

  private desenhar() {
    const a = this.a;
    const g = this.linhas.clear();
    const aqui = a.traco[a.traco.length - 1];
    a.caminhos.forEach((c, i) => {
      const [p, q] = [this.lugar(c.a), this.lugar(c.b)];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      const [nx, ny] = [-(q.y - p.y) / d, (q.x - p.x) / d];
      const feitas = c.vezes - a.faltam(i);
      for (let v = 0; v < c.vezes; v++) {
        const s = c.vezes === 2 ? (v ? 15 : -15) : 0;
        const [x1, y1, x2, y2] = [p.x + nx * s, p.y + ny * s, q.x + nx * s, q.y + ny * s];
        const feita = v < feitas;
        g.lineStyle(c.vezes === 2 ? 20 : 26, 0x4a2a6a, 1).lineBetween(x1, y1, x2, y2);
        g.lineStyle(c.vezes === 2 ? 12 : 17, feita ? 0xffd23f : 0xf3e7fe, 1).lineBetween(x1, y1, x2, y2);
        if (feita) g.lineStyle(5, 0xffffff, 0.8).lineBetween(x1, y1, x2, y2);
      }
      if (c.seta) {
        // três setinhas no meio do caminho
        const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
        for (const k of d < 150 ? [0] : [-34, 0, 34]) {
          const [mx, my] = [(p.x + q.x) / 2 + ux * k, (p.y + q.y) / 2 + uy * k];
          g.fillStyle(0x4a2a6a, 1).fillTriangle(mx + ux * 21, my + uy * 21, mx - ux * 13 + nx * 22, my - uy * 13 + ny * 22, mx - ux * 13 - nx * 22, my - uy * 13 - ny * 22);
          g.fillStyle(feitas ? 0xffd23f : 0xff7aa8, 1).fillTriangle(mx + ux * 13, my + uy * 13, mx - ux * 8 + nx * 13, my - uy * 8 + ny * 13, mx - ux * 8 - nx * 13, my - uy * 8 - ny * 13);
        }
      }
    });
    this.pontos.forEach(({ g: b, agulha }, i) => {
      const visto = a.traco.includes(i);
      b.clear();
      if (i === a.final) {
        // aqui o traço tem de terminar
        b.lineStyle(9, 0x4a2a6a, 1).strokeCircle(0, 0, 45).lineStyle(5, 0xff5a8a, 1).strokeCircle(0, 0, 45);
        b.fillStyle(0x4a2a6a, 1).fillRoundedRect(28, -92, 8, 62, 4).fillTriangle(32, -96, 32, -56, 78, -76).fillStyle(0xff5a8a, 1).fillTriangle(37, -88, 37, -64, 66, -76);
      }
      if (i === aqui) b.fillStyle(0xfff27a, 0.55).fillCircle(0, 0, 50);
      b.fillStyle(0x4a2a6a, 1).fillCircle(0, 0, 33).fillStyle(visto ? 0xffd23f : 0xffffff, 1).fillCircle(0, 0, 26).fillStyle(visto ? 0xff9a3c : 0xb98be6, 1).fillCircle(0, 0, 12);
      if (visto !== agulha.visible) {
        agulha.setVisible(visto);
        if (visto) this.tweens.add({ targets: agulha, y: { from: -46, to: 0 }, alpha: { from: 0, to: 1 }, duration: 160, ease: 'Quad.In' });
      }
    });
    const errou = a.completo && !a.pronto;
    const falta = a.caminhos.reduce((n, _, i) => n + a.faltam(i), 0);
    this.recado.setText(!a.traco.length ? (a.final >= 0 ? 'Termine no ponto da bandeira' : 'Escolha onde começar') : errou ? 'Era para terminar na bandeira!' : a.pronto ? 'Que alívio!' : a.preso ? 'Sem saída: volte um passo' : 'Continue sem repetir caminho');
    this.conta.setText(`Agulhas: ${a.restam}   ${falta ? (falta === 1 ? 'falta 1 caminho' : `faltam ${falta} caminhos`) : 'tudo ligado'}`).setColor(a.restam <= 3 ? '#ffb3bf' : '#ffffff');
    this.aperto(a.restam / a.cfg.agulhas);
  }

  // ------------------------------------------------------------- jogo

  private arrastar(p: { x: number; y: number }, m: 'desce' | 'move' | 'sobe') {
    this.elastico.clear();
    if (this.fim || p.y > 1120 || p.y < 210) return;
    const i = this.a.pontos.findIndex((_, k) => {
      const q = this.lugar(k);
      return Math.hypot(q.x - p.x, q.y - p.y) < DEDO;
    });
    if (i >= 0 && m !== 'sobe' && this.a.tocar(i)) {
      som('juntar', Math.min(9, this.nota++));
      vibrar(10);
      this.tweens.add({ targets: this.pontos[i].c, scale: { from: 1.35, to: 1 }, duration: 200, ease: 'Back.Out' });
      this.desenhar();
      if (this.a.pronto) return this.vencer();
      if (this.semAgulhas()) return;
      if (this.a.preso || this.a.completo) {
        som('erro');
        this.tweens.add({ targets: this.recado, scale: { from: 1.2, to: 1 }, duration: 240 });
      }
    }
    const aqui = this.a.traco[this.a.traco.length - 1];
    if (m === 'sobe' || aqui === undefined || this.a.preso) return;
    const q = this.lugar(aqui);
    this.elastico.lineStyle(12, 0xffd23f, 0.75).lineBetween(q.x, q.y, p.x, p.y).fillStyle(0xffd23f, 0.9).fillCircle(p.x, p.y, 13);
  }

  /** Sem agulhas para voltar e sem saída por aqui. */
  private semAgulhas(): boolean {
    if (!this.a.perdeu) return false;
    const n = this.a.caminhos.reduce((s, _, i) => s + this.a.faltam(i), 0);
    this.terminar({ estrelas: 0, texto: `As agulhas acabaram${n ? ` com ${n} ${n === 1 ? 'caminho' : 'caminhos'} por fazer` : ' e o traço terminou no ponto errado'}. Ponto com número ímpar de linhas é sempre o começo ou o fim!`, socorro: { da: '+5 agulhas', usar: () => {
      this.a.agulhas = Math.max(this.a.agulhas, this.a.gastos) + 5;
      this.desenhar();
    } } });
    return true;
  }

  private voltar() {
    if (!this.jogando || this.fim || !this.a.traco.length || !this.a.restam) return;
    this.a.voltarUm();
    this.nota = Math.max(0, this.nota - 1);
    som('desfazer');
    this.desenhar();
    this.semAgulhas();
  }

  private limpar() {
    if (!this.jogando || this.fim || !this.a.traco.length || !this.a.restam) return;
    this.a.recomecar();
    this.nota = 0;
    som('desfazer');
    this.desenhar();
    this.semAgulhas();
  }

  private dica() {
    if (!this.jogando || this.fim) return;
    const i = this.a.dica();
    this.desenhar();
    if (this.semAgulhas()) return;
    if (i < 0) {
      som('erro');
      this.anuncio('Daqui não fecha: volte!', 640, TXT.dourado, 900);
      return;
    }
    som('premio');
    const { x, y } = this.lugar(i);
    const luz = this.add.image(x, y, 'brilho').setDisplaySize(260, 260).setTint(0x7dffb0).setDepth(11);
    this.tweens.add({ targets: luz, alpha: 0.15, duration: 330, yoyo: true, repeat: 3, onComplete: () => luz.destroy() });
  }

  private vencer() {
    this.fim = true;
    som('entregar');
    vibrar(30);
    // o traço acende ponto a ponto e as agulhas saem
    this.pontos.forEach(({ c, agulha }, i) => this.tweens.add({ targets: c, scale: 1.25, duration: 130, yoyo: true, delay: i * 60 }).on('complete', () => this.tweens.add({ targets: agulha, y: -70, alpha: 0, duration: 220 })));
    this.tweens.add({ targets: [this.linhas, ...this.pontos.map((p) => p.c)], alpha: 0, duration: 400, delay: 900 });
    this.time.delayedCall(950, () => {
      heartsFx(this, W / 2, 520, 12);
      confettiFx(this, W / 2, 420, 28, 60);
      this.tweens.add({ targets: this.pet, y: PE - 40, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.Out' });
    });
    this.time.delayedCall(1800, () => {
      const e = this.a.estrelas();
      const n = this.a.pontos.length;
      this.terminar({ estrelas: e, texto: e === 3 ? `Os ${n} pontos ligados num traço só. O paciente até cochilou!` : `Os ${n} pontos estão ligados. Gastando até ${this.a.ate(e === 2 ? 3 : 2)} agulhas, vem mais uma estrela.` });
    });
  }
}
