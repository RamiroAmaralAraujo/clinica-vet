// Esteira aquática: segurar acelera, soltar desacelera, e a água precisa ficar no ponto. Regras em src/core/esteira.ts.
import * as Phaser from 'phaser';
import { Esteira } from '../../core/esteira';
import { ESTEIRA, faseDaEsteira } from '../../data/esteira';
import { floatText, heartsFx } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { barraDeMetas, CenaMinigame } from './base';

const QUADRO = { w: 306, h: 270 }; // folha mascote-anda
const TANQUE = { x: 40, y: 236, w: W - 80, h: 474 };
const CHAO = TANQUE.y + TANQUE.h - 56; // onde ele pisa
const NIVEIS = [54, 128, 232]; // altura da água acima da esteira
const GRAF = { x: 40, y: 746, w: W - 80, h: 316 };
const AGORA = GRAF.x + 150; // onde o tempo passa no gráfico
const PX_S = (GRAF.x + GRAF.w - AGORA) / ESTEIRA.janela;
const alturaDe = (v: number) => GRAF.y + GRAF.h - 22 - v * (GRAF.h - 44);

export class EsteiraScene extends CenaMinigame {
  private e!: Esteira;
  private cao!: Phaser.GameObjects.Sprite;
  private agua!: Phaser.GameObjects.Graphics;
  private correia!: Phaser.GameObjects.Graphics;
  private graf!: Phaser.GameObjects.Graphics;
  private bolinha!: Phaser.GameObjects.Image;
  private patos: Phaser.GameObjects.Image[] = [];
  private registros: Record<'mais' | 'menos', Phaser.GameObjects.Container> | null = null;
  private estado!: Phaser.GameObjects.Text;
  private relogio!: Phaser.GameObjects.Text;
  private nota!: Phaser.GameObjects.Graphics;
  private folego!: (parte: number) => void;
  private corrente!: Phaser.GameObjects.Graphics;
  private segura = false;
  private nivel = NIVEIS[1];
  private rola = 0;
  private onda = 0;
  private pingo = 0;

  constructor() {
    super('esteira');
  }

  protected pecas() {
    return ['engoliu-patinho'];
  }

  protected carregar() {
    if (!this.textures.exists('mg-mascote-anda')) this.load.spritesheet('mg-mascote-anda', 'assets/minigames/mascote-anda.webp', { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  protected montar() {
    Object.assign(this, { patos: [], registros: null, segura: false, nivel: NIVEIS[1], rola: 0, onda: 0, pingo: 0 });
    const cfg = faseDaEsteira(this.grau);
    this.e = new Esteira(cfg, this.fase);

    // topo: relógio e quanto da sessão já valeu, com a marca de cada estrela
    panel(this, 60, 96, W - 120, 92, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.relogio = outlinedText(this, 130, 142, '', 32, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.nota = this.add.graphics().setDepth(41);

    // tanque de vidro
    const f = this.add.graphics();
    const { x, y, w, h } = TANQUE;
    f.fillStyle(0x1b1038, 0.3).fillRoundedRect(x - 12, y - 4, w + 24, h + 22, 40);
    f.fillStyle(0x6e4592, 1).fillRoundedRect(x - 12, y - 12, w + 24, h + 24, 40);
    f.fillStyle(0xe4f8fc, 1).fillRoundedRect(x, y, w, h, 30);
    f.fillStyle(0xc9eef6, 1).fillRoundedRect(x, y + h * 0.45, w, h * 0.55, { tl: 0, tr: 0, bl: 30, br: 30 });
    this.correia = this.add.graphics().setDepth(4);
    if (!this.anims.exists('mg-andando')) this.anims.create({ key: 'mg-andando', frames: this.anims.generateFrameNumbers('mg-mascote-anda', { start: 0, end: 7 }), frameRate: 11, repeat: -1 });
    this.cao = this.add.sprite(W / 2, CHAO + 6, 'mg-mascote-anda', 0).setOrigin(0.5, 1).setDepth(6).play('mg-andando');
    this.cao.setScale(330 / QUADRO.w);
    this.cao.anims.timeScale = 0.6;
    this.agua = this.add.graphics().setDepth(8);
    const vidro = this.add.graphics().setDepth(9);
    vidro.fillStyle(0xffffff, 0.28).fillPoints([[x + 60, y + 14], [x + 130, y + 14], [x + 50, y + h - 70], [x + 14, y + h - 70], [x + 14, y + 180]].map(([a, b]) => new Phaser.Math.Vector2(a, b)), true);
    vidro.fillStyle(0xffffff, 0.18).fillPoints([[x + 170, y + 14], [x + 196, y + 14], [x + 116, y + h - 70], [x + 90, y + h - 70]].map(([a, b]) => new Phaser.Math.Vector2(a, b)), true);
    this.estado = outlinedText(this, W / 2, y + 96, '', 32, '#ffffff', TXT.contorno).setDepth(12);

    this.corrente = this.add.graphics().setDepth(10);
    this.folego = this.barraDeFolego(94, y + 42, 120);

    // gráfico do programa
    panel(this, GRAF.x - 8, GRAF.y - 8, GRAF.w + 16, GRAF.h + 16, 0x2b1a4a, 0x55357a, 28).setDepth(10);
    this.graf = this.add.graphics().setDepth(11);
    this.patos = this.e.patinhos.map(() => this.add.image(0, 0, 'mg-engoliu-patinho').setDepth(13).setVisible(false));
    for (const p of this.patos) p.setScale(54 / p.width);
    this.bolinha = this.add.image(AGORA, 0, 'brilho').setDisplaySize(96, 96).setDepth(12);
    const mira = this.add.graphics().setDepth(12);
    mira.lineStyle(3, 0xffffff, 0.35).lineBetween(AGORA, GRAF.y + 6, AGORA, GRAF.y + GRAF.h - 6);

    if (cfg.torneiras) this.registros = { menos: this.registro('menos', 190), mais: this.registro('mais', W - 190) };
    else outlinedText(this, W / 2, 1140, 'Segure para acelerar, solte para ir mais devagar', 27, '#ffffff', TXT.contorno).setDepth(12);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, sobre: unknown[]) => {
      if (this.jogando && !sobre.length) this.segura = p.isDown;
    });
    const solta = () => (this.segura = false);
    this.input.on('pointerup', solta);
    this.input.on('pointerupoutside', solta);
    this.desenhar(0);
  }

  /** Registro redondo da água, embaixo do gráfico. */
  private registro(qual: 'mais' | 'menos', x: number) {
    const c = this.add.container(x, 1152).setDepth(14);
    const g = this.add.graphics();
    const cor = qual === 'mais' ? 0x42c9e0 : 0xff9a3c;
    g.fillStyle(0x1b1038, 0.3).fillRoundedRect(-140, -40, 280, 96, 46);
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-140, -48, 280, 96, 46);
    g.fillStyle(cor, 1).fillRoundedRect(-133, -41, 266, 78, 38);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(-112, -35, 224, 22, 11);
    // gota com uma seta
    g.fillStyle(0xffffff, 1).fillCircle(-88, 6, 19).fillTriangle(-104, -5, -72, -5, -88, -32);
    g.fillStyle(cor, 1);
    if (qual === 'mais') g.fillTriangle(-98, 10, -78, 10, -88, -6);
    else g.fillTriangle(-98, 0, -78, 0, -88, 16);
    c.add([g, outlinedText(this, 26, -2, qual === 'mais' ? 'Encher' : 'Escoar', 31, '#ffffff', TXT.contorno)]);
    c.setSize(280, 96).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.girarRegistro(qual));
    return c;
  }

  private girarRegistro(qual: 'mais' | 'menos') {
    if (!this.jogando || !this.registros) return;
    const c = this.registros[qual];
    const havia = !!this.e.torneira;
    if (this.e.mexerNaAgua(qual)) {
      som('agua');
      som('juntar', 3);
      vibrar(12);
      floatText(this, W / 2, TANQUE.y + 130, 'Água no ponto!', '#ffffff', 40);
    } else if (havia) {
      som('erro');
      this.tweens.add({ targets: c, x: { from: c.x - 8, to: c.x + 8 }, duration: 50, yoyo: true, repeat: 2, onComplete: () => (c.x = qual === 'mais' ? W - 190 : 190) });
    } else som('toque');
  }

  protected comecar() {
    this.anuncio('Fique na faixa verde!', GRAF.y + GRAF.h / 2, '#ffffff', 1300);
  }

  protected passo(s: number) {
    for (const a of this.e.passar(s, this.segura)) {
      if (a === 'patinho') {
        som('moeda');
        floatText(this, AGORA + 40, alturaDe(this.e.v) - 36, 'Quá!', TXT.dourado, 36);
      } else if (a === 'torneira') {
        som('tique');
        vibrar(12);
      } else if (a === 'esqueceu') {
        som('erro');
        floatText(this, W / 2, TANQUE.y + 130, 'A água atrapalhou!', '#ff9aa6', 38);
      } else if (a === 'correnteza') {
        som('vento');
        vibrar(12);
      } else if (a === 'cansou') return this.cansar();
      else if (a === 'fim') return this.acabar();
    }
    this.desenhar(s);
  }

  private desenhar(s: number) {
    const e = this.e;
    const { x, w } = TANQUE;
    this.onda += s * 3;
    this.rola = (this.rola + s * (90 + e.v * 420)) % 46;
    this.nivel += (NIVEIS[e.nivel] - this.nivel) * Math.min(1, s * 4);
    // o mascote vai para a frente quando a esteira está lenta e fica para trás quando está rápida
    const alvoX = W / 2 - Phaser.Math.Clamp(e.fora * 520, -120, 120);
    this.cao.x += (alvoX - this.cao.x) * Math.min(1, s * 3);
    this.cao.anims.timeScale = 0.35 + e.v * 1.7;
    this.cao.y = CHAO + 6 - (e.nivel === 2 ? 14 + Math.sin(this.onda * 1.4) * 8 : 0);

    const c = this.correia.clear();
    c.fillStyle(0x3d2560, 1).fillRoundedRect(x + 14, CHAO - 4, w - 28, 44, 20);
    c.fillStyle(0x8f86a8, 1);
    for (let k = -1; k < w / 46; k++) {
      const a = x + 24 + k * 46 + (46 - this.rola);
      if (a > x + 22 && a < x + w - 48) c.fillRoundedRect(a, CHAO + 2, 24, 8, 4);
    }
    c.fillStyle(0xcdb8e6, 1).fillCircle(x + 38, CHAO + 20, 12).fillCircle(x + w - 38, CHAO + 20, 12);

    const a = this.agua.clear();
    const topo = CHAO + 4 - this.nivel;
    const crista = Array.from({ length: 33 }, (_, k) => new Phaser.Math.Vector2(x + (w * k) / 32, topo + Math.sin(k * 0.7 + this.onda * 1.6) * (4 + e.v * 7)));
    a.fillStyle(0x2fb4dd, 0.42).fillPoints([...crista, new Phaser.Math.Vector2(x + w, CHAO + 56), new Phaser.Math.Vector2(x, CHAO + 56)], true);
    a.lineStyle(6, 0xffffff, 0.85).strokePoints(crista, false);
    a.fillStyle(0xffffff, 0.5);
    for (let k = 0; k < 7; k++) {
      const sobe = (this.onda * (14 + k * 3) + k * 41) % Math.max(40, this.nivel - 10);
      a.fillCircle(x + 60 + ((k * 97) % (w - 120)), CHAO - sobe, 4 + (k % 3) * 2);
    }

    this.setas();
    this.folego(e.folego);
    this.grafico();
    const fora = e.fora;
    const t = e.torneira;
    const q0 = e.correnteza;
    this.estado.setText(t ? (t.pede === 'mais' ? 'A água baixou: encha!' : 'Água demais: escoe!') : !this.jogando ? '' : q0 ? (q0.empurra ? (q0.rumo > 0 ? 'A água empurra: segure menos!' : 'A água segura: acelere!') : 'Vem correnteza!') : fora > 0 ? 'Rápido demais!' : fora < 0 ? 'Devagar demais!' : 'No ritmo certo!');
    this.estado.setColor(t || fora || q0 ? '#ffd98a' : '#a8ffbe');
    if (this.registros) for (const q of ['mais', 'menos'] as const) this.registros[q].setScale(t?.pede === q ? 1.05 + Math.sin(this.onda * 4) * 0.05 : 1).setAlpha(!t || t.pede === q ? 1 : 0.7);
    if (this.jogando && (this.pingo += s) > 0.5) {
      this.pingo = 0;
      if (fora > 0.06) floatText(this, this.cao.x + 90, CHAO - 250, 'ufa', '#ffffff', 28);
    }
    this.relogio.setText(`${Math.ceil(Math.max(0, e.cfg.segundos - e.tempo))} s`);
    // enche conforme a sessão anda no ritmo certo
    barraDeMetas(this.nota.clear(), 200, 142, 430, (e.naFaixa - e.multa) / e.cfg.segundos + e.pegos * ESTEIRA.patinho, ESTEIRA.metas);
  }

  /** Setas brancas na água: piscam no aviso e correm quando a correnteza empurra. */
  private setas() {
    const g = this.corrente.clear();
    const c = this.e.correnteza;
    if (!c) return;
    const { x, w } = TANQUE;
    const alfa = c.empurra ? 0.95 : 0.35 + Math.abs(Math.sin(this.onda * 2.4)) * 0.5;
    const vai = c.empurra ? (this.onda * 60) % 110 : 0;
    // empurrar para mais rápido é água vindo de trás
    for (let k = 0; k < 6; k++) {
      const px = x + 60 + ((k * 110 + (c.rumo > 0 ? vai : 110 - vai)) % (w - 120));
      const py = CHAO - 40 - (k % 2) * 56;
      const d = c.rumo * 22;
      g.lineStyle(16, 0x1f6f96, alfa).lineBetween(px - d, py - 20, px, py).lineBetween(px, py, px - d, py + 20);
      g.lineStyle(8, 0xffffff, alfa).lineBetween(px - d, py - 20, px, py).lineBetween(px, py, px - d, py + 20);
    }
  }

  private cansar() {
    this.segura = false;
    this.cao.anims.timeScale = 0;
    this.folego(0);
    const falta = Math.ceil(this.e.cfg.segundos - this.e.tempo);
    this.terminar({ estrelas: 0, texto: `Ele cansou faltando ${falta} ${falta === 1 ? 'segundo' : 'segundos'}. Fora da faixa verde o fôlego acaba; dentro dela, ele volta!`, socorro: { da: '+ fôlego', usar: () => this.e.respirar() } });
  }

  private grafico() {
    const e = this.e;
    const g = this.graf.clear();
    const t0 = e.tempo - (AGORA - GRAF.x) / PX_S;
    const [cima, baixo, meio]: Phaser.Math.Vector2[][] = [[], [], []];
    for (let k = 0; k <= 44; k++) {
      const px = GRAF.x + (GRAF.w * k) / 44;
      const v = e.alvo(Math.max(0, t0 + (px - GRAF.x) / PX_S));
      cima.push(new Phaser.Math.Vector2(px, alturaDe(v + e.cfg.faixa)));
      baixo.push(new Phaser.Math.Vector2(px, alturaDe(v - e.cfg.faixa)));
      meio.push(new Phaser.Math.Vector2(px, alturaDe(v)));
    }
    const certo = !e.fora;
    g.fillStyle(certo ? 0x2fd672 : 0x2a9f5c, certo ? 0.75 : 0.6).fillPoints([...cima, ...baixo.reverse()], true);
    g.lineStyle(5, 0xb9ffd0, 0.9).strokePoints(cima, false);
    g.lineStyle(5, 0xb9ffd0, 0.9).strokePoints(baixo, false);
    g.lineStyle(2, 0xffffff, 0.25).strokePoints(meio, false);
    // chegada
    const fim = AGORA + (e.cfg.segundos - e.tempo) * PX_S;
    if (fim < GRAF.x + GRAF.w) for (let k = 0; k < 12; k++) for (let j = 0; j < 2; j++) g.fillStyle((k + j) % 2 ? 0xffffff : 0x2b1e38, 1).fillRect(fim + j * 12, GRAF.y + 6 + k * 25.3, 12, 25.3);
    this.patos.forEach((p, k) => {
      const q = e.patinhos[k];
      const px = AGORA + (q.em - e.tempo) * PX_S;
      p.setVisible(!q.pego && px > GRAF.x + 20 && px < GRAF.x + GRAF.w - 20).setPosition(px, alturaDe(q.v)).setAlpha(q.pego === false ? 0.3 : 1);
    });
    const y = alturaDe(e.v);
    this.bolinha.setY(y).setTint(certo ? 0x9dffb8 : 0xff8f8f);
    g.lineStyle(6, 0xffffff, 0.5).lineBetween(GRAF.x + 8, y, AGORA, y);
    g.fillStyle(0x4a2a6a, 1).fillCircle(AGORA, y, 24).fillStyle(certo ? 0xffffff : 0xffc1c1, 1).fillCircle(AGORA, y, 19);
    // patinha
    g.fillStyle(0x8859b1, 1).fillEllipse(AGORA, y + 5, 16, 13);
    for (const [a, b] of [[-9, -3], [-3, -9], [4, -9], [10, -3]]) g.fillCircle(AGORA + a, y + b, 3.6);
  }

  private acabar() {
    this.segura = false;
    this.cao.anims.timeScale = 0;
    heartsFx(this, this.cao.x + 60, CHAO - 200, 8);
    const n = Math.round(this.e.nota() * 100);
    const falta = ESTEIRA.metas.find((m) => this.e.nota() < m);
    this.terminar({
      estrelas: this.e.estrelas(),
      texto: `${n}% da caminhada no ritmo certo e ${this.e.pegos} de ${this.e.patinhos.length} patinhos.${falta ? ` Com ${Math.round(falta * 100)}% vem mais uma estrela.` : ''}`,
    });
  }
}
