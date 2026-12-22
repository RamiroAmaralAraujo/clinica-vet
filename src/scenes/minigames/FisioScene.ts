// Fisioterapia na bola: arrastar o dedo para os lados mantém o mascote em cima da bola. Regras em src/core/fisio.ts.
import * as Phaser from 'phaser';
import { Equilibrio } from '../../core/fisio';
import { faseDaFisio, FISIO } from '../../data/fisio';
import { floatText, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { barra } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const CHAO = 1090;
const RAIO = 190;
const QUADRO = { w: 399, h: 374, pe: 370 / 374, meio: 0.46, escala: 0.82 }; // folha mascote-equilibrio
const LONGE = RAIO + 236; // altura do focinho acima do meio da bola
const FOCINHO = 172; // quanto o petisco fica à frente das patas

/** O iPhone só entrega a inclinação depois de um "permitir" dado num toque. */
type Permissao = { requestPermission?: () => Promise<string> };

export class FisioScene extends CenaMinigame {
  private e!: Equilibrio;
  private bola!: Phaser.GameObjects.Image;
  private cao!: Phaser.GameObjects.Sprite;
  private sombra!: Phaser.GameObjects.Ellipse;
  private petisco!: Phaser.GameObjects.Container;
  private aviso!: Phaser.GameObjects.Container;
  private topoG!: Phaser.GameObjects.Container;
  private puxador!: Phaser.GameObjects.Container;
  private controle = 0;
  private inclina: number | null = null;
  private visto = -1;
  private achata = 0;

  constructor() {
    super('fisio');
  }

  protected pecas() {
    return ['bola-fisio'];
  }

  protected carregar() {
    if (!this.textures.exists('mg-mascote-equilibrio')) this.load.spritesheet('mg-mascote-equilibrio', 'assets/minigames/mascote-equilibrio.webp', { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  protected montar() {
    Object.assign(this, { controle: 0, inclina: null, visto: -1, achata: 0 });
    this.e = new Equilibrio(faseDaFisio(this.grau));
    this.sombra = this.add.ellipse(W / 2, CHAO + 6, 300, 44, 0x3a2560, 0.3).setDepth(5);
    this.bola = this.add.image(W / 2, CHAO - RAIO, 'mg-bola-fisio').setDepth(10);
    this.bola.setScale((RAIO * 2) / this.bola.width);
    if (!this.anims.exists('mg-equilibrio')) this.anims.create({ key: 'mg-equilibrio', frames: this.anims.generateFrameNumbers('mg-mascote-equilibrio', { start: 0, end: 7 }), frameRate: 12, repeat: -1 });
    this.cao = this.add.sprite(W / 2, CHAO - RAIO * 2, 'mg-mascote-equilibrio', 0).setOrigin(QUADRO.meio, QUADRO.pe).setScale(QUADRO.escala).setDepth(11).play('mg-equilibrio');
    // petisco com o anel que enche enquanto ele alcança
    this.petisco = this.add.container(0, 0).setDepth(14).setVisible(false);
    this.petisco.add([this.add.image(0, 0, 'brilho').setDisplaySize(130, 130).setTint(0xfff0a0), this.add.graphics(), encaixada(this, 0, 0, 'petshop-1', 78)]);
    // vento: avisa de que lado vem o esbarrão
    this.aviso = this.add.container(0, 640).setDepth(14).setVisible(false);
    const g = this.add.graphics();
    for (const [y, w] of [[-34, 70], [0, 110], [34, 80]]) g.fillStyle(0xffffff, 0.95).fillRoundedRect(-w / 2, y - 7, w, 14, 7);
    g.fillStyle(0xffffff, 0.95).fillTriangle(50, -34, 50, 34, 92, 0);
    this.aviso.add(g);
    panel(this, 40, 96, W - 80, 108, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.topoG = this.add.container(0, 0).setDepth(41);
    // trilho do dedo
    const trilho = this.add.graphics().setDepth(20);
    trilho.fillStyle(COR.roxoBorda, 0.85).fillRoundedRect(90, 1184, W - 180, 44, 22).fillStyle(0xffffff, 0.25).fillRoundedRect(W / 2 - 3, 1190, 6, 32, 3);
    this.puxador = this.add.container(W / 2, 1206).setDepth(21);
    const pg = this.add.graphics();
    pg.fillStyle(COR.cianoEscuro, 1).fillCircle(0, 5, 42).fillStyle(COR.ciano, 1).fillCircle(0, 0, 42).fillStyle(0xffffff, 0.35).fillEllipse(-6, -20, 44, 16);
    pg.fillStyle(0xffffff, 1).fillTriangle(-14, -12, -14, 12, -30, 0).fillTriangle(14, -12, 14, 12, 30, 0);
    this.puxador.add(pg);
    this.aoArrastar((p, fase) => {
      this.controle = fase === 'sobe' ? 0 : Phaser.Math.Clamp((p.x - W / 2) / 230, -1, 1);
    });
    this.botaoDeInclinar();
    this.pintar();
    this.posicionar();
  }

  /** Jogar inclinando o aparelho, para quem tem o sensor. */
  private botaoDeInclinar() {
    const sensor = (window as unknown as { DeviceOrientationEvent?: Permissao }).DeviceOrientationEvent;
    if (!sensor || !('ontouchstart' in window)) return;
    const ouvir = (ev: DeviceOrientationEvent) => {
      if (ev.gamma !== null) this.inclina = Phaser.Math.Clamp(ev.gamma / 22, -1, 1);
    };
    const parar = () => window.removeEventListener('deviceorientation', ouvir);
    const b = button(this, 592, 246, 180, 56, 'Inclinar', COR.ciano, COR.cianoEscuro, async () => {
      const ok = !sensor.requestPermission || (await sensor.requestPermission().catch(() => 'denied')) === 'granted';
      if (!ok || !this.sys.isActive()) return;
      window.addEventListener('deviceorientation', ouvir);
      b.setVisible(false);
      floatText(this, W / 2, 330, 'Incline o celular!', '#ffffff', 95);
    }, 24).setDepth(30);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, parar);
  }

  protected comecar() {
    this.anuncio('Arraste para equilibrar!', 420, '#ffffff', 1400);
  }

  private posicionar() {
    const a = this.e.angulo;
    const bx = W / 2 + a * 70; // a bola rola um pouco para o lado da queda
    // murcha, a bola achata; cheia, volta a ser redonda
    this.achata = Phaser.Math.Linear(this.achata, this.e.murcha > 0 ? 1 : 0, 0.12);
    const e = (RAIO * 2) / this.bola.width;
    this.bola.setX(bx).setRotation(a * (1.1 - this.achata)).setScale(e * (1 + this.achata * 0.07), e * (1 - this.achata * 0.1)).setY(CHAO - RAIO * (1 - this.achata * 0.1));
    this.sombra.setX(bx);
    if (this.e.subindo <= 0) this.cao.setPosition(bx + Math.sin(a) * (RAIO - 6), CHAO - RAIO - Math.cos(a) * (RAIO - 6) + this.achata * RAIO * 0.18).setRotation(a);
    this.puxador.x = W / 2 + this.lerControle() * 230;
  }

  private lerControle() {
    return this.controle || (this.inclina ?? 0);
  }

  private pintar() {
    const chave = Math.floor(this.e.tempo * 10) * 100 + this.e.pegos * 10 + this.e.quedas;
    if (chave === this.visto) return;
    this.visto = chave;
    const c = this.e.cfg;
    this.topoG.removeAll(true);
    this.topoG.add([encaixada(this, 96, 136, 'petshop-1', 54), outlinedText(this, 176, 136, `${this.e.pegos}/${c.petiscos}`, 32, '#ffffff', TXT.roxoEscuro)]);
    this.topoG.add(outlinedText(this, W / 2, 136, `${Math.max(0, Math.ceil(c.segundos - this.e.tempo))} s`, 34, '#ffffff', TXT.roxoEscuro));
    for (let k = 0; k < FISIO.quedas; k++) this.topoG.add(encaixada(this, 532 + k * 50, 136, 'combina-coracao', 42).setAlpha(k < FISIO.quedas - this.e.quedas ? 1 : 0.2));
    this.topoG.add(barra(this, W / 2, 180, W - 150, 20, this.e.tempo / c.segundos, COR.ciano));
  }

  protected passo(s: number) {
    const eventos = this.e.passar(s, this.lerControle());
    this.posicionar();
    this.pintar();
    const p = this.e.petisco;
    this.petisco.setVisible(!!p);
    if (p) {
      // onde o focinho dele vai estar quando chegar nessa inclinação
      const [sen, cos] = [Math.sin(p.angulo), Math.cos(p.angulo)];
      this.petisco.setPosition(W / 2 + p.angulo * 70 + sen * LONGE + cos * FOCINHO, CHAO - RAIO - cos * LONGE + sen * FOCINHO + Math.sin(this.time.now / 200) * 5);
      this.petisco.setAlpha(p.resta < 1.2 && Math.floor(p.resta * 8) % 2 ? 0.45 : 1);
      const anel = this.petisco.list[1] as Phaser.GameObjects.Graphics;
      anel.clear().lineStyle(9, 0xffffff, 0.8).strokeCircle(0, 0, 54);
      if (p.perto > 0) anel.lineStyle(9, COR.verde, 1).beginPath().arc(0, 0, 54, -Math.PI / 2, -Math.PI / 2 + (p.perto / FISIO.petisco.segura) * Math.PI * 2).strokePath();
    }
    for (const ev of eventos) this.mostrar(ev);
  }

  private mostrar(ev: string) {
    if (ev === 'aviso') {
      const lado = this.e.esbarrao.lado;
      this.aviso.setVisible(true).setScale(lado, 1).setAlpha(1).setX(lado > 0 ? 90 : W - 90);
      this.tweens.add({ targets: this.aviso, x: this.aviso.x + lado * 26, duration: 160, yoyo: true, repeat: 2 });
      som('vento');
    } else if (ev === 'esbarrao') {
      som('gerar');
      this.tweens.add({ targets: this.aviso, x: W / 2, alpha: 0, duration: 220, onComplete: () => this.aviso.setVisible(false) });
    } else if (ev === 'murchou') {
      som('vento');
      vibrar(25);
      this.anuncio('A bola murchou!', 420, '#ffd0d8', 800);
    } else if (ev === 'encheu') {
      som('juntar', 3);
      floatText(this, W / 2, 470, 'Bola cheia!', '#ffffff', 95);
    } else if (ev === 'petisco') {
      som('moeda');
      vibrar(12);
      heartsFx(this, this.cao.x, this.cao.y - 260, 4);
      floatText(this, this.petisco.x, this.petisco.y - 30, 'Nham!', TXT.dourado, 95);
    } else if (ev === 'caiu') {
      som('erro');
      vibrar(40);
      const lado = this.cao.x >= W / 2 ? 1 : -1;
      this.aviso.setVisible(false);
      this.cao.stop().setFrame(8);
      floatText(this, this.cao.x, this.cao.y - 260, 'Opa!', '#ffd0d8', 95);
      this.tweens.add({ targets: this.cao, x: W / 2 + lado * 262, y: CHAO + 20, rotation: 0, duration: 420, ease: 'Bounce.Out' });
      if (this.e.quedas < FISIO.quedas) this.tweens.add({
        targets: this.cao, x: W / 2, y: CHAO - RAIO * 2 + 6, delay: 800, duration: 460, ease: 'Back.Out',
        onComplete: () => this.cao.play('mg-equilibrio'),
      });
    } else if (ev === 'fim') {
      const est = this.e.estrelas();
      if (est) {
        som('entregar');
        this.tweens.add({ targets: this.cao, y: this.cao.y - 50, duration: 180, yoyo: true, repeat: 1 });
        heartsFx(this, this.cao.x, this.cao.y - 240, 8);
      }
      const petiscos = `${this.e.pegos} de ${this.e.cfg.petiscos} petiscos`;
      this.terminar({ estrelas: est, texto: est ? `Sessão completa: ${petiscos}${this.e.quedas ? '' : ' e nenhuma queda'}!` : this.e.quedas >= FISIO.quedas ? 'Ele cansou de escorregar. Puxe aos poucos, sempre para o lado contrário!' : `Ele comeu só ${petiscos}: precisa de metade. Incline até eles!`,
        socorro: { da: this.e.quedas >= FISIO.quedas ? '+1 coração' : '+12 segundos', usar: () => {
          this.e.voltar();
          this.visto = -1;
          this.cao.play('mg-equilibrio');
        } } });
    }
  }
}
