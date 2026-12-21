// Menu principal: a Fabrine recebe o jogador e cada minigame tem um ícone para entrar.
// O topo mostra o capítulo da história; os minigames ficam todos livres aqui.
import * as Phaser from 'phaser';
import { faseAtual } from '../core/combina';
import type { Game } from '../core/Game';
import { writeSave } from '../core/save';
import { FASES } from '../data/combina';
import { texturaDaClinica } from '../data/reforma';
import { CAPITULOS } from '../data/historia';
import { FONT, goTo, hudPill, iconButton, outlinedText, preloadAssets, ribbon } from '../ui/kit';
import { COR, TXT } from '../ui/paleta';

const W = 720;
const H = 1280;

interface Cartao {
  nome: string;
  info: string;
  icone?: string; // sem ícone = "Em breve"
  novo?: boolean;
  abrir?: () => void;
}

export class MenuScene extends Phaser.Scene {
  private g!: Game;

  constructor() {
    super('menu');
  }

  init() {
    this.g = this.registry.get('game');
  }

  preload() {
    // barrinha de carregamento (só aparece na primeira abertura, depois fica tudo em cache)
    const barra = this.add.graphics();
    const txt = this.add.text(W / 2, H / 2 - 50, 'Carregando...', { fontFamily: FONT, fontSize: '30px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0.5);
    this.load.on('progress', (v: number) => {
      barra.clear();
      barra.fillStyle(COR.lavandaMedia, 1).fillRoundedRect(160, H / 2, 400, 26, 13);
      barra.fillStyle(COR.roxo, 1).fillRoundedRect(160, H / 2, Math.max(26, 400 * v), 26, 13);
    });
    this.load.once('complete', () => {
      barra.destroy();
      txt.destroy();
    });
    preloadAssets(this);
  }

  create() {
    this.cameras.main.fadeIn(220, 243, 231, 254);
    const s = this.g.state;

    // fundo: fim de tarde no bairro; a clínica só aparece depois que a história chega nela
    const cap = this.g.chapter();
    const sky = this.add.graphics();
    sky.fillGradientStyle(0xffd9a0, 0xffd9a0, 0xb48fe0, 0xb48fe0, 1).fillRect(0, 0, W, 660);
    if (this.textures.exists('fundo-bairro')) this.add.image(W / 2, H / 2, 'fundo-bairro').setDisplaySize(W, H);
    for (let i = 0; i < 3; i++) {
      const c = this.add.image(Phaser.Math.Between(0, W), 60 + i * 60, 'fumaca').setAlpha(0.6).setScale(1.4 - i * 0.3);
      this.tweens.add({ targets: c, x: c.x + W + 200, duration: 40000 + i * 9000, repeat: -1, onRepeat: () => (c.x = -150) });
    }
    if (cap >= 2) this.add.image(470, 410, cap === 2 ? 'cena-clinica-venda' : texturaDaClinica(s.reforma.length)).setDisplaySize(580, 580);
    const veil = this.add.graphics();
    veil.fillGradientStyle(0x4a2d78, 0x4a2d78, 0x4a2d78, 0x4a2d78, 0, 0, 1, 1).fillRect(0, 500, W, 150);
    veil.fillGradientStyle(0x4a2d78, 0x4a2d78, 0x2c1a4e, 0x2c1a4e, 1).fillRect(0, 650, W, H - 650);

    // topo: moedas (carteira única de todos os minigames) e ajustes
    hudPill(this, 52, 52, 170);
    this.add.image(42, 52, 'hud-moeda').setDisplaySize(62, 62);
    outlinedText(this, 126, 52, String(s.coins), 28, TXT.texto, '#ffffff');
    iconButton(this, 668, 52, 'engrenagem', () => window.dispatchEvent(new CustomEvent('open-menu')));

    // título e faixa com o capítulo da história
    const titulo = outlinedText(this, W / 2, 146, 'Clínica Vet', 78, '#ffffff', TXT.roxoEscuro);
    titulo.setScale(0);
    this.tweens.add({ targets: titulo, scale: 1, duration: 450, ease: 'Back.Out' });
    const capDef = CAPITULOS[cap - 1];
    const faixa = this.add.container(W / 2, 228);
    const rotulo = `Capítulo ${cap}: ${capDef.titulo}`;
    faixa.add([ribbon(this, Math.max(360, rotulo.length * 17 + 80), 54, COR.ciano, COR.cianoEscuro), outlinedText(this, 0, -2, rotulo, 26, '#ffffff', TXT.cianoEscuro)]);
    faixa.setScale(0);
    this.tweens.add({ targets: faixa, scale: 1, duration: 380, delay: 250, ease: 'Back.Out' });

    // Fabrine dando oi, com balão que muda conforme a história
    const fab = this.add.image(-200, 648, 'fabrine').setOrigin(0.5, 1);
    fab.setScale(380 / fab.height);
    this.tweens.add({ targets: fab, x: 165, duration: 500, ease: 'Back.Out', delay: 100 });
    this.tweens.add({ targets: fab, scaleY: fab.scaleY * 1.015, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 600 });
    const falas = ['Hoje tem visita a domicílio. Vamos?', 'Falta pouco para comprar a clínica!', 'A reforma está a todo vapor!', 'A clínica está linda. Bora atender?'];
    const balao = this.add.container(500, 330);
    const bg = this.add.graphics();
    const bw = 330;
    const bh = 110;
    bg.fillStyle(0x000000, 0.2).fillRoundedRect(-bw / 2, -bh / 2 + 8, bw, bh, 28);
    bg.fillStyle(COR.roxoBorda, 1).fillRoundedRect(-bw / 2 - 4, -bh / 2 - 4, bw + 8, bh + 10, 30);
    bg.fillStyle(0xfff8ec, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 28);
    bg.fillStyle(0xfff8ec, 1).fillTriangle(-bw / 2 + 6, 6, -bw / 2 + 6, 40, -bw / 2 - 36, 44);
    const fala = this.add
      .text(0, 0, falas[cap - 1], { fontFamily: FONT, fontSize: '27px', color: TXT.texto, fontStyle: 'bold', align: 'center', wordWrap: { width: bw - 40 } })
      .setOrigin(0.5);
    balao.add([bg, fala]).setScale(0);
    this.tweens.add({ targets: balao, scale: 1, duration: 320, delay: 550, ease: 'Back.Out' });

    this.mascote();

    // cartões dos minigames (2 colunas)
    const combina = s.combina;
    const estrelas = combina.estrelas.reduce((a, b) => a + b, 0);
    const cartoes: Cartao[] = [
      { nome: cap <= 2 ? 'Atendimentos' : 'Clínica', info: `Nível ${s.level}  ·  Capítulo ${cap}`, icone: 'icone-clinica', abrir: () => goTo(this, 'board') },
      {
        nome: 'Combina Pet',
        info: `Fase ${faseAtual(combina, FASES.length)}  ·  ★ ${estrelas}/${FASES.length * 3}`,
        icone: 'icone-combina',
        novo: estrelas === 0,
        abrir: () => goTo(this, 'combina'),
      },
      { nome: 'Em breve', info: 'Novo minigame' },
      { nome: 'Em breve', info: 'Novo minigame' },
    ];
    const cw = 316;
    const ch = 300;
    const gx = (W - cw * 2) / 3;
    cartoes.forEach((c, k) => {
      const x = gx + (k % 2) * (cw + gx);
      const y = 660 + Math.floor(k / 2) * (ch + 26);
      this.cartao(c, x, y, cw, ch, k);
    });
  }

  /** Mascote da clínica (salsicha na bola, animado no Blender). Tocar nele faz ele comemorar. */
  private mascote() {
    if (!this.anims.exists('mascote-parado')) {
      this.anims.create({ key: 'mascote-parado', frames: this.anims.generateFrameNumbers('mascote-parado', {}), frameRate: 16, repeat: -1 });
      this.anims.create({ key: 'mascote-feliz', frames: this.anims.generateFrameNumbers('mascote-feliz', {}), frameRate: 16 });
    }
    const m = this.add.sprite(610, 545, 'mascote-parado').setDisplaySize(230, 230).play('mascote-parado');
    m.setInteractive({ useHandCursor: true });
    m.on('pointerup', () => {
      if (m.anims.currentAnim?.key === 'mascote-feliz') return;
      m.play('mascote-feliz').once('animationcomplete', () => m.play('mascote-parado'));
    });
    // de vez em quando ele comemora sozinho
    this.time.addEvent({ delay: 6000, loop: true, callback: () => m.anims.currentAnim?.key === 'mascote-parado' && m.emit('pointerup') });
  }

  private cartao(c: Cartao, x: number, y: number, w: number, h: number, k: number) {
    const box = this.add.container(x + w / 2, y + h / 2);
    const livre = !!c.icone;
    // cartão creme com moldura roxa (o mesmo desenho dos pop-ups); os bloqueados ficam apagados
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.3).fillRoundedRect(-w / 2, -h / 2 + 10, w, h, 36);
    bg.fillStyle(livre ? COR.roxoBorda : 0x3a2460, 1).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 36);
    bg.fillStyle(livre ? COR.roxo : 0x54397e, 1).fillRoundedRect(-w / 2, -h / 2, w, h - 2, 36);
    bg.fillStyle(livre ? 0xfff8ec : 0x6a4d96, 1).fillRoundedRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 22, 28);
    if (livre) bg.fillStyle(0xf3e6d2, 1).fillRoundedRect(-w / 2 + 9, h / 2 - 88, w - 18, 75, { tl: 0, tr: 0, bl: 28, br: 28 });
    box.add(bg);
    if (c.icone) {
      const ic = this.add.image(0, -h / 2 + 118, c.icone).setDisplaySize(200, 200);
      box.add(ic);
      this.tweens.add({ targets: ic, y: ic.y - 6, duration: 1300 + k * 150, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    } else {
      // cadeado desenhado
      const cad = this.add.graphics();
      cad.lineStyle(14, 0x9b82c4, 1).beginPath().arc(0, -h / 2 + 108, 30, Math.PI, 0).strokePath();
      cad.fillStyle(0x9b82c4, 1).fillRoundedRect(-46, -h / 2 + 106, 92, 70, 14);
      cad.fillStyle(0x6a4d96, 1).fillCircle(0, -h / 2 + 134, 9).fillRect(-4, -h / 2 + 134, 8, 22);
      box.add(cad);
    }
    const nome = this.add.text(0, h / 2 - 66, c.nome, { fontFamily: FONT, fontSize: '32px', color: livre ? TXT.roxoEscuro : '#cbb8ea', fontStyle: 'bold' }).setOrigin(0.5);
    const info = this.add.text(0, h / 2 - 32, c.info, { fontFamily: FONT, fontSize: '21px', color: livre ? '#7a4a12' : '#b39fd6', fontStyle: 'bold' }).setOrigin(0.5);
    box.add([nome, info]);
    if (c.novo) {
      const fita = this.add.container(w / 2 - 40, -h / 2 + 14).setAngle(12);
      const fg = this.add.graphics();
      fg.fillStyle(COR.cianoEscuro, 1).fillRoundedRect(-48, -16, 96, 36, 18);
      fg.fillStyle(COR.ciano, 1).fillRoundedRect(-48, -18, 96, 34, 17);
      fita.add([fg, outlinedText(this, 0, -1, 'NOVO', 22, '#ffffff', TXT.cianoEscuro)]);
      box.add(fita);
      this.tweens.add({ targets: fita, scale: 1.12, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    box.setScale(0);
    this.tweens.add({ targets: box, scale: 1, duration: 380, delay: 200 + k * 90, ease: 'Back.Out' });
    box.setSize(w, h).setInteractive({ useHandCursor: true });
    box.on('pointerdown', () => this.tweens.add({ targets: box, scale: 0.95, duration: 80 }));
    box.on('pointerout', () => this.tweens.add({ targets: box, scale: 1, duration: 80 }));
    box.on('pointerup', () => {
      this.tweens.add({ targets: box, scale: 1, duration: 120, ease: 'Back.Out' });
      if (c.abrir) {
        writeSave(this.g.state);
        c.abrir();
      } else this.aviso('Novos minigames chegam em breve!');
    });
  }

  private aviso(msg: string) {
    const c = this.add.container(W / 2, 1200).setDepth(90);
    const t = outlinedText(this, 0, 0, msg, 26, '#ffffff', TXT.contorno);
    const g = this.add.graphics();
    g.fillStyle(COR.texto, 0.85).fillRoundedRect(-t.width / 2 - 24, -30, t.width + 48, 60, 30);
    c.add([g, t]).setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, y: c.y - 40, delay: 1300, duration: 350, onComplete: () => c.destroy() });
  }
}
