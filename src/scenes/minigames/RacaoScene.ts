// Hora da ração: segurar despeja, soltar para. Encher o pote até a faixa verde de cada paciente. Regras em src/core/racao.ts.
import * as Phaser from 'phaser';
import { Racao, type Medida } from '../../core/racao';
import { faseDaRacao, FOME, RACAO } from '../../data/racao';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { visto } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { ALTURA, W } from '../../ui/tela';
import { CenaMinigame } from './base';

const MESA = 960;
const POTE = { x: 512, w: 200, h: 380, base: MESA - 18 };
const PET_X = 214;
const ALTO: Record<string, number> = { hamster: 300, coelho: 400, yorkshire: 380, gato: 420, salsicha: 440, cachorro: 480 };

export class RacaoScene extends CenaMinigame {
  private r!: Racao;
  private pet!: Phaser.GameObjects.Image;
  private saco!: Phaser.GameObjects.Image;
  private monte!: Phaser.GameObjects.TileSprite;
  private crista: Phaser.GameObjects.Image[] = [];
  private faixa!: Phaser.GameObjects.Graphics;
  private graos: { im: Phaser.GameObjects.Image; vy: number; vx: number }[] = [];
  private livres: Phaser.GameObjects.Image[] = [];
  private botao!: Phaser.GameObjects.Container;
  private topoG!: Phaser.GameObjects.Container;
  private pausa = false;
  private pinga = 0;
  private barulho = 0;
  private notas: Medida[] = [];
  private furo!: Phaser.GameObjects.Graphics;
  private coracoes!: Phaser.GameObjects.Container;

  constructor() {
    super('racao');
  }

  protected pecas() {
    return ['saco-racao', ...Object.keys(FOME).map((p) => `paciente-${p}`)];
  }

  protected montar() {
    Object.assign(this, { crista: [], graos: [], livres: [], pausa: false, pinga: 0, barulho: 0, notas: [] });
    this.r = new Racao(faseDaRacao(this.grau));
    this.texturas();
    this.pet = this.add.image(PET_X, MESA + 6, '').setOrigin(0.5, 1).setDepth(6);
    // bancada de madeira
    const g = this.add.graphics().setDepth(7);
    g.fillStyle(0x7a4a26, 1).fillRect(0, MESA + 26, W, ALTURA).fillStyle(0xe0a868, 1).fillRoundedRect(-20, MESA - 26, W + 40, 60, 12).fillStyle(0xf2c48a, 1).fillRect(0, MESA - 26, W, 12);
    g.fillStyle(0x8f5a30, 1);
    for (let k = 0; k < 4; k++) g.fillRoundedRect(18 + k * 176, MESA + 60, 156, 420, 14);
    // pote de medida: vidro atrás, ração, vidro na frente
    const { x, w, h, base } = POTE;
    const tras = this.add.graphics().setDepth(8);
    tras.fillStyle(0x3a2560, 0.25).fillEllipse(x, base + 6, w + 60, 26);
    tras.fillStyle(0xeaf7ff, 0.75).fillRoundedRect(x - w / 2 - 10, base - h - 8, w + 20, h + 14, 24);
    this.monte = this.add.tileSprite(x, base - 4, w - 6, 10, 'racao-monte').setOrigin(0.5, 1).setDepth(9);
    for (let k = 0; k < 8; k++) this.crista.push(this.add.image(x - w / 2 + 16 + k * 24, 0, 'racao-grao').setDepth(9.1).setAngle(k * 47));
    const frente = this.add.graphics().setDepth(10);
    frente.lineStyle(7, 0xffffff, 0.95).strokeRoundedRect(x - w / 2 - 10, base - h - 8, w + 20, h + 14, 24);
    frente.fillStyle(0xffffff, 0.4).fillRoundedRect(x - w / 2 + 4, base - h + 14, 16, h - 50, 8);
    frente.fillStyle(0x8a6fb0, 0.85);
    for (let k = 1; k < 10; k++) frente.fillRoundedRect(x + w / 2 - (k % 5 ? 22 : 38), base - (k / 10) * h - 2, k % 5 ? 22 : 38, 4, 2);
    this.faixa = this.add.graphics().setDepth(11);
    this.furo = this.add.graphics().setDepth(10.5).setVisible(false);
    this.furo.fillStyle(0x3a2560, 0.9).fillEllipse(x - w / 2 + 6, base - 34, 26, 34).fillStyle(0x1a0f2e, 1).fillEllipse(x - w / 2 + 3, base - 34, 15, 22);
    this.coracoes = this.add.container(0, 0).setDepth(41);
    this.saco = this.add.image(x + 96, 392, 'mg-saco-racao').setDepth(12);
    this.saco.setScale(270 / this.saco.height).setAngle(-62);
    panel(this, 60, 96, W - 120, 84, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.topoG = this.add.container(0, 0).setDepth(41);
    this.botao = this.add.container(W / 2, 1150).setDepth(30);
    const bg = this.add.graphics();
    bg.fillStyle(COR.verdeEscuro, 1).fillRoundedRect(-250, -54, 500, 122, 60).fillStyle(COR.verde, 1).fillRoundedRect(-250, -62, 500, 122, 60).fillStyle(0xffffff, 0.28).fillRoundedRect(-226, -54, 452, 32, 16);
    this.botao.add([bg, outlinedText(this, 0, 0, 'Segure para servir', 40, '#ffffff', TXT.verdeEscuro)]);
    // a tela toda serve de botão: ninguém erra o alvo com o dedão
    this.aoArrastar((_, momento) => {
      if (this.pausa) return;
      if (momento === 'desce') {
        this.r.segurar();
        this.botao.setScale(0.95);
      } else if (momento === 'sobe') this.largar();
    });
    this.input.on('pointerupoutside', () => this.largar());
    this.chegar(false);
    this.encher();
  }

  private largar() {
    this.r.soltar();
    this.botao.setScale(1);
  }

  private texturas() {
    if (this.textures.exists('racao-grao')) return;
    const g = this.add.graphics();
    const grao = (x: number, y: number, k: number) => {
      g.fillStyle(0x7d4a20, 1).fillEllipse(x, y + 2, 30, 24).fillStyle([0xb8743a, 0xc98546, 0xa8652f][k % 3], 1).fillEllipse(x, y, 28, 22).fillStyle(0xe5ab6d, 0.8).fillEllipse(x - 5, y - 5, 10, 6);
    };
    grao(16, 14, 1);
    g.generateTexture('racao-grao', 32, 30).clear();
    g.fillStyle(0x8f5626, 1).fillRect(0, 0, 192, 96);
    for (let l = 0; l < 6; l++) for (let c = -1; c < 9; c++) grao(c * 24 + (l % 2) * 12 + 8, l * 16 + 8, l * 5 + c + 1);
    for (let c = -1; c < 9; c++) grao(c * 24 + 8, 96 + 8, c + 1);
    g.generateTexture('racao-monte', 192, 96).destroy();
  }

  private chegar(anda: boolean) {
    const { bicho } = this.r.pedido;
    const im = this.pet;
    this.tweens.killTweensOf(im);
    im.setTexture(`mg-paciente-${bicho}`).setAngle(0);
    const e = ALTO[bicho] / im.height;
    im.setScale(e).setPosition(anda ? -220 : PET_X, MESA + 6);
    if (anda) this.tweens.add({ targets: im, x: PET_X, duration: 380, ease: 'Back.Out' });
    this.tweens.add({ targets: im, scaleY: e * 1.02, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.marcar(1);
    this.fila();
    const aviso = { nenhum: '', balanca: 'A faixa balança!', furado: 'Pote furado: ponha um pouco a mais!', some: 'Guarde a faixa na memória!' }[this.r.pedido.truque];
    if (aviso && anda) this.anuncio(aviso, 300, TXT.dourado, 1100);
  }

  private marcar(alfa: number) {
    const alvo = this.r.alvo();
    const { x, w, h, base } = POTE;
    const meia = this.r.cfg.faixa;
    const y = (n: number) => base - 4 - n * (h - 8);
    this.faixa.clear().setAlpha(alfa);
    this.faixa.fillStyle(0x35d06f, 0.5).fillRect(x - w / 2 - 6, y(alvo + meia), w + 12, y(alvo - meia) - y(alvo + meia));
    this.faixa.fillStyle(0xffe14d, 0.85).fillRect(x - w / 2 - 6, y(alvo + meia * RACAO.perfeito), w + 12, y(alvo - meia * RACAO.perfeito) - y(alvo + meia * RACAO.perfeito));
    this.faixa.fillStyle(0x1f9b4d, 1).fillTriangle(x - w / 2 - 44, y(alvo) - 20, x - w / 2 - 44, y(alvo) + 20, x - w / 2 - 12, y(alvo));
  }

  /** Grãos escapando pelo furo do pote. */
  private vazar() {
    const g = this.add.image(POTE.x - POTE.w / 2, POTE.base - 34, 'racao-grao').setScale(0.7).setDepth(12);
    this.tweens.add({ targets: g, x: g.x - Phaser.Math.Between(30, 80), y: MESA, angle: 200, duration: 260, ease: 'Quad.In', onComplete: () => g.destroy() });
  }

  private fila() {
    this.coracoes.removeAll(true);
    for (let k = 0; k < RACAO.erros; k++) this.coracoes.add(encaixada(this, W / 2 + (k - 1) * 48, 214, 'combina-coracao', 40).setAlpha(k < RACAO.erros - this.r.erros ? 1 : 0.2));
    this.aperto(this.r.erros === RACAO.erros - 1 ? 0 : 1);
    this.topoG.removeAll(true);
    const n = this.r.fila.length;
    this.r.fila.forEach((p, k) => {
      const x = W / 2 + (k - (n - 1) / 2) * 80;
      this.topoG.add(this.add.image(x, 137, `pet-${p.bicho}`).setDisplaySize(62, 62).setAlpha(k > this.r.vez ? 0.45 : 1));
      if (k >= this.notas.length) return;
      if (this.notas[k] !== 'passou') this.topoG.add(visto(this, x + 22, 158, 12));
      else {
        const g = this.add.graphics();
        g.fillStyle(0xffffff, 1).fillCircle(x + 22, 158, 15).fillStyle(0xff5a6e, 1).fillCircle(x + 22, 158, 12).fillStyle(0xffffff, 1).fillRoundedRect(x + 15, 156, 14, 4, 2);
        this.topoG.add(g);
      }
    });
  }

  private encher() {
    const alto = Math.max(1, this.r.nivel * (POTE.h - 8));
    const cheio = this.r.nivel > 0.01;
    this.monte.setSize(POTE.w - 6, alto).setVisible(cheio);
    // o desenho acompanha o fundo do pote, não o topo
    this.monte.tilePositionY = -alto;
    this.crista.forEach((c, k) => c.setVisible(cheio).setY(POTE.base - 4 - alto + (k % 2 ? 1 : -4) - Math.sin((k / 7) * Math.PI) * 9));
  }

  protected comecar() {
    this.anuncio('Pare na faixa verde!', 300, '#ffffff', 1300);
  }

  private derramar(s: number) {
    const { x, base, h } = POTE;
    const topo = base - 4 - this.r.nivel * (h - 8);
    if (this.r.caiu) {
      this.pinga += this.r.vazao * s * (this.r.servindo ? 90 : 40);
      while (this.pinga > 1) {
        this.pinga--;
        const im = this.livres.pop() ?? this.add.image(0, 0, 'racao-grao').setDepth(9.5);
        im.setVisible(true).setPosition(x + 14 + Math.random() * 34, 440 + Math.random() * 16).setAngle(Math.random() * 360).setScale(0.8 + Math.random() * 0.3);
        this.graos.push({ im, vy: 260, vx: -40 - Math.random() * 60 });
      }
      this.barulho -= s;
      if (this.barulho <= 0) {
        som('toque');
        this.barulho = 0.09;
      }
    }
    this.graos = this.graos.filter((g) => {
      g.vy += 2200 * s;
      g.im.y += g.vy * s;
      g.im.x = Math.max(x - 84, g.im.x + g.vx * s);
      g.im.angle += 300 * s;
      if (g.im.y < topo) return true;
      this.livres.push(g.im.setVisible(false));
      return false;
    });
    this.saco.setAngle(this.r.servindo ? -98 + Math.sin(this.time.now / 28) * 2 : Phaser.Math.Linear(this.saco.angle, -62, Math.min(1, s * 12)));
  }

  protected passo(s: number) {
    const m = this.pausa ? null : this.r.passar(s);
    this.derramar(s);
    this.encher();
    const { truque } = this.r.pedido;
    if (truque === 'balanca' && !this.pausa) this.marcar(1);
    if (truque === 'some' && this.r.nivel > 0.06 && !this.pausa) this.faixa.setAlpha(Math.max(0, this.faixa.alpha - s * 3));
    this.furo.setVisible(truque === 'furado');
    if (truque === 'furado' && this.r.vazando && Math.random() < s * 26) this.vazar();
    if (m) this.medida(m);
  }

  private medida(m: Medida) {
    this.botao.setScale(1);
    const x = this.pet.x;
    const y = MESA - this.pet.displayHeight;
    this.faixa.setAlpha(1);
    if (m === 'falta') {
      som('erro');
      floatText(this, POTE.x, 520, 'Mais um pouquinho!', '#ffffff', 95);
      return;
    }
    this.pausa = true;
    this.notas.push(m);
    if (m === 'passou') {
      som('erro');
      vibrar(35);
      this.anuncio('Passou da conta!', 330, '#ffd0d8', 700);
      this.tweens.add({ targets: this.pet, angle: 5, duration: 70, yoyo: true, repeat: 3 });
    } else {
      som(m === 'perfeito' ? 'premio' : 'entregar');
      vibrar(12);
      this.anuncio(m === 'perfeito' ? 'Na medida!' : m === 'bom' ? 'Muito bom!' : 'Completou!', 330, m === 'perfeito' ? TXT.dourado : '#ffffff', 700);
      if (m === 'perfeito') confettiFx(this, POTE.x, 600, 22, 50);
      heartsFx(this, x, y + 60, 6);
      this.tweens.add({ targets: this.pet, y: MESA - 30, duration: 150, yoyo: true, repeat: 2, ease: 'Quad.Out' });
    }
    this.time.delayedCall(1050, () => {
      this.r.entregar(m);
      this.fila();
      if (this.r.perdeu) {
        this.terminar({ estrelas: 0, texto: `Três potes passaram da conta. Faltavam ${this.r.fila.length - this.r.vez} na fila. Solte um pouco antes da faixa!`, socorro: { da: '+1 coração', usar: () => {
          this.r.perdoar();
          this.fila();
          this.seguir();
        } } });
        return;
      }
      this.seguir();
    });
  }

  /** Próximo da fila, ou o fim. */
  private seguir() {
    if (this.r.acabou) {
      const p = this.r.perfeitos;
      const bons = this.notas.filter((q) => q !== 'passou').length;
      this.terminar({ estrelas: this.r.estrelas(), texto: `${bons} de ${this.notas.length} potes no ponto${p ? `, ${p} na medida exata` : ''}.` });
      return;
    }
    this.tweens.add({ targets: this.pet, x: -240, duration: 260, ease: 'Quad.In', onComplete: () => {
      this.chegar(true);
      this.pausa = false;
    } });
  }
}
