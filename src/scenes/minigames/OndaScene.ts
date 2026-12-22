// Onda certa: ultrassom em que a onda do aparelho precisa encaixar na do paciente. Regras em src/core/onda.ts.
import * as Phaser from 'phaser';
import { OndaCerta, type Onda } from '../../core/onda';
import { faseDaOnda, type Controle } from '../../data/onda';
import { PATIENTS } from '../../data/patients';
import { confettiFx, heartsFx } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const PE = 640; // ele senta em cima do monitor
const TELA = { x: 46, y: 646, w: W - 92, h: 262 };
const MEIO = TELA.y + TELA.h / 2;
const TRILHO = { x: 236, w: 380 };
const NOME: Record<Controle, string> = { altura: 'Altura', largura: 'Largura', posicao: 'Posição' };
const CORES: Record<Controle, number> = { altura: 0xff5a8a, largura: 0x42c9e0, posicao: 0xffb52e };
/** Onde o aparelho encosta, em partes do desenho do paciente. */
const AREAS = [[-0.14, 0.6], [0.16, 0.66], [-0.1, 0.78], [0.12, 0.82], [0, 0.7]];

export class OndaScene extends CenaMinigame {
  private o!: OndaCerta;
  private pet!: Phaser.GameObjects.Image;
  private ondas!: Phaser.GameObjects.Graphics;
  private cabecote!: Phaser.GameObjects.Container;
  private pulsos!: Phaser.GameObjects.Graphics;
  private botoes: { c: Controle; y: number; botao: Phaser.GameObjects.Container; barra: Phaser.GameObjects.Graphics }[] = [];
  private recado!: Phaser.GameObjects.Text;
  private areas!: Phaser.GameObjects.Graphics;
  private relogio!: (resta: number, total: number) => void;
  private dedo: Controle | null = null;
  private degrau = 0;
  private corre = 0;
  private fim = false;

  constructor() {
    super('onda');
  }

  private get quem() {
    return PATIENTS[(this.fase * 9 + 1) % PATIENTS.length].sprite.slice(4);
  }

  protected pecas() {
    return [`paciente-${this.quem}`];
  }

  protected montar() {
    Object.assign(this, { botoes: [], dedo: null, degrau: 0, corre: 0, fim: false });
    this.o = new OndaCerta(faseDaOnda(this.grau), this.fase);
    panel(this, 60, 96, W - 120, 84, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.areas = this.add.graphics().setDepth(41);
    this.relogio = this.criarRelogio(118, 226);

    this.pet = this.add.image(W / 2, PE, `mg-paciente-${this.quem}`).setOrigin(0.5, 1).setDepth(3);
    this.pet.setScale(Math.min(430 / this.pet.height, 460 / this.pet.width));
    this.pulsos = this.add.graphics().setDepth(4);
    const g = this.add.graphics();
    g.lineStyle(16, 0x4a2a6a, 1).beginPath().moveTo(60, -58).lineTo(150, -120).lineTo(420, -130).strokePath();
    g.lineStyle(8, 0xcdb8e6, 1).beginPath().moveTo(60, -58).lineTo(150, -120).lineTo(420, -130).strokePath();
    g.fillStyle(0x4a2a6a, 1).fillPoints([[-30, 6], [6, 38], [86, -48], [50, -84]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
    g.fillStyle(0xf3e7fe, 1).fillPoints([[-16, 6], [6, 25], [73, -48], [51, -68]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
    g.fillStyle(0x4a2a6a, 1).fillCircle(-12, 22, 32).fillStyle(0x42c9e0, 1).fillCircle(-12, 22, 24).fillStyle(0xffffff, 0.5).fillCircle(-19, 14, 8);
    this.cabecote = this.add.container(0, 0, [g]).setDepth(5);

    // monitor
    const m = this.add.graphics().setDepth(6);
    const { x, y, w, h } = TELA;
    m.fillStyle(0x1b1038, 0.35).fillRoundedRect(x - 14, y - 4, w + 28, h + 26, 38);
    m.fillStyle(0x4a2a6a, 1).fillRoundedRect(x - 14, y - 14, w + 28, h + 28, 38).fillStyle(0xf3e7fe, 1).fillRoundedRect(x - 7, y - 7, w + 14, h + 14, 32);
    m.fillStyle(0x0f2a3d, 1).fillRoundedRect(x, y, w, h, 26);
    m.lineStyle(2, 0x2f6a80, 0.5);
    for (let k = 1; k < 12; k++) m.lineBetween(x + (w * k) / 12, y + 8, x + (w * k) / 12, y + h - 8);
    for (let k = 1; k < 5; k++) m.lineBetween(x + 8, y + (h * k) / 5, x + w - 8, y + (h * k) / 5);
    this.ondas = this.add.graphics().setDepth(7);
    this.recado = outlinedText(this, W / 2, y + 30, '', 28, '#ffffff', TXT.contorno).setDepth(8);

    const cs = this.o.cfg.controles;
    const passo = cs.length === 3 ? 92 : 122;
    cs.forEach((c, i) => this.botoes.push(this.controle(c, 984 + i * passo - (cs.length === 3 ? 0 : -14))));
    this.encostar(false);
    this.desenhar();
    this.aoArrastar((p, q) => this.arrastar(p, q));
  }

  private controle(c: Controle, y: number) {
    panel(this, 46, y - 41, W - 92, 82, COR.fundo, COR.lavandaBorda, 26).setDepth(10);
    outlinedText(this, 130, y, NOME[c], 28, '#ffffff', TXT.roxoEscuro).setDepth(11);
    const barra = this.add.graphics().setDepth(11);
    const g = this.add.graphics();
    g.fillStyle(0x4a2a6a, 1).fillCircle(0, 0, 37).fillStyle(CORES[c], 1).fillCircle(0, 0, 30).fillStyle(0xffffff, 0.4).fillEllipse(0, -15, 36, 17);
    // seta dos dois lados: dá para arrastar
    g.fillStyle(0xffffff, 1).fillTriangle(-19, 2, -7, -9, -7, 13).fillTriangle(19, 2, 7, -9, 7, 13);
    return { c, y, barra, botao: this.add.container(0, y, [g]).setDepth(12) };
  }

  protected comecar() {
    this.anuncio('Encaixe a onda na linha branca!', 262, '#ffffff', 1600).setScale(0.8);
  }

  private arrastar(p: { x: number; y: number }, m: 'desce' | 'move' | 'sobe') {
    if (this.fim) return;
    if (m === 'desce') {
      const b = this.botoes.find((q) => Math.abs(q.y - p.y) < 45);
      this.dedo = b?.c ?? null;
      if (b) {
        som('toque');
        this.tweens.add({ targets: b.botao, scale: 1.14, duration: 90 });
      }
    }
    if (this.dedo && m !== 'sobe') this.o.mexer(this.dedo, (p.x - TRILHO.x) / TRILHO.w);
    if (m === 'sobe') {
      for (const b of this.botoes) this.tweens.add({ targets: b.botao, scale: 1, duration: 110 });
      this.dedo = null;
    }
  }

  protected passo(s: number) {
    if (this.fim) return;
    this.corre += s;
    if (this.o.passar(s)) this.areaPronta();
    if (this.o.perdeu) return this.acabouTempo();
    const d = Math.floor(this.o.encaixe() * 6);
    if (d > this.degrau) som('tique');
    this.degrau = d;
    this.desenhar();
  }

  private acabouTempo() {
    this.dedo = null;
    this.desenhar();
    const n = this.o.cfg.areas - this.o.area;
    this.terminar({ estrelas: 0, texto: `O tempo do aparelho acabou com ${n} ${n === 1 ? 'área' : 'áreas'} por tratar. Acerte primeiro a largura e deixe a altura para o fim!`, socorro: { da: '+15 segundos', usar: () => {
      this.o.limite += 15;
      this.desenhar();
    } } });
  }

  private lugarDaArea(i: number) {
    const [x, y] = AREAS[i % AREAS.length];
    return { x: this.pet.x + x * this.pet.displayWidth, y: PE - (1 - y) * this.pet.displayHeight };
  }

  private encostar(anima = true) {
    const { x, y } = this.lugarDaArea(Math.min(this.o.area, this.o.cfg.areas - 1));
    if (anima) this.tweens.add({ targets: this.cabecote, x, y, duration: 380, ease: 'Quad.InOut' });
    else this.cabecote.setPosition(x, y);
  }

  private areaPronta() {
    const { x, y } = this.lugarDaArea(this.o.area - 1);
    som('juntar', 3 + this.o.area);
    vibrar(20);
    heartsFx(this, x, y, 5);
    this.tweens.add({ targets: this.pet, scaleY: { from: this.pet.scaleX * 0.96, to: this.pet.scaleX }, duration: 240, ease: 'Back.Out' });
    if (this.o.acabou) return this.vencer();
    this.anuncio(['Que alívio!', 'Isso!', 'Muito bem!', 'Falta pouco!'][(this.o.area - 1) % 4], 262, TXT.dourado, 600);
    this.encostar();
  }

  private linha(o: Onda) {
    const ciclos = 5.2 - o.largura * 3.8;
    const alto = 14 + o.altura * 88;
    return Array.from({ length: 97 }, (_, k) => {
      const t = k / 96;
      // a onda nasce e morre nas bordas do monitor
      const borda = Math.min(1, Math.min(t, 1 - t) * 14);
      return new Phaser.Math.Vector2(TELA.x + 12 + t * (TELA.w - 24), MEIO + 14 - Math.sin((t * ciclos + o.posicao * 0.9) * Math.PI * 2) * alto * borda);
    });
  }

  private desenhar() {
    const { o } = this;
    this.relogio(Math.max(0, o.limite - o.tempo), o.limite);
    const g = this.ondas.clear();
    const alvo = this.linha(o.alvo);
    const k = o.encaixe();
    const certa = o.encaixada && !o.acabou;
    g.lineStyle(24, 0xffffff, certa ? 0.4 : 0.2).strokePoints(alvo, false);
    g.lineStyle(5, 0xffffff, 0.95);
    for (let i = 0; i < alvo.length - 1; i += 2) g.lineBetween(alvo[i].x, alvo[i].y, alvo[i + 1].x, alvo[i + 1].y);
    const cor = certa || o.acabou ? 0x5dff8f : Phaser.Display.Color.GetColor(255, 90 + k * 140, 110);
    const minha = this.linha(o.atual);
    g.lineStyle(16, cor, 0.3).strokePoints(minha, false).lineStyle(7, cor, 1).strokePoints(minha, false);
    // anel que fecha enquanto a onda está encaixada
    if (certa) {
      const [cx, cy] = [TELA.x + TELA.w - 40, TELA.y + 40];
      g.lineStyle(10, 0x2f6a80, 1).strokeCircle(cx, cy, 20).lineStyle(10, 0x5dff8f, 1).beginPath().arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + (o.presa / o.cfg.segura) * Math.PI * 2).strokePath();
    }
    this.recado.setText(o.acabou ? 'Tratamento completo!' : certa ? 'Segure assim...' : k > 0.75 ? 'Quase lá!' : k > 0.45 ? 'Está chegando' : 'Mexa nos controles');

    for (const b of this.botoes) {
      const v = o.atual[b.c];
      const x = TRILHO.x + v * TRILHO.w;
      b.botao.setX(x);
      b.barra.clear().fillStyle(0xd9c9ef, 1).fillRoundedRect(TRILHO.x - 12, b.y - 11, TRILHO.w + 24, 22, 11).fillStyle(CORES[b.c], 1).fillRoundedRect(TRILHO.x - 12, b.y - 11, Math.max(22, x - TRILHO.x + 12), 22, 11);
    }

    const p = this.pulsos.clear();
    if (this.jogando && !this.fim) {
      const [x, y] = [this.cabecote.x - 12, this.cabecote.y + 22];
      for (let i = 0; i < 3; i++) {
        const t = (this.corre * 0.9 + i / 3) % 1;
        p.lineStyle(7, certa ? 0x5dff8f : 0x42c9e0, (1 - t) * 0.8).strokeCircle(x, y, 30 + t * 74);
      }
    }
    const a = this.areas.clear();
    const n = o.cfg.areas;
    for (let i = 0; i < n; i++) {
      const x = W / 2 + (i - (n - 1) / 2) * 92;
      const feita = i < o.area;
      a.fillStyle(0x4a2a6a, 1).fillCircle(x, 138, 29).fillStyle(feita ? 0x25d366 : i === o.area ? 0xffc42e : 0xd9c9ef, 1).fillCircle(x, 138, 23);
      if (feita) a.lineStyle(8, 0xffffff, 1).strokePoints([new Phaser.Math.Vector2(x - 11, 139), new Phaser.Math.Vector2(x - 3, 147), new Phaser.Math.Vector2(x + 12, 129)], false);
    }
  }

  private vencer() {
    this.fim = true;
    this.dedo = null;
    this.desenhar();
    som('entregar');
    vibrar(30);
    this.tweens.add({ targets: this.cabecote, x: W + 260, duration: 500, ease: 'Quad.In' });
    this.time.delayedCall(400, () => {
      confettiFx(this, W / 2, 420, 28, 60);
      heartsFx(this, W / 2, 360, 10);
      this.tweens.add({ targets: this.pet, y: PE - 26, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.Out' });
    });
    this.time.delayedCall(1500, () => {
      const e = this.o.estrelas();
      const m = this.o.metas();
      this.terminar({ estrelas: e, texto: `${this.o.cfg.areas} áreas tratadas em ${Math.ceil(this.o.tempo)} segundos.${e < 3 ? ` Em até ${e === 2 ? m.tres : m.duas}, vem mais uma estrela.` : ' Onda perfeita!'}` });
    });
  }
}
