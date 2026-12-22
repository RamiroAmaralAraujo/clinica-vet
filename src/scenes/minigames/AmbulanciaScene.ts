// Ambulância no trânsito: deslizar os carros para abrir caminho até a clínica. Regras em src/core/ambulancia.ts.
import * as Phaser from 'phaser';
import { LADO_DA_RUA, Transito } from '../../core/ambulancia';
import { CARROS_CURTOS, CARROS_LONGOS, DESFAZER, faseDaAmbulancia, PULA_FASES } from '../../data/ambulancia';
import { folga } from '../../data/desafio';
import { confettiFx, floatText, smokeFx } from '../../ui/fx';
import { button, outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const L = 104; // lado de uma casa
const X0 = (W - L * LADO_DA_RUA) / 2;
const Y0 = 402;
const SAIDA = 2; // rua da ambulância
const DESENHO = 160; // px por casa nas imagens

export class AmbulanciaScene extends CenaMinigame {
  private t!: Transito;
  private carros: Phaser.GameObjects.Container[] = [];
  private pega = -1;
  private agarrou = 0; // distância do dedo ao começo do carro
  private limites: [number, number] = [0, 0];
  private conta!: Phaser.GameObjects.Text;
  private saindo = false;
  private botao!: Phaser.GameObjects.Container;
  private sirene?: Phaser.GameObjects.Image;

  constructor() {
    super('ambulancia');
  }

  private nomes() {
    const [, texto] = faseDaAmbulancia(this.grau + PULA_FASES);
    let curto = this.fase;
    let longo = this.fase;
    return texto.split(' ').map((c, i) => `transito-${i === 0 ? 'ambulancia' : c[3] === '3' ? CARROS_LONGOS[longo++ % CARROS_LONGOS.length] : CARROS_CURTOS[curto++ % CARROS_CURTOS.length]}-${c[0] === 'h' ? 'deitado' : 'empe'}`);
  }

  protected pecas() {
    return [...new Set(this.nomes()), 'rua-arbusto', 'clinica-chegada'];
  }

  protected montar() {
    Object.assign(this, { carros: [], pega: -1, saindo: false, sirene: undefined });
    this.t = new Transito(...faseDaAmbulancia(this.grau + PULA_FASES), folga(this.grau, 2.3, 1.6));
    this.rua();
    panel(this, 60, 96, W - 120, 84, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    outlinedText(this, W / 2, 122, 'Leve a ambulância até a saída', 28, '#ffffff', TXT.roxoEscuro).setDepth(41);
    this.conta = outlinedText(this, W / 2, 158, '', 22, '#ffffff', TXT.roxoEscuro).setDepth(41);
    const nomes = this.nomes();
    this.t.carros.forEach((c, i) => {
      const g = this.add.container(0, 0);
      const comp = c.tamanho * L;
      const s = this.add.graphics();
      s.fillStyle(0x1e2440, 0.3);
      if (c.deitado) s.fillRoundedRect(-comp / 2 + 8, -L * 0.2, comp - 12, L * 0.62, 22);
      else s.fillRoundedRect(-L * 0.36, -comp / 2 + 12, L * 0.8, comp - 14, 22);
      g.add([s, this.add.image(0, 0, `mg-${nomes[i]}`).setScale(L / DESENHO)]);
      if (i === 0) {
        this.sirene = this.add.image(22, -30, 'brilho').setDisplaySize(90, 90).setTint(0xff5a6e).setAlpha(0);
        g.add(this.sirene);
      }
      this.carros.push(g);
      this.por(i);
    });
    this.botao = button(this, W / 2, 1146, 330, 80, '', COR.ciano, COR.cianoEscuro, () => this.desfazer(), 30).setDepth(30);
    this.contar();
    this.aoArrastar((p, momento) => this.arrastar(p, momento));
  }

  private rua() {
    const lado = L * LADO_DA_RUA;
    const g = this.add.graphics();
    g.fillStyle(0x2f7d2a, 0.35).fillRoundedRect(X0 - 46, Y0 - 100, lado + 92, lado + 160, 44);
    g.fillStyle(0x74cc4c, 1).fillRoundedRect(X0 - 46, Y0 - 108, lado + 92, lado + 160, 44);
    g.fillStyle(0xb9a98c, 1).fillRoundedRect(X0 - 22, Y0 - 16, lado + 44, lado + 40, 26);
    g.fillStyle(0xfff3dc, 1).fillRoundedRect(X0 - 22, Y0 - 22, lado + 44, lado + 40, 26);
    g.fillStyle(0x56607e, 1).fillRoundedRect(X0 - 6, Y0 - 6, lado + 12, lado + 12, 14);
    // rua que sai pela direita
    const ys = Y0 + SAIDA * L;
    g.fillStyle(0xfff3dc, 1).fillRect(X0 + lado + 6, ys - 22, W, L + 40).fillStyle(0x56607e, 1).fillRect(X0 + lado - 6, ys - 6, W, L + 12);
    g.fillStyle(0xffe14d, 0.9);
    for (let k = 0; k < 2; k++) g.fillTriangle(X0 + lado + 2 + k * 24, ys + 32, X0 + lado + 2 + k * 24, ys + 72, X0 + lado + 22 + k * 24, ys + 52);
    g.fillStyle(0x6b7596, 1).fillRect(X0, ys + 2, lado, L - 4); // faixa da ambulância um pouco mais clara
    g.fillStyle(0xffffff, 0.35);
    for (let i = 1; i < LADO_DA_RUA; i++) for (let k = 0; k < LADO_DA_RUA; k++) {
      g.fillRoundedRect(X0 + k * L + 34, Y0 + i * L - 2, 36, 4, 2);
      g.fillRoundedRect(X0 + i * L - 2, Y0 + k * L + 34, 4, 36, 2);
    }
    for (const [x, y, e] of [[X0 + 10, Y0 - 34, 96], [X0 + 128, Y0 - 38, 74], [X0 + 250, Y0 - 34, 90]]) {
      const a = this.add.image(x, y, 'mg-rua-arbusto').setOrigin(0.5, 1);
      a.setScale(e / a.width);
    }
    const c = this.add.image(X0 + lado - 96, Y0 - 24, 'mg-clinica-chegada').setOrigin(0.5, 1);
    c.setScale(196 / c.width);
  }

  private meio(i: number, casa = this.t.carros[i].casa) {
    const c = this.t.carros[i];
    const ao = (casa + c.tamanho / 2) * L;
    const na = (c.rua + 0.5) * L;
    return c.deitado ? { x: X0 + ao, y: Y0 + na } : { x: X0 + na, y: Y0 + ao };
  }

  private por(i: number, casa?: number) {
    const m = this.meio(i, casa);
    const c = this.t.carros[i];
    this.carros[i].setPosition(m.x, m.y).setDepth(10 + (m.y + (c.deitado ? L / 2 : (c.tamanho * L) / 2)) / 1000);
  }

  private contar() {
    this.contarLimite(this.conta, this.t.limite, this.t.movimentos, `   dá para sair em ${this.t.ideal}`);
    const n = DESFAZER - this.t.desfeitas;
    (this.botao.list[1] as Phaser.GameObjects.Text).setText(`Desfazer (${n})`);
    this.botao.setAlpha(n ? 1 : 0.5);
  }

  protected comecar() {
    this.anuncio('Deslize os carros!', Y0 + L * 3, '#ffffff', 1200);
  }

  private arrastar(p: { x: number; y: number }, momento: 'desce' | 'move' | 'sobe') {
    if (this.saindo || !this.jogando) return;
    if (momento === 'desce') {
      const col = Math.floor((p.x - X0) / L);
      const lin = Math.floor((p.y - Y0) / L);
      this.pega = this.t.carros.findIndex((c) => (c.deitado ? c.rua === lin && col >= c.casa && col < c.casa + c.tamanho : c.rua === col && lin >= c.casa && lin < c.casa + c.tamanho));
      if (this.pega < 0) return;
      const c = this.t.carros[this.pega];
      this.agarrou = (c.deitado ? p.x - X0 : p.y - Y0) / L - c.casa;
      this.limites = this.t.limites(this.pega);
      this.tweens.add({ targets: this.carros[this.pega], scale: 1.04, duration: 80 });
      som('toque');
      return;
    }
    if (this.pega < 0) return;
    const i = this.pega;
    const c = this.t.carros[i];
    const casa = Phaser.Math.Clamp((c.deitado ? p.x - X0 : p.y - Y0) / L - this.agarrou, this.limites[0], this.limites[1]);
    if (momento === 'move') {
      this.por(i, casa);
      return;
    }
    this.pega = -1;
    const andou = this.t.mover(i, Math.round(casa));
    this.encaixar(i);
    if (!andou) return;
    som('juntar', 1);
    this.contar();
    if (this.t.livre) this.partir();
    else if (this.t.perdeu) this.semMovimentos(this.t.limite, this.t.movimentos, `O trânsito travou! Dá para sair em ${this.t.ideal} movimentos: olhe o caminho antes de mexer.`, () => this.contar());
  }

  private encaixar(i: number) {
    this.tweens.add({ targets: this.carros[i], ...this.meio(i), scale: 1, duration: 110, ease: 'Quad.Out', onComplete: () => !this.saindo && this.por(i) });
  }

  private desfazer() {
    if (!this.jogando || this.saindo) return;
    const i = this.t.desfazer();
    if (i < 0) {
      som('erro');
      if (this.t.desfeitas >= DESFAZER) floatText(this, W / 2, 1080, 'Acabaram!', '#ffd0d8', 95);
      return;
    }
    som('desfazer');
    this.encaixar(i);
    this.contar();
  }

  private partir() {
    this.saindo = true;
    const a = this.carros[0];
    som('entregar');
    vibrar(25);
    this.tweens.add({ targets: this.sirene!, alpha: 0.9, duration: 130, yoyo: true, repeat: 5 });
    smokeFx(this, a.x - L, a.y + 20, 12);
    this.tweens.add({ targets: a, x: W + 260, duration: 900, delay: 220, ease: 'Quad.In' });
    confettiFx(this, W - 120, Y0 + SAIDA * L, 26, 50);
    this.time.delayedCall(1200, () => {
      const m = this.t.movimentos;
      this.terminar({ estrelas: this.t.estrelas(), texto: `O paciente chegou à clínica em ${m} movimentos.${m > this.t.ideal ? ` Dá para sair em ${this.t.ideal}!` : ' Não existe caminho mais curto!'}` });
    });
  }
}
