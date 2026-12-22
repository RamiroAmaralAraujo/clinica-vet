// Cadeirinha sob medida: soltar os parafusos na ordem certa e montar a cadeira de rodas do mascote. Regras em src/core/cadeirinha.ts.
import * as Phaser from 'phaser';
import { Cadeirinha, type Evento } from '../../core/cadeirinha';
import { CADEIRINHA, faseDaCadeirinha } from '../../data/cadeirinha';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { button, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const QUADRO = { w: 306, h: 270 }; // folha mascote-anda
const X0 = (W - CADEIRINHA.area.w) / 2;
const Y0 = 386;
const CAO = { x: 178, y: 326, escala: 0.8 };
const POSTOS = [{ x: 440, y: 150 }, { x: 610, y: 150 }];
const VAGA = (k: number, n: number) => ({ x: 521 + (k - (n - 1) / 2) * (n > 4 ? 63 : 70), y: 272 });
const CORES = [0xff3f5e, 0x2f8bff, 0xffc21f, 0x2fbf5b, 0x9a5cf0, 0xff8420];
const CLARAS = [0xffb3c0, 0xb5d6ff, 0xffe9a3, 0xaeeec0, 0xdac5ff, 0xffcfa3];
const CHAPAS = [0xf7a8c4, 0x9fd8ef, 0xbfe8b4, 0xf9dd93, 0xcdb5f2, 0xf5bd97];
const PECAS = 6;

export class CadeirinhaScene extends CenaMinigame {
  private c!: Cadeirinha;
  private chapas: Phaser.GameObjects.Container[] = [];
  private parafusos: Phaser.GameObjects.Container[] = [];
  private caixas: (Phaser.GameObjects.Container | null)[] = [];
  /** Parafusos que já estão dentro de cada caixa aberta, para sumirem com ela. */
  private dentro: Phaser.GameObjects.Container[][] = [];
  private cadeira: Phaser.GameObjects.Graphics[] = [];
  private cao!: Phaser.GameObjects.Sprite;
  private furos!: Phaser.GameObjects.Graphics;
  private botaoDica!: Phaser.GameObjects.Container;
  private fila: Evento[] = [];
  private espera = 0;
  private montadas = 0;
  private cheias = 0;
  private fim = false;

  constructor() {
    super('cadeirinha');
  }

  protected pecas() {
    return [];
  }

  protected carregar() {
    if (!this.textures.exists('mg-mascote-anda')) this.load.spritesheet('mg-mascote-anda', 'assets/minigames/mascote-anda.webp', { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  protected montar() {
    Object.assign(this, { chapas: [], parafusos: [], caixas: [null, null], dentro: [[], []], cadeira: [], fila: [], espera: 0, montadas: 0, cheias: 0, fim: false });
    this.c = new Cadeirinha(faseDaCadeirinha(this.grau), this.fase);

    // o mascote e a cadeirinha, que ganha uma peça de cada vez
    panel(this, 24, 92, 310, 250, COR.fundo, COR.lavandaBorda, 30).setDepth(2);
    const chao = this.add.graphics().setDepth(3);
    chao.fillStyle(0xd9c9ef, 1).fillEllipse(CAO.x, CAO.y - 4, 260, 26);
    this.cao = this.add.sprite(CAO.x, CAO.y, 'mg-mascote-anda', 4).setOrigin(0.5, 1).setScale(CAO.escala).setDepth(4);
    this.cadeira = Array.from({ length: PECAS }, (_, k) => this.peca(k).setVisible(false));

    // caixas e furos
    panel(this, 346, 92, W - 370, 250, COR.fundo, COR.lavandaBorda, 30).setDepth(2);
    this.c.estado.postos.forEach((p, i) => p.caixa >= 0 && this.abrir(i, this.c.caixas[p.caixa], false));
    this.furos = this.add.graphics().setDepth(3);
    this.desenharFuros();

    // bancada
    const { w, h } = CADEIRINHA.area;
    const b = this.add.graphics().setDepth(2);
    b.fillStyle(0x1b1038, 0.3).fillRoundedRect(X0 - 30, Y0 - 20, w + 60, h + 56, 40);
    b.fillStyle(0x4a2a6a, 1).fillRoundedRect(X0 - 30, Y0 - 30, w + 60, h + 60, 40).fillStyle(0x7a5a9c, 1).fillRoundedRect(X0 - 22, Y0 - 22, w + 44, h + 44, 33);
    b.fillStyle(0x6a4a8c, 1);
    for (let y = 30; y < h; y += 58) for (let x = 38; x < w; x += 58) b.fillCircle(X0 + x, Y0 + y, 6);

    this.c.chapas.forEach((q, i) => {
      const g = this.add.graphics();
      const cor = CHAPAS[i % CHAPAS.length];
      const r = Math.min(40, q.h / 2);
      g.fillStyle(0x1b1038, 0.28).fillRoundedRect(-q.w / 2 - 2, -q.h / 2 + 4, q.w + 8, q.h + 6, r);
      g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-q.w / 2 - 5, -q.h / 2 - 5, q.w + 10, q.h + 10, r + 3).fillStyle(cor, 1).fillRoundedRect(-q.w / 2, -q.h / 2, q.w, q.h, r);
      g.lineStyle(5, 0xffffff, 0.45).strokeRoundedRect(-q.w / 2 + 8, -q.h / 2 + 8, q.w - 16, q.h - 16, r - 7);
      this.chapas.push(this.add.container(X0 + q.x, Y0 + q.y, [g]).setAngle(q.giro).setDepth(10 + i));
    });
    this.c.parafusos.forEach((p) => {
      // o furo fica na chapa; o parafuso, por cima dela
      this.parafusos.push(this.add.container(X0 + p.x, Y0 + p.y, [this.parafuso(p.cor)]).setDepth(10 + p.chapa + 0.5));
    });

    this.rotularDica();
    this.aoArrastar((p, m) => m === 'desce' && this.tocar(p));
  }

  private desenharFuros() {
    const n = this.c.estado.vagas.length;
    this.furos.clear();
    for (let k = 0; k < n; k++) {
      const { x, y } = VAGA(k, n);
      this.furos.fillStyle(0x8e7ca3, 1).fillCircle(x, y, 29).fillStyle(0xcdbde0, 1).fillCircle(x, y + 2, 25);
    }
  }

  /** O botão mostra quantas dicas restam. */
  private rotularDica() {
    this.botaoDica?.destroy();
    this.botaoDica = button(this, W / 2, 1172, 280, 78, `Dica (${CADEIRINHA.dicas - this.c.dicas})`, COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(40);
  }

  /** Cabeça colorida com a fenda de cada cor. */
  private parafuso(cor: number) {
    const g = this.add.graphics();
    const r = CADEIRINHA.raio;
    g.fillStyle(0x1b1038, 0.3).fillCircle(0, 5, r + 3).fillStyle(0x4a2a6a, 1).fillCircle(0, 0, r + 3).fillStyle(CORES[cor], 1).fillCircle(0, 0, r - 1).fillStyle(0xffffff, 0.35).fillEllipse(0, -r * 0.5, r * 1.2, r * 0.55);
    this.fenda(g, cor, 0, 0, r * 0.56, 0xffffff);
    return g;
  }

  private fenda(g: Phaser.GameObjects.Graphics, cor: number, x: number, y: number, q: number, tinta: number, alfa = 1) {
    const roda = (n: number, dentro: number) => Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return new Phaser.Math.Vector2(x + Math.cos(a) * (i % 2 ? q * dentro : q), y + Math.sin(a) * (i % 2 ? q * dentro : q));
    });
    g.fillStyle(tinta, alfa);
    if (cor === 0) g.fillRect(x - q * 0.26, y - q, q * 0.52, q * 2).fillRect(x - q, y - q * 0.26, q * 2, q * 0.52);
    else if (cor === 1) g.fillRoundedRect(x - q, y - q * 0.3, q * 2, q * 0.6, 3);
    else if (cor === 2) g.fillPoints(roda(10, 0.48), true);
    else if (cor === 3) g.fillRoundedRect(x - q * 0.72, y - q * 0.72, q * 1.44, q * 1.44, 3);
    else if (cor === 4) g.fillPoints(roda(6, 1), true);
    else g.fillPoints(roda(3, 1), true);
  }

  private furoDaCaixa(posto: number, furo: number) {
    return { x: POSTOS[posto].x + (furo - 1) * 48, y: POSTOS[posto].y + 6 };
  }

  private abrir(posto: number, cor: number, anima = true) {
    const { x, y } = POSTOS[posto];
    const g = this.add.graphics();
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-80, -42, 160, 92, 22).fillStyle(CORES[cor], 1).fillRoundedRect(-73, -35, 146, 78, 16).fillStyle(0xffffff, 0.3).fillRoundedRect(-62, -30, 124, 12, 6);
    for (const dx of [-48, 0, 48]) {
      g.fillStyle(0x4a2a6a, 0.55).fillCircle(dx, 6, 22).fillStyle(CLARAS[cor], 1).fillCircle(dx, 7, 19);
      this.fenda(g, cor, dx, 7, 10, CORES[cor], 0.8);
    }
    const c = this.add.container(x, y, [g]).setDepth(4);
    this.caixas[posto] = c;
    if (anima) this.tweens.add({ targets: c, y: { from: y - 120, to: y }, alpha: { from: 0, to: 1 }, duration: 200, ease: 'Back.Out' });
  }

  /** As peças da cadeirinha, na ordem em que aparecem. */
  private peca(k: number) {
    const g = this.add.graphics({ x: CAO.x, y: CAO.y }).setDepth(k === 5 ? 3.5 : 5 + k * 0.1);
    const linha = (ps: number[][], larg: number, cor: number) => {
      const v = ps.map(([x, y]) => new Phaser.Math.Vector2(x, y));
      g.lineStyle(larg + 8, 0x4a2a6a, 1).strokePoints(v, false).fillStyle(0x4a2a6a, 1);
      for (const p of v) g.fillCircle(p.x, p.y, larg / 2 + 4);
      g.lineStyle(larg, cor, 1).strokePoints(v, false).fillStyle(cor, 1);
      for (const p of v) g.fillCircle(p.x, p.y, larg / 2);
    };
    if (k === 0) linha([[-76, -44], [-76, -98], [54, -98]], 8, 0xff5a8a);
    else if (k === 1) {
      g.fillStyle(0x4a2a6a, 1).fillCircle(-76, -42, 44).fillStyle(0xffffff, 1).fillCircle(-76, -42, 32);
      g.lineStyle(5, 0xb9a8cf, 1);
      for (let a = 0; a < 4; a++) g.lineBetween(-76 - Math.cos((a * Math.PI) / 4) * 30, -42 - Math.sin((a * Math.PI) / 4) * 30, -76 + Math.cos((a * Math.PI) / 4) * 30, -42 + Math.sin((a * Math.PI) / 4) * 30);
    } else if (k === 2) g.fillStyle(0x4a2a6a, 1).fillCircle(-76, -42, 15).fillStyle(0xffc42e, 1).fillCircle(-76, -42, 10);
    else if (k === 3) linha([[54, -122], [58, -84], [44, -52]], 12, 0x42c9e0);
    else if (k === 4) linha([[-104, -106], [-48, -106]], 16, 0x7ddf64);
    else {
      linha([[-112, -100], [-122, -196]], 5, 0xf3e7fe);
      g.fillStyle(0x4a2a6a, 1).fillTriangle(-128, -210, -128, -158, -66, -180).fillStyle(0xff9a3c, 1).fillTriangle(-121, -200, -119, -167, -80, -181);
    }
    return g;
  }

  protected comecar() {
    this.anuncio('Solte os parafusos!', Y0 + 60, '#ffffff', 1100);
  }

  private tocar(p: { x: number; y: number }) {
    if (!this.jogando || this.fim) return;
    // o parafuso mais perto do dedo, com o de cima na frente
    let melhor = -1;
    let perto = 46;
    this.c.parafusos.forEach((q, i) => {
      if (!this.c.estado.presos[i]) return;
      const d = Math.hypot(X0 + q.x - p.x, Y0 + q.y - p.y) + (this.c.coberto(i) >= 0 ? 22 : 0);
      if (d < perto) [perto, melhor] = [d, i];
    });
    if (melhor < 0) return;
    const cima = this.c.coberto(melhor);
    if (cima >= 0) {
      som('erro');
      const c = this.chapas[cima];
      const giro = this.c.chapas[cima].giro;
      this.tweens.add({ targets: c, angle: { from: giro - 2.5, to: giro + 2.5 }, duration: 55, yoyo: true, repeat: 1, onComplete: () => c.setAngle(giro) });
      return;
    }
    this.soltar(melhor);
  }

  private soltar(i: number) {
    const ev = this.c.tirar(i);
    if (!ev) {
      som('erro');
      floatText(this, X0 + this.c.parafusos[i].x, Y0 + this.c.parafusos[i].y - 30, 'Furos cheios!', '#ffb3b3', 30);
      return;
    }
    som('toque');
    vibrar(10);
    const c = this.parafusos[i].setDepth(35);
    this.tweens.add({ targets: c, scale: 1.3, angle: 200, duration: 130 });
    this.fila.push(...ev);
    this.aperto(this.c.guardados >= this.c.estado.vagas.length - 1 ? 0 : 1);
  }

  protected passo(s: number) {
    this.espera -= s;
    while (this.espera <= 0 && this.fila.length) this.mostrar(this.fila.shift()!);
    if (this.fim || this.fila.length || this.espera > 0) return;
    if (this.c.pronta) this.vencer();
    else if (this.c.travou) this.travar();
  }

  private mostrar(e: Evento) {
    if (e.tipo === 'chapa') {
      const c = this.chapas[e.chapa];
      som('vento');
      this.tweens.add({ targets: c, y: c.y + 700, angle: c.angle + (c.x < W / 2 ? -50 : 50), alpha: { from: 1, to: 0 }, duration: 620, ease: 'Quad.In', onComplete: () => c.setVisible(false) });
      this.espera = 0.05;
      return;
    }
    if (e.tipo === 'cheia') {
      this.encher(e.posto, e.nova);
      this.espera = 0.38;
      return;
    }
    const c = this.parafusos[e.parafuso].setDepth(35);
    const alvo = e.tipo === 'vaga' ? VAGA(e.vaga, this.c.estado.vagas.length) : this.furoDaCaixa(e.posto, e.furo);
    if (e.tipo === 'caixa') this.dentro[e.posto].push(c);
    this.tweens.add({ targets: c, ...alvo, scale: e.tipo === 'vaga' ? 0.95 : 0.78, angle: 360, duration: 210, ease: 'Quad.InOut', onComplete: () => {
      c.setDepth(6).setAngle(0);
      som(e.tipo === 'caixa' ? 'juntar' : 'tique', e.tipo === 'caixa' ? e.furo * 2 + 1 : 0);
    } });
    this.espera = 0.15;
  }

  /** Caixa cheia: some com os parafusos, a cadeirinha ganha peça e chega outra caixa. */
  private encher(posto: number, nova: number) {
    const c = this.caixas[posto]!;
    const some = [c, ...this.dentro[posto]];
    this.dentro[posto] = [];
    this.caixas[posto] = null;
    som('moeda');
    vibrar(16);
    this.tweens.add({ targets: some, y: '-=26', alpha: 0, duration: 240, delay: 60, onComplete: () => some.forEach((o) => o.destroy()) });
    if (nova >= 0) this.time.delayedCall(230, () => this.abrir(posto, nova));
    this.cheias++;
    const pecas = Math.floor((this.cheias * PECAS) / this.c.caixas.length);
    while (this.montadas < pecas) {
      const g = this.cadeira[this.montadas++].setVisible(true);
      this.tweens.add({ targets: g, y: { from: CAO.y - 60, to: CAO.y }, alpha: { from: 0, to: 1 }, duration: 280, ease: 'Bounce.Out' });
    }
  }

  private dica() {
    if (!this.jogando || this.fim || this.fila.length) return;
    const acabou = this.c.dicas >= CADEIRINHA.dicas;
    const i = this.c.dica();
    this.rotularDica();
    if (i < 0) {
      som('erro');
      this.anuncio(acabou ? 'Acabaram as dicas!' : 'Não achei saída daqui!', Y0 + 60, TXT.dourado, 1000).setScale(0.85);
      return;
    }
    som('premio');
    const luz = this.add.image(this.parafusos[i].x, this.parafusos[i].y, 'brilho').setDisplaySize(230, 230).setTint(0xfff27a).setDepth(34);
    this.tweens.add({ targets: luz, alpha: 0, duration: 700, onComplete: () => luz.destroy() });
    this.soltar(i);
  }

  private travar() {
    this.fim = true;
    som('erro');
    this.anuncio('Os furos encheram!', Y0 + 200, '#ffb3b3', 1100);
    const n = this.c.estado.presos.filter(Boolean).length;
    this.time.delayedCall(1200, () => this.terminar({ estrelas: 0, texto: `Os furos encheram com ${n} ${n === 1 ? 'parafuso' : 'parafusos'} na bancada. Solte antes os que têm caixa aberta!`, socorro: { da: '+1 furo', usar: () => {
      this.c.maisUmFuro();
      this.fim = false;
      this.desenharFuros();
      const vagas = this.c.estado.vagas;
      vagas.forEach((i, k) => i >= 0 && this.tweens.add({ targets: this.parafusos[i], ...VAGA(k, vagas.length), duration: 200 }));
    } } }));
  }

  private vencer() {
    this.fim = true;
    som('entregar');
    vibrar(30);
    // o mascote estreia a cadeirinha
    const tudo = [this.cao, ...this.cadeira];
    if (!this.anims.exists('mg-andando')) this.anims.create({ key: 'mg-andando', frames: this.anims.generateFrameNumbers('mg-mascote-anda', { start: 0, end: 7 }), frameRate: 11, repeat: -1 });
    this.children.list.forEach((o) => {
      if (tudo.includes(o as never)) (o as Phaser.GameObjects.Sprite).setDepth((o as Phaser.GameObjects.Sprite).depth + 45);
    });
    this.cao.play('mg-andando');
    this.tweens.add({ targets: tudo, x: W / 2, y: 760, scale: '*=1.9', duration: 700, ease: 'Quad.InOut' });
    this.time.delayedCall(750, () => {
      confettiFx(this, W / 2, 460, 30, 60);
      heartsFx(this, W / 2 + 80, 420, 12);
    });
    this.time.delayedCall(2100, () => {
      const e = this.c.estrelas();
      const n = this.c.pico;
      this.terminar({ estrelas: e, texto: `Cadeirinha pronta${n ? `, com ${n} ${n === 1 ? 'furo ocupado' : 'furos ocupados'} ao mesmo tempo` : ' sem ocupar nenhum furo'}${this.c.dicas ? ` e ${this.c.dicas} ${this.c.dicas === 1 ? 'dica' : 'dicas'}` : ''}.${e < 3 ? ' Usando menos, vem mais estrela.' : ' Passeio garantido!'}` });
    });
  }
}
