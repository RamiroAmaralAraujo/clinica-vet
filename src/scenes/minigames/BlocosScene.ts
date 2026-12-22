// Memória cheia: encaixar as peças e completar linhas para tirar as pastas esquecidas. Regras em src/core/blocos.ts.
import * as Phaser from 'phaser';
import { MemoriaCheia, tamanhoDaPeca, type Encaixe } from '../../core/blocos';
import { CORES_DOS_BLOCOS, faseDosBlocos, MEMORIA_CHEIA, PECAS } from '../../data/blocos';
import { confettiFx, floatText } from '../../ui/fx';
import { hudPill, outlinedText } from '../../ui/kit';
import { monitor } from '../../ui/monitor';
import { TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const L = MEMORIA_CHEIA.lado;
const CASA = 78;
const GRADE = { x: (W - L * CASA) / 2, y: 262 };
const BANDEJA = { y: 1070, passo: 224, lado: 40 };
/** A peça fica acima do dedo, para não sumir debaixo dele. */
const ACIMA = 120;

interface NaMao { k: number; c: Phaser.GameObjects.Container; x: number; y: number }

export class BlocosScene extends CenaMinigame {
  private m!: MemoriaCheia;
  private casas: (Phaser.GameObjects.Image | null)[] = [];
  private pastas = new Map<number, Phaser.GameObjects.Image>();
  private pecasNaTela: (Phaser.GameObjects.Container | null)[] = [];
  private guia!: Phaser.GameObjects.Graphics;
  private naMao: NaMao | null = null;
  private conta!: Phaser.GameObjects.Text;
  private contaPastas!: Phaser.GameObjects.Text;

  constructor() {
    super('blocos');
  }

  protected pecas() {
    return ['pasta'];
  }

  /** Um bloco de vidro por cor, desenhado uma vez só. */
  private texturas() {
    CORES_DOS_BLOCOS.forEach((cor, i) => {
      if (this.textures.exists(`bloco-${i}`)) return;
      const n = 2;
      const l = CASA * n;
      const c = Phaser.Display.Color.IntegerToColor(cor);
      const g = this.make.graphics({}, false);
      const r = 15 * n;
      g.fillStyle(c.clone().darken(34).color, 1).fillRoundedRect(3 * n, 4 * n, l - 6 * n, l - 6 * n, r);
      g.fillStyle(cor, 1).fillRoundedRect(3 * n, 2 * n, l - 6 * n, l - 11 * n, r);
      g.fillStyle(c.clone().lighten(14).color, 1).fillRoundedRect(10 * n, 9 * n, l - 20 * n, l - 26 * n, r * 0.7);
      g.fillStyle(0xffffff, 0.5).fillRoundedRect(13 * n, 9 * n, l - 26 * n, 11 * n, 5 * n);
      g.generateTexture(`bloco-${i}`, l, l);
      g.destroy();
    });
  }

  protected montar() {
    Object.assign(this, { casas: [], pastas: new Map(), pecasNaTela: [], naMao: null });
    this.texturas();
    this.m = new MemoriaCheia(faseDosBlocos(this.grau), this.fase);
    monitor(this, GRADE.x - 14, GRADE.y - 58, L * CASA + 28, L * CASA + 72, 'Memória do computador');
    const g = this.add.graphics().setDepth(2);
    for (let i = 0; i < L * L; i++) g.fillStyle((i + Math.floor(i / L)) % 2 ? 0x2a2450 : 0x322b5e, 1).fillRoundedRect(GRADE.x + (i % L) * CASA + 2, GRADE.y + Math.floor(i / L) * CASA + 2, CASA - 4, CASA - 4, 12);
    this.guia = this.add.graphics().setDepth(8);
    hudPill(this, 26, 146, 176).setDepth(40);
    encaixada(this, 60, 146, 'mg-pasta', 52).setDepth(41);
    this.contaPastas = outlinedText(this, 134, 146, '', 30, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, 450, 146, '', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    for (let i = 0; i < L * L; i++) this.desenharCasa(i);
    this.encherBandeja(false);
    this.atualizar();
    this.aoArrastar((p, fase) => {
      if (fase === 'desce') this.pegar(p);
      else if (fase === 'move') this.levar(p);
      else this.soltar();
    });
  }

  protected comecar() {
    this.anuncio('Complete linhas e solte as pastas!', 560, '#ffffff', 1300).setScale(0.72);
  }

  private meio(i: number) {
    return { x: GRADE.x + ((i % L) + 0.5) * CASA, y: GRADE.y + (Math.floor(i / L) + 0.5) * CASA };
  }

  private desenharCasa(i: number) {
    this.casas[i]?.destroy();
    this.casas[i] = null;
    const cor = this.m.grade[i];
    if (!cor) return;
    const p = this.meio(i);
    this.casas[i] = this.add.image(p.x, p.y, `bloco-${cor - 1}`).setDisplaySize(CASA, CASA).setDepth(4);
    if (this.m.pastas.has(i) && !this.pastas.has(i)) this.pastas.set(i, encaixada(this, p.x, p.y, 'mg-pasta', 58).setDepth(6));
  }

  /** Desenho de uma peça com a casa de cima à esquerda em 0,0 e o meio no centro do container. */
  private peca(k: number, lado: number) {
    const p = this.m.bandeja[k]!;
    const { w, h } = tamanhoDaPeca(p.forma);
    return this.add.container(0, 0, PECAS[p.forma].map(([x, y]) => this.add.image((x + 0.5 - w / 2) * lado, (y + 0.5 - h / 2) * lado, `bloco-${p.cor}`).setDisplaySize(lado, lado)));
  }

  private lugarNaBandeja(k: number) {
    return { x: W / 2 + (k - 1) * BANDEJA.passo, y: BANDEJA.y };
  }

  private encherBandeja(anima = true) {
    this.pecasNaTela.forEach((c) => c?.destroy());
    this.pecasNaTela = this.m.bandeja.map((p, k) => {
      const l = this.lugarNaBandeja(k);
      if (!k && !this.data.get('fundo')) {
        this.data.set('fundo', true);
        const g = this.add.graphics().setDepth(9);
        for (let q = 0; q < 3; q++) {
          const m = this.lugarNaBandeja(q);
          g.fillStyle(0x4a2a6a, 0.85).fillRoundedRect(m.x - 106, m.y - 104, 212, 208, 30).fillStyle(0xf3e7fe, 1).fillRoundedRect(m.x - 100, m.y - 98, 200, 196, 26);
        }
      }
      if (!p) return null;
      const c = this.peca(k, BANDEJA.lado).setPosition(l.x, l.y).setDepth(20);
      if (anima) this.tweens.add({ targets: c, scale: { from: 0, to: 1 }, duration: 240, delay: k * 70, ease: 'Back.Out' });
      return c;
    });
  }

  private atualizar() {
    this.contaPastas.setText(`${this.m.pastas.size}`);
    const r = this.m.limite.resta(this.m.usadas);
    this.conta.setText(r === 1 ? 'Resta 1 peça' : `Restam ${r} peças`).setColor(r <= 3 ? '#ffb3bf' : '#ffffff');
    this.aperto(r / this.m.limite.total);
    // o que não cabe em lugar nenhum fica apagado
    this.pecasNaTela.forEach((c, k) => c?.setAlpha(Array.from({ length: L * L }, (_, i) => i).some((i) => this.m.pode(k, i % L, Math.floor(i / L))) ? 1 : 0.35));
  }

  // ---------------------------------------------------------------- arrastar

  private pegar(p: { x: number; y: number }) {
    if (this.naMao || Math.abs(p.y - BANDEJA.y) > 130) return;
    const k = Phaser.Math.Clamp(Math.round((p.x - W / 2) / BANDEJA.passo) + 1, 0, 2);
    if (!this.m.bandeja[k]) return;
    som('toque');
    this.pecasNaTela[k]!.setVisible(false);
    this.naMao = { k, c: this.peca(k, CASA).setDepth(50), x: -9, y: -9 };
    this.naMao.c.setScale(0.6);
    this.tweens.add({ targets: this.naMao.c, scale: 1, duration: 110 });
    this.levar(p);
  }

  private levar(p: { x: number; y: number }) {
    const n = this.naMao;
    if (!n) return;
    const forma = this.m.bandeja[n.k]!.forma;
    const { w, h } = tamanhoDaPeca(forma);
    n.c.setPosition(p.x, p.y - ACIMA - (h * CASA) / 2);
    const x = Math.round((n.c.x - (w * CASA) / 2 - GRADE.x) / CASA);
    const y = Math.round((n.c.y - (h * CASA) / 2 - GRADE.y) / CASA);
    if (x === n.x && y === n.y) return;
    Object.assign(n, { x, y });
    this.guia.clear();
    if (!this.m.pode(n.k, x, y)) return;
    const some = this.m.previa(n.k, x, y);
    for (const i of some) this.guia.fillStyle(0xffffff, 0.45).fillRoundedRect(GRADE.x + (i % L) * CASA + 2, GRADE.y + Math.floor(i / L) * CASA + 2, CASA - 4, CASA - 4, 14);
    for (const [a, b] of PECAS[forma]) this.guia.fillStyle(CORES_DOS_BLOCOS[this.m.bandeja[n.k]!.cor], 0.55).fillRoundedRect(GRADE.x + (x + a) * CASA + 3, GRADE.y + (y + b) * CASA + 3, CASA - 6, CASA - 6, 14).lineStyle(4, 0xffffff, 0.9).strokeRoundedRect(GRADE.x + (x + a) * CASA + 4, GRADE.y + (y + b) * CASA + 4, CASA - 8, CASA - 8, 13);
  }

  private soltar() {
    const n = this.naMao;
    if (!n) return;
    this.naMao = null;
    this.guia.clear();
    const { forma, cor } = this.m.bandeja[n.k]!;
    const r = this.m.por(n.k, n.x, n.y);
    if (!r) {
      const l = this.lugarNaBandeja(n.k);
      if (n.c.y < GRADE.y + L * CASA + 20) som('erro');
      this.tweens.add({ targets: n.c, x: l.x, y: l.y, scale: BANDEJA.lado / CASA, duration: 170, onComplete: () => {
        n.c.destroy();
        this.pecasNaTela[n.k]?.setVisible(true);
      } });
      return;
    }
    n.c.destroy();
    this.pecasNaTela[n.k]?.destroy();
    this.pecasNaTela[n.k] = null;
    this.encaixar(forma, cor, n, r);
  }

  private encaixar(forma: number, cor: number, n: NaMao, r: Encaixe) {
    som('juntar', Math.min(9, r.linhas.length + r.colunas.length));
    vibrar(10);
    const novas = PECAS[forma].map(([a, b]) => (n.y + b) * L + n.x + a);
    // a peça aparece inteira por um instante, mesmo onde a linha vai se apagar
    for (const i of novas) {
      if (this.m.grade[i]) this.desenharCasa(i);
      else this.casas[i] = this.add.image(this.meio(i).x, this.meio(i).y, `bloco-${cor}`).setDisplaySize(CASA, CASA).setDepth(4);
      const img = this.casas[i];
      if (img) this.tweens.add({ targets: img, scale: { from: img.scale * 1.18, to: img.scale }, duration: 170, ease: 'Back.Out' });
    }
    const q = r.linhas.length + r.colunas.length;
    if (q) this.apagar(r, n);
    if (q > 1) {
      this.anuncio(q === 2 ? 'Dupla!' : q === 3 ? 'Tripla!' : 'Limpeza geral!', 560, '#ffe14d', 700);
      this.cameras.main.shake(140, 0.004 * q);
    }
    if (this.m.bandeja.every(Boolean)) this.encherBandeja();
    this.atualizar();
    this.conferir();
  }

  private apagar(r: Encaixe, n: NaMao) {
    som(r.linhas.length + r.colunas.length > 1 ? 'festa' : 'estouro');
    for (const l of r.linhas) this.risco(W / 2, GRADE.y + (l + 0.5) * CASA, L * CASA, CASA - 10);
    for (const c of r.colunas) this.risco(GRADE.x + (c + 0.5) * CASA, GRADE.y + (L * CASA) / 2, CASA - 10, L * CASA);
    for (const i of r.casas) {
      const img = this.casas[i];
      this.casas[i] = null;
      const longe = Math.hypot((i % L) - n.x, Math.floor(i / L) - n.y);
      if (img) this.tweens.add({ targets: img, scale: 0, angle: 40, duration: 230, delay: 60 + longe * 26, ease: 'Back.In', onComplete: () => img.destroy() });
    }
    r.pastas.forEach((i, k) => {
      const p = this.pastas.get(i);
      this.pastas.delete(i);
      if (!p) return;
      p.setDepth(45);
      this.tweens.add({ targets: p, scale: p.scale * 1.35, duration: 180, delay: k * 90, yoyo: true });
      this.tweens.add({ targets: p, x: 60, y: 146, duration: 480, delay: 260 + k * 90, ease: 'Cubic.In', onComplete: () => {
        p.destroy();
        som('moeda');
      } });
    });
    if (r.pastas.length) floatText(this, W / 2, GRADE.y + 80, r.pastas.length === 1 ? 'Pasta guardada!' : `${r.pastas.length} pastas guardadas!`, '#ffffff', 92);
  }

  private risco(x: number, y: number, w: number, h: number) {
    const b = this.add.rectangle(x, y, w, h, 0xffffff, 0.85).setDepth(7);
    this.tweens.add({ targets: b, alpha: 0, scaleX: w > h ? 1 : 0.2, scaleY: w > h ? 0.2 : 1, duration: 320, ease: 'Quad.Out', onComplete: () => b.destroy() });
  }

  private conferir() {
    const { m } = this;
    if (m.venceu) {
      this.time.delayedCall(700, () => confettiFx(this, W / 2, 560, 40, 60));
      this.time.delayedCall(1100, () => this.terminar({ estrelas: m.estrelas(), texto: `Memória livre com ${m.usadas} peças! ${m.maior > 1 ? `Melhor jogada: ${m.maior} linhas de uma vez.` : 'Duas linhas de uma vez economizam peças.'}` }));
      return;
    }
    if (!m.perdeu && !m.travou) return;
    const falta = `${m.pastas.size === 1 ? 'faltava 1 pasta' : `faltavam ${m.pastas.size} pastas`}`;
    const voltar = () => {
      m.socorrer();
      this.pastas.forEach((p) => p.destroy());
      this.pastas.clear();
      for (let i = 0; i < L * L; i++) this.desenharCasa(i);
      this.encherBandeja();
      this.atualizar();
    };
    this.time.delayedCall(500, () => this.terminar({
      estrelas: 0, texto: m.travou ? `A memória encheu e nada mais cabe; ${falta}. Deixe sempre um canto livre!` : `As peças acabaram e ${falta}. Mire nas linhas que têm pasta!`,
      socorro: { da: `+${m.limite.ajuda} peças e espaço`, usar: voltar },
    }));
  }
}
