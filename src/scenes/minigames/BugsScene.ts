// Caça-bugs: tirar os bichinhos do código do Ramiro antes que comam as linhas. Regras em src/core/bugs.ts.
import * as Phaser from 'phaser';
import { CacaBugs, type Bug } from '../../core/bugs';
import { BUGS, CACA, faseDosBugs, NAO_E_BUG } from '../../data/bugs';
import { confettiFx, floatText } from '../../ui/fx';
import { hudPill, outlinedText } from '../../ui/kit';
import { monitor } from '../../ui/monitor';
import { avatar } from '../../ui/avatar';
import { TXT } from '../../ui/paleta';
import { barra } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const JANELA = { x: 26, y: 226, w: W - 52, h: 786 };
const LINHA = { y0: JANELA.y + 60, alto: 101, x0: JANELA.x + 62, x1: JANELA.x + JANELA.w - 14 };
const LADO = 92;

/** O código da clínica, do jeito que o Ramiro escreve: [texto, cor]. */
const CODIGO: [string, string][] = [
  ['enquanto (fome) comerPetisco()', '#7ee0ff'],
  ['se (chove) buscarGuardaChuva()', '#ffd66b'],
  ['rabo.abanar({ vezes: 1000 })', '#9df5a8'],
  ['toninho.latir("au au!")', '#ffa3c7'],
  ['agenda.chamar(proximoPet)', '#c9b0ff'],
  ['cafe = cafe + 1', '#ffbd85'],
  ['fabrine.enviar(coração)', '#ff9aa6'],
  ['soneca.comecar(meuFilho)', '#7ee0ff'],
  ['banho.fugir(gato)', '#9df5a8'],
  ['bolinha.jogar(longe)', '#ffd66b'],
];

interface Visto {
  c: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  bug: Bug;
}

export class BugsScene extends CenaMinigame {
  private j!: CacaBugs;
  private vistos = new Map<number, Visto>();
  private linhas: { texto: Phaser.GameObjects.Text; fundo: Phaser.GameObjects.Graphics; ruim: boolean }[] = [];
  private progresso?: Phaser.GameObjects.GameObject;
  private vidas: Phaser.GameObjects.Image[] = [];
  private caneca!: Phaser.GameObjects.Image;
  private nivel!: Phaser.GameObjects.Graphics;
  private contaCafe!: Phaser.GameObjects.Text;
  private gelo!: Phaser.GameObjects.Rectangle;
  private fala!: Phaser.GameObjects.Text;

  constructor() {
    super('bugs');
  }

  protected pecas() {
    return ['bug-comum', 'bug-casca', 'bug-trincado', 'bug-ligeiro', 'bug-duplo', 'bug-borboleta', 'cafe'];
  }

  protected montar() {
    Object.assign(this, { vistos: new Map(), linhas: [], vidas: [], progresso: undefined });
    this.j = new CacaBugs(faseDosBugs(this.grau), this.fase);
    monitor(this, JANELA.x, JANELA.y, JANELA.w, JANELA.h, 'clinica.ts');
    hudPill(this, 26, 146, 176).setDepth(40);
    hudPill(this, 224, 146, 470).setDepth(40);
    for (let k = 0; k < CACA.vidas; k++) this.vidas.push(this.add.image(64 + k * 50, 146, 'combina-coracao').setDisplaySize(44, 44).setDepth(41));
    const inicio = (this.fase * 3) % CODIGO.length;
    for (let k = 0; k < CACA.linhas; k++) {
      const y = LINHA.y0 + LINHA.alto * k;
      const fundo = this.add.graphics().setDepth(2);
      const [t, cor] = CODIGO[(inicio + k) % CODIGO.length];
      this.add.text(JANELA.x + 34, y + LINHA.alto / 2, String(k + 1), { fontFamily: 'monospace', fontSize: '24px', color: '#6a63a0' }).setOrigin(0.5).setDepth(3);
      const texto = this.add.text(LINHA.x0 + 10, y + LINHA.alto / 2, t, { fontFamily: 'Consolas, Menlo, monospace', fontSize: '29px', color: cor, fontStyle: 'bold' }).setOrigin(0, 0.5).setDepth(3);
      texto.setScale(Math.min(1, (LINHA.x1 - LINHA.x0 - 24) / texto.width));
      this.linhas.push({ texto, fundo, ruim: false });
      this.pintarLinha(k);
    }
    this.gelo = this.add.rectangle(JANELA.x + JANELA.w / 2, JANELA.y + JANELA.h / 2 + 23, JANELA.w, JANELA.h - 46, 0x9fe8ff, 0).setDepth(4);

    // o Ramiro torcendo e a caneca de café
    avatar(this, 96, 1122, 'ramiro', 132).setDepth(30);
    const balao = this.add.graphics().setDepth(30);
    balao.fillStyle(0x4a2a6a, 1).fillRoundedRect(172, 1064, 340, 112, 28).fillTriangle(180, 1104, 180, 1136, 152, 1128);
    balao.fillStyle(0xffffff, 1).fillRoundedRect(177, 1069, 330, 102, 24).fillTriangle(182, 1108, 182, 1132, 162, 1126);
    this.fala = this.add.text(342, 1120, 'Toque nos bugs antes que comam o meu código!', { fontFamily: outlinedText(this, -999, 0, '', 1).style.fontFamily, fontSize: '23px', color: TXT.texto, align: 'center', wordWrap: { width: 300 } }).setOrigin(0.5).setDepth(31);
    this.nivel = this.add.graphics().setDepth(30);
    this.caneca = this.add.image(610, 1112, 'mg-cafe').setDepth(31).setInteractive({ useHandCursor: true });
    this.caneca.setScale(118 / Math.max(this.caneca.width, this.caneca.height)).setData('s', this.caneca.scale);
    this.caneca.on('pointerdown', () => this.tomarCafe());
    this.contaCafe = outlinedText(this, 610, 1192, '', 22, '#ffffff', TXT.roxoEscuro).setDepth(32);
    this.atualizar();
  }

  protected comecar() {
    this.anuncio('Bugs à vista!', 560);
  }

  private meioDaLinha(k: number) {
    return LINHA.y0 + LINHA.alto * k + LINHA.alto / 2;
  }
  private xDe(b: Bug) {
    return LINHA.x0 + 18 + (LINHA.x1 - LINHA.x0 - 60) * b.x;
  }

  private pintarLinha(k: number) {
    const l = this.linhas[k];
    const y = LINHA.y0 + LINHA.alto * k + 5;
    l.fundo.clear().fillStyle(l.ruim ? 0x7a1f3d : k % 2 ? 0x241f47 : 0x28234f, 1).fillRoundedRect(LINHA.x0 - 4, y, LINHA.x1 - LINHA.x0 + 4, LINHA.alto - 10, 14);
  }

  private atualizar() {
    this.vidas.forEach((v, k) => v.setAlpha(k < this.j.vidas - this.j.estragos ? 1 : 0.22));
    this.progresso?.destroy();
    this.progresso = barra(this, 460, 146, 430, 30, this.j.parte);
    (this.progresso as unknown as Phaser.GameObjects.Graphics).setDepth(41);
    const cheia = this.j.canecas > 0;
    this.nivel.clear();
    this.nivel.fillStyle(0x4a2a6a, 0.85).fillCircle(610, 1114, 78).fillStyle(cheia ? 0xffc42e : 0x8e7ca3, 1).fillCircle(610, 1114, 71);
    if (!cheia && this.j.gole) this.nivel.fillStyle(0xffc42e, 1).slice(610, 1114, 71, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * this.j.gole) / CACA.cafe, false).fillPath();
    this.nivel.fillStyle(0xfff4e0, 1).fillCircle(610, 1114, 58);
    this.contaCafe.setText(cheia ? (this.j.canecas > 1 ? `Café! x${this.j.canecas}` : 'Tomar café!') : `${this.j.gole} de ${CACA.cafe}`);
    this.caneca.setAlpha(cheia ? 1 : 0.6);
    this.aperto(this.j.vidas - this.j.estragos === 1 ? 0 : 1);
  }

  private dizer(t: string) {
    this.fala.setText(t);
    this.tweens.add({ targets: this.fala, scale: { from: 0.8, to: 1 }, duration: 160, ease: 'Back.Out' });
  }

  private nascer(b: Bug) {
    const nome = { comum: 'bug-comum', casca: 'bug-casca', ligeiro: 'bug-ligeiro', duplo: 'bug-duplo', borboleta: 'bug-borboleta' }[b.tipo];
    const lado = b.filhote ? LADO * 0.72 : LADO;
    const img = this.add.image(0, 0, `mg-${nome}`);
    img.setScale(lado / Math.max(img.width, img.height));
    const c = this.add.container(this.xDe(b), this.meioDaLinha(b.linha), [this.add.ellipse(0, lado * 0.36, lado * 0.7, 14, 0x000000, 0.3), img]).setDepth(10 + b.linha);
    c.setSize(Math.max(108, lado + 22), LINHA.alto - 2).setInteractive().on('pointerdown', () => this.tocar(b.id));
    this.tweens.add({ targets: img, angle: { from: -6, to: 6 }, duration: 150 / BUGS[b.tipo].ritmo, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (b.tipo === 'borboleta') this.tweens.add({ targets: img, y: -16, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.vistos.set(b.id, { c, img, bug: b });
  }

  private sumir(b: Bug, poeira = true) {
    const v = this.vistos.get(b.id);
    if (!v) return;
    this.vistos.delete(b.id);
    this.tweens.killTweensOf(v.img);
    v.c.disableInteractive();
    if (poeira) for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const p = this.add.circle(v.c.x, v.c.y, 7, [0x9df5a8, 0xffd66b, 0x7ee0ff][k % 3]).setDepth(24);
      this.tweens.add({ targets: p, x: v.c.x + Math.cos(a) * 62, y: v.c.y + Math.sin(a) * 50, scale: 0, duration: 320, ease: 'Quad.Out', onComplete: () => p.destroy() });
    }
    this.tweens.add({ targets: v.c, scale: poeira ? 0 : 1, alpha: 0, x: v.c.x - (poeira ? 0 : 60), duration: 170, onComplete: () => v.c.destroy() });
  }

  private tocar(id: number) {
    if (!this.jogando) return;
    const v = this.vistos.get(id);
    const r = this.j.tocar(id);
    if (!r || !v) return;
    if (r.tipo === 'trincou') {
      som('toque');
      v.img.setTexture('mg-bug-trincado');
      this.tweens.add({ targets: v.c, scale: { from: 1.25, to: 1 }, duration: 160 });
      return;
    }
    if (r.tipo === 'engano') {
      som('erro');
      vibrar(40);
      this.sumir(r.bug, false);
      floatText(this, W / 2, v.c.y, NAO_E_BUG[this.j.estragos % NAO_E_BUG.length], '#ffb3bf', 92);
      this.dizer('Borboleta não! Essa é do bem.');
      this.cameras.main.shake(140, 0.006);
      this.conferir();
      return;
    }
    som('juntar', Math.min(9, this.j.seguidos % 10));
    vibrar(8);
    this.sumir(r.bug);
    for (const f of r.filhotes) this.nascer(f);
    if (this.j.seguidos % 10 === 0) this.combo(this.j.seguidos, v.c.x, v.c.y - 50);
    if (r.caneca) {
      som('premio');
      this.dizer('Café pronto! Toque na caneca para eles pararem.');
      this.tweens.add({ targets: this.caneca, scale: { from: this.caneca.getData('s') * 1.35, to: this.caneca.getData('s') }, duration: 380, ease: 'Back.Out' });
    }
    this.conferir();
  }

  private tomarCafe() {
    if (!this.jogando || !this.j.cafe()) return;
    som('agua');
    vibrar(20);
    this.dizer('Ahhh... pausa para o café!');
    this.gelo.setFillStyle(0x9fe8ff, 0.22);
    for (const v of this.vistos.values()) {
      this.tweens.getTweensOf(v.img).forEach((t) => t.pause());
      v.img.setTint(0xa8dcff);
    }
    this.atualizar();
  }

  private conferir() {
    this.atualizar();
    if (this.j.acabou) this.fim();
  }

  protected passo(s: number) {
    const ev = this.j.passo(s);
    for (const e of ev) {
      if (e.tipo === 'entrou') {
        this.nascer(e.bug);
        if (e.bug.tipo === 'borboleta') this.dizer('A borboleta é uma novidade minha: deixe passar!');
        if (e.bug.tipo === 'casca') this.dizer('Esse tem casca: dois toques!');
      } else if (e.tipo === 'saiu') this.sumir(e.bug, false);
      else if (e.tipo === 'acordou') {
        this.gelo.setFillStyle(0x9fe8ff, 0);
        for (const v of this.vistos.values()) {
          this.tweens.getTweensOf(v.img).forEach((t) => t.resume());
          v.img.clearTint();
        }
      } else {
        this.sumir(e.bug, false);
        this.linhas[e.bug.linha].ruim = true;
        this.pintarLinha(e.bug.linha);
        som('erro');
        vibrar(40);
        this.cameras.main.shake(160, 0.007);
        this.dizer('Ai, a minha linha! Fique de olho no começo dela.');
      }
    }
    for (const v of this.vistos.values()) v.c.x = this.xDe(v.bug);
    // o que já foi comido some da tela; tirou o bug, a linha volta inteira
    this.linhas.forEach((l, k) => {
      const x = Math.min(...[...this.vistos.values()].filter((v) => v.bug.linha === k && v.bug.tipo !== 'borboleta').map((v) => v.c.x - 20), LINHA.x1);
      const t = l.texto;
      if (l.ruim) return void t.setAlpha(0.35).setCrop();
      const parte = Phaser.Math.Clamp((x - t.x) / (t.width * t.scaleX), 0, 1);
      t.setCrop(0, 0, t.width * parte, t.height);
    });
    if (ev.length) this.conferir();
  }

  private fim() {
    const { j } = this;
    if (!this.jogando) return;
    if (j.perdeu) {
      return this.terminar({
        estrelas: 0, texto: `Três linhas estragadas, com ${j.pegos} bugs fora. Cuide primeiro de quem está perto do começo da linha!`,
        socorro: { da: 'mais uma linha', usar: () => {
          for (const v of [...this.vistos.values()]) this.sumir(v.bug);
          j.socorrer();
          this.linhas.forEach((l, k) => {
            l.ruim = false;
            l.texto.setAlpha(1);
            this.pintarLinha(k);
          });
          this.atualizar();
        } },
      });
    }
    confettiFx(this, W / 2, 520, 40, 60);
    this.dizer('Zero bugs! Você salvou o meu dia, amor!');
    this.terminar({ estrelas: j.estrelas(), texto: j.estragos ? `${j.pegos} bugs fora do código, com ${j.estragos} ${j.estragos === 1 ? 'linha estragada' : 'linhas estragadas'}.` : `${j.pegos} bugs fora do código e nenhuma linha estragada!` });
  }
}
