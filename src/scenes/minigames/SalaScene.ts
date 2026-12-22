// Sala de espera: arrastar os pacientes para as poltronas atendendo a todos os pedidos. Regras em src/core/sala.ts.
import * as Phaser from 'phaser';
import { Sala, type Pedido } from '../../core/sala';
import { faseDaSala } from '../../data/sala';
import { heartsFx } from '../../ui/fx';
import { outlinedText, panel, plainText } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { caixa, visto } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const FILA_Y = 1168;

export class SalaScene extends CenaMinigame {
  private s!: Sala;
  private pets: Phaser.GameObjects.Container[] = [];
  private cartoes: Phaser.GameObjects.Container[] = [];
  private estados: string[] = [];
  private pega = -1;
  private marca!: Phaser.GameObjects.Graphics;
  private cel = { w: 0, h: 0, y: 0 };
  private fim = false;
  private conta!: Phaser.GameObjects.Text;

  constructor() {
    super('sala');
  }

  protected pecas() {
    return ['poltrona', 'vaso-alto'];
  }

  protected montar() {
    Object.assign(this, { pets: [], cartoes: [], estados: [], pega: -1, fim: false });
    this.s = new Sala(faseDaSala(this.grau), this.fase);
    const { linhas, colunas } = this.s.cfg;
    const filas = Math.ceil(this.s.pedidos.length / 3);
    panel(this, 24, 96, W - 48, 48 + filas * 98, COR.fundo, COR.lavandaBorda, 28).setDepth(5);
    plainText(this, 150, 120, 'Pedidos da sala', 24, TXT.roxoEscuro).setDepth(6);
    this.conta = outlinedText(this, 510, 120, '', 24, '#ffffff', TXT.roxoEscuro).setDepth(6);
    this.contarLimite(this.conta, this.s.limite, 0);
    const topo = 96 + 48 + filas * 98 + 26;
    const h = Math.min(250, (1050 - topo) / linhas);
    this.cel = { w: colunas === 2 ? 250 : 216, h, y: topo + ((1050 - topo) - h * linhas) / 2 };
    this.sol();
    for (let p = 0; p < linhas * colunas; p++) {
      const { x, y } = this.lugar(p);
      const planta = this.s.vasos.includes(p);
      this.add.ellipse(x, y + h * 0.36, 170, 34, 0x3a2560, 0.25).setDepth(8);
      encaixada(this, x, y, planta ? 'mg-vaso-alto' : 'mg-poltrona', h * 0.86).setDepth(9 + p / 100);
    }
    this.marca = this.add.graphics().setDepth(9.5);
    panel(this, 24, FILA_Y - 82, W - 48, 164, COR.fundo, COR.lavandaBorda, 32).setDepth(5);
    this.s.pacientes.forEach((n, i) => {
      const c = this.add.container(0, 0, [this.add.ellipse(0, 2, 84, 16, 0x3a2560, 0.22), this.add.image(0, 6, `pet-${n}`).setOrigin(0.5, 1).setDisplaySize(132, 132)]);
      this.pets.push(c);
      const v = this.vaga(i);
      c.setPosition(v.x, v.y).setScale(v.e).setDepth(20);
      this.tweens.add({ targets: c.list[1], scaleY: (c.list[1] as Phaser.GameObjects.Image).scaleY * 1.03, duration: 700 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    this.s.pedidos.forEach((p, k) => this.cartoes.push(this.cartao(p, k)));
    this.conferir(true);
    this.aoArrastar((p, momento) => this.arrastar(p, momento));
  }

  /** Luz da janela caindo na primeira fileira. */
  private sol() {
    const g = this.add.graphics().setDepth(7);
    const { y, h } = this.cel;
    g.fillStyle(0xffe680, 0.42).fillRoundedRect(20, y + 4, W - 40, h - 8, 36);
    g.lineStyle(5, 0xfff6c8, 0.9).strokeRoundedRect(20, y + 4, W - 40, h - 8, 36);
    this.desenharSol(this.add.graphics().setDepth(12), W / 2, y + 2, 17);
  }

  private desenharSol(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number) {
    g.fillStyle(0xffb020, 1);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const q = (d: number, l: number) => [x + Math.cos(a) * d - Math.sin(a) * l, y + Math.sin(a) * d + Math.cos(a) * l] as const;
      g.fillTriangle(...q(r * 1.75, 0), ...q(r * 1.12, r * 0.32), ...q(r * 1.12, -r * 0.32));
    }
    g.fillStyle(0xffd23f, 1).fillCircle(x, y, r);
  }

  private lugar(p: number) {
    const { colunas } = this.s.cfg;
    return { x: W / 2 + ((p % colunas) - (colunas - 1) / 2) * this.cel.w, y: this.cel.y + (Math.floor(p / colunas) + 0.5) * this.cel.h };
  }

  /** Onde o paciente fica: na poltrona dele ou na fila de baixo. */
  private vaga(i: number) {
    const p = this.s.lugar[i];
    if (p >= 0) {
      const l = this.lugar(p);
      return { x: l.x, y: l.y + this.cel.h * 0.24, e: this.cel.h / 190, d: 10 + p / 100 };
    }
    const n = this.s.pacientes.length;
    return { x: W / 2 + (i - (n - 1) / 2) * Math.min(150, 640 / n), y: FILA_Y + 62, e: 0.94, d: 20 };
  }

  private cartao(p: Pedido, k: number) {
    const n = this.s.pedidos.length;
    const fila = Math.floor(k / 3);
    const naFila = Math.min(3, n - fila * 3);
    return this.add.container(W / 2 + ((k % 3) - (naFila - 1) / 2) * 214, 186 + fila * 98).setDepth(6).setData('p', p);
  }

  private pintarCartao(c: Phaser.GameObjects.Container, estado: string) {
    const p = c.getData('p') as Pedido;
    c.removeAll(true);
    const [fundo, borda] = estado === 'certo' ? [0xd9f7e0, COR.verde] : estado === 'errado' ? [0xffdfe4, 0xff5a6e] : [0xffffff, COR.lavandaBorda];
    c.add(caixa(this, 0, 0, 202, 86, fundo, borda, 24));
    const pet = (i: number, x: number) => this.add.image(x, 0, `pet-${this.s.pacientes[i]}`).setDisplaySize(72, 72);
    const g = this.add.graphics();
    if (p.tipo === 'sol') {
      this.desenharSol(g, 48, 0, 17);
      c.add([pet(p.a, -48), g]);
    } else if (p.tipo === 'canto') {
      // sala vista de cima, com as quatro pontas marcadas
      g.lineStyle(4, COR.roxo, 1).strokeRoundedRect(18, -27, 64, 54, 8).fillStyle(0xffb020, 1);
      for (const [x, y] of [[28, -17], [72, -17], [28, 17], [72, 17]]) g.fillCircle(x, y, 8);
      c.add([pet(p.a, -48), g]);
    } else {
      c.add([pet(p.a, -60), pet(p.b, 60)]);
      if (p.tipo === 'fileira') {
        g.fillStyle(COR.ciano, 1).fillRoundedRect(-20, -4, 40, 8, 4).fillTriangle(-28, 0, -14, -12, -14, 12).fillTriangle(28, 0, 14, -12, 14, 12);
        c.add(g);
      } else if (p.tipo === 'perto') c.add(encaixada(this, 0, 0, 'combina-coracao', 38));
      else {
        g.fillStyle(0xff5a6e, 1).fillCircle(0, 0, 19).fillStyle(0xffffff, 1).fillRoundedRect(-11, -4, 22, 8, 3);
        c.add(g);
      }
    }
    if (estado === 'certo') c.add(visto(this, 92, -34, 12));
  }

  private conferir(primeira = false) {
    this.s.pedidos.forEach((p, k) => {
      const e = this.s.estado(p);
      if (this.estados[k] === e) return;
      this.estados[k] = e;
      this.pintarCartao(this.cartoes[k], e);
      if (!primeira && e !== 'espera') this.tweens.add({ targets: this.cartoes[k], scale: 1.1, duration: 110, yoyo: true });
      if (e === 'errado') {
        som('erro');
        for (const i of 'b' in p ? [p.a, p.b] : [p.a]) this.tweens.add({ targets: this.pets[i], angle: 7, duration: 60, yoyo: true, repeat: 3, onComplete: () => this.pets[i].setAngle(0) });
      } else if (e === 'certo') som('moeda');
    });
  }

  protected comecar() {
    this.anuncio('Arraste cada um!', this.cel.y + this.cel.h * this.s.cfg.linhas / 2, '#ffffff', 1200);
  }

  private poltronaEm(x: number, y: number) {
    const { linhas, colunas } = this.s.cfg;
    const c = Math.floor((x - W / 2) / this.cel.w + colunas / 2);
    const l = Math.floor((y - this.cel.y) / this.cel.h);
    return c < 0 || l < 0 || c >= colunas || l >= linhas || this.s.vasos.includes(l * colunas + c) ? -1 : l * colunas + c;
  }

  private arrastar(p: { x: number; y: number }, momento: 'desce' | 'move' | 'sobe') {
    if (this.fim || !this.jogando) return;
    if (momento === 'desce') {
      let perto = 85;
      this.pega = -1;
      this.pets.forEach((c, i) => {
        const d = Phaser.Math.Distance.Between(p.x, p.y, c.x, c.y - 60);
        if (d < perto) [perto, this.pega] = [d, i];
      });
      if (this.pega < 0) return;
      this.tweens.killTweensOf(this.pets[this.pega]);
      this.pets[this.pega].setDepth(50).setAngle(0);
      som('toque');
    }
    if (this.pega < 0) return;
    const c = this.pets[this.pega];
    const alvo = this.poltronaEm(p.x, p.y);
    this.marca.clear();
    if (momento !== 'sobe') {
      c.setPosition(p.x, p.y + 60).setScale(1.12);
      if (alvo >= 0) {
        const l = this.lugar(alvo);
        this.marca.lineStyle(8, 0xffe14d, 1).strokeRoundedRect(l.x - this.cel.w / 2 + 6, l.y - this.cel.h / 2 + 4, this.cel.w - 12, this.cel.h - 8, 30);
      }
      return;
    }
    const i = this.pega;
    this.pega = -1;
    const mudou = this.s.sentar(i, alvo);
    this.pets.forEach((q, k) => {
      const v = this.vaga(k);
      this.tweens.add({ targets: q, x: v.x, y: v.y, scale: v.e, duration: k === i ? 130 : 220, ease: 'Quad.Out' });
      q.setDepth(v.d);
    });
    if (!mudou) return;
    if (alvo >= 0) som('juntar', 1);
    this.conferir();
    this.contarLimite(this.conta, this.s.limite, this.s.movimentos);
    if (this.s.pronta) this.acabar();
    else if (this.s.perdeu) {
      const n = this.s.pedidos.filter((q) => this.s.estado(q) !== 'certo').length;
      this.semMovimentos(this.s.limite, this.s.movimentos, `${n > 1 ? `Faltaram ${n} pedidos` : 'Faltou 1 pedido'}. Leia todos antes de sentar o primeiro!`, () => this.contarLimite(this.conta, this.s.limite, this.s.movimentos));
    }
  }

  private acabar() {
    this.fim = true;
    vibrar(20);
    this.time.delayedCall(250, () => {
      som('entregar');
      this.pets.forEach((c, k) => {
        this.tweens.add({ targets: c, y: c.y - 26, duration: 160, delay: k * 70, yoyo: true, repeat: 1, ease: 'Quad.Out' });
        heartsFx(this, c.x, c.y - 90, 3);
      });
    });
    const m = this.s.movimentos;
    this.time.delayedCall(1300, () => this.terminar({ estrelas: this.s.estrelas(), texto: `Todo mundo em paz na sala, com ${m} mudanças de lugar!` }));
  }
}
