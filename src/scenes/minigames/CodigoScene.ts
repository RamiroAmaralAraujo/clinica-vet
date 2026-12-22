// Toninho no código: montar a lista de comandos e apertar Rodar. Regras em src/core/codigo.ts.
import * as Phaser from 'phaser';
import { CodigoDoToninho, type Casa, type Lado, type Passo } from '../../core/codigo';
import { COMANDOS, faseDoCodigo, RODAR, type Comando } from '../../data/codigo';
import { PROJECAO } from '../../data/construcaoArte';
import { confettiFx, heartsFx } from '../../ui/fx';
import { button, outlinedText } from '../../ui/kit';
import { monitor } from '../../ui/monitor';
import { COR, TXT } from '../../ui/paleta';
import { animarPersonagens, carregarPersonagens, tocar } from '../../ui/personagens';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const QUINTAL = { x: 30, y: 200, w: W - 60, h: 424 };
const LISTA = { x: 26, y: 664, w: W - 52 };
const BOTAO = 78;
/** Folha do Toninho para cada lado: cima da grade é +y no mapa, direita é +x. */
const FOLHA: Record<Lado, string> = { 0: 'yp', 1: 'xp', 2: 'ym', 3: 'xm' };

export class CodigoScene extends CenaMinigame {
  private c!: CodigoDoToninho;
  private cao!: Phaser.GameObjects.Sprite;
  private sombraDoCao!: Phaser.GameObjects.Ellipse;
  private ossos: Phaser.GameObjects.Container[] = [];
  private fichas: Phaser.GameObjects.Container[] = [];
  private conta!: Phaser.GameObjects.Text;
  private ativa: 'principal' | 'truque' = 'principal';
  private rodando = false;
  private k = 1; // tamanho da casa na tela
  private origem = { x: 0, y: 0 };
  private vagas: Record<'principal' | 'truque', { x: number; y: number }[]> = { principal: [], truque: [] };
  private quadros!: Phaser.GameObjects.Graphics;
  private aceso?: Phaser.GameObjects.Graphics;

  constructor() {
    super('codigo');
  }

  protected pecas() {
    return ['osso-codigo'];
  }

  protected carregar() {
    carregarPersonagens(this, ['toninho-abanando', ...['xm', 'xp', 'ym', 'yp'].map((s) => `toninho-andando-${s}`), 'toninho-brincando']);
    if (!this.textures.exists('mundo-obj-arbusto-0')) this.load.image('mundo-obj-arbusto-0', 'assets/mundo/obj-arbusto-0.webp');
  }

  protected montar() {
    Object.assign(this, { ossos: [], fichas: [], ativa: 'principal', rodando: false, aceso: undefined });
    animarPersonagens(this);
    this.c = new CodigoDoToninho(faseDoCodigo(this.grau), this.fase);
    this.conta = outlinedText(this, W / 2, 140, '', 26, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.montarQuintal();
    this.montarListas();
    this.paleta();
    button(this, 120, 1186, 184, 84, 'Limpar', COR.roxo, COR.roxoBorda, () => this.limpar(), 28).setDepth(30);
    button(this, W / 2 + 10, 1186, 250, 92, 'Rodar ▶', COR.verde, COR.verdeEscuro, () => void this.rodar(), 36).setDepth(30);
    button(this, W - 120, 1186, 184, 84, 'Dica', COR.ciano, COR.cianoEscuro, () => this.dica(), 28).setDepth(30);
    this.atualizar();
  }

  // ---------------------------------------------------------------- o quintal

  /** Meio de uma casa na tela, na mesma vista da cidade: as folhas de caminhada do Toninho servem aqui. */
  private casa(c: Casa) {
    const { ux, uy } = PROJECAO;
    const [x, y] = [c.x + 0.5, this.c.cfg.lado - c.y - 0.5];
    return { x: this.origem.x + (x * ux.x + y * uy.x) * this.k, y: this.origem.y + (x * ux.y + y * uy.y) * this.k };
  }

  private montarQuintal() {
    const L = this.c.cfg.lado;
    const { ux, uy } = PROJECAO;
    const cantos = [[0, 0], [L, 0], [L, L], [0, L]].map(([x, y]) => ({ x: x * ux.x + y * uy.x, y: x * ux.y + y * uy.y }));
    const [x0, x1] = [Math.min(...cantos.map((q) => q.x)), Math.max(...cantos.map((q) => q.x))];
    const [y0, y1] = [Math.min(...cantos.map((q) => q.y)), Math.max(...cantos.map((q) => q.y))];
    this.k = Math.min((QUINTAL.w - 20) / (x1 - x0), (QUINTAL.h - 60) / (y1 - y0));
    this.origem = { x: QUINTAL.x + QUINTAL.w / 2 - ((x0 + x1) / 2) * this.k, y: QUINTAL.y + QUINTAL.h / 2 + 18 - ((y0 + y1) / 2) * this.k };
    const p = (x: number, y: number, desce = 0) => new Phaser.Math.Vector2(this.origem.x + (x * ux.x + y * uy.x) * this.k, this.origem.y + (x * ux.y + y * uy.y) * this.k + desce);
    const g = this.add.graphics().setDepth(1);
    // placa de terra com grama em cima
    const b = 0.14;
    const placa = (d: number) => [p(-b, -b, d), p(L + b, -b, d), p(L + b, L + b, d), p(-b, L + b, d)];
    g.fillStyle(0x1b1038, 0.3).fillPoints(placa(38), true).fillStyle(0x8a5a34, 1).fillPoints(placa(24), true).fillStyle(0xa9713f, 1).fillPoints(placa(12), true).fillStyle(0x4a9e3f, 1).fillPoints(placa(0), true);
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const m = L - 1 - y;
      const f = 0.03;
      const casa = [p(x + f, m + f), p(x + 1 - f, m + f), p(x + 1 - f, m + 1 - f), p(x + f, m + 1 - f)];
      g.fillStyle((x + y) % 2 ? 0x7ed06a : 0x92df7c, 1).fillPoints(casa, true);
      const t = this.casa({ x, y });
      if (this.c.chao[y][x] === 'poca') {
        g.fillStyle(0x2f86c9, 1).fillEllipse(t.x, t.y, 37 * this.k, 17 * this.k).fillStyle(0x6cc4f5, 1).fillEllipse(t.x, t.y - 2, 32 * this.k, 13.5 * this.k).fillStyle(0xffffff, 0.75).fillEllipse(t.x - 6 * this.k, t.y - 4, 9 * this.k, 3 * this.k);
      } else if (this.c.chao[y][x] === 'arbusto') {
        const a = this.add.image(t.x, t.y + 9 * this.k, 'mundo-obj-arbusto-0').setOrigin(0.5, 0.92).setDepth(this.fundo(t.y));
        a.setScale((34 * this.k) / a.width);
      }
    }
    this.c.ossos.forEach((o) => {
      const t = this.casa(o);
      const img = this.add.image(0, -14 * this.k, 'mg-osso-codigo');
      img.setScale((24 * this.k) / img.width);
      const c = this.add.container(t.x, t.y, [this.add.ellipse(0, 0, 22 * this.k, 8 * this.k, 0x1b4d1b, 0.3), img]).setDepth(this.fundo(t.y));
      this.tweens.add({ targets: img, y: img.y - 8, duration: 640, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.ossos.push(c);
    });
    this.sombraDoCao = this.add.ellipse(0, 0, 26 * this.k, 9 * this.k, 0x1b4d1b, 0.35).setDepth(2);
    this.cao = this.add.sprite(0, 0, 'mundo-toninho-andando-xm').setScale(0.2 * this.k);
    this.voltarAoInicio();
  }

  private fundo(y: number) {
    return 3 + y / 100;
  }

  private porCao(p: { x: number; y: number }, alto = 0) {
    this.cao.setPosition(p.x, p.y - alto).setDepth(this.fundo(p.y) + 0.005);
    this.sombraDoCao.setPosition(p.x, p.y);
  }

  private virarCao(l: Lado, anda = false) {
    tocar(this.cao, `toninho-andando-${FOLHA[l]}`);
    if (!anda) this.cao.anims.pause(this.cao.anims.currentAnim!.frames[0]);
  }

  private voltarAoInicio() {
    this.tweens.killTweensOf(this.cao);
    this.cao.setAngle(0).setAlpha(1);
    this.porCao(this.casa(this.c.inicio));
    this.virarCao(this.c.lado);
    for (const o of this.ossos) o.setVisible(true).setScale(1).setAlpha(1);
  }

  // ---------------------------------------------------------------- as listas

  private montarListas() {
    const { c } = this;
    const temTruque = !!c.cfg.truque;
    monitor(this, LISTA.x, LISTA.y, LISTA.w, temTruque ? 308 : 262, 'toninho.ts');
    this.quadros = this.add.graphics().setDepth(2);
    const fila = (lista: 'principal' | 'truque', n: number, y: number, nome: string) => {
      const porFila = 7;
      const passo = Math.min(BOTAO + 8, (LISTA.w - 150) / Math.min(n, porFila));
      for (let i = 0; i < n; i++) this.vagas[lista].push({ x: LISTA.x + 128 + BOTAO / 2 + (i % porFila) * passo, y: y + Math.floor(i / porFila) * (BOTAO + 8) });
      this.add.text(LISTA.x + 62, y, nome, { fontFamily: 'Consolas, Menlo, monospace', fontSize: '21px', color: lista === 'truque' ? '#d2b8ff' : '#9df5a8', fontStyle: 'bold', align: 'center' }).setOrigin(0.5).setDepth(3);
    };
    this.vagas = { principal: [], truque: [] };
    fila('principal', c.vagas, LISTA.y + (temTruque ? 100 : 108), 'início');
    if (temTruque) fila('truque', c.vagasTruque, LISTA.y + 250, 'truque');
    // tocar numa lista escolhe em qual os comandos entram
    if (temTruque) for (const [lista, y, h] of [['principal', LISTA.y + 52, 134], ['truque', LISTA.y + 196, 106]] as const) {
      this.add.rectangle(W / 2, y + h / 2, LISTA.w, h, 0, 0).setDepth(2).setInteractive().on('pointerdown', () => this.escolher(lista));
    }
  }

  private escolher(l: 'principal' | 'truque') {
    if (this.rodando || this.ativa === l) return;
    this.ativa = l;
    som('toque');
    this.atualizar();
  }

  /** Um botão de comando, com o desenho dele. */
  private ficha(x: number, y: number, c: Comando, lado = BOTAO) {
    const d = COMANDOS[c];
    const g = this.add.graphics();
    const r = lado / 2;
    g.fillStyle(d.borda, 1).fillRoundedRect(-r, -r + 4, lado, lado, 20).fillStyle(d.cor, 1).fillRoundedRect(-r, -r, lado, lado - 3, 20).fillStyle(0xffffff, 0.25).fillRoundedRect(-r + 7, -r + 6, lado - 14, 14, 7);
    const s = lado / 78;
    g.lineStyle(9 * s, 0xffffff, 1).fillStyle(0xffffff, 1);
    if (c === 'frente') g.lineBetween(0, 22 * s, 0, -8 * s).fillTriangle(-19 * s, -5 * s, 19 * s, -5 * s, 0, -27 * s);
    else if (c === 'pular') {
      g.beginPath().arc(-2 * s, 10 * s, 20 * s, Math.PI, Math.PI * 1.95).strokePath();
      g.fillTriangle(4 * s, 3 * s, 32 * s, 3 * s, 18 * s, 22 * s).fillStyle(0xbfe6ff, 1).fillEllipse(-2 * s, 20 * s, 24 * s, 9 * s);
    } else if (c === 'truque') {
      const pontas = Array.from({ length: 10 }, (_, i) => new Phaser.Math.Vector2(Math.cos(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 12 : 27) * s, Math.sin(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 12 : 27) * s));
      g.fillPoints(pontas, true);
    } else {
      const m = c === 'direita' ? 1 : -1;
      g.beginPath();
      g.moveTo(-14 * m * s, 24 * s).lineTo(-14 * m * s, 0).strokePath();
      g.beginPath().arc(0, 0, 14 * s, m > 0 ? Math.PI : 0, m > 0 ? Math.PI * 1.5 : -Math.PI / 2, m < 0).strokePath();
      g.lineBetween(0, -14 * s, 6 * m * s, -14 * s).fillTriangle(4 * m * s, -32 * s, 4 * m * s, 4 * s, 28 * m * s, -14 * s);
    }
    return this.add.container(x, y, [g]).setSize(lado, lado);
  }

  private paleta() {
    const cs = this.c.comandos;
    const passo = Math.min(128, (W - 60) / cs.length);
    cs.forEach((c, i) => {
      const b = this.ficha(W / 2 + (i - (cs.length - 1) / 2) * passo, 1056, c, 100).setDepth(30);
      b.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        if (!this.jogando || this.rodando) return;
        // o truque só entra na lista principal
        if (c === 'truque' && this.ativa === 'truque') this.ativa = 'principal';
        if (!this.c.por(c, this.ativa)) {
          som('erro');
          this.tweens.add({ targets: this.conta, scale: { from: 1.2, to: 1 }, duration: 180 });
          return;
        }
        som('toque');
        this.tweens.add({ targets: b, scale: { from: 0.86, to: 1 }, duration: 140 });
        this.atualizar();
      });
    });
  }

  private atualizar() {
    const { c } = this;
    for (const f of this.fichas) f.destroy();
    this.fichas = [];
    const g = this.quadros.clear();
    for (const lista of ['principal', 'truque'] as const) {
      this.vagas[lista].forEach((v, i) => {
        const aqui = lista === this.ativa && i === c[lista].length && !this.rodando;
        g.fillStyle(0x110d26, 1).fillRoundedRect(v.x - BOTAO / 2, v.y - BOTAO / 2, BOTAO, BOTAO, 20);
        g.lineStyle(aqui ? 5 : 3, aqui ? 0xffd23f : 0x453d7a, 1).strokeRoundedRect(v.x - BOTAO / 2, v.y - BOTAO / 2, BOTAO, BOTAO, 20);
      });
      c[lista].forEach((q, i) => {
        const v = this.vagas[lista][i];
        const f = this.ficha(v.x, v.y, q).setDepth(5);
        f.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          if (!this.jogando || this.rodando) return;
          som('desfazer');
          this.ativa = lista;
          c.tirar(lista, i);
          this.atualizar();
        });
        this.fichas.push(f);
      });
    }
    this.conta.setText(c.resta === 1 ? 'Última tentativa!' : `${c.resta} tentativas`).setColor(c.resta === 1 ? '#ffb3bf' : '#ffffff');
    this.aperto(c.resta / c.cfg.tentativas);
  }

  protected comecar() {
    this.anuncio(this.c.cfg.truque && this.fase < 6 ? 'Monte também o truque!' : 'Monte o caminho dos ossos!', 420, '#ffffff', 1300).setScale(0.8);
    this.atualizar();
  }

  private limpar() {
    if (!this.jogando || this.rodando || !(this.c.principal.length + this.c.truque.length)) return;
    som('desfazer');
    this.c.limpar();
    this.ativa = 'principal';
    this.atualizar();
  }

  private dica() {
    if (!this.jogando || this.rodando) return;
    if (!this.c.dica(RODAR.dica)) return void som('erro');
    som('premio');
    this.ativa = 'principal';
    this.atualizar();
  }

  // ---------------------------------------------------------------- rodar

  private acender(p: Passo) {
    this.aceso ??= this.add.graphics().setDepth(6);
    const g = this.aceso.clear();
    const borda = (v: { x: number; y: number }) => g.lineStyle(7, 0xffe14d, 1).strokeRoundedRect(v.x - BOTAO / 2 - 3, v.y - BOTAO / 2 - 3, BOTAO + 6, BOTAO + 6, 22);
    borda(this.vagas[p.lista][p.indice]);
    if (p.lista === 'truque') borda(this.vagas.principal[p.chamada]);
  }

  private anima(cfg: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets'>, fn: (t: number) => void) {
    const a = { t: 0 };
    return new Promise<void>((ok) => this.tweens.add({ targets: a, t: 1, ...cfg, onUpdate: () => fn(a.t), onComplete: () => ok() }));
  }

  private async rodar() {
    if (!this.jogando || this.rodando) return;
    const r = this.c.rodar();
    if (!r) return void som('erro');
    this.rodando = true;
    this.atualizar();
    this.voltarAoInicio();
    let de = this.casa(this.c.inicio);
    for (const p of r.passos) {
      this.acender(p);
      const para = this.casa(p.casa);
      this.virarCao(p.lado, p.resultado !== 'virou');
      const mistura = (t: number, alto = 0) => this.porCao({ x: Phaser.Math.Linear(de.x, para.x, t), y: Phaser.Math.Linear(de.y, para.y, t) }, Math.sin(Math.PI * t) * alto);
      if (p.resultado === 'virou') {
        som('tique');
        await this.anima({ duration: 230 }, () => {});
      } else if (p.resultado === 'andou') await this.anima({ duration: 330 }, (t) => mistura(t));
      else if (p.resultado === 'pulou') {
        som('vento');
        await this.anima({ duration: 460, ease: 'Sine.InOut' }, (t) => mistura(t, 30 * this.k));
      } else if (p.resultado === 'bateu') {
        som('erro');
        vibrar(20);
        await this.anima({ duration: 260 }, (t) => this.cao.setAngle(Math.sin(t * Math.PI * 4) * 7));
        this.cao.setAngle(0);
      } else {
        await this.anima({ duration: 360 }, (t) => mistura(t, 12 * this.k));
        som('agua');
        vibrar(40);
        for (let k = 0; k < 10; k++) {
          const gota = this.add.circle(para.x, para.y, 7, 0x6cc4f5).setDepth(20);
          this.tweens.add({ targets: gota, x: para.x + Phaser.Math.Between(-70, 70), y: para.y - Phaser.Math.Between(20, 90), alpha: 0, duration: 520, ease: 'Quad.Out', onComplete: () => gota.destroy() });
        }
        this.cao.setAlpha(0.6);
        await this.anima({ duration: 500 }, () => {});
      }
      de = para;
      if (p.osso >= 0) {
        const o = this.ossos[p.osso];
        som('moeda');
        heartsFx(this, o.x, o.y - 40, 3);
        this.tweens.add({ targets: o, scale: 1.6, alpha: 0, duration: 260, onComplete: () => o.setVisible(false) });
      }
    }
    this.aceso?.clear();
    this.virarCao(r.passos[r.passos.length - 1].lado);
    if (r.fim === 'pegou') return this.vencer();
    await this.anima({ duration: 420 }, () => {});
    this.rodando = false;
    this.voltarAoInicio();
    this.atualizar();
    const falta = this.c.ossos.length - r.pegos;
    if (this.c.perdeu) {
      return this.terminar({
        estrelas: 0, texto: r.fim === 'molhou' ? 'O Toninho caiu na poça e as tentativas acabaram.' : `${falta === 1 ? 'Faltou um osso' : `Faltaram ${falta} ossos`} e as tentativas acabaram. Siga o caminho com o dedo antes de rodar!`,
        socorro: { da: '+2 tentativas', usar: () => {
          this.c.socorrer(2);
          this.atualizar();
        } },
      });
    }
    this.anuncio(r.fim === 'molhou' ? 'Splash! Poça é para pular.' : falta === 1 ? 'Faltou um osso!' : `Faltaram ${falta} ossos!`, 420, TXT.dourado, 1000).setScale(0.8);
  }

  private vencer() {
    som('entregar');
    vibrar(30);
    tocar(this.cao, 'toninho-brincando');
    confettiFx(this, W / 2, 380, 40, 60);
    heartsFx(this, this.cao.x, this.cao.y - 60, 10);
    const n = this.c.usadas;
    this.time.delayedCall(1200, () => this.terminar({ estrelas: this.c.estrelas(), texto: n === 1 && this.c.dicas ? 'O código do Toninho rodou de primeira!' : n === 1 ? 'Rodou de primeira, com uma dica.' : `Todos os ossos na tentativa ${n}. De primeira, valem três estrelas!` }));
  }
}
