// Ache o bichinho: encontrar os pacientes que fugiram numa cena cheia do bairro. Regras em src/core/ache.ts.
import * as Phaser from 'phaser';
import { Ache, type Escondido, type NaCena } from '../../core/ache';
import { ACHE, CENA, COISAS, faseDoAche } from '../../data/ache';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { barra, visto } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { FOLGA, W } from '../../ui/tela';
import { CenaMinigame } from './base';

const PE = 1040; // onde a cena termina e começa a lista
const VERDES = [0xa2df80, 0x92d770, 0x86d163, 0x7bca58, 0x70c24f, 0x65b946, 0x5ab03c];

export class AcheScene extends CenaMinigame {
  private a!: Ache;
  private mundo!: Phaser.GameObjects.Container;
  private desenhos = new Map<Escondido, Phaser.GameObjects.Image>();
  private lista = new Map<Escondido, Phaser.GameObjects.Image>();
  private tempoG!: Phaser.GameObjects.Container;
  private visto = -1;
  private inicio = { x: 0, y: 0, mundo: 0 };
  private andou = false;
  private tique = 99;

  constructor() {
    super('ache');
  }

  protected pecas() {
    return COISAS.map((c) => c.tex.replace('mg-', ''));
  }

  protected montar() {
    Object.assign(this, { desenhos: new Map(), lista: new Map(), visto: -1, andou: false, tique: 99 });
    this.a = new Ache(faseDoAche(this.grau), this.fase);
    const ceu = this.add.graphics();
    ceu.fillGradientStyle(0x63c3f5, 0x63c3f5, 0xe2f6ff, 0xe2f6ff, 1).fillRect(0, -FOLGA, W, FOLGA + 470);
    this.mundo = this.add.container(0, 0);
    this.cenario();
    const tudo: NaCena[] = [...this.a.coisas, ...this.a.bichos, ...this.a.intrusos];
    tudo.sort((p, q) => p.ordem - q.ordem);
    let fileira = -1;
    for (const c of tudo) {
      const f = Math.floor(c.ordem / 100);
      while (fileira < f) this.chao(++fileira);
      const im = this.add.image(c.x, c.y, c.tex).setOrigin(0.5, 1).setFlipX(c.espelho);
      if ('bicho' in c) {
        im.setDisplaySize(c.alto, c.alto);
        this.desenhos.set(c as Escondido, im);
      } else im.setDisplaySize(c.larg, c.alto);
      im.setData('ordem', c.ordem);
      this.mundo.add(im);
    }
    this.mundo.x = (W - CENA.largura) / 2;
    // lista dos que faltam
    const base = this.add.graphics().setDepth(20);
    base.fillStyle(COR.fundo, 1).fillRect(0, PE, W, 600).fillStyle(COR.lavandaBorda, 1).fillRect(0, PE, W, 6);
    const n = this.a.bichos.length;
    if (this.a.cfg.fujoes) floatText(this, W / 2, PE - 30, 'Tem fujão que troca de esconderijo!', '#ffffff', 60);
    const passo = Math.min(104, 672 / n);
    this.a.bichos.forEach((b, k) => this.lista.set(b, this.add.image(W / 2 + (k - (n - 1) / 2) * passo, PE + 70, `pet-${b.bicho}`).setDisplaySize(passo * 0.95, passo * 0.95).setDepth(21)));
    panel(this, 60, 96, W - 120, 76, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.tempoG = this.add.container(0, 0).setDepth(41);
    button(this, W / 2, PE + 168, 300, 76, `Dica: ${ACHE.dica} s`, COR.ciano, COR.cianoEscuro, () => this.dica(), 30).setDepth(30);
    this.aoArrastar((p, momento) => this.dedo(p, momento));
    this.relogio();
  }

  private cenario() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.92);
    for (const [x, y, s] of [[140, 250, 1], [560, 215, 0.8], [980, 262, 1.1], [1300, 220, 0.7]]) g.fillCircle(x - 42 * s, y, 28 * s).fillCircle(x, y - 12 * s, 40 * s).fillCircle(x + 46 * s, y, 30 * s).fillRoundedRect(x - 68 * s, y, 142 * s, 28 * s, 14 * s);
    g.fillStyle(0xb9e3a5, 1).fillEllipse(260, 440, 780, 200).fillEllipse(1000, 440, 940, 240);
    this.mundo.add(g);
  }

  private chao(f: number) {
    const y = CENA.fileiras[f] - 52;
    const g = this.add.graphics();
    g.fillStyle(VERDES[f], 1).fillRect(-60, y + 14, CENA.largura + 120, 800);
    for (let x = -60; x < CENA.largura + 60; x += 230) g.fillEllipse(x + 115 + f * 30, y + 16, 300, 38);
    if (f % 2) g.fillStyle(0xf0dfb8, 1).fillRoundedRect(-60, y + 44, CENA.largura + 120, 34, 6).fillStyle(0xdcc797, 1).fillRect(-60, y + 76, CENA.largura + 120, 5);
    this.mundo.add(g);
  }

  protected comecar() {
    this.anuncio('Ache os fujões!', 330, '#ffffff', 1100);
  }

  private relogio() {
    const s = Math.ceil(this.a.resta * 4);
    if (s === this.visto) return;
    this.visto = s;
    const r = Math.ceil(this.a.resta);
    if (r <= 8 && r < this.tique && this.jogando) som('tique');
    this.tique = r;
    this.tempoG.removeAll(true);
    this.tempoG.add(barra(this, W / 2 + 46, 134, 440, 26, this.a.resta / this.a.cfg.segundos, r <= 8 ? 0xff5a6e : COR.verde));
    this.tempoG.add(outlinedText(this, 128, 134, `${r} s`, 34, '#ffffff', TXT.roxoEscuro));
  }

  private dedo(p: { x: number; y: number }, momento: 'desce' | 'move' | 'sobe') {
    if (momento === 'desce') {
      this.inicio = { x: p.x, y: p.y, mundo: this.mundo.x };
      this.andou = p.y > PE || p.y < 180;
      return;
    }
    if (momento === 'move') {
      if (Math.abs(p.x - this.inicio.x) > 16) this.andou = true;
      if (this.andou && this.inicio.y < PE) this.mundo.x = Phaser.Math.Clamp(this.inicio.mundo + p.x - this.inicio.x, W - CENA.largura, 0);
      return;
    }
    if (this.andou) return;
    const b = this.a.tocar(p.x - this.mundo.x, p.y);
    if (b) this.achou(b);
    else {
      som('erro');
      vibrar(20);
      const i = this.a.tocouIntruso;
      floatText(this, p.x, p.y - 20, i ? `Não está na lista! -${ACHE.intruso} s` : `-${ACHE.erro} s`, '#ffd0d8', 95);
      this.relogio();
    }
  }

  private achou(b: Escondido) {
    som('premio');
    vibrar(15);
    const im = this.desenhos.get(b)!;
    const alvo = this.lista.get(b)!;
    const x = im.x + this.mundo.x;
    this.mundo.remove(im);
    this.add.existing(im);
    im.setPosition(x, im.y - im.displayHeight / 2).setOrigin(0.5).setDepth(50);
    heartsFx(this, im.x, im.y, 5);
    const s = im.scale;
    this.tweens.chain({ targets: im, tweens: [
      { scale: s * 1.7, duration: 200, ease: 'Back.Out' },
      { x: alvo.x, y: alvo.y, scale: s * (alvo.displayWidth / (im.displayWidth || 1)), duration: 380, delay: 120, ease: 'Quad.InOut' },
    ], onComplete: () => {
      im.destroy();
      visto(this, alvo.x + 26, PE + 104, 15).setDepth(22);
      this.tweens.add({ targets: alvo, scale: alvo.scale * 1.15, duration: 110, yoyo: true });
    } });
    if (this.a.faltam > 0) return;
    confettiFx(this, W / 2, 500, 30, 50);
    const r = Math.round(this.a.resta);
    this.jogando = false; // para o relógio enquanto o último volta para a lista
    this.time.delayedCall(900, () => {
      this.jogando = true;
      this.terminar({ estrelas: this.a.estrelas(), texto: `Todos de volta, com ${r} segundos de sobra!` });
    });
  }

  private dica() {
    if (!this.jogando) return;
    const b = this.a.dica();
    if (!b) {
      som('erro');
      return;
    }
    som('gerar');
    this.relogio();
    const x = Phaser.Math.Clamp(W / 2 - b.x, W - CENA.largura, 0);
    this.tweens.add({ targets: this.mundo, x, duration: 350, ease: 'Quad.Out', onComplete: () => {
      const anel = this.add.circle(b.x + x, b.y - b.alto / 2, 110).setStrokeStyle(10, 0xffe14d, 1).setDepth(19);
      this.tweens.add({ targets: anel, scale: 0.75, duration: 380, yoyo: true, repeat: 2, onComplete: () => anel.destroy() });
    } });
  }

  /** O fujão some de um esconderijo e aparece no outro. */
  private fugiu(b: Escondido) {
    const im = this.desenhos.get(b)!;
    const [sx, sy] = [im.scaleX, im.scaleY];
    this.tweens.add({ targets: im, scaleX: 0, scaleY: 0, y: im.y - 40, duration: 200, onComplete: () => {
      if (b.achado) return;
      const k = b.alto / b.outro!.alto;
      im.setPosition(b.x, b.y).setFlipX(b.espelho).setData('ordem', b.ordem);
      // entra na fila de desenho logo antes do que fica na frente dele
      this.mundo.remove(im);
      const depois = this.mundo.list.findIndex((o) => (o.getData('ordem') ?? -1) > b.ordem);
      this.mundo.addAt(im, depois < 0 ? this.mundo.list.length : depois);
      this.tweens.add({ targets: im, scaleX: sx * k, scaleY: sy * k, duration: 220, ease: 'Back.Out' });
    } });
    som('gerar');
    const x = im.x + this.mundo.x;
    if (x > 0 && x < W) floatText(this, x, im.y - b.alto, 'Fugiu!', '#ffffff', 60);
  }

  protected passo(s: number) {
    this.a.passar(s);
    for (const b of this.a.fugir(s)) this.fugiu(b);
    this.aperto(this.a.resta / this.a.cfg.segundos);
    this.relogio();
    if (this.a.resta > 0) return;
    const n = this.a.faltam;
    this.terminar({ estrelas: 0, texto: `${n === 1 ? 'Faltou 1 bichinho' : `Faltaram ${n} bichinhos`}. Arraste a cena para os lados e procure atrás das coisas!`, socorro: { da: '+15 segundos', usar: () => { this.a.resta = 15; } } });
  }
}
