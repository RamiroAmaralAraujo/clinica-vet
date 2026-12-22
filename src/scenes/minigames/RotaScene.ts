// Rota dos dados: virar as chaves para cada pacote chegar ao servidor da cor dele. Regras em src/core/rota.ts.
import * as Phaser from 'phaser';
import { RotaDosDados, type No, type Pacote } from '../../core/rota';
import { faseDaRota, ROTA, SERVIDORES } from '../../data/rota';
import { confettiFx, floatText } from '../../ui/fx';
import { hudPill, outlinedText } from '../../ui/kit';
import { monitor } from '../../ui/monitor';
import { TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const JANELA = { x: 26, y: 202, w: W - 52, h: 960 };
const AREA = { x: JANELA.x + 14, y: JANELA.y + 146, w: JANELA.w - 28, h: 640 };

interface Chave { c: Phaser.GameObjects.Container; no: No }

export class RotaScene extends CenaMinigame {
  private r!: RotaDosDados;
  private chaves: Chave[] = [];
  private servidores = new Map<number, Phaser.GameObjects.Container>();
  private pacotes = new Map<number, Phaser.GameObjects.Container>();
  private cabos!: Phaser.GameObjects.Graphics;
  private vidas: Phaser.GameObjects.Image[] = [];
  private conta!: Phaser.GameObjects.Text;
  private roteador!: Phaser.GameObjects.Image;

  constructor() {
    super('rota');
  }

  protected pecas() {
    return ['servidor', 'roteador', 'pacote'];
  }

  protected montar() {
    Object.assign(this, { chaves: [], servidores: new Map(), pacotes: new Map(), vidas: [] });
    this.r = new RotaDosDados(faseDaRota(this.grau), this.fase);
    monitor(this, JANELA.x, JANELA.y, JANELA.w, JANELA.h, 'rede.ts');
    hudPill(this, 26, 146, 176).setDepth(40);
    for (let k = 0; k < ROTA.vidas; k++) this.vidas.push(this.add.image(64 + k * 50, 146, 'combina-coracao').setDisplaySize(44, 44).setDepth(41));
    this.conta = outlinedText(this, 450, 146, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.cabos = this.add.graphics().setDepth(2);
    const topo = this.pos(this.r.entrada);
    this.roteador = this.add.image(topo.x, topo.y - 36, 'mg-roteador').setDepth(12);
    this.roteador.setScale(118 / Math.max(this.roteador.width, this.roteador.height)).setData('s', this.roteador.scale);
    for (const s of this.r.servidores) this.porServidor(s);
    for (const n of this.r.chaves) this.porChave(n);
    this.desenharCabos();
    this.atualizar();
  }

  protected comecar() {
    this.anuncio('Toque nas chaves!', 560);
  }

  private pos(p: { x: number; y: number }) {
    return { x: AREA.x + p.x * AREA.w, y: AREA.y + p.y * AREA.h };
  }

  private porServidor(s: No) {
    const p = this.pos(s);
    const d = SERVIDORES[s.cor];
    const larg = Math.min(128, AREA.w / this.r.servidores.length - 8);
    const g = this.add.graphics();
    g.fillStyle(d.borda, 1).fillRoundedRect(-larg / 2, -14, larg, 142, 20).fillStyle(d.cor, 1).fillRoundedRect(-larg / 2 + 5, -9, larg - 10, 130, 16);
    const img = this.add.image(0, 40, 'mg-servidor');
    img.setScale(Math.min((larg - 14) / img.width, 90 / img.height));
    const t = outlinedText(this, 0, 104, d.nome, 20, '#ffffff', '#2b1e38');
    if (t.width > larg - 8) t.setScale((larg - 8) / t.width);
    this.servidores.set(s.id, this.add.container(p.x, p.y, [g, img, t]).setDepth(10));
  }

  private porChave(n: No) {
    const p = this.pos(n);
    const g = this.add.graphics();
    g.fillStyle(0x1b1038, 0.5).fillCircle(0, 5, 45).fillStyle(0xffffff, 1).fillCircle(0, 0, 44).fillStyle(0x6e4592, 1).fillCircle(0, 0, 37);
    const seta = this.add.graphics();
    seta.lineStyle(12, 0xffe14d, 1).lineBetween(0, -20, 0, 10).fillStyle(0xffe14d, 1).fillTriangle(-19, 6, 19, 6, 0, 30);
    const c = this.add.container(p.x, p.y, [g, seta]).setDepth(14).setSize(112, 112).setData('seta', seta);
    c.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      if (!this.jogando || !this.r.virar(n.id)) return;
      som('toque');
      vibrar(6);
      this.apontar(n, seta, true);
      this.tweens.add({ targets: c, scale: { from: 0.86, to: 1 }, duration: 150, ease: 'Back.Out' });
      this.desenharCabos();
    });
    this.apontar(n, seta);
    this.chaves.push({ c, no: n });
  }

  /** A seta gira para o cabo por onde o próximo pacote vai. */
  private apontar(n: No, seta: Phaser.GameObjects.Graphics, anima = false) {
    const a = this.pos(n);
    const b = this.pos(this.r.nos[n.filhos![n.lado]]);
    const angulo = Phaser.Math.RadToDeg(Math.atan2(b.y - a.y, b.x - a.x)) - 90;
    this.tweens.killTweensOf(seta);
    if (anima) this.tweens.add({ targets: seta, angle: angulo, duration: 130, ease: 'Quad.Out' });
    else seta.setAngle(angulo);
  }

  /** O cabo aberto brilha; o fechado fica apagado. */
  private desenharCabos() {
    const g = this.cabos.clear();
    const linha = (a: { x: number; y: number }, b: { x: number; y: number }, viva: boolean) => {
      g.lineStyle(22, 0x0e0a22, 1).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(12, viva ? 0x42c9e0 : 0x4a4278, 1).lineBetween(a.x, a.y, b.x, b.y);
      if (viva) g.lineStyle(4, 0xd9fbff, 0.9).lineBetween(a.x, a.y, b.x, b.y);
    };
    linha(this.pos(this.r.entrada), this.pos(this.r.nos[0]), true);
    for (const viva of [false, true]) for (const n of this.r.chaves) n.filhos!.forEach((f, k) => {
      if ((k === n.lado) === viva) linha(this.pos(n), this.pos(this.r.nos[f]), viva);
    });
  }

  private atualizar() {
    this.vidas.forEach((v, k) => v.setAlpha(k < this.r.vidas - this.r.erros ? 1 : 0.22));
    this.conta.setText(`Entregues: ${this.r.certos} de ${this.r.cfg.pacotes}`);
    this.aperto(this.r.vidas - this.r.erros === 1 ? 0 : 1);
  }

  private nascer(p: Pacote) {
    const d = SERVIDORES[p.cor];
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 35).fillStyle(d.borda, 1).fillCircle(0, 0, 32).fillStyle(d.cor, 1).fillCircle(0, 0, 28);
    const img = this.add.image(0, 0, 'mg-pacote');
    img.setScale(42 / Math.max(img.width, img.height));
    const partes: Phaser.GameObjects.GameObject[] = [g, img];
    if (p.urgente) partes.push(outlinedText(this, 26, -28, '!', 40, '#ffe14d', '#8a1b1b'));
    const q = this.pos(this.r.lugar(p));
    const c = this.add.container(q.x, q.y, partes).setDepth(20);
    this.tweens.add({ targets: c, scale: { from: 0.2, to: p.urgente ? 1.12 : 1 }, duration: 200, ease: 'Back.Out' });
    this.tweens.add({ targets: this.roteador, scale: { from: this.roteador.getData('s') * 1.14, to: this.roteador.getData('s') }, duration: 200 });
    this.pacotes.set(p.id, c);
  }

  protected passo(s: number) {
    const ev = this.r.passo(s);
    for (const e of ev) {
      if (e.tipo === 'saiu') {
        this.nascer(e.pacote);
        som(e.pacote.urgente ? 'vento' : 'tique');
        continue;
      }
      const c = this.pacotes.get(e.pacote.id);
      this.pacotes.delete(e.pacote.id);
      const serv = this.servidores.get(e.servidor)!;
      if (c) this.tweens.add({ targets: c, y: c.y + 36, scale: 0, duration: 180, onComplete: () => c.destroy() });
      if (e.certo) {
        som('moeda');
        this.tweens.add({ targets: serv, scale: { from: 1.12, to: 1 }, duration: 200, ease: 'Back.Out' });
        if (this.r.seguidos % 5 === 0) this.combo(this.r.seguidos, serv.x, serv.y - 60);
      } else {
        som('erro');
        vibrar(45);
        this.cameras.main.shake(160, 0.007);
        floatText(this, Phaser.Math.Clamp(serv.x, 150, W - 150), serv.y - 60, 'Servidor errado!', '#ffb3bf', 92);
        this.tweens.add({ targets: serv, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => serv.setAngle(0) });
      }
    }
    for (const p of this.r.pacotes) {
      const q = this.pos(this.r.lugar(p));
      this.pacotes.get(p.id)?.setPosition(q.x, q.y);
    }
    if (!ev.length) return;
    this.atualizar();
    if (this.r.acabou) this.fim();
  }

  private fim() {
    const { r } = this;
    if (r.perdeu) {
      return this.terminar({
        estrelas: 0, texto: `A rede caiu depois de ${r.certos} entregas. Olhe a cor assim que o pacote sai e já prepare as chaves!`,
        socorro: { da: 'mais um erro permitido', usar: () => {
          this.pacotes.forEach((c) => c.destroy());
          this.pacotes.clear();
          r.socorrer();
          this.atualizar();
        } },
      });
    }
    confettiFx(this, W / 2, 520, 40, 60);
    this.terminar({ estrelas: r.estrelas(), texto: r.erros ? `${r.certos} pacotes entregues e ${r.erros} ${r.erros === 1 ? 'perdido' : 'perdidos'}. Maior sequência: ${r.melhor}!` : `Os ${r.certos} pacotes chegaram certinhos. Internet voando!` });
  }
}
