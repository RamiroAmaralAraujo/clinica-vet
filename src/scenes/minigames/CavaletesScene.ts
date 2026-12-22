// Pista de cavaletes: levantar as patas da frente e as de trás quando cada barra passa. Regras em src/core/cavaletes.ts.
import * as Phaser from 'phaser';
import { Cavaletes, type Batida, type Pata } from '../../core/cavaletes';
import { CAVALETES, faseDosCavaletes } from '../../data/cavaletes';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { barraDeMetas, CenaMinigame } from './base';

const QUADRO = { w: 306, h: 270 }; // folha mascote-anda
const ESCALA = CAVALETES.corpo / 155; // no desenho, as patas ficam a 155 px umas das outras
const CHAO = 742;
const CAO = 236;
const ALVO: Record<Pata, number> = { frente: CAO + 62 * ESCALA, tras: CAO + 62 * ESCALA - CAVALETES.corpo };
const CORES = [0xff5a8a, 0x42c9e0, 0xffc42e, 0x7ddf64];

export class CavaletesScene extends CenaMinigame {
  private c!: Cavaletes;
  private cao!: Phaser.GameObjects.Sprite;
  private pista!: Phaser.GameObjects.Graphics;
  private alvos!: Phaser.GameObjects.Graphics;
  private barras: { atras: Phaser.GameObjects.Container; frente: Phaser.GameObjects.Graphics; caiu: boolean }[] = [];
  private botoes!: Record<Pata, Phaser.GameObjects.Container>;
  private chegada!: Phaser.GameObjects.Container;
  private nota!: Phaser.GameObjects.Graphics;
  private sequencia!: Phaser.GameObjects.Text;
  private aceso: Record<Pata, number> = { frente: 0, tras: 0 };
  private folego!: (parte: number) => void;
  private acelerou = false;
  private fim = false;

  constructor() {
    super('cavaletes');
  }

  protected pecas() {
    return [];
  }

  protected carregar() {
    if (!this.textures.exists('mg-mascote-anda')) this.load.spritesheet('mg-mascote-anda', 'assets/minigames/mascote-anda.webp', { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  protected montar() {
    Object.assign(this, { barras: [], aceso: { frente: 0, tras: 0 }, acelerou: false, fim: false });
    this.c = new Cavaletes(faseDosCavaletes(this.grau), this.fase);
    this.input.addPointer(1); // dois dedos ao mesmo tempo

    panel(this, 60, 96, W - 120, 92, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.nota = this.add.graphics().setDepth(41);
    this.sequencia = outlinedText(this, 142, 142, '', 32, '#ffffff', TXT.roxoEscuro).setDepth(41);

    this.folego = this.barraDeFolego(94, 236, 150);
    this.pista = this.add.graphics().setDepth(2);
    this.alvos = this.add.graphics().setDepth(3);
    this.add.ellipse(CAO, CHAO + 4, 330, 40, 0x1b1038, 0.25).setDepth(4);
    if (!this.anims.exists('mg-andando')) this.anims.create({ key: 'mg-andando', frames: this.anims.generateFrameNumbers('mg-mascote-anda', { start: 0, end: 7 }), frameRate: 11, repeat: -1 });
    this.cao = this.add.sprite(CAO, CHAO + 10, 'mg-mascote-anda', 0).setOrigin(0.5, 1).setScale(ESCALA).setDepth(6).play('mg-andando');
    this.cao.anims.timeScale = 0.55;
    this.c.barras.forEach((_, i) => this.barras.push(this.barra(CORES[i % CORES.length])));

    this.chegada = this.add.container(W + 200, CHAO).setDepth(3);
    const g = this.add.graphics();
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-8, -330, 16, 330, 8);
    for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) g.fillStyle((k + j) % 2 ? 0xffffff : 0x4a2a6a, 1).fillRect(8 + k * 26, -326 + j * 26, 26, 26);
    this.chegada.add(g);

    this.botoes = { tras: this.botao('tras', 188, 'de trás', 0xff9a3c), frente: this.botao('frente', W - 188, 'da frente', 0x42c9e0) };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const x = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      if (x.y > 210) this.levantar(x.x < W / 2 ? 'tras' : 'frente');
    });
    // no computador, setas do teclado
    this.input.keyboard?.on('keydown-LEFT', () => this.levantar('tras'));
    this.input.keyboard?.on('keydown-RIGHT', () => this.levantar('frente'));
    this.desenhar();
  }

  /** Vara listrada atravessada na pista: o cone de trás e a vara atrás do cachorro, o cone da frente por cima. */
  private barra(cor: number) {
    const cone = (g: Phaser.GameObjects.Graphics, x: number, y: number) => {
      g.fillStyle(0x4a2a6a, 1).fillRoundedRect(x - 27, y - 10, 54, 16, 7).fillTriangle(x - 21, y - 6, x + 21, y - 6, x, y - 66);
      g.fillStyle(0xff8a2a, 1).fillRoundedRect(x - 22, y - 6, 44, 8, 4).fillTriangle(x - 15, y - 8, x + 15, y - 8, x, y - 54);
      g.fillStyle(0xffffff, 1).fillRect(x - 8, y - 32, 16, 8);
    };
    const g = this.add.graphics();
    cone(g, 26, -28);
    const vara = this.add.graphics();
    const [a, b] = [new Phaser.Math.Vector2(-30, -14), new Phaser.Math.Vector2(28, -68)];
    vara.lineStyle(20, 0x4a2a6a, 1).lineBetween(a.x, a.y, b.x, b.y);
    for (let k = 0; k < 6; k++) {
      const [p, q] = [a.clone().lerp(b, k / 6), a.clone().lerp(b, (k + 1) / 6)];
      vara.lineStyle(12, k % 2 ? 0xffffff : cor, 1).lineBetween(p.x, p.y, q.x, q.y);
    }
    const frente = this.add.graphics().setDepth(8);
    cone(frente, -28, 28);
    return { atras: this.add.container(-200, CHAO, [g, vara]).setDepth(5), frente, caiu: false };
  }

  private botao(pata: Pata, x: number, nome: string, cor: number) {
    const g = this.add.graphics();
    g.fillStyle(0x1b1038, 0.3).fillRoundedRect(-158, -104, 316, 232, 48);
    g.fillStyle(0x4a2a6a, 1).fillRoundedRect(-158, -116, 316, 232, 48);
    g.fillStyle(cor, 1).fillRoundedRect(-149, -107, 298, 214, 40).fillStyle(0xffffff, 0.28).fillRoundedRect(-126, -98, 252, 34, 17);
    g.fillStyle(0xffffff, 1);
    for (const [dx, k] of [[-46, 1], [46, 1]] as const) {
      g.fillEllipse(dx, -8, 50 * k, 40 * k);
      for (const [a, b] of [[-26, -28], [-9, -42], [10, -42], [27, -28]]) g.fillCircle(dx + a, b, 9.5);
    }
    const t = [outlinedText(this, 0, 42, 'Patas', 30, '#ffffff', TXT.contorno), outlinedText(this, 0, 76, nome, 30, '#ffffff', TXT.contorno)];
    return this.add.container(x, 1040, [g, ...t]).setDepth(20).setData('pata', pata);
  }

  protected comecar() {
    this.cao.anims.timeScale = 0.5 + this.c.cfg.velocidade / 420;
    this.anuncio('Levante as patas na hora da barra!', 330, '#ffffff', 1700).setScale(0.8);
  }

  private levantar(pata: Pata) {
    if (!this.jogando || this.fim) return;
    const b = this.c.tocar(pata);
    this.tweens.add({ targets: this.botoes[pata], scale: { from: 0.92, to: 1 }, duration: 140, ease: 'Back.Out' });
    // o corpo sobe do lado que levantou
    this.tweens.killTweensOf(this.cao);
    this.cao.setPosition(CAO, CHAO + 10).setAngle(0);
    this.tweens.add({ targets: this.cao, angle: pata === 'frente' ? -11 : 8, y: CHAO - 22, duration: 105, yoyo: true, ease: 'Quad.Out' });
    vibrar(8);
    if (!b) return som('toque');
    const otimo = b.foi === 'perfeito';
    this.aceso[pata] = 1;
    som('juntar', Math.min(9, Math.floor(this.c.seguidos / 2)));
    floatText(this, ALVO[pata], CHAO - (pata === 'frente' ? 380 : 270), otimo ? 'Perfeito!' : 'Bom!', otimo ? TXT.dourado : '#ffffff', otimo ? 40 : 34);
    if (this.c.seguidos % 10 === 0) {
      som('moeda');
      this.anuncio(`${this.c.seguidos} seguidos: mais fôlego!`, 330, TXT.dourado, 700).setScale(0.85);
    }
  }

  protected passo(s: number) {
    if (this.fim) return;
    for (const b of this.c.passar(s)) this.tropecar(b);
    if (this.c.rapida && !this.acelerou) {
      this.acelerou = true;
      som('vento');
      this.cao.anims.timeScale *= this.c.cfg.acelera;
      this.anuncio('Mais rápido!', 330, '#ffb27a', 700);
    }
    if (this.c.cansou) return this.cansar();
    for (const p of ['frente', 'tras'] as const) this.aceso[p] = Math.max(0, this.aceso[p] - s * 3.5);
    this.desenhar();
    const ultima = this.c.batidas[this.c.batidas.length - 1];
    if (this.c.acabou && this.c.tempo > ultima.em + 1.1) this.vencer();
  }

  private cansar() {
    this.desenhar();
    const falta = this.c.batidas.filter((b) => !b.foi).length;
    this.terminar({ estrelas: 0, texto: `Tropeços demais: ele cansou${falta ? ` faltando ${falta} ${falta === 1 ? 'passo' : 'passos'}` : ' na chegada'}. Dez passos certos seguidos devolvem o fôlego!`, socorro: { da: '+2 de fôlego', usar: () => {
      this.c.respirar();
      this.desenhar();
    } } });
  }

  private tropecar(b: Batida) {
    som('erro');
    vibrar(25);
    floatText(this, ALVO[b.pata], CHAO - 250, 'Ops!', '#ff9aa6', 38);
    this.tweens.add({ targets: this.cao, x: { from: CAO - 9, to: CAO }, duration: 60, yoyo: true, repeat: 2, onComplete: () => this.cao.setX(CAO) });
    const q = this.barras[b.barra];
    if (q.caiu) return;
    q.caiu = true;
    this.tweens.add({ targets: q.atras.list[1] as Phaser.GameObjects.Graphics, angle: 34, y: 34, duration: 260, ease: 'Bounce.Out' });
  }

  private desenhar() {
    const { c } = this;
    const anda = (em: number) => ALVO.frente + c.onde(em) - c.onde(c.tempo);
    const g = this.pista.clear();
    g.fillStyle(0x4a2a6a, 1).fillRect(-60, CHAO - 66, W + 120, 146).fillStyle(0x9b6bd0, 1).fillRect(-60, CHAO - 58, W + 120, 130);
    const passo = 120;
    const o = c.onde(c.tempo) % (passo * 2);
    for (let k = -1; k < 9; k++) {
      const x = k * passo - o + passo;
      if (k % 2) continue;
      g.fillStyle(0xb58ae6, 1).fillPoints([[x + 34, CHAO - 58], [x + passo + 34, CHAO - 58], [x + passo - 40, CHAO + 72], [x - 40, CHAO + 72]].map(([a, b]) => new Phaser.Math.Vector2(a, b)), true);
    }
    g.fillStyle(0xffffff, 0.8).fillRect(-60, CHAO - 50, W + 120, 5).fillRect(-60, CHAO + 60, W + 120, 5);

    const a = this.alvos.clear();
    for (const p of ['frente', 'tras'] as const) {
      const perto = c.batidas.some((b) => !b.foi && b.pata === p && Math.abs(b.em - c.tempo) <= CAVALETES.bom);
      const cor = p === 'frente' ? 0x42c9e0 : 0xff9a3c;
      a.fillStyle(this.aceso[p] ? 0x8dffb0 : cor, perto || this.aceso[p] ? 0.95 : 0.4).fillEllipse(ALVO[p], CHAO + 8, 128 + this.aceso[p] * 40, 66 + this.aceso[p] * 20);
      a.lineStyle(6, 0xffffff, 0.95).strokeEllipse(ALVO[p], CHAO + 8, 128 + this.aceso[p] * 40, 66 + this.aceso[p] * 20);
    }
    this.barras.forEach((b, i) => {
      const x = anda(c.barras[i]);
      const ve = x > -90 && x < W + 90;
      b.atras.setVisible(ve).setX(x);
      b.frente.setVisible(ve).setPosition(x, CHAO);
    });
    this.chegada.setX(anda(c.batidas[c.batidas.length - 1].em + 1.2));
    barraDeMetas(this.nota.clear(), 240, 142, 390, c.nota(), CAVALETES.metas);
    this.sequencia.setText(`x${c.seguidos}`);
    this.folego(c.folego / c.cfg.folego);
  }

  private vencer() {
    this.fim = true;
    this.cao.anims.timeScale = 0;
    som('entregar');
    confettiFx(this, W / 2, 420, 28, 60);
    heartsFx(this, CAO + 80, CHAO - 340, 10);
    this.tweens.add({ targets: this.cao, y: CHAO - 40, angle: 0, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.Out' });
    this.time.delayedCall(900, () => {
      const { c } = this;
      const falta = CAVALETES.metas.find((m) => c.nota() < m);
      const n = c.conta('tropeco');
      this.terminar({
        estrelas: c.estrelas(),
        texto: `${c.conta('perfeito')} passos perfeitos, ${c.conta('bom')} bons e ${n ? `${n} ${n === 1 ? 'tropeço' : 'tropeços'}` : 'nenhum tropeço'}. Maior sequência: ${c.maior}.${falta ? ' No tempo certo vem mais estrela!' : ''}`,
      });
    });
  }
}
