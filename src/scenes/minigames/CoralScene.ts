// Coral dos bichos: ouvir a música e repetir tocando nos cantores, na mesma ordem. Regras em src/core/coral.ts.
import * as Phaser from 'phaser';
import { Coral, type Resposta } from '../../core/coral';
import { CANTORES, CORAL, paciencia, ritmo } from '../../data/coral';
import { confettiFx, floatText } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { som, vibrar, voz } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

/** Lugar de cada cantor no palco, na ordem de CANTORES: [x, pé]. */
const LUGARES: [number, number][] = [[134, 985], [586, 985], [134, 1226], [586, 1226], [360, 960], [360, 1202]];
const ALTO = 226;

export class CoralScene extends CenaMinigame {
  private c!: Coral;
  private cantores: Phaser.GameObjects.Container[] = [];
  private vez = false; // o jogador pode tocar
  private topoG!: Phaser.GameObjects.Container;
  private aviso!: Phaser.GameObjects.Text;
  private espera!: Phaser.GameObjects.Graphics;

  constructor() {
    super('coral');
  }

  protected pecas() {
    return CANTORES.map((c) => `paciente-${c.bicho}`);
  }

  protected montar() {
    Object.assign(this, { cantores: [], vez: false });
    this.c = new Coral();
    panel(this, 60, 96, W - 120, 108, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.topoG = this.add.container(0, 0).setDepth(41);
    this.espera = this.add.graphics().setDepth(41);
    this.aviso = outlinedText(this, W / 2, 262, '', 46, '#ffffff', TXT.roxoEscuro).setDepth(41);
    CANTORES.forEach((q, i) => {
      const [x, y] = LUGARES[i];
      const g = this.add.graphics();
      g.fillStyle(0x3a2560, 0.35).fillEllipse(0, 8, 214, 58).fillStyle(q.cor, 1).fillEllipse(0, 0, 206, 52).fillStyle(0xffffff, 0.35).fillEllipse(0, -5, 168, 34);
      const luz = this.add.image(0, -ALTO * 0.45, 'brilho').setDisplaySize(400, 400).setTint(q.cor).setAlpha(0);
      const im = this.add.image(0, 4, `mg-paciente-${q.bicho}`).setOrigin(0.5, 1);
      im.setScale(ALTO / im.height);
      const c = this.add.container(x, y, [luz, g, im]).setDepth(10 + y / 1000);
      c.setSize(210, 240).setInteractive({ hitArea: new Phaser.Geom.Rectangle(0, -105, 210, 240), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
      c.on('pointerdown', () => this.tocar(i));
      c.setVisible(q.desde <= 1);
      this.cantores.push(c);
      const s = im.scaleY;
      this.tweens.add({ targets: im, scaleY: s * 1.025, duration: 760 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    this.painel();
  }

  private painel() {
    this.topoG.removeAll(true);
    this.topoG.add(outlinedText(this, 200, 128, `Rodada ${this.c.rodada}`, 32, '#ffffff', TXT.roxoEscuro));
    for (let k = 0; k < CORAL.vidas; k++) this.topoG.add(encaixada(this, 552 + k * 52, 128, 'combina-coracao', 42).setAlpha(k < this.c.vidas ? 1 : 0.2));
    // uma bolinha por nota: enche conforme o jogador repete
    const n = this.c.sequencia.length;
    const passo = Math.min(34, 540 / n);
    const g = this.add.graphics();
    for (let k = 0; k < n; k++) g.fillStyle(k < this.c.pos ? COR.verde : 0xd9c9ef, 1).fillCircle(W / 2 + (k - (n - 1) / 2) * passo, 174, Math.min(11, passo * 0.38));
    this.topoG.add(g);
  }

  protected comecar() {
    this.time.delayedCall(300, () => this.apresentar());
  }

  /** O coral canta a música da rodada; depois é a vez do jogador. */
  private apresentar() {
    if (!this.jogando) return;
    this.vez = false;
    this.painel();
    this.aviso.setText(this.c.contrario ? 'Ouça: vai ser ao contrário!' : 'Ouça...').setColor(this.c.contrario ? TXT.dourado : '#ffffff');
    const r = ritmo(this.c.rodada) * 1000;
    const notas = [...this.c.sequencia];
    notas.forEach((i, k) => this.time.delayedCall(350 + k * r, () => this.jogando && this.soar(i, r)));
    this.time.delayedCall(350 + notas.length * r + 80, () => {
      if (!this.jogando) return;
      this.vez = true;
      this.aviso.setText(this.c.contrario ? 'De trás para a frente!' : 'Sua vez!').setColor(this.c.contrario ? TXT.dourado : '#ffffff');
      this.tweens.add({ targets: this.aviso, scale: 1.15, duration: 140, yoyo: true });
    });
  }

  private soar(i: number, r = 420) {
    const q = CANTORES[i];
    const c = this.cantores[i];
    voz(q.bicho);
    const luz = c.list[0] as Phaser.GameObjects.Image;
    this.tweens.killTweensOf([c, luz]);
    c.setScale(1).setY(LUGARES[i][1]);
    luz.setAlpha(1);
    this.tweens.add({ targets: luz, alpha: 0, duration: Math.min(420, r * 0.95), ease: 'Quad.In' });
    this.tweens.add({ targets: c, scale: 1.14, y: c.y - 14, duration: Math.min(130, r * 0.3), yoyo: true, ease: 'Quad.Out' });
    floatText(this, c.x + (c.x < W / 2 ? 62 : c.x > W / 2 ? -62 : 0), c.y - ALTO - 6, q.fala, '#ffffff', 60);
  }

  private tocar(i: number) {
    if (!this.jogando || !this.vez) return;
    const r = this.c.cantar(i);
    this.soar(i);
    vibrar(10);
    this.responder(r);
  }

  /** O tempo para tocar a próxima nota só corre na vez do jogador. */
  protected passo(s: number) {
    this.espera.clear();
    if (!this.vez) return;
    const r = this.c.esperar(s);
    const parte = Math.max(0, this.c.resta / paciencia(this.c.rodada));
    this.espera.fillStyle(0x3a2560, 0.35).fillRoundedRect(130, 214, W - 260, 14, 7).fillStyle(parte < 0.35 ? 0xff5a6e : COR.verde, 1).fillRoundedRect(130, 214, Math.max(14, (W - 260) * parte), 14, 7);
    if (r) this.responder(r, true);
  }

  private responder(r: Resposta, demorou = false) {
    if (r === 'certo') {
      this.painel();
      return;
    }
    this.vez = false;
    if (r === 'rodada') {
      this.aviso.setText('Bravo!');
      // todas as bolinhas cheias antes de mostrar a rodada nova
      const g = this.topoG.list[this.topoG.length - 1] as Phaser.GameObjects.Graphics;
      const n = this.c.sequencia.length - 1;
      const passo = Math.min(34, 540 / n);
      for (let k = 0; k < n; k++) g.fillStyle(COR.verde, 1).fillCircle(W / 2 + (k - (n - 1) / 2) * passo, 174, Math.min(11, passo * 0.38));
      this.time.delayedCall(380, () => {
        som('entregar');
        confettiFx(this, W / 2, 420, 20, 50);
      });
      const novato = CANTORES.findIndex((q) => q.desde === this.c.rodada);
      if (novato >= 0) this.time.delayedCall(700, () => this.entrar(novato));
      this.time.delayedCall(novato >= 0 ? 1900 : 1000, () => this.apresentar());
      return;
    }
    this.time.delayedCall(260, () => som('erro'));
    vibrar(35);
    this.cameras.main.shake(130, 0.006);
    this.painel();
    if (r === 'errou') {
      this.aviso.setText(demorou ? 'Demorou! De novo...' : 'Errou! De novo...');
      this.time.delayedCall(1100, () => this.apresentar());
      return;
    }
    this.aviso.setText('');
    const n = this.c.completas;
    const falta = CORAL.metas.find((m) => n < m);
    this.time.delayedCall(500, () => this.terminar({
      estrelas: this.c.estrelas(), pontos: n,
      texto: `${n === 1 ? '1 rodada completa' : `${n} rodadas completas`}.${falta ? ` A próxima estrela vem com ${falta}.` : ' O bairro inteiro aplaudiu!'}`,
      socorro: { da: '+1 coração', usar: () => {
        this.c.voltar();
        this.apresentar();
      } },
    }));
  }

  private entrar(i: number) {
    const c = this.cantores[i];
    const y = LUGARES[i][1];
    c.setVisible(true).setY(y - 500).setAlpha(0);
    som('premio');
    this.anuncio('Mais uma voz!', 420, TXT.dourado, 700);
    this.tweens.add({ targets: c, y, alpha: 1, duration: 520, ease: 'Bounce.Out' });
  }
}
