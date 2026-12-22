// Banho e tosa: esfregar, enxaguar, secar e pôr o laço que o bichinho pediu. Regras em src/core/banho.ts.
import * as Phaser from 'phaser';
import { Banho, type EtapaDoBanho } from '../../core/banho';
import { BANHO, faseDoBanho, LACOS, type CorDoLaco } from '../../data/banho';
import { floatText, heartsFx } from '../../ui/fx';
import { outlinedText, panel } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada } from '../../ui/premio';
import { caixa, visto } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { W } from '../../ui/tela';
import { CenaMinigame } from './base';

const ETAPAS: { id: EtapaDoBanho; icone: string; fala: string }[] = [
  { id: 'ensaboar', icone: 'mg-esponja', fala: 'Esfregue com a esponja!' },
  { id: 'enxaguar', icone: 'mg-chuveirinho', fala: 'Agora tire a espuma!' },
  { id: 'secar', icone: 'mg-secador', fala: 'Hora de secar o pelo!' },
  { id: 'laco', icone: 'mg-laco-rosa', fala: 'Qual laço ele pediu?' },
];
const PE = 985; // linha onde o bichinho está sentado
const ALTO = 660;
const BORDA = 800; // borda da banheira

export class BanhoScene extends CenaMinigame {
  private banho!: Banho;
  private bicho!: Phaser.GameObjects.Container;
  private pet!: Phaser.GameObjects.Image;
  private manchas: (Phaser.GameObjects.Image | undefined)[] = [];
  private espumas: (Phaser.GameObjects.Image | undefined)[] = [];
  private gotas: (Phaser.GameObjects.Image | undefined)[] = [];
  private ferramenta!: Phaser.GameObjects.Image;
  private dedo: { x: number; y: number } | null = null;
  private pulgas: Phaser.GameObjects.Image[] = [];
  private barra!: Phaser.GameObjects.Graphics;
  private etapas!: Phaser.GameObjects.Container;
  private trocando = false;
  private barulho = 0;
  private relogio!: (resta: number, total: number) => void;
  private balao!: Phaser.GameObjects.Container;

  constructor() {
    super('banho');
  }

  protected pecas() {
    return ['esponja', 'chuveirinho', 'secador', 'banheira', ...LACOS.map((c) => `laco-${c}`), `paciente-${faseDoBanho(this.grau).fregues.sprite}`];
  }

  protected montar() {
    const cfg = faseDoBanho(this.grau);
    const f = cfg.fregues;
    Object.assign(this, { dedo: null, trocando: false, pulgas: [], espumas: [], gotas: [], manchas: [], barulho: 0 });
    this.texturas();
    this.bicho = this.add.container(W / 2, PE).setDepth(10);
    this.pet = this.add.image(0, 0, `mg-paciente-${f.sprite}`).setOrigin(0.5, 1);
    this.pet.setScale(ALTO / this.pet.height);
    this.bicho.add(this.pet);
    this.tweens.add({ targets: this.bicho, scaleY: 1.012, scaleX: 0.995, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.banho = new Banho(this.lugares(f), cfg);
    this.banho.pontos.forEach((p, i) => {
      if (!p.sujo) return;
      const m = this.add.image(p.x - W / 2, p.y - PE, 'banho-lama').setAngle(Phaser.Math.Between(0, 360)).setScale(Phaser.Math.FloatBetween(0.45, 0.65)).setAlpha(0.88);
      this.bicho.add(m);
      this.manchas[i] = m;
    });
    // a banheira passa na frente dele
    const b = this.add.image(W / 2, BORDA - 40, 'mg-banheira').setOrigin(0.5, 0).setDepth(20);
    b.setScale(690 / b.width);
    this.add.ellipse(W / 2, BORDA - 40 + b.displayHeight - 6, 560, 34, 0x3a2560, 0.22).setDepth(9);
    this.balao = this.pensamento();
    // topo: as quatro etapas e o quanto falta da atual
    panel(this, 40, 96, W - 80, 112, COR.fundo, COR.lavandaBorda, 28).setDepth(40);
    this.etapas = this.add.container(0, 0).setDepth(41);
    this.barra = this.add.graphics().setDepth(41);
    this.relogio = this.criarRelogio(118, 262);
    this.relogio(cfg.limite, cfg.limite);
    this.ferramenta = this.add.image(W - 120, 1130, 'mg-esponja').setDepth(30);
    this.trocarFerramenta();
    this.pintarTopo();
    this.aoArrastar((p, fase, andou) => this.mexer(p, fase, andou));
  }

  /** Pontos do pelo: uma malha sobre o desenho, sem o rosto e sem o que a banheira esconde. */
  private lugares(f: ReturnType<typeof faseDoBanho>['fregues']) {
    const out: { x: number; y: number }[] = [];
    const esc = this.pet.scale;
    const [w, h] = [this.pet.width * esc, ALTO];
    const chave = this.pet.texture.key;
    for (let l = 0, y = PE - h + 24; y < BORDA - 8; y += BANHO.passo * 0.86, l++) {
      for (let x = W / 2 - w / 2 + (l % 2 ? BANHO.passo / 2 : 0); x < W / 2 + w / 2; x += BANHO.passo) {
        const [px, py] = [(x - W / 2 + w / 2) / esc, (y - PE + h) / esc];
        if ((this.textures.getPixelAlpha(Math.round(px), Math.round(py), chave) ?? 0) < 120) continue;
        const [dx, dy] = [(x - W / 2) / h - f.rosto.x, (y - PE + h) / h - f.rosto.y];
        if ((dx / f.rosto.rx) ** 2 + (dy / f.rosto.ry) ** 2 < 1) continue;
        out.push({ x, y });
      }
    }
    return out;
  }

  private texturas() {
    if (this.textures.exists('banho-espuma')) return;
    const g = this.add.graphics();
    const bolha = (x: number, y: number, r: number) => {
      g.fillStyle(0xbfe3f5, 1).fillCircle(x, y + 2, r);
      g.fillStyle(0xffffff, 1).fillCircle(x, y, r - 1.5);
      g.fillStyle(0xe4f5fd, 1).fillCircle(x + r * 0.15, y + r * 0.2, r * 0.62);
      g.fillStyle(0xffffff, 1).fillCircle(x - r * 0.3, y - r * 0.32, r * 0.3);
    };
    for (const [x, y, r] of [[40, 60, 30], [92, 50, 34], [66, 92, 32], [110, 96, 24], [28, 96, 20], [64, 28, 20], [116, 26, 14]]) bolha(x, y, r);
    g.generateTexture('banho-espuma', 140, 130).clear();
    g.fillStyle(0x6b4526, 0.95).fillCircle(60, 60, 34).fillCircle(92, 74, 20).fillCircle(36, 84, 18).fillCircle(76, 30, 14).fillCircle(104, 40, 8).fillCircle(20, 44, 8);
    g.fillStyle(0x8a5c34, 0.9).fillCircle(54, 52, 18).fillCircle(90, 70, 9);
    g.generateTexture('banho-lama', 120, 110).clear();
    g.fillStyle(0x4fb6e0, 0.95).fillCircle(20, 34, 16).fillTriangle(6, 27, 34, 27, 20, 2);
    g.fillStyle(0xd8f4ff, 1).fillEllipse(14, 32, 8, 13);
    g.generateTexture('banho-gota', 40, 52).destroy();
  }

  /** O laço que ele quer: aparece no começo e depois vira um "?". */
  private pensamento() {
    const c = this.add.container(612, 312).setDepth(25);
    const g = this.add.graphics();
    g.fillStyle(0xcdb8e6, 1).fillCircle(0, 5, 82).fillCircle(-78, 92, 18).fillCircle(-104, 126, 11);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 80).fillCircle(-78, 89, 16).fillCircle(-104, 124, 9);
    const l = encaixada(this, 0, 0, `mg-laco-${this.banho.pedido}`, 122);
    c.add([g, l]);
    c.setData('laco', l);
    this.tweens.add({ targets: c, y: 304, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return c;
  }

  protected comecar() {
    this.anuncio(ETAPAS[0].fala, 640);
    this.time.delayedCall(faseDoBanho(this.grau).mostra * 1000, () => {
      const l = this.balao.getData('laco') as Phaser.GameObjects.Image;
      const q = outlinedText(this, 0, 0, '?', 96, '#ffffff', TXT.roxo).setAlpha(0);
      this.balao.add(q);
      this.tweens.add({ targets: l, alpha: 0, duration: 250 });
      this.tweens.add({ targets: q, alpha: 1, duration: 250 });
    });
    const pts = this.banho.pontos;
    for (let k = 0; k < this.banho.pulgas; k++) {
      const p = pts[Math.floor(Math.random() * pts.length)];
      const im = this.add.image(p.x, p.y, 'pulga').setDisplaySize(62, 62).setDepth(26).setInteractive({ useHandCursor: true });
      im.on('pointerdown', () => this.pegar(im));
      this.pulgas.push(im);
      this.pular(im);
    }
  }

  private pular(im: Phaser.GameObjects.Image) {
    if (!im.active) return;
    const p = Phaser.Utils.Array.GetRandom(this.banho.pontos);
    const [x0, y0] = [im.x, im.y];
    const t = { v: 0 };
    this.tweens.add({
      targets: t, v: 1, duration: 420, delay: Phaser.Math.Between(700, 1500), ease: 'Sine.InOut',
      onUpdate: () => im.active && im.setPosition(x0 + (p.x - x0) * t.v, y0 + (p.y - y0) * t.v - Math.sin(t.v * Math.PI) * 90),
      onComplete: () => this.pular(im),
    });
  }

  private pegar(im: Phaser.GameObjects.Image) {
    if (!this.jogando || !this.banho.pegarPulga()) return;
    im.disableInteractive();
    this.pulgas = this.pulgas.filter((q) => q !== im);
    som('estouro', 3);
    vibrar(15);
    floatText(this, im.x, im.y - 20, 'Peguei!', TXT.dourado, 95);
    this.tweens.killTweensOf(im);
    this.tweens.add({ targets: im, scale: 0, angle: 200, duration: 220, onComplete: () => im.destroy() });
    this.conferir();
  }

  private trocarFerramenta() {
    const e = ETAPAS.find((q) => q.id === this.banho.etapa)!;
    this.ferramenta.setTexture(e.icone).setVisible(this.banho.etapa !== 'laco');
    this.ferramenta.setScale(180 / this.ferramenta.width).setPosition(W - 130, 1120).setAngle(0);
  }

  private pintarTopo() {
    this.etapas.removeAll(true);
    const agora = ETAPAS.findIndex((e) => e.id === this.banho.etapa);
    ETAPAS.forEach((e, k) => {
      const x = 118 + k * 162;
      const ic = encaixada(this, x, 138, e.icone, k === agora ? 66 : 48);
      if (k > agora && agora >= 0) ic.setAlpha(0.4);
      this.etapas.add(ic);
      if (agora < 0 || k < agora) this.etapas.add(visto(this, x + 26, 156, 12));
    });
    const parte = agora < 0 ? 1 : this.banho.etapa === 'laco' ? 0 : this.banho.parte();
    this.barra.clear();
    this.barra.fillStyle(0xd9c9ef, 1).fillRoundedRect(76, 178, W - 152, 18, 9);
    if (parte > 0.02) this.barra.fillStyle(COR.ciano, 1).fillRoundedRect(76, 178, Math.max(18, (W - 152) * Math.min(1, parte / BANHO.completo)), 18, 9);
  }

  private mexer(p: { x: number; y: number }, fase: 'desce' | 'move' | 'sobe', andou: number) {
    if (this.trocando || this.banho.etapa === 'laco') return;
    if (fase === 'sobe') {
      this.dedo = null;
      return;
    }
    this.dedo = p;
    const e = this.banho.etapa;
    // a ferramenta fica ao lado do dedo, para não tampar o que está sendo feito
    if (e === 'ensaboar') this.ferramenta.setPosition(p.x + 10, p.y + 10).setAngle(Math.sin(p.x / 22) * 12);
    else if (e === 'enxaguar') this.ferramenta.setPosition(p.x + 62, p.y - 150).setAngle(0);
    else this.ferramenta.setPosition(p.x + 150, p.y - 10).setAngle(0);
    if (e === 'ensaboar' && andou) this.aplicar(this.banho.usar(p.x, p.y, andou));
  }

  protected passo(s: number) {
    const suja = this.banho.passarTempo(s);
    if (suja >= 0) this.sujou(suja);
    this.relogio(this.banho.resta, faseDoBanho(this.grau).limite);
    if (this.banho.perdeu && !this.trocando) {
      this.dedo = null;
      const falta = ETAPAS.length - ETAPAS.findIndex((q) => q.id === this.banho.etapa);
      this.terminar({
        estrelas: 0, texto: `A água acabou com ${Math.round(this.banho.parte() * 100)}% da etapa pronta. ${falta > 1 ? `Faltavam ${falta} etapas!` : 'Faltava só o laço!'}`,
        socorro: { da: '+15 segundos', usar: () => this.banho.maisTempo(15) },
      });
      return;
    }
    if (!this.dedo || this.trocando) return;
    const e = this.banho.etapa;
    this.barulho -= s;
    if (e === 'enxaguar' || e === 'secar') {
      this.aplicar(this.banho.usar(this.dedo.x, this.dedo.y, s));
      if (!this.dedo) return; // a etapa pode ter acabado agora
      for (let k = 0; k < 2; k++) (e === 'enxaguar' ? this.pingo() : this.sopro());
      if (this.barulho <= 0) {
        this.barulho = 0.16;
        som(e === 'enxaguar' ? 'agua' : 'vento');
      }
    }
  }

  private pingo() {
    const d = this.dedo!;
    const x = d.x + Phaser.Math.Between(-46, 46);
    const g = this.add.image(x, d.y - 100, 'banho-gota').setScale(0.42, 0.62).setDepth(28).setAlpha(0.9);
    this.tweens.add({ targets: g, y: d.y + Phaser.Math.Between(20, 90), alpha: 0.2, duration: 260, onComplete: () => g.destroy() });
  }

  private sopro() {
    const d = this.dedo!;
    const y = d.y + Phaser.Math.Between(-40, 40);
    const r = this.add.rectangle(d.x + 80, y, Phaser.Math.Between(26, 60), 5, 0xffffff, 0.75).setDepth(28);
    this.tweens.add({ targets: r, x: d.x - Phaser.Math.Between(50, 110), y: y + (y - d.y) * 0.5, alpha: 0, duration: 260, onComplete: () => r.destroy() });
  }

  /** Mostra no pelo o que ficou pronto. */
  private aplicar(novos: number[]) {
    if (!novos.length) return;
    const e = this.banho.etapa;
    for (const i of novos) {
      const p = this.banho.pontos[i];
      const [x, y] = [p.x - W / 2, p.y - PE];
      if (e === 'ensaboar') {
        const m = this.manchas[i];
        if (m) this.tweens.add({ targets: m, alpha: 0, scale: m.scale * 0.4, duration: 250, onComplete: () => m.destroy() });
        this.manchas[i] = undefined;
        const s = this.add.image(x + Phaser.Math.Between(-8, 8), y + Phaser.Math.Between(-8, 8), 'banho-espuma').setAngle(Phaser.Math.Between(-60, 60)).setScale(0.1);
        this.bicho.add(s);
        this.espumas[i] = s;
        this.tweens.add({ targets: s, scale: Phaser.Math.FloatBetween(0.55, 0.78), duration: 260, ease: 'Back.Out' });
      } else if (e === 'enxaguar') {
        const s = this.espumas[i];
        if (s) this.tweens.add({ targets: s, y: s.y + 60, alpha: 0, scale: s.scale * 0.5, duration: 300, onComplete: () => s.destroy() });
        this.espumas[i] = undefined;
        const g = this.add.image(x + Phaser.Math.Between(-14, 14), y + Phaser.Math.Between(-14, 14), 'banho-gota').setScale(Phaser.Math.FloatBetween(0.45, 0.75));
        this.bicho.add(g);
        this.gotas[i] = g;
      } else {
        const g = this.gotas[i];
        if (g) this.tweens.add({ targets: g, x: g.x - 60, alpha: 0, duration: 240, onComplete: () => g.destroy() });
        this.gotas[i] = undefined;
        if (i % 3 === 0) {
          const f = this.add.image(p.x, p.y, 'faisca').setDisplaySize(44, 44).setDepth(27);
          this.tweens.add({ targets: f, angle: 90, alpha: 0, scale: f.scale * 1.6, duration: 420, onComplete: () => f.destroy() });
        }
      }
    }
    if (e === 'ensaboar') som('estouro', Math.floor(this.banho.parte() * 5));
    const caem = this.banho.sacudir();
    if (caem.length) this.sacudida(caem);
    this.pintarTopo();
    this.conferir();
  }

  /** Uma pulga sujou de novo um pedaço que já tinha espuma. */
  private sujou(i: number) {
    const p = this.banho.pontos[i];
    const e = this.espumas[i];
    this.espumas[i] = undefined;
    if (e) this.tweens.add({ targets: e, alpha: 0, scale: 0.1, duration: 200, onComplete: () => e.destroy() });
    const m = this.add.image(p.x - W / 2, p.y - PE, 'banho-lama').setAngle(Phaser.Math.Between(0, 360)).setScale(0.1).setAlpha(0.9);
    this.bicho.add(m);
    this.manchas[i] = m;
    this.tweens.add({ targets: m, scale: 0.58, duration: 240, ease: 'Back.Out' });
    som('erro');
    floatText(this, p.x, p.y - 20, 'A pulga sujou!', '#ffd0d8', 95);
    this.pintarTopo();
  }

  private sacudida(caem: number[]) {
    this.trocando = true;
    som('agua');
    vibrar(30);
    this.anuncio('Ele se sacudiu!', 640, TXT.dourado);
    this.tweens.add({ targets: this.bicho, x: W / 2 + 14, duration: 45, yoyo: true, repeat: 7, onComplete: () => { this.bicho.x = W / 2; this.trocando = false; } });
    for (const i of caem) {
      const s = this.espumas[i];
      this.espumas[i] = undefined;
      if (!s) continue;
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      this.tweens.add({ targets: s, x: s.x + Math.cos(a) * 300, y: s.y + Math.sin(a) * 260, alpha: 0, duration: 520, ease: 'Quad.Out', onComplete: () => s.destroy() });
    }
  }

  private conferir() {
    if (this.trocando) return;
    if (!this.banho.terminou()) {
      if (this.banho.etapa === 'ensaboar' && this.banho.parte() >= BANHO.completo && this.pulgas.length && !this.registry.get('avisoPulga')) {
        this.registry.set('avisoPulga', true);
        this.anuncio('Faltam as pulgas!', 640, TXT.dourado, 1400);
      }
      return;
    }
    this.trocando = true;
    this.registry.set('avisoPulga', false);
    this.dedo = null;
    // o que sobrou da etapa some sozinho
    const resto = this.banho.etapa === 'enxaguar' ? this.espumas : this.banho.etapa === 'secar' ? this.gotas : this.manchas;
    for (const r of resto) if (r) this.tweens.add({ targets: r, alpha: 0, duration: 250, onComplete: () => r.destroy() });
    som('entregar');
    heartsFx(this, W / 2, 400, 5);
    this.banho.avancar();
    this.time.delayedCall(500, () => {
      this.trocando = false;
      this.trocarFerramenta();
      this.pintarTopo();
      this.anuncio(ETAPAS.find((e) => e.id === this.banho.etapa)!.fala, 640);
      if (this.banho.etapa === 'laco') this.mostrarLacos();
    });
  }

  private mostrarLacos() {
    LACOS.forEach((cor, k) => {
      const c = this.add.container(105 + k * 170, 1140).setDepth(45);
      c.add([caixa(this, 0, 0, 154, 140, 0xfff8ec, COR.roxo, 30), encaixada(this, 0, 0, `mg-laco-${cor}`, 124)]);
      c.setScale(0).setSize(154, 140).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: c, scale: 1, duration: 300, delay: k * 80, ease: 'Back.Out' });
      c.on('pointerup', () => this.porLaco(cor, c));
    });
  }

  private porLaco(cor: CorDoLaco, de: Phaser.GameObjects.Container) {
    if (this.banho.etapa !== 'laco') return;
    const certo = this.banho.escolherLaco(cor);
    const { laco } = faseDoBanho(this.grau).fregues;
    const im = encaixada(this, de.x - W / 2, de.y - PE, `mg-laco-${cor}`, 130);
    this.bicho.add(im);
    this.tweens.add({
      targets: im, x: laco.x * ALTO, y: -ALTO + laco.y * ALTO, angle: laco.x * 90, duration: 480, ease: 'Back.Out',
      onComplete: () => {
        som(certo ? 'premio' : 'juntar', 2);
        vibrar(20);
        heartsFx(this, W / 2, 420, certo ? 12 : 4);
        const l = this.balao.list;
        (l[1] as Phaser.GameObjects.Image).setAlpha(1);
        (l[2] as Phaser.GameObjects.Text | undefined)?.setAlpha(0);
        this.tweens.add({ targets: this.bicho, y: PE - 30, duration: 160, yoyo: true, repeat: 1, ease: 'Quad.Out' });
        this.pintarTopo();
        this.time.delayedCall(900, () => {
          const e = this.banho.estrelas();
          const s = Math.round(this.banho.segundos);
          this.terminar({ estrelas: e, texto: `${faseDoBanho(this.grau).fregues.nome} ficou brilhando em ${s} segundos${certo ? ' e amou o laço!' : ', mas queria outro laço.'}` });
        });
      },
    });
  }
}
