// Bandagem colorida: puxar cada faixa de uma ponta à outra, sem cruzar, até cobrir a pata. Regras em src/core/bandagem.ts.
import * as Phaser from 'phaser';
import { Bandagem } from '../../core/bandagem';
import { faseDaBandagem } from '../../data/bandagem';
import { PATIENTS } from '../../data/patients';
import { confettiFx, floatText, heartsFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const CORES = [0xff4d78, 0x2f9bff, 0xffc21f, 0x35c95c, 0x9a5cf0, 0xff8a2a, 0x1fc9c4];
const CLARAS = [0xffa3ba, 0x9fd1ff, 0xffe694, 0x9ff0b2, 0xd3b5ff, 0xffc797, 0x9cf2ee];
const PELO = 0xffe3c4;
const ponto = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

export class BandagemScene extends CenaMinigame {
  private b!: Bandagem;
  private L = 100;
  private x0 = 0;
  private y0 = 0;
  /** O pé aponta para a esquerda nas fases pares. */
  private espelho = false;
  private faixas!: Phaser.GameObjects.Graphics;
  private marcas: Phaser.GameObjects.Graphics[] = [];
  private pet!: Phaser.GameObjects.Image;
  private recado!: Phaser.GameObjects.Text;
  private conta!: Phaser.GameObjects.Text;
  private rolo!: Phaser.GameObjects.Text;
  private ultima = -1;
  private fim = false;

  constructor() {
    super('bandagem');
  }

  protected pecas() {
    return [];
  }

  protected montar() {
    Object.assign(this, { marcas: [], ultima: -1, fim: false });
    const cfg = faseDaBandagem(this.grau);
    this.b = new Bandagem(cfg, this.fase);
    this.espelho = this.fase % 2 === 0;
    const { colunas, linhas } = this.b;
    this.L = Math.min(116, Math.floor(600 / colunas), Math.floor(800 / linhas));
    const L = this.L;
    this.x0 = (W - colunas * L) / 2 + (this.espelho ? 1 : -1) * L * 0.2; // sobra lugar para os dedinhos
    this.y0 = 650 - (linhas * L) / 2;
    panel(this, 60, 96, W - 120, 96, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.recado = outlinedText(this, W / 2, 126, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, W / 2, 165, '', 23, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.rolo = outlinedText(this, W / 2, 1106, '', 26, '#ffffff', TXT.contorno).setDepth(30);

    this.pata();
    this.faixas = this.add.graphics().setDepth(6);
    this.b.pontas.forEach((par, f) => par.forEach((c) => this.marcas.push(this.marca(f, c))));

    // o dono da pata espera no canto livre, em cima do pé
    const livre = (colunas - cfg.perna.largura) * L;
    const alto = cfg.perna.altura * L;
    const lado = Math.min(livre + 40, alto, 260);
    const px = this.espelho ? this.x0 + livre / 2 - 6 : this.x0 + colunas * L - livre / 2 + 6;
    this.pet = this.add.image(px, this.y0 + alto - 26, PATIENTS[(this.fase * 13 + 4) % PATIENTS.length].sprite).setOrigin(0.5, 1).setDisplaySize(lado, lado).setDepth(5);

    button(this, W / 2 - 128, 1172, 236, 78, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    button(this, W / 2 + 128, 1172, 236, 78, 'Limpar', COR.roxo, COR.roxoBorda, () => {
      if (!this.jogando || this.fim) return;
      this.b.limpar();
      this.ultima = -1;
      som('desfazer');
      this.desenhar();
    }, 28).setDepth(30);
    this.desenhar();
    this.aoArrastar((p, m) => this.arrastar(p, m));
  }

  private meio(casa: number) {
    const c = casa % this.b.colunas;
    return ponto(this.x0 + ((this.espelho ? this.b.colunas - 1 - c : c) + 0.5) * this.L, this.y0 + (Math.floor(casa / this.b.colunas) + 0.5) * this.L);
  }

  /** A pata: todas as casas emendadas, com os dedinhos na frente. */
  private pata() {
    const { b, L } = this;
    const g = this.add.graphics().setDepth(3);
    const s = this.espelho ? -1 : 1;
    const bico = b.casas.filter((c) => c % b.colunas === b.colunas - 1).map((c) => this.meio(c));
    const camada = (cor: number, a: number, d: number, dy = 0) => {
      g.fillStyle(cor, a);
      for (const c of b.casas) {
        const p = this.meio(c);
        g.fillRoundedRect(p.x - L / 2 - d, p.y - L / 2 - d + dy, L + d * 2, L + d * 2, Math.min(30, d + 14));
      }
      for (const p of bico) g.fillCircle(p.x + s * L * 0.42, p.y + dy, L * 0.44 + d);
    };
    camada(0x1b1038, 0.3, 22, 16);
    camada(0x4a2a6a, 1, 22);
    camada(PELO, 1, 14);
    // unhas
    for (const p of bico) g.fillStyle(0x8a5a3c, 1).fillEllipse(p.x + s * (L * 0.86 + 6), p.y + 4, 20, 13);
    for (const c of b.casas) {
      const p = this.meio(c);
      g.fillStyle(0xfff6e8, 1).fillRoundedRect(p.x - L / 2 + 4, p.y - L / 2 + 4, L - 8, L - 8, 18);
    }
  }

  /** Rolinho de bandagem na ponta, com um desenho para não depender só da cor. */
  private marca(f: number, casa: number) {
    const { x, y } = this.meio(casa);
    const g = this.add.graphics({ x, y }).setDepth(8);
    const r = this.L * 0.36;
    g.fillStyle(0x4a2a6a, 1).fillCircle(0, 0, r + 5).fillStyle(CORES[f], 1).fillCircle(0, 0, r).fillStyle(0xffffff, 0.35).fillEllipse(0, -r * 0.5, r * 1.2, r * 0.6);
    const q = r * 0.52;
    const roda = (n: number, dentro: number, giro = -Math.PI / 2) => Array.from({ length: n }, (_, i) => ponto(Math.cos(giro + (i * 2 * Math.PI) / n) * (i % 2 ? q * dentro : q), Math.sin(giro + (i * 2 * Math.PI) / n) * (i % 2 ? q * dentro : q)));
    g.fillStyle(0xffffff, 1);
    if (f === 0) g.fillCircle(-q * 0.42, -q * 0.25, q * 0.5).fillCircle(q * 0.42, -q * 0.25, q * 0.5).fillTriangle(-q * 0.86, 0, q * 0.86, 0, 0, q * 0.95);
    else if (f === 1) g.fillCircle(0, 0, q * 0.82);
    else if (f === 2) g.fillPoints(roda(10, 0.48), true);
    else if (f === 3) g.fillRoundedRect(-q * 0.75, -q * 0.75, q * 1.5, q * 1.5, 5);
    else if (f === 4) g.fillPoints(roda(4, 1), true);
    else if (f === 5) g.fillTriangle(0, -q * 0.95, q * 0.95, q * 0.7, -q * 0.95, q * 0.7);
    else g.fillRect(-q * 0.28, -q * 0.9, q * 0.56, q * 1.8).fillRect(-q * 0.9, -q * 0.28, q * 1.8, q * 0.56);
    return g;
  }

  protected comecar() {
    this.anuncio('Cubra a pata toda!', this.y0 - 6, '#ffffff', 1200);
  }

  private desenhar() {
    const { b, L } = this;
    const g = this.faixas.clear();
    b.caminhos.forEach((c, f) => {
      if (c.length < 2) return;
      const ps = c.map((k) => this.meio(k));
      const fita = (larg: number, cor: number) => {
        g.lineStyle(larg, cor, 1).strokePoints(ps, false).fillStyle(cor, 1);
        for (const p of ps) g.fillCircle(p.x, p.y, larg / 2);
      };
      fita(L * 0.76, 0x4a2a6a);
      fita(L * 0.76 - 10, CORES[f]);
      // trama da bandagem
      g.lineStyle(4, CLARAS[f], 0.85);
      const m = L * 0.24;
      for (let k = 1; k < ps.length; k++) {
        const [p, q] = [ps[k - 1], ps[k]];
        const [ux, uy] = [(q.x - p.x) / L, (q.y - p.y) / L];
        for (const t of [0.3, 0.7]) {
          const [x, y] = [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t];
          g.lineBetween(x - uy * m - ux * 8, y - ux * m - uy * 8, x + uy * m + ux * 8, y + ux * m + uy * 8);
        }
      }
    });
    this.contarLimite(this.rolo, b.limite, b.gestos);
    const falta = b.casas.length - b.cobertas;
    const ligadas = b.pontas.filter((_, f) => b.ligada(f)).length;
    this.recado.setText(b.pronta ? 'Pata novinha!' : `Faixas ligadas: ${ligadas} de ${b.pontas.length}`);
    this.conta.setText(b.pronta ? 'Tudo coberto' : ligadas === b.pontas.length ? `Ainda há ${falta} ${falta === 1 ? 'pedaço descoberto' : 'pedaços descobertos'}!` : `${Math.round((b.cobertas / b.casas.length) * 100)}% da pata coberta`);
  }

  private casaEm(p: { x: number; y: number }): number {
    const c = Math.floor((p.x - this.x0) / this.L);
    const l = Math.floor((p.y - this.y0) / this.L);
    if (c < 0 || l < 0 || c >= this.b.colunas || l >= this.b.linhas) return -1;
    return l * this.b.colunas + (this.espelho ? this.b.colunas - 1 - c : c);
  }

  private arrastar(p: { x: number; y: number }, m: 'desce' | 'move' | 'sobe') {
    if (this.fim) return;
    const casa = this.casaEm(p);
    if (m === 'desce') {
      this.ultima = casa >= 0 && this.b.pegar(casa) >= 0 ? casa : -1;
      if (this.ultima < 0) return;
      som('toque');
      this.desenhar();
      return;
    }
    if (this.ultima < 0) return;
    if (m === 'move' && casa >= 0 && casa !== this.ultima) {
      // dedo rápido: passa casa por casa até onde ele está
      const n = this.b.colunas;
      let mudou = false;
      for (let k = 0; k < 12 && this.ultima !== casa; k++) {
        const [dx, dy] = [(casa % n) - (this.ultima % n), Math.floor(casa / n) - Math.floor(this.ultima / n)];
        const passos = [dx ? this.ultima + Math.sign(dx) : -1, dy ? this.ultima + Math.sign(dy) * n : -1].filter((c) => c >= 0);
        if (Math.abs(dy) > Math.abs(dx)) passos.reverse();
        const foi = passos.find((c) => this.b.levar(c));
        if (foi === undefined) break;
        this.ultima = foi;
        mudou = true;
      }
      if (!mudou) return;
      vibrar(6);
      const f = this.b.faixaEm(this.ultima);
      if (this.b.ligada(f)) this.ligou(f);
      else som('tique');
      this.desenhar();
      if (!this.b.pronta) return;
    }
    if (m === 'move' && !this.b.pronta) return;
    this.b.soltar();
    this.ultima = -1;
    this.desenhar();
    if (this.b.pronta) this.vencer();
    else this.acabouRolo();
  }

  private ligou(f: number) {
    som('juntar', f);
    vibrar(14);
    for (const k of [f * 2, f * 2 + 1]) this.tweens.add({ targets: this.marcas[k], scale: { from: 1.3, to: 1 }, duration: 240, ease: 'Back.Out' });
  }

  private dica() {
    if (!this.jogando || this.fim) return;
    const f = this.b.dica();
    if (f < 0) return;
    this.ultima = -1;
    this.ligou(f);
    const c = this.b.caminhos[f];
    const p = this.meio(c[Math.floor(c.length / 2)]);
    floatText(this, p.x, p.y - 20, 'Assim!', '#ffffff', 40);
    this.desenhar();
    if (this.b.pronta) this.vencer();
    else this.acabouRolo();
  }

  private acabouRolo() {
    if (!this.b.perdeu) return;
    const falta = this.b.casas.length - this.b.cobertas;
    this.semMovimentos(this.b.limite, this.b.gestos, `O rolo acabou com ${falta} ${falta === 1 ? 'pedaço descoberto' : 'pedaços descobertos'}. Comece pelas faixas que passam pelos cantos!`, () => this.desenhar());
  }

  private vencer() {
    this.fim = true;
    som('entregar');
    vibrar(30);
    confettiFx(this, W / 2, 420, 28, 60);
    heartsFx(this, this.pet.x, this.pet.y - 120, 12);
    this.tweens.add({ targets: this.pet, y: this.pet.y - 30, duration: 170, yoyo: true, repeat: 2, ease: 'Quad.Out' });
    this.time.delayedCall(1500, () => {
      const n = this.b.gestos;
      const e = this.b.estrelas();
      this.terminar({ estrelas: e, texto: `Pata coberta com ${this.b.pontas.length} faixas em ${n} ${n === 1 ? 'gesto' : 'gestos'}.${e < 3 ? ` Com até ${this.b.limite.ate(e === 2 ? 3 : 2)}, vem mais uma estrela.` : ' Curativo de mestre!'}` });
    });
  }
}
