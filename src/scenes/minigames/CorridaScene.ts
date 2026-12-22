// Corrida do mascote: o salsicha corre pela calçada; tocar pula, tocar de novo no ar pula mais. Regras em src/core/corrida.ts.
import * as Phaser from 'phaser';
import { Corrida, type NaPista } from '../../core/corrida';
import { CORRIDA } from '../../data/corrida';
import { floatText, smokeFx } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { som, vibrar } from '../../ui/som';
import { ALTURA, FOLGA, W } from '../../ui/tela';
import { CenaMinigame } from './base';

const CHAO = 905; // linha das patas
const CAO_X = 150;
const QUADRO = { w: 363, h: 321, pe: 300 / 321, escala: 0.5 }; // folha mascote-lado
const CASAS = ['rua-casa-amarela', 'rua-predio', 'rua-lojinha', 'rua-casa-azul', 'rua-padaria'];
const ALTURA_CASA: Record<string, number> = { 'rua-casa-amarela': 330, 'rua-predio': 520, 'rua-lojinha': 330, 'rua-casa-azul': 350, 'rua-padaria': 350 };
const ARTE: Record<string, { tex: string; lado: number; desce?: number }> = {
  cone: { tex: 'mg-cone', lado: 84 },
  hidrante: { tex: 'mg-hidrante', lado: 106 },
  lixeira: { tex: 'mg-lixeira', lado: 124 },
  caixas: { tex: 'mg-caixas', lado: 136 },
  arbusto: { tex: 'mg-rua-arbusto', lado: 116 },
  poca: { tex: 'corrida-poca', lado: 136 },
  passaro: { tex: 'mg-passarinho', lado: 96 },
  osso: { tex: 'combina-osso', lado: 58 },
  coracao: { tex: 'combina-coracao', lado: 60 },
};

/** Fila de imagens que anda com a rua e volta para o fim quando sai da tela. */
interface Faixa {
  itens: Phaser.GameObjects.Image[];
  ritmo: number; // parte da velocidade do chão
  largura: number; // tamanho da volta inteira
}

export class CorridaScene extends CenaMinigame {
  private c!: Corrida;
  private cao!: Phaser.GameObjects.Sprite;
  private sombra!: Phaser.GameObjects.Ellipse;
  private faixas: Faixa[] = [];
  private vistos = new Map<number, Phaser.GameObjects.Image>();
  private calcada!: Phaser.GameObjects.TileSprite;
  private rua!: Phaser.GameObjects.TileSprite;
  private carro!: Phaser.GameObjects.Image;
  private placar!: Phaser.GameObjects.Text;
  private ossos!: Phaser.GameObjects.Text;
  private selo!: Phaser.GameObjects.Text;
  private vezes = 1;
  private vidas: Phaser.GameObjects.Image[] = [];
  private estrelas = 0;

  constructor() {
    super('corrida');
  }

  protected pecas() {
    return ['passarinho', 'cone', 'hidrante', 'lixeira', 'caixas', 'rua-arvore', 'rua-arvore-alta', 'rua-poste', 'rua-arbusto', 'rua-banco', 'rua-carro-vermelho', 'rua-carro-turquesa', ...CASAS];
  }

  protected carregar() {
    if (!this.textures.exists('mg-mascote-lado')) this.load.spritesheet('mg-mascote-lado', 'assets/minigames/mascote-lado.webp', { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  protected montar() {
    Object.assign(this, { faixas: [], vistos: new Map(), vidas: [], estrelas: 0, vezes: 1 });
    this.c = new Corrida();
    this.texturas();
    const topo = -FOLGA;
    const ceu = this.add.graphics();
    ceu.fillGradientStyle(0x58bdf2, 0x58bdf2, 0xd9f4ff, 0xd9f4ff, 1).fillRect(0, topo, W, CHAO - topo);
    ceu.fillStyle(0xfff3b8, 0.5).fillCircle(590, 270, 96).fillStyle(0xffe680, 1).fillCircle(590, 270, 62);
    this.faixa([[60, 330, 1], [420, 240, 0.8], [760, 400, 1.15], [1150, 290, 0.9]].map(([x, y, s]) => this.add.image(x, y, 'corrida-nuvem').setScale(s)), 0.06, 1500);
    // bairro ao longe, claro como neblina
    const longe = Array.from({ length: 8 }, (_, k) => {
      const n = CASAS[(k * 2 + 1) % CASAS.length];
      const im = this.add.image(k * 190, CHAO - 60, `mg-${n}`).setOrigin(0.5, 1).setTint(0x9fc3e8).setAlpha(0.75);
      return im.setScale((ALTURA_CASA[n] * 0.62) / im.height);
    });
    this.faixa(longe, 0.22, 8 * 190);
    this.add.rectangle(W / 2, CHAO - 50, W, 60, 0x7fd05a).setOrigin(0.5, 0.5);
    const perto: Phaser.GameObjects.Image[] = [];
    let x = 120;
    CASAS.forEach((n, k) => {
      const a = this.add.image(x - 20, CHAO - 30, k % 2 ? 'mg-rua-arvore' : 'mg-rua-arvore-alta').setOrigin(0.5, 1);
      a.setScale((k % 2 ? 300 : 330) / a.height);
      const im = this.add.image(x + 210, CHAO - 26, `mg-${n}`).setOrigin(0.5, 1);
      im.setScale(ALTURA_CASA[n] / im.height);
      perto.push(a, im);
      x += 400;
    });
    this.faixa(perto, 0.62, x - 120);
    this.calcada = this.add.tileSprite(W / 2, CHAO - 34, W, 92, 'corrida-calcada').setOrigin(0.5, 0);
    this.faixa([0, 1, 2].map((k) => {
      const p = this.add.image(k * 520, CHAO - 18, k === 1 ? 'mg-rua-banco' : 'mg-rua-poste').setOrigin(0.5, 1);
      return p.setScale((k === 1 ? 74 : 300) / p.height);
    }), 1, 1560);
    const fundoDaRua = CHAO + 58;
    this.rua = this.add.tileSprite(W / 2, fundoDaRua, W, 240, 'corrida-rua').setOrigin(0.5, 0);
    this.carro = this.add.image(W + 400, fundoDaRua + 190, 'mg-rua-carro-vermelho').setOrigin(0.5, 1).setDepth(6);
    this.carro.setScale(300 / this.carro.width);
    // gramado da frente, até o pé da tela
    const base = fundoDaRua + 240;
    const frente = this.add.graphics().setDepth(7);
    frente.fillStyle(0xf6efe0, 1).fillRect(0, base, W, 20).fillStyle(0x5fc23e, 1).fillRect(0, base + 18, W, ALTURA);
    this.faixa([0, 1, 2, 3].map((k) => {
      const im = this.add.image(k * 300, base + 116 + (k % 2) * 26, 'mg-rua-arbusto').setOrigin(0.5, 1).setDepth(8);
      return im.setScale((120 + (k % 2) * 40) / im.width);
    }), 1.25, 1200);
    this.sombra = this.add.ellipse(CAO_X, CHAO + 4, 130, 18, 0x3a2560, 0.28).setDepth(9);
    if (!this.anims.exists('mg-galope')) {
      this.anims.create({ key: 'mg-galope', frames: this.anims.generateFrameNumbers('mg-mascote-lado', { start: 0, end: 9 }), frameRate: 20, repeat: -1 });
      this.anims.create({ key: 'mg-esperando', frames: this.anims.generateFrameNumbers('mg-mascote-lado', { start: 12, end: 19 }), frameRate: 12, repeat: -1 });
    }
    this.cao = this.add.sprite(CAO_X, CHAO + 6, 'mg-mascote-lado', 12).setOrigin(0.5, QUADRO.pe).setScale(QUADRO.escala).setDepth(10).play('mg-esperando');
    this.painel();
    this.input.on('pointerdown', () => this.pular());
    this.input.on('pointerup', () => this.c.soltar());
    this.input.keyboard?.on('keydown-SPACE', () => this.pular());
  }

  private texturas() {
    if (this.textures.exists('corrida-poca')) return;
    const g = this.add.graphics();
    g.fillStyle(0x2d86b8, 1).fillEllipse(70, 20, 136, 34).fillStyle(0x58c4ea, 1).fillEllipse(70, 18, 122, 26).fillStyle(0xd3f3ff, 0.9).fillEllipse(48, 13, 38, 7).fillEllipse(92, 22, 20, 4);
    g.generateTexture('corrida-poca', 140, 40).clear();
    g.fillStyle(0xffffff, 0.95).fillCircle(60, 60, 40).fillCircle(105, 46, 46).fillCircle(150, 62, 36).fillRoundedRect(24, 60, 160, 40, 20);
    g.fillStyle(0xd8ecfa, 0.9).fillRoundedRect(34, 84, 140, 14, 7);
    g.generateTexture('corrida-nuvem', 210, 110).clear();
    g.fillStyle(0xd9cbb2, 1).fillRect(0, 0, 120, 92).fillStyle(0xfff6e2, 1).fillRect(2, 0, 116, 72).fillStyle(0xf1e4cb, 1).fillRect(2, 32, 116, 3);
    g.fillStyle(0xe6d8bd, 1).fillRect(0, 74, 120, 8).fillStyle(0xb9a98c, 1).fillRect(0, 84, 120, 8);
    g.generateTexture('corrida-calcada', 120, 92).clear();
    g.fillStyle(0x56607e, 1).fillRect(0, 0, 200, 240).fillStyle(0x626c8b, 1).fillRect(0, 0, 200, 8).fillStyle(0xf4f2ea, 1).fillRoundedRect(40, 112, 120, 12, 5);
    g.generateTexture('corrida-rua', 200, 240).destroy();
  }

  private faixa(itens: Phaser.GameObjects.Image[], ritmo: number, largura: number) {
    this.faixas.push({ itens, ritmo, largura });
  }

  private painel() {
    panel(this, 24, 96, W - 48, 86, COR.fundo, COR.lavandaBorda, 26).setDepth(40);
    for (let k = 0; k < CORRIDA.vidas; k++) this.vidas.push(encaixada(this, 72 + k * 54, 137, 'combina-coracao', 46).setDepth(41));
    this.placar = outlinedText(this, W / 2, 137, '0', 48, '#ffffff', TXT.roxoEscuro).setDepth(41);
    encaixada(this, 556, 137, 'combina-osso', 50).setDepth(41);
    this.ossos = outlinedText(this, 626, 137, '0', 34, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.selo = outlinedText(this, 610, 214, '', 38, TXT.dourado, '#8a4500').setDepth(41);
  }

  protected comecar() {
    this.cao.play('mg-galope');
    this.anuncio('Toque para pular!', 520, '#ffffff', 1400);
  }

  private pular() {
    if (!this.jogando || !this.c.pular()) return;
    som('gerar', this.c.pulos);
    if (this.c.pulos === 1) smokeFx(this, CAO_X - 20, CHAO, 9);
    else this.tweens.add({ targets: this.cao, angle: 360, duration: 380, onComplete: () => this.cao.setAngle(0) });
    this.cao.stop().setFrame(10);
  }

  private desenho(p: NaPista) {
    const a = ARTE[p.tipo];
    const im = this.add.image(0, 0, a.tex).setDepth(p.tipo === 'poca' ? 8 : 11);
    im.setScale(a.lado / Math.max(im.width, im.height));
    im.setOrigin(0.5, p.tipo === 'osso' || p.tipo === 'coracao' ? 0.5 : p.tipo === 'poca' ? 0.35 : p.tipo === 'passaro' ? 0.5 : 1);
    this.vistos.set(p.id, im);
    return im;
  }

  protected passo(s: number) {
    const antes = this.c.x;
    const noAr = this.c.pulos > 0;
    for (const e of this.c.passar(s)) {
      const im = this.vistos.get(e.id);
      if (e.tipo === 'osso' || e.tipo === 'coracao') {
        som(e.tipo === 'osso' ? 'moeda' : 'premio');
        if (e.tipo === 'coracao') floatText(this, CAO_X, CHAO - 170, '+1 vida', '#ffb3c8', 95);
        if (im) this.tweens.add({ targets: im, y: im.y - 70, alpha: 0, duration: 260, onComplete: () => im.destroy() });
        this.vistos.delete(e.id);
      } else if (e.tipo === 'tropeco') {
        som('erro');
        vibrar(40);
        this.cameras.main.shake(140, 0.008);
        floatText(this, CAO_X + 30, CHAO - 150, 'Opa!', '#ffd0d8', 95);
      } else if (e.tipo === 'escapou') {
        som('desfazer');
        floatText(this, CAO_X + 20, CHAO - 150, 'Escapou um!', '#ffd0d8', 95);
      } else this.acabar();
    }
    const dx = this.c.x - antes;
    this.mover(dx);
    // o cachorro
    this.cao.y = CHAO + 6 - this.c.y;
    this.cao.setAlpha(this.c.protegido > 0 && Math.floor(this.c.protegido * 10) % 2 ? 0.45 : 1);
    this.sombra.setScale(Math.max(0.35, 1 - this.c.y / 420), 1);
    if (this.c.pulos > 0) this.cao.setFrame(this.c.vy > 0 ? 10 : 11);
    else if (noAr && this.jogando) {
      this.cao.setAngle(0).play('mg-galope');
      som('toque');
    }
    this.cao.anims.timeScale = this.c.velocidade / CORRIDA.velocidade;
    // o que está na pista
    const vivos = new Set<number>();
    for (const p of this.c.pista) {
      const x = CAO_X + p.x - this.c.x;
      if (x > W + 120) continue; // ainda fora da tela
      vivos.add(p.id);
      const im = this.vistos.get(p.id) ?? this.desenho(p);
      const solto = p.tipo === 'osso' || p.tipo === 'coracao' || p.tipo === 'passaro';
      im.setPosition(x, solto ? CHAO - p.y - p.alto / 2 + Math.sin(this.c.tempo * 5 + p.id) * 4 : CHAO + 8);
    }
    for (const [id, im] of this.vistos) if (!vivos.has(id)) {
      im.destroy();
      this.vistos.delete(id);
    }
    this.placar.setText(`${this.c.pontos}`);
    this.ossos.setText(String(this.c.ossos));
    if (this.c.vezes !== this.vezes) {
      if (this.c.vezes > this.vezes) {
        som('juntar', this.c.vezes * 3);
        floatText(this, CAO_X + 60, CHAO - 210, `Ossinhos x${this.c.vezes}!`, TXT.dourado, 95);
      }
      this.vezes = this.c.vezes;
      this.selo.setText(this.vezes > 1 ? `x${this.vezes}` : '');
      if (this.vezes > 1) this.tweens.add({ targets: this.selo, scale: { from: 1.7, to: 1 }, duration: 260, ease: 'Back.Out' });
    }
    this.aperto(this.c.vidas > 1 ? 1 : 0);
    this.vidas.forEach((v, k) => v.setAlpha(k < this.c.vidas ? 1 : 0.2));
    const e = this.c.estrelas();
    if (e > this.estrelas) {
      this.estrelas = e;
      som('entregar');
      this.anuncio(['', '1 estrela!', '2 estrelas!', '3 estrelas!'][e], 520, TXT.dourado, 700);
    }
  }

  private mover(dx: number) {
    this.calcada.tilePositionX += dx;
    this.rua.tilePositionX += dx;
    for (const f of this.faixas) for (const im of f.itens) {
      im.x -= dx * f.ritmo;
      if (im.x < -300) im.x += f.largura;
    }
    this.carro.x -= dx * 1.5;
    if (this.carro.x < -900) {
      this.carro.setTexture(Math.random() < 0.5 ? 'mg-rua-carro-vermelho' : 'mg-rua-carro-turquesa').setX(W + Phaser.Math.Between(300, 1500));
      this.carro.setScale(300 / this.carro.width);
    }
  }

  private acabar() {
    this.cao.setAlpha(1).setAngle(0).play('mg-esperando');
    this.tweens.add({ targets: this.cao, y: CHAO + 6, duration: 200 });
    const falta = CORRIDA.metas.find((m) => this.c.pontos < m);
    const conta = `${this.c.metros} metros e ${this.c.ossos} ${this.c.ossos === 1 ? 'ossinho' : 'ossinhos'}: ${this.c.pontos} pontos.`;
    this.terminar({ estrelas: this.c.estrelas(), pontos: this.c.pontos, texto: falta ? `${conta} A próxima estrela vem com ${falta}.` : conta, socorro: { da: '+1 coração', usar: () => {
      this.c.voltar();
      this.cao.play('mg-galope');
    } } });
  }
}
