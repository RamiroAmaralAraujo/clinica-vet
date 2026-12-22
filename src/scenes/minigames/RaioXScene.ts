// Raio-X misterioso: arrastar as peças até montar a chapa e dizer o que o bichinho engoliu. Regras em src/core/raiox.ts.
import * as Phaser from 'phaser';
import { opcoes, RaioX } from '../../core/raiox';
import { PACIENTES_DA_VACINA } from '../../data/vacina';
import { BARRIGA, CHAPA, ENGOLIDOS, faseDoRaioX } from '../../data/raiox';
import { confettiFx, floatText } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { caixa } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const TOPO = 236; // topo da tela de luz
const TEX = 'raiox-montada';

export class RaioXScene extends CenaMinigame {
  private r!: RaioX;
  private bicho = '';
  private objeto = '';
  private lado = 0;
  private corte = 0; // sobra da chapa em cima e embaixo
  private pecasG: Phaser.GameObjects.Container[] = []; // por casa
  private pega = -1; // casa da peça na mão
  private sobre = -1;
  private andou = false;
  private inicio = { x: 0, y: 0 };
  private marca!: Phaser.GameObjects.Graphics;
  private conta!: Phaser.GameObjects.Text;
  private quadro!: Phaser.GameObjects.Container;
  private escolhendo = false;

  constructor() {
    super('raiox');
  }

  private sorte() {
    const objetos = Object.keys(ENGOLIDOS);
    return { bicho: PACIENTES_DA_VACINA[(this.fase - 1) % PACIENTES_DA_VACINA.length], objeto: objetos[(this.fase * 3 + Math.floor(this.fase / 8)) % objetos.length] };
  }

  protected pecas() {
    const { bicho } = this.sorte();
    return [`rx-${bicho}`, ...Object.keys(ENGOLIDOS).map((o) => `engoliu-${o}`), `engoliu-${this.sorte().objeto}-rx`];
  }

  protected montar() {
    Object.assign(this, { pecasG: [], pega: -1, sobre: -1, andou: false, escolhendo: false, ...this.sorte() });
    const f = faseDoRaioX(this.grau);
    this.r = new RaioX(f);
    this.lado = CHAPA.w / f.colunas;
    this.corte = (CHAPA.h - this.lado * f.linhas) / 2;
    this.revelar();
    const alto = this.lado * f.linhas;
    const topo = TOPO + this.corte;
    // negatoscópio: moldura clara com a luz acesa atrás da chapa
    const luz = this.add.graphics();
    luz.fillStyle(0x2b1e38, 0.3).fillRoundedRect(W / 2 - 326, topo - 20, 652, alto + 56, 34);
    luz.fillStyle(COR.lavandaBorda, 1).fillRoundedRect(W / 2 - 326, topo - 26, 652, alto + 52, 34);
    luz.fillStyle(0xfdfcff, 1).fillRoundedRect(W / 2 - 320, topo - 20, 640, alto + 40, 28);
    luz.fillStyle(0xbfe9ff, 1).fillRect(W / 2 - 302, topo - 2, 604, alto + 4);
    panel(this, 60, 96, W - 120, 84, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.quadro = this.add.container(0, 0).setDepth(41);
    this.quadro.add(this.add.image(116, 137, `pet-${this.bicho}`).setDisplaySize(68, 68));
    this.quadro.add(outlinedText(this, 390, 124, 'O que ele engoliu?', 28, '#ffffff', TXT.roxoEscuro));
    this.conta = outlinedText(this, 390, 158, '', 21, '#ffffff', TXT.roxoEscuro);
    this.quadro.add(this.conta);
    this.r.casas.forEach((p, casa) => this.pecasG.push(this.peca(p.certa, casa)));
    this.marca = this.add.graphics().setDepth(15);
    this.contar();
    this.aoArrastar((p, momento) => this.arrastar(p, momento));
  }

  /** Junta a chapa e o objeto da barriga numa textura só, já cortada em peças. */
  private revelar() {
    if (this.textures.exists(TEX)) this.textures.remove(TEX);
    const t = this.textures.createCanvas(TEX, CHAPA.w, CHAPA.h)!;
    const c = t.getContext();
    const img = (k: string) => this.textures.get(k).getSourceImage() as CanvasImageSource;
    c.drawImage(img(`mg-rx-${this.bicho}`), 0, 0, CHAPA.w, CHAPA.h);
    const b = BARRIGA[this.bicho];
    c.translate(b.x, b.y);
    c.rotate((((this.fase * 47) % 70) - 35) * (Math.PI / 180));
    c.drawImage(img(`mg-engoliu-${this.objeto}-rx`), -75, -75, 150, 150);
    c.setTransform(1, 0, 0, 1, 0, 0);
    t.refresh();
    const { colunas, linhas } = this.r;
    for (let i = 0; i < colunas * linhas; i++) t.add(`p${i}`, 0, (i % colunas) * this.lado, this.corte + Math.floor(i / colunas) * this.lado, this.lado, this.lado);
  }

  private lugar(casa: number) {
    const { colunas } = this.r;
    return { x: W / 2 - CHAPA.w / 2 + (casa % colunas + 0.5) * this.lado, y: TOPO + this.corte + (Math.floor(casa / colunas) + 0.5) * this.lado };
  }

  private peca(certa: number, casa: number) {
    const { x, y } = this.lugar(casa);
    const c = this.add.container(x, y).setDepth(10).setRotation((this.r.casas[casa].giro * Math.PI) / 2);
    const l = this.lado;
    const borda = this.add.graphics();
    borda.lineStyle(5, 0xffffff, 0.95).strokeRoundedRect(-l / 2 + 2.5, -l / 2 + 2.5, l - 5, l - 5, 10);
    c.add([this.add.image(0, 0, TEX, `p${certa}`), borda]);
    if (this.r.casas[casa].queimada) {
      // chapa queimada: só aparece depois de mexida
      const q = this.add.graphics();
      q.fillStyle(0x15182c, 1).fillRect(-l / 2, -l / 2, l, l).fillStyle(0x3b4162, 1).fillEllipse(-l * 0.1, -l * 0.05, l * 0.62, l * 0.5).fillStyle(0x565e88, 1).fillEllipse(-l * 0.16, -l * 0.1, l * 0.34, l * 0.26);
      c.add([q, outlinedText(this, 0, 0, '?', Math.round(l * 0.4), '#ffffff', '#15182c')]).setData('queimada', true);
    }
    return c;
  }

  private contar() {
    const certas = this.r.casas.filter((_, i) => this.r.presa(i)).length;
    this.contarLimite(this.conta, this.r.limite, this.r.movimentos, `   ${certas} de ${this.r.casas.length} peças`);
  }

  protected comecar() {
    this.anuncio(this.r.gira ? 'Toque gira a peça!' : 'Arraste para trocar!', 190 + 420, '#ffffff', 1300);
  }

  private casaEm(p: { x: number; y: number }) {
    const c = Math.floor((p.x - (W / 2 - CHAPA.w / 2)) / this.lado);
    const l = Math.floor((p.y - TOPO - this.corte) / this.lado);
    return c < 0 || l < 0 || c >= this.r.colunas || l >= this.r.linhas ? -1 : l * this.r.colunas + c;
  }

  private arrastar(p: { x: number; y: number }, momento: 'desce' | 'move' | 'sobe') {
    if (this.escolhendo || !this.jogando) return;
    const casa = this.casaEm(p);
    if (momento === 'desce') {
      if (casa < 0 || this.r.presa(casa)) return;
      this.pega = casa;
      this.andou = false;
      this.inicio = { x: p.x, y: p.y };
      this.pecasG[casa].setDepth(20);
      this.tweens.add({ targets: this.pecasG[casa], scale: 1.08, duration: 90 });
      som('toque');
      return;
    }
    if (this.pega < 0) return;
    const peca = this.pecasG[this.pega];
    if (momento === 'move') {
      if (!this.andou && Phaser.Math.Distance.Between(p.x, p.y, this.inicio.x, this.inicio.y) < 14) return;
      this.andou = true;
      peca.setPosition(p.x, p.y);
      const alvo = casa >= 0 && casa !== this.pega && !this.r.presa(casa) ? casa : -1;
      if (alvo !== this.sobre) {
        this.sobre = alvo;
        this.marca.clear();
        if (alvo >= 0) {
          const q = this.lugar(alvo);
          this.marca.lineStyle(9, 0xffe14d, 1).strokeRoundedRect(q.x - this.lado / 2 + 4, q.y - this.lado / 2 + 4, this.lado - 8, this.lado - 8, 12);
        }
      }
      return;
    }
    const de = this.pega;
    this.pega = -1;
    this.sobre = -1;
    this.marca.clear();
    if (!this.andou) {
      if (this.r.girar(de)) {
        som('gerar');
        this.tweens.add({ targets: peca, scale: 1, angle: peca.angle + 90, duration: 150, onComplete: () => {
          peca.setDepth(10).setRotation((this.r.casas[de].giro * Math.PI) / 2);
          this.conferir([de]);
        } });
        return;
      }
      this.voltar(de);
      return;
    }
    if (casa < 0 || !this.r.trocar(de, casa)) {
      this.voltar(de);
      return;
    }
    som('juntar', 2);
    [this.pecasG[de], this.pecasG[casa]] = [this.pecasG[casa], this.pecasG[de]];
    this.voltar(de);
    this.voltar(casa, () => this.conferir([de, casa]));
  }

  private voltar(casa: number, fim?: () => void) {
    const g = this.pecasG[casa];
    this.tweens.add({ targets: g, ...this.lugar(casa), scale: 1, duration: 150, ease: 'Quad.Out', onComplete: () => {
      g.setDepth(10);
      fim?.();
    } });
  }

  private conferir(casas: number[]) {
    this.contar();
    for (const c of casas) {
      const q = this.pecasG[c];
      if (!q.getData('queimada')) continue;
      q.setData('queimada', false);
      const tampa = q.list.slice(2);
      this.tweens.add({ targets: tampa, alpha: 0, duration: 260, onComplete: () => tampa.forEach((o) => o.destroy()) });
    }
    for (const c of casas) {
      if (!this.r.presa(c)) continue;
      const g = this.pecasG[c];
      const borda = g.list[1] as Phaser.GameObjects.Graphics | undefined;
      if (!borda) continue;
      som('moeda');
      vibrar(10);
      const luz = this.add.rectangle(g.x, g.y, this.lado, this.lado, 0x7dffb0, 0.6).setDepth(12);
      this.tweens.add({ targets: luz, alpha: 0, duration: 380, onComplete: () => luz.destroy() });
      g.setDepth(9).remove(borda, true);
    }
    if (this.r.pronto && !this.escolhendo) this.perguntar();
    else if (this.r.perdeu) {
      const falta = this.r.casas.filter((_, i) => !this.r.presa(i)).length;
      this.semMovimentos(this.r.limite, this.r.movimentos, `Acabaram os movimentos com ${falta} peças fora do lugar. Leve cada peça direto para a casa dela!`, () => this.contar());
    }
  }

  private perguntar() {
    this.escolhendo = true;
    som('entregar');
    this.anuncio('Chapa montada!', 420, '#ffffff', 700);
    confettiFx(this, W / 2, 420, 24, 50);
    const lista = opcoes(this.objeto, Object.keys(ENGOLIDOS), faseDoRaioX(this.grau).opcoes);
    const passo = lista.length > 3 ? 134 : 206;
    const lado = lista.length > 3 ? 124 : 188;
    lista.forEach((o, k) => {
      const c = this.add.container(W / 2 + (k - (lista.length - 1) / 2) * passo, 1360).setDepth(30);
      c.add([caixa(this, 0, 0, lado, 168, 0xfff8ec, COR.ciano, 30), encaixada(this, 0, 0, `mg-engoliu-${o}`, lado * 0.72)]);
      c.setSize(lado, 168).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.palpite(o, c));
      this.tweens.add({ targets: c, y: 1154, delay: 500 + k * 90, duration: 320, ease: 'Back.Out' });
    });
  }

  private palpite(o: string, c: Phaser.GameObjects.Container) {
    if (!this.jogando || !c.input?.enabled) return;
    if (o !== this.objeto) {
      this.r.palpitesErrados++;
      som('erro');
      vibrar(30);
      c.disableInteractive();
      floatText(this, c.x, c.y - 120, 'Não é esse!', '#ffd0d8', 95);
      this.tweens.add({ targets: c, alpha: 0.35, duration: 200 });
      this.tweens.add({ targets: c, angle: 6, duration: 60, yoyo: true, repeat: 3 });
      return;
    }
    som('premio');
    this.jogando = false; // só um palpite certo
    const b = BARRIGA[this.bicho];
    const im = encaixada(this, W / 2 - CHAPA.w / 2 + b.x, TOPO + b.y, `mg-engoliu-${o}`, 150).setDepth(25);
    this.tweens.add({ targets: im, y: im.y - 120, scale: im.scale * 1.7, duration: 420, ease: 'Back.Out' });
    confettiFx(this, im.x, im.y - 80, 30, 50);
    this.time.delayedCall(950, () => {
      this.jogando = true;
      const e = this.r.palpitesErrados;
      this.terminar({ estrelas: this.r.estrelas(), texto: `Era ${ENGOLIDOS[o]}! ${this.r.movimentos} movimentos${e ? ` e ${e} ${e === 1 ? 'palpite errado' : 'palpites errados'}` : ''}. Ele já está bem.` });
    });
  }
}
