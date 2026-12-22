// O cão que fugiu do quarteirão: ele no esconderijo, latindo, e a plaquinha da busca com o termômetro de quente e frio.
// As regras (quem foge, para onde, quantas vezes escapa) são de src/core/fuga.ts.
import * as Phaser from 'phaser';
import { mundoNaTela } from '../core/cidade';
import { pista } from '../core/fuga';
import { profundidade } from '../core/mundo';
import { ESCONDERIJOS_DA_FUGA, PISTAS, type Fujao } from '../data/fuga';
import { heartsFx } from './fx';
import { outlinedText } from './kit';
import { COR } from './paleta';
import { ESCALA_MASCOTE, sombra, tocar } from './personagens';
import { som, voz } from './som';
import { ALTURA, W } from './tela';

const ACIMA_DE_TUDO = 5100; // junto com os botões da cidade
const NOMES: Record<Fujao, string> = { mascote: 'Ache o Meu filho!', toninho: 'Ache o Toninho!' };
const LARGURA = 316;

export class FujaoNaCidade {
  private sprite: Phaser.GameObjects.Sprite;
  private zona: Phaser.GameObjects.Rectangle;
  private placa: Phaser.GameObjects.Container;
  private barra: Phaser.GameObjects.Graphics;
  private rotulo: Phaser.GameObjects.Text;
  private seta: Phaser.GameObjects.Graphics;
  private nivel = -1;
  private correndo = false;
  private latidos: Phaser.Time.TimerEvent;

  constructor(private cena: Phaser.Scene, readonly quem: Fujao, lugar: number, private livre: () => boolean, aoTocar: () => void, y: number) {
    this.sprite = cena.add.sprite(0, 0, `mundo-${quem}-abanando`).setScale(ESCALA_MASCOTE);
    sombra(cena, this.sprite, 46, 13);
    this.zona = cena.add.rectangle(0, 0, 112, 100, 0, 0).setDepth(4999).setInteractive({ useHandCursor: true });
    this.zona.on('pointerup', () => livre() && !this.correndo && aoTocar());
    this.esconder(lugar);

    // a plaquinha: rosto, nome e o termômetro
    this.placa = cena.add.container(W / 2, y).setDepth(ACIMA_DE_TUDO).setScrollFactor(0);
    const g = cena.add.graphics();
    g.fillStyle(0x000000, 0.22).fillRoundedRect(-LARGURA / 2, -36, LARGURA, 80, 40);
    g.fillStyle(0xffffff, 1).fillRoundedRect(-LARGURA / 2, -42, LARGURA, 80, 40);
    g.fillStyle(COR.roxo, 1).fillRoundedRect(-LARGURA / 2 + 4, -38, LARGURA - 8, 72, 36);
    g.fillStyle(0xffffff, 1).fillCircle(-LARGURA / 2 + 40, -2, 42);
    g.fillStyle(0xf3e7fe, 1).fillCircle(-LARGURA / 2 + 40, -2, 37);
    const rosto = cena.add.image(-LARGURA / 2 + 40, -2, `${quem}-rosto`).setDisplaySize(74, 74);
    this.barra = cena.add.graphics();
    const titulo = outlinedText(cena, 32, -19, NOMES[quem], 23, '#ffffff', '#4a2a78');
    this.rotulo = outlinedText(cena, 104, 13, '', 19, '#ffffff', '#4a2a78');
    this.placa.add([g, rosto, titulo, this.barra, this.rotulo]);
    this.placa.setSize(LARGURA, 84).setInteractive({ useHandCursor: true }).on('pointerup', () => livre() && this.chamar());
    this.placa.setScale(0);
    cena.tweens.add({ targets: this.placa, scale: 1, duration: 320, ease: 'Back.Out' });

    this.seta = cena.add.graphics().setDepth(ACIMA_DE_TUDO).setScrollFactor(0).setVisible(false);
    this.seta.fillStyle(0xffffff, 1).fillTriangle(58, -34, 58, 34, 108, 0).fillStyle(0xff8420, 1).fillTriangle(64, -23, 64, 23, 99, 0);

    this.latidos = cena.time.addEvent({ delay: 3600, loop: true, callback: () => this.latir() });
    cena.events.on('update', this.medir, this);
    cena.events.once('shutdown', () => cena.events.off('update', this.medir, this));
    this.medir();
  }

  private esconder(lugar: number) {
    const p = mundoNaTela(ESCONDERIJOS_DA_FUGA[lugar]);
    tocar(this.sprite.setPosition(p.x, p.y).setDepth(profundidade(p.y)).setFlipX(false).setAlpha(1), `${this.quem}-abanando`);
    this.sprite.anims.timeScale = 1;
    this.zona.setPosition(p.x, p.y - 32);
  }

  /** Quão longe do meio da tela ele está. */
  private medir() {
    const v = this.cena.cameras.main.worldView;
    const p = pista(Phaser.Math.Distance.Between(v.centerX, v.centerY, this.sprite.x, this.sprite.y));
    if (this.seta.visible) this.seta.setPosition(W / 2, ALTURA / 2).setRotation(Math.atan2(this.sprite.y - v.centerY, this.sprite.x - v.centerX));
    if (p.nivel === this.nivel) return;
    const esquentou = this.nivel >= 0 && p.nivel < this.nivel;
    this.nivel = p.nivel;
    this.rotulo.setText(p.nome);
    this.barra.clear();
    const n = PISTAS.length;
    for (let k = 0; k < n; k++) this.barra.fillStyle(k < n - p.nivel ? p.cor : 0x4a2a78, k < n - p.nivel ? 1 : 0.55).fillRoundedRect(-66 + k * 24, 4, 20, 18, 7);
    if (!esquentou || this.placa.scale < 1) return;
    som('tique');
    this.cena.tweens.add({ targets: this.placa, scale: 1.07, duration: 110, yoyo: true });
  }

  /** Tocar na plaquinha chama por ele: o latido vem de um lado, e a seta mostra qual. */
  private chamar() {
    if (this.correndo || this.seta.visible) return;
    voz(this.quem === 'toninho' ? 'cachorro' : 'salsicha');
    this.seta.setVisible(true).setAlpha(1);
    this.medir();
    this.cena.tweens.add({ targets: this.seta, alpha: 0, delay: 1300, duration: 400, onComplete: () => this.seta.setVisible(false) });
  }

  private latir() {
    const { x, y } = this.sprite;
    if (this.correndo || !this.cena.cameras.main.worldView.contains(x, y) || !this.livre()) return;
    voz(this.quem === 'toninho' ? 'cachorro' : 'salsicha');
    const t = outlinedText(this.cena, x + 34, y - 62, 'Au au!', 24, '#ffffff', '#4a2a78').setDepth(4998).setScale(0.5);
    this.cena.tweens.add({ targets: t, scale: 1.1, y: t.y - 18, duration: 320, ease: 'Back.Out' });
    this.cena.tweens.add({ targets: t, alpha: 0, delay: 900, duration: 300, onComplete: () => t.destroy() });
  }

  /** Escapou: dispara pela calçada na direção do próximo canto e some; logo está lá. */
  correr(lugar: number) {
    this.correndo = true;
    som('vento');
    const s = this.sprite;
    const para = mundoNaTela(ESCONDERIJOS_DA_FUGA[lugar]);
    const zero = mundoNaTela({ x: 0, y: 0 });
    // corre no sentido da rua que mais aponta para lá
    const lados = ([['xm', -1, 0], ['xp', 1, 0], ['ym', 0, -1], ['yp', 0, 1]] as const).map(([nome, x, y]) => {
      const p = mundoNaTela({ x, y });
      const v = new Phaser.Math.Vector2(p.x - zero.x, p.y - zero.y).normalize();
      return { nome, v, vale: v.x * (para.x - s.x) + v.y * (para.y - s.y) };
    });
    const { nome, v } = lados.reduce((a, b) => (b.vale > a.vale ? b : a));
    tocar(s, `${this.quem}-andando-${nome}`);
    s.anims.timeScale = 2.4;
    const de = { x: s.x, y: s.y };
    // um movimento só (posição e sumiço juntos): dois terminariam no mesmo quadro e um desfaria o outro
    this.cena.tweens.addCounter({
      from: 0, to: 1, duration: 850, ease: 'Quad.In',
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        s.setPosition(de.x + v.x * 210 * t, de.y + v.y * 210 * t).setAlpha(Math.min(1, (1 - t) * 3));
        s.setDepth(profundidade(s.y));
      },
      onComplete: () => {
        this.esconder(lugar);
        this.correndo = false;
      },
    });
  }

  /** Achado: pulinhos de alegria, corações, e a busca sai da tela. */
  achado(depois: () => void) {
    const s = this.sprite;
    this.correndo = true;
    this.latidos.remove();
    this.zona.destroy();
    som('festa');
    voz(this.quem === 'toninho' ? 'cachorro' : 'salsicha');
    heartsFx(this.cena, s.x, s.y - 50, 9);
    tocar(s, `${this.quem}-brincando`);
    this.cena.tweens.add({ targets: s, y: s.y - 30, duration: 190, yoyo: true, repeat: 3, ease: 'Quad.Out' });
    this.cena.tweens.add({ targets: this.placa, scale: 0, delay: 500, duration: 220, ease: 'Back.In' });
    this.cena.time.delayedCall(1700, () => {
      s.setVisible(false); // a sombra some junto
      this.cena.events.off('update', this.medir, this);
      for (const o of [this.placa, this.seta, s]) o.destroy();
      depois();
    });
  }
}
