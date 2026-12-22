// Vacina na hora certa: distrair o paciente com mimos e aplicar quando o ponteiro passa no verde. Regras em src/core/vacina.ts.
import * as Phaser from 'phaser';
import { Vacina } from '../../core/vacina';
import { faseDaVacina, MIMOS, PACIENTES_DA_VACINA, VACINA } from '../../data/vacina';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { barra, caixa, visto } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const MESA = 836; // tampo da mesa de exame do fundo
const ALTO = 460;
const M = { x: W / 2, y: 1096, r: 172 }; // mostrador
const ABRE = 1.32; // meia abertura do mostrador, em radianos
const anguloDe = (v: number) => -Math.PI / 2 + v * ABRE;

export class VacinaScene extends CenaMinigame {
  private v!: Vacina;
  private pet!: Phaser.GameObjects.Image;
  private area!: Phaser.GameObjects.Graphics;
  private agulha!: Phaser.GameObjects.Container;
  private balao!: Phaser.GameObjects.Container;
  private topoG!: Phaser.GameObjects.Container;
  private desejoVisto = -1;
  private pausa = false; // trocando de paciente
  private calmaVista = -1;
  private tremendo = 0;

  constructor() {
    super('vacina');
  }

  private lista() {
    const n = faseDaVacina(this.grau).pacientes;
    return Array.from({ length: n }, (_, k) => PACIENTES_DA_VACINA[(this.fase + k) % PACIENTES_DA_VACINA.length]);
  }

  protected pecas() {
    return this.lista().map((p) => `paciente-${p}`);
  }

  protected montar() {
    Object.assign(this, { desejoVisto: -1, pausa: false, calmaVista: -1, tremendo: 0 });
    this.v = new Vacina(faseDaVacina(this.grau));
    this.pet = this.add.image(M.x, MESA, '').setOrigin(0.5, 1).setDepth(10);
    this.porPaciente(false);
    this.balao = this.add.container(590, 420).setDepth(20);
    const g = this.add.graphics();
    g.fillStyle(0xcdb8e6, 1).fillCircle(0, 5, 76).fillCircle(-70, 84, 16).fillCircle(-92, 114, 10);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 74).fillCircle(-70, 81, 14).fillCircle(-92, 112, 8);
    this.balao.add(g);
    panel(this, 40, 96, W - 80, 108, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.topoG = this.add.container(0, 0).setDepth(41);
    this.mostrador();
    MIMOS.forEach((m, k) => {
      const c = this.add.container(W / 2 + (k - 1) * 186, 1222).setDepth(30);
      c.add([caixa(this, 0, 0, 166, 104, 0xfff8ec, COR.ciano, 28), encaixada(this, 0, -2, m, 84)]);
      c.setSize(166, 104).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.distrair(k, c));
    });
    this.pintar();
  }

  private mostrador() {
    const fundo = this.add.graphics().setDepth(25);
    fundo.fillStyle(COR.roxoBorda, 1).slice(M.x, M.y + 6, M.r + 22, anguloDe(-1.12), anguloDe(1.12), false).fillPath();
    fundo.fillStyle(COR.roxo, 1).slice(M.x, M.y, M.r + 20, anguloDe(-1.12), anguloDe(1.12), false).fillPath();
    fundo.lineStyle(46, 0xff8097, 1).beginPath().arc(M.x, M.y, M.r - 16, anguloDe(-1), anguloDe(1)).strokePath();
    this.area = this.add.graphics().setDepth(26);
    const a = this.add.graphics();
    a.fillStyle(0x2b1e38, 0.25).fillTriangle(-9, 4, 11, 4, 2, -M.r + 8);
    a.fillStyle(0xffffff, 1).fillTriangle(-10, 0, 10, 0, 0, -M.r + 2).fillStyle(COR.vinho, 1).fillTriangle(-4, -90, 4, -90, 0, -M.r + 8);
    this.agulha = this.add.container(M.x, M.y, a).setDepth(27);
    const b = this.add.container(M.x, M.y).setDepth(28);
    const g = this.add.graphics();
    g.fillStyle(COR.verdeEscuro, 1).fillCircle(0, 6, 72).fillStyle(COR.verde, 1).fillCircle(0, 0, 72).fillStyle(0xffffff, 0.3).fillEllipse(0, -44, 84, 26);
    b.add([g, encaixada(this, 0, 0, 'remedios-6', 104)]);
    b.setSize(150, 150).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      this.tweens.add({ targets: b, scale: 0.9, duration: 70, yoyo: true });
      this.aplicar();
    });
  }

  private porPaciente(entra: boolean) {
    const p = this.lista()[Math.min(this.v.atendidos, this.v.cfg.pacientes - 1)];
    this.tweens.killTweensOf(this.pet);
    this.pet.setTexture(`mg-paciente-${p}`).setAngle(0).setAlpha(1);
    const e = (p === 'hamster' ? ALTO * 0.8 : ALTO) / this.pet.height;
    this.pet.setScale(e).setPosition(entra ? -200 : M.x, MESA);
    if (entra) this.tweens.add({ targets: this.pet, x: M.x, duration: 420, ease: 'Back.Out' });
    this.tweens.add({ targets: this.pet, scaleY: e * 1.02, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  protected comecar() {
    this.anuncio('Aplique no verde!', 560, '#ffffff', 1200);
  }

  private pintar() {
    const v = this.v;
    // área verde e o meio perfeito
    this.area.clear();
    const arco = (meia: number, cor: number) => this.area.lineStyle(46, cor, 1).beginPath().arc(M.x, M.y, M.r - 16, anguloDe(Math.max(-1, v.alvo - meia)), anguloDe(Math.min(1, v.alvo + meia))).strokePath();
    if (v.cfg.perigo) {
      const [a, b] = [v.alvo + v.lado * v.area, v.alvo + v.lado * (v.area + v.cfg.perigo)].map((q) => Phaser.Math.Clamp(q, -1, 1));
      this.area.lineStyle(46, 0xa3122c, 1).beginPath().arc(M.x, M.y, M.r - 16, anguloDe(Math.min(a, b)), anguloDe(Math.max(a, b))).strokePath();
    }
    arco(v.area, 0x35d06f);
    arco(v.area * VACINA.perfeito, 0xffe14d);
    this.agulha.setRotation(v.ponteiro * ABRE);
    if (this.desejoVisto !== v.desejo) {
      this.desejoVisto = v.desejo;
      const velho = this.balao.list[1] as Phaser.GameObjects.Image | undefined;
      velho?.destroy();
      const im = encaixada(this, 0, 0, MIMOS[v.desejo], 104);
      const s = im.scale;
      this.balao.add(im.setScale(0));
      this.tweens.add({ targets: im, scale: s, duration: 240, ease: 'Back.Out' });
    }
    const calma = Math.round(v.calma * 40);
    if (calma === this.calmaVista) return;
    this.calmaVista = calma;
    this.topoG.removeAll(true);
    const n = v.cfg.pacientes;
    this.lista().forEach((p, k) => {
      const passo = Math.min(66, 440 / n);
      const x = 296 + (k - (n - 1) / 2) * passo;
      const im = this.add.image(x, 132, `pet-${p}`).setDisplaySize(Math.min(54, passo), Math.min(54, passo));
      if (k > v.atendidos) im.setAlpha(0.45);
      this.topoG.add(im);
      if (k < v.atendidos) this.topoG.add(visto(this, x + 16, 148, 11));
    });
    for (let k = 0; k < VACINA.sustos; k++) this.topoG.add(encaixada(this, 562 + k * 38, 132, 'combina-coracao', 32).setAlpha(k < VACINA.sustos - v.sustos ? 1 : 0.2));
    this.topoG.add(barra(this, W / 2, 180, W - 150, 20, v.calma, v.calma > 0.5 ? COR.verde : v.calma > 0.25 ? 0xffb020 : 0xff5a6e));
  }

  private distrair(k: number, c: Phaser.GameObjects.Container) {
    if (!this.jogando || this.pausa) return;
    this.tweens.add({ targets: c, scale: 0.9, duration: 70, yoyo: true });
    const certo = this.v.distrair(k);
    const im = encaixada(this, c.x, c.y, MIMOS[k], 84).setDepth(35);
    this.tweens.add({ targets: im, x: M.x + 40, y: MESA - ALTO * 0.5, angle: 300, scale: im.scale * 0.6, duration: 320, ease: 'Quad.Out', onComplete: () => im.destroy() });
    this.time.delayedCall(280, () => {
      som(certo ? 'juntar' : 'erro', 2);
      if (certo) heartsFx(this, M.x, MESA - ALTO * 0.6, 4);
      else floatText(this, M.x, MESA - ALTO, 'Isso não!', '#ffd0d8', 95);
    });
  }

  private aplicar() {
    if (!this.jogando || this.pausa) return;
    const antes = this.v.sustos;
    const r = this.v.aplicar();
    if (this.v.sustos < antes) this.time.delayedCall(420, () => {
      som('premio');
      floatText(this, 600, 170, '+1 coração!', '#ffb3c8', 95);
    });
    if (this.v.serie > 1) floatText(this, M.x, 300, `${this.v.serie} perfeitas seguidas!`, TXT.dourado, 95);
    this.calmaVista = -1;
    if (r === 'susto' || r === 'dor') {
      som('erro');
      vibrar(r === 'dor' ? 80 : 40);
      if (r === 'dor') this.cameras.main.shake(160, 0.008);
      this.tremendo = 0.5;
      floatText(this, M.x, MESA - ALTO - 10, r === 'dor' ? 'Aí não! Dois sustos!' : 'Ai, que susto!', '#ffd0d8', 95);
      this.tweens.add({ targets: this.pet, y: MESA - 40, duration: 110, yoyo: true, ease: 'Quad.Out' });
      if (this.v.perdeu) this.terminar({ estrelas: 0, texto: `Eles ficaram nervosos demais: faltaram ${this.v.cfg.pacientes - this.v.atendidos} na fila. Ofereça o mimo do balão para acalmar.`, socorro: { da: '+1 coração', usar: () => {
        this.v.voltar();
        this.calmaVista = -1;
      } } });
      return;
    }
    this.pausa = true;
    som(r === 'perfeito' ? 'premio' : 'entregar');
    vibrar(15);
    this.anuncio(r === 'perfeito' ? 'Perfeito!' : 'Nem doeu!', 330, r === 'perfeito' ? TXT.dourado : '#ffffff', 600);
    if (r === 'perfeito') confettiFx(this, M.x, MESA - 300, 24, 50);
    // o curativo no braço e um pulinho de alegria
    const c = encaixada(this, M.x + 50, MESA - 120, 'curativos-4', 90).setDepth(12).setAngle(-20).setScale(0.05);
    this.tweens.add({ targets: c, scale: 90 / c.width, duration: 220, ease: 'Back.Out' });
    heartsFx(this, M.x, MESA - ALTO * 0.7, 7);
    this.tweens.add({ targets: [this.pet, c], y: '-=34', duration: 150, delay: 180, yoyo: true, repeat: 1, ease: 'Quad.Out' });
    this.pintar();
    this.time.delayedCall(950, () => {
      if (this.v.venceu) {
        const p = this.v.perfeitos;
        this.terminar({ estrelas: this.v.estrelas(), texto: `Fila vacinada${p ? `, com ${p} ${p === 1 ? 'aplicação perfeita' : 'aplicações perfeitas'}` : ''}!` });
        return;
      }
      this.tweens.add({ targets: [this.pet, c], x: W + 260, duration: 300, ease: 'Quad.In', onComplete: () => {
        c.destroy();
        this.porPaciente(true);
        this.pausa = false;
      } });
    });
  }

  protected passo(s: number) {
    if (this.pausa) return;
    this.v.passar(s);
    this.tremendo = Math.max(0, this.tremendo - s);
    const medo = this.v.calma < 0.3 || this.tremendo > 0;
    this.pet.setAngle(medo ? Math.sin(this.time.now / 25) * 1.6 : 0);
    this.pintar();
  }
}
