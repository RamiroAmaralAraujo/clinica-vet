// Minigame "Combina Pet": combinar 3 petiscos iguais numa grade 8x8.
// As regras ficam em core/combina.ts; aqui é só desenho, toque e animação dos passos que as regras devolvem.
import * as Phaser from 'phaser';
import { Combina, Fase, progressoAposVitoria, faseAtual, type Objetivo, type Passo, type Peca, type Pos, type ResultadoTroca } from '../core/combina';
import type { Game } from '../core/Game';
import { writeSave } from '../core/save';
import { COLUNAS, FASES, LINHAS, NOVELO, PECAS, moedasDaFase } from '../data/combina';
import { PATIENTS, PET_NAMES } from '../data/patients';
import { FONT, button, goTo, hudPill, iconButton, outlinedText, panel } from '../ui/kit';
import { COR, TXT } from '../ui/paleta';

const W = 720;
const H = 1280;
const CELL = 80;
const GAP = 2;
const STEP = CELL + GAP;
const BW = COLUNAS * STEP - GAP; // 654
const BX = (W - BW) / 2;
const BY = 410;
const BORDA = 14;
const PECA = 72; // tamanho do desenho da peça dentro da casa
const BARRA_W = 500; // barra de pontos

const ELOGIOS = ['Muito bem!', 'Incrível!', 'Sensacional!', 'Fantástico!'];

type Vista = Phaser.GameObjects.Container;
const espera = (cena: Phaser.Scene, ms: number) => new Promise<void>((ok) => cena.time.delayedCall(ms, () => ok()));

export class CombinaScene extends Phaser.Scene {
  private g!: Game;
  private motor!: Combina;
  private fase!: Fase;
  private numero = 1;
  private vistas = new Map<number, Vista>();
  private ocupado = true;
  private arraste: { pos: Pos; x: number; y: number; feito: boolean } | null = null;
  private selecionada: Pos | null = null;
  private anelSel!: Phaser.GameObjects.Image;
  private dicaTimer?: Phaser.Time.TimerEvent;
  private dicaTweens: Phaser.Tweens.Tween[] = [];
  private faiscas!: Phaser.GameObjects.Particles.ParticleEmitter;
  private mostrado = { pontos: 0, coletadas: [] as number[] };
  private dicasDitas = new Set<string>();
  private hud!: {
    jogadas: Phaser.GameObjects.Text;
    pontos: Phaser.GameObjects.Text;
    barra: Phaser.GameObjects.Graphics;
    estrelas: Phaser.GameObjects.Image[];
    objetivos: { o: Objetivo; texto: Phaser.GameObjects.Text; icone: Phaser.GameObjects.Image; ok: Phaser.GameObjects.Text }[];
    fala: Phaser.GameObjects.Text;
    balao: Phaser.GameObjects.Container;
    pet: Phaser.GameObjects.Image;
  };

  constructor() {
    super('combina');
  }

  init(data: { fase?: number }) {
    this.g = this.registry.get('game');
    const liberada = faseAtual(this.g.state.combina, FASES.length);
    this.numero = Phaser.Math.Clamp(data?.fase ?? liberada, 1, liberada);
    this.vistas = new Map();
    this.ocupado = true;
    this.arraste = null;
    this.selecionada = null;
    this.dicaTweens = [];
    this.dicasDitas = new Set();
  }

  create() {
    this.cameras.main.fadeIn(220, 243, 231, 254);
    const def = FASES[this.numero - 1];
    this.fase = new Fase(def);
    this.motor = new Combina({ linhas: LINHAS, colunas: COLUNAS, cores: def.cores, rng: Math.random });
    this.mostrado = { pontos: 0, coletadas: new Array(def.cores).fill(0) };

    this.criarTexturas();
    this.add.image(0, 0, 'combina-fundo').setOrigin(0).setDepth(0);
    this.criarTabuleiro();
    // capa: o mesmo fundo por cima da grade, escondendo as peças novas enquanto descem do alto
    this.add.image(0, 0, 'combina-fundo').setOrigin(0).setCrop(0, 0, W, BY - BORDA).setDepth(20);
    this.criarHud();

    this.anelSel = this.add.image(0, 0, 'combina-selecao').setDepth(12).setVisible(false);
    this.tweens.add({ targets: this.anelSel, scale: 1.08, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.faiscas = this.add
      .particles(0, 0, 'faisca', {
        speed: { min: 120, max: 320 },
        lifespan: { min: 280, max: 600 },
        scale: { start: 0.45, end: 0 },
        rotate: { min: 0, max: 180 },
        alpha: { start: 1, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(16);

    this.input.on('pointerdown', this.aoTocar, this);
    this.input.on('pointermove', this.aoMover, this);
    this.input.on('pointerup', this.aoSoltar, this);
    this.input.on('pointerupoutside', this.aoSoltar, this);

    this.atualizarHud();
    this.popupInicio();
  }

  // ================================================================ texturas desenhadas na hora

  private criarTexturas() {
    const tex = this.textures;
    if (!tex.exists('combina-fundo')) {
      const t = tex.createCanvas('combina-fundo', W, H)!;
      const ctx = t.getContext();
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      // as pontas batem com o fundo da página, que aparece nas sobras da tela do iPhone
      grad.addColorStop(0, '#d6f3fa');
      grad.addColorStop(0.35, '#e4d5f8');
      grad.addColorStop(0.85, '#dcc9f3');
      grad.addColorStop(1, '#f3e7fe');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // patinhas clarinhas espalhadas
      const rnd = Phaser.Math.RND;
      rnd.sow(['combina']);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let k = 0; k < 26; k++) {
        const x = rnd.between(0, W);
        const y = rnd.between(0, H);
        const s = rnd.realInRange(0.6, 1.2);
        const a = rnd.realInRange(-0.6, 0.6);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.ellipse(0, 8, 14, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const [dx, dy] of [[-15, -8], [-5, -16], [6, -16], [16, -8]]) {
          ctx.beginPath();
          ctx.ellipse(dx, dy, 5, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      t.refresh();
    }
    if (!tex.exists('combina-listras')) {
      // fundo listrado da peça de linha (branco e cinza: ganha a cor da peça com setTint)
      const t = tex.createCanvas('combina-listras', 88, 88)!;
      const ctx = t.getContext();
      ctx.beginPath();
      ctx.roundRect(2, 2, 84, 84, 22);
      ctx.save();
      ctx.clip();
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = k % 2 ? '#ffffff' : '#b4b4b4';
        ctx.fillRect(0, k * 10 - 1, 88, 10);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
      t.refresh();
    }
    if (!tex.exists('combina-setas')) {
      // setinhas nas pontas mostrando para onde a peça de linha limpa
      const t = tex.createCanvas('combina-setas', 104, 104)!;
      const ctx = t.getContext();
      ctx.lineJoin = 'round';
      for (const lado of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(52 + lado * 50, 52);
        ctx.lineTo(52 + lado * 36, 40);
        ctx.lineTo(52 + lado * 36, 64);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#55357a';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fill();
      }
      t.refresh();
    }
    if (!tex.exists('combina-bomba')) {
      // anel de estrelinhas que gira em volta da peça-bomba
      const t = tex.createCanvas('combina-bomba', 110, 110)!;
      const ctx = t.getContext();
      ctx.strokeStyle = 'rgba(255,210,63,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(55, 55, 44, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const x = 55 + Math.cos(a) * 44;
        const y = 55 + Math.sin(a) * 44;
        const r = k % 2 ? 7 : 11;
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const rr = p % 2 ? r * 0.38 : r;
          const aa = (p * Math.PI) / 4;
          ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
        }
        ctx.closePath();
        ctx.fillStyle = '#ffe14d';
        ctx.strokeStyle = '#8a5a00';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fill();
      }
      t.refresh();
    }
    if (!tex.exists('combina-selecao')) {
      const t = tex.createCanvas('combina-selecao', 92, 92)!;
      const ctx = t.getContext();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.shadowColor = 'rgba(136,89,177,0.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(6, 6, 80, 80, 16);
      ctx.stroke();
      t.refresh();
    }
  }

  // ================================================================ tabuleiro

  private xy(p: Pos) {
    return { x: BX + p.c * STEP + CELL / 2, y: BY + p.r * STEP + CELL / 2 };
  }

  private casaEm(x: number, y: number): Pos | null {
    const c = Math.floor((x - BX) / STEP);
    const r = Math.floor((y - BY) / STEP);
    if (r < 0 || c < 0 || r >= LINHAS || c >= COLUNAS) return null;
    return { r, c };
  }

  private criarTabuleiro() {
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x000000, 0.16).fillRoundedRect(BX - BORDA, BY - BORDA + 8, BW + BORDA * 2, BW + BORDA * 2, 28);
    g.fillStyle(COR.roxoBorda, 1).fillRoundedRect(BX - BORDA, BY - BORDA + 4, BW + BORDA * 2, BW + BORDA * 2, 28);
    g.fillStyle(COR.roxo, 1).fillRoundedRect(BX - BORDA, BY - BORDA, BW + BORDA * 2, BW + BORDA * 2, 28);
    // grade escura (ameixa) para os petiscos coloridos saltarem aos olhos
    g.fillStyle(0x24163a, 1).fillRect(BX, BY, BW, BW);
    for (let r = 0; r < LINHAS; r++) {
      for (let c = 0; c < COLUNAS; c++) {
        const x = BX + c * STEP;
        const y = BY + r * STEP;
        g.fillStyle((r + c) % 2 ? 0x3b2858 : 0x4a3470, 1).fillRoundedRect(x, y, CELL, CELL, 12);
        g.fillStyle(0x000000, 0.22).fillRoundedRect(x, y, CELL, 10, { tl: 12, tr: 12, bl: 0, br: 0 }); // sombra interna em cima
        g.fillStyle(0xffffff, 0.06).fillRoundedRect(x + 4, y + CELL - 8, CELL - 8, 5, 2); // luz embaixo
      }
    }
    // aro de cima: fica por cima das peças, para elas "saírem" de trás da moldura ao cair
    const aro = this.add.graphics().setDepth(21);
    aro.lineStyle(BORDA, COR.roxo, 1).strokeRoundedRect(BX - BORDA / 2, BY - BORDA / 2, BW + BORDA, BW + BORDA, 21);
    aro.fillStyle(0xffffff, 0.22).fillRoundedRect(BX + 20, BY - BORDA + 3, BW - 40, 4, 2);
  }

  private criarVista(peca: Peca, x: number, y: number): Vista {
    const v = this.add.container(x, y).setDepth(10);
    if (peca.especial === 'bomba') {
      const aura = this.add.image(0, 0, 'brilho').setDisplaySize(130, 130).setTint(0xffe14d).setAlpha(1);
      this.tweens.add({ targets: aura, alpha: 0.5, duration: 520, yoyo: true, repeat: -1 });
      v.add(aura);
    }
    const linha = peca.especial === 'linhaH' || peca.especial === 'linhaV';
    if (linha) {
      const fundo = this.add.image(0, 0, 'combina-listras').setDisplaySize(76, 76).setTint(PECAS[peca.cor].cor).setAlpha(0.85);
      if (peca.especial === 'linhaV') fundo.setAngle(90);
      v.add(fundo);
    }
    const sprite = peca.cor < 0 ? NOVELO.sprite : PECAS[peca.cor].sprite;
    const img = this.add.image(0, 0, sprite).setDisplaySize(linha ? 62 : PECA, linha ? 62 : PECA);
    v.add(img);
    if (peca.especial === 'arcoiris') this.tweens.add({ targets: img, angle: 360, duration: 6000, repeat: -1 });
    if (linha) {
      const setas = this.add.image(0, 0, 'combina-setas').setDisplaySize(90, 90);
      if (peca.especial === 'linhaV') setas.setAngle(90);
      v.add(setas);
      this.tweens.add({ targets: setas, scale: setas.scale * 1.08, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    if (peca.especial === 'bomba') {
      const anel = this.add.image(0, 0, 'combina-bomba').setDisplaySize(90, 90);
      this.tweens.add({ targets: anel, angle: 360, duration: 3200, repeat: -1 });
      v.add(anel);
    }
    v.setData('img', img);
    this.vistas.set(peca.id, v);
    return v;
  }

  /** Começo da fase: todas as peças descem de cima, linha por linha. */
  private async encherTabuleiro() {
    let maior = 0;
    for (let r = LINHAS - 1; r >= 0; r--) {
      for (let c = 0; c < COLUNAS; c++) {
        const p = this.motor.grade[r][c]!;
        const { x, y } = this.xy({ r, c });
        const v = this.criarVista(p, x, y - STEP * (LINHAS + 1));
        const atraso = (LINHAS - 1 - r) * 45 + c * 12;
        maior = Math.max(maior, atraso);
        this.tweens.add({ targets: v, y, duration: 420, delay: atraso, ease: 'Quad.In', onComplete: () => this.pousar(v) });
      }
    }
    await espera(this, maior + 520);
  }

  private pousar(v: Vista) {
    this.tweens.add({ targets: v, scaleY: 0.86, scaleX: 1.1, duration: 70, yoyo: true, ease: 'Quad.Out' });
  }

  // ================================================================ HUD

  private criarHud() {
    const def = this.fase.def;
    const d = 22;
    const topo = 52;
    iconButton(this, 48, topo, 'casa', () => this.sair()).setDepth(d);
    hudPill(this, 270, topo, 180).setDepth(d);
    outlinedText(this, 360, topo, `Fase ${def.numero}`, 30, '#ffffff', TXT.roxoEscuro).setDepth(d);
    hudPill(this, 520, topo, 170).setDepth(d);
    this.add.image(510, topo, 'hud-moeda').setDisplaySize(62, 62).setDepth(d);
    outlinedText(this, 594, topo, String(this.g.state.coins), 28, TXT.texto, '#ffffff').setDepth(d);

    // cartão do topo: paciente | jogadas | objetivos
    panel(this, 18, 96, W - 36, 222, COR.fundo, COR.lavandaBorda, 30).setDepth(d);
    const pac = PATIENTS.find((p) => p.id === def.paciente) ?? PATIENTS[0];
    const nome = PET_NAMES[(def.numero - 1) % PET_NAMES.length];
    const chao = this.add.graphics().setDepth(d);
    chao.fillStyle(COR.lavandaMedia, 1).fillEllipse(128, 262, 170, 36);
    const pet = this.add.image(128, 270, pac.sprite).setOrigin(0.5, 1).setDisplaySize(160, 160).setDepth(d);
    this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.04, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.add.text(128, 292, nome, { fontFamily: FONT, fontSize: '24px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0.5).setDepth(d);

    const circ = this.add.graphics().setDepth(d);
    circ.fillStyle(COR.roxoBorda, 1).fillCircle(360, 210, 74);
    circ.fillStyle(COR.roxo, 1).fillCircle(360, 205, 72);
    circ.fillStyle(0xffffff, 0.18).fillEllipse(360, 160, 96, 30);
    const jogadas = outlinedText(this, 360, 192, '0', 64, '#ffffff', TXT.contorno).setDepth(d);
    this.add.text(360, 245, 'jogadas', { fontFamily: FONT, fontSize: '22px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(d);

    this.add.text(588, 122, 'Objetivo', { fontFamily: FONT, fontSize: '22px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5).setDepth(d);
    const objetivos = def.objetivos.map((o, k) => {
      const y = def.objetivos.length === 1 ? 210 : 175 + k * 78;
      const icone = this.add.image(530, y, o.tipo === 'pontos' ? 'hud-estrela' : PECAS[o.cor].sprite).setDisplaySize(64, 64).setDepth(d);
      const texto = outlinedText(this, 620, y, '', o.tipo === 'pontos' ? 28 : 34, TXT.texto, '#ffffff').setDepth(d);
      const ok = outlinedText(this, 620, y, '✓', 44, '#ffffff', TXT.verdeEscuro).setDepth(d).setVisible(false);
      return { o, texto, icone, ok };
    });

    // barra de pontos com as 3 estrelas
    const by = 352;
    const fundoBarra = this.add.graphics().setDepth(d);
    fundoBarra.fillStyle(0x000000, 0.12).fillRoundedRect(18, by - 22 + 4, W - 36, 44, 22);
    fundoBarra.fillStyle(COR.fundo, 1).fillRoundedRect(18, by - 22, W - 36, 44, 22);
    const pontos = outlinedText(this, 100, by, '0', 26, TXT.texto, '#ffffff').setDepth(d);
    const barra = this.add.graphics().setDepth(d);
    const estrelas = def.estrelas.map((e) => {
      const x = 186 + (BARRA_W * e) / this.maxBarra();
      return this.add.image(x, by, 'hud-estrela').setDisplaySize(44, 44).setDepth(d + 1).setTint(0x9a8aa8);
    });

    // Fabrine embaixo, dando dicas
    const rosto = this.add.graphics().setDepth(d);
    rosto.fillStyle(COR.roxoBorda, 1).fillCircle(84, 1178, 64);
    rosto.fillStyle(COR.fundo, 1).fillCircle(84, 1174, 62);
    this.add.image(84, 1174, 'fabrine-rosto').setDisplaySize(118, 118).setDepth(d);
    const balao = this.add.container(0, 0).setDepth(d);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.12).fillRoundedRect(162, 1108 + 5, 540, 132, 28);
    bg.fillStyle(COR.fundo, 1).fillRoundedRect(162, 1108, 540, 132, 28);
    bg.fillTriangle(164, 1150, 164, 1190, 138, 1176);
    const fala = this.add
      .text(432, 1174, '', { fontFamily: FONT, fontSize: '24px', color: TXT.texto, fontStyle: 'bold', align: 'center', wordWrap: { width: 500 }, lineSpacing: 4 })
      .setOrigin(0.5);
    balao.add([bg, fala]);
    this.hud = { jogadas, pontos, barra, estrelas, objetivos, fala, balao, pet };
    this.dizer('Arraste um petisco para trocar com o vizinho. Junte 3 iguais!');
  }

  private maxBarra() {
    return this.fase.def.estrelas[2] * 1.1;
  }

  private atualizarHud() {
    const f = this.fase;
    this.hud.jogadas.setText(String(f.jogadas));
    this.hud.pontos.setText(this.mostrado.pontos.toLocaleString('pt-BR'));
    const ratio = Math.min(1, this.mostrado.pontos / this.maxBarra());
    const b = this.hud.barra.clear();
    b.fillStyle(COR.lavandaMedia, 1).fillRoundedRect(186, 341, BARRA_W, 22, 11);
    if (ratio > 0) b.fillStyle(COR.ciano, 1).fillRoundedRect(186, 341, Math.max(22, BARRA_W * ratio), 22, 11);
    b.fillStyle(0xffffff, 0.35).fillRoundedRect(190, 343, Math.max(10, (BARRA_W - 8) * ratio), 6, 3);
    f.def.estrelas.forEach((e, k) => {
      const img = this.hud.estrelas[k];
      const acesa = this.mostrado.pontos >= e;
      if (acesa && img.getData('acesa') !== true) {
        img.setData('acesa', true).clearTint();
        this.tweens.add({ targets: img, scale: img.scale * 1.5, duration: 160, yoyo: true, ease: 'Quad.Out' });
        this.faiscas.particleTint = 0xffe14d;
        this.faiscas.explode(12, img.x, img.y);
      }
    });
    for (const ob of this.hud.objetivos) {
      const falta = ob.o.tipo === 'pontos' ? Math.max(0, ob.o.valor - this.mostrado.pontos) : Math.max(0, ob.o.qtd - this.mostrado.coletadas[ob.o.cor]);
      ob.texto.setText(falta.toLocaleString('pt-BR')).setVisible(falta > 0);
      if (falta === 0 && !ob.ok.visible) {
        ob.ok.setVisible(true).setScale(0);
        this.tweens.add({ targets: ob.ok, scale: 1, duration: 300, ease: 'Back.Out' });
      }
    }
  }

  private dizer(texto: string) {
    this.hud.fala.setText(texto);
    this.tweens.add({ targets: this.hud.fala, scale: { from: 0.85, to: 1 }, duration: 260, ease: 'Back.Out' });
  }

  private dizerUmaVez(chave: string, texto: string) {
    if (this.dicasDitas.has(chave)) return;
    this.dicasDitas.add(chave);
    this.dizer(texto);
  }

  // ================================================================ toque

  private aoTocar(p: Phaser.Input.Pointer) {
    if (this.ocupado) return;
    const pos = this.casaEm(p.x, p.y);
    if (!pos) return;
    this.arraste = { pos, x: p.x, y: p.y, feito: false };
  }

  private aoMover(p: Phaser.Input.Pointer) {
    const a = this.arraste;
    if (!a || a.feito || this.ocupado || !p.isDown) return;
    const dx = p.x - a.x;
    const dy = p.y - a.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    a.feito = true;
    const b = Math.abs(dx) > Math.abs(dy) ? { r: a.pos.r, c: a.pos.c + Math.sign(dx) } : { r: a.pos.r + Math.sign(dy), c: a.pos.c };
    this.marcar(null);
    if (this.motor.dentro(b)) void this.trocar(a.pos, b);
  }

  private aoSoltar() {
    const a = this.arraste;
    this.arraste = null;
    if (!a || a.feito || this.ocupado) return;
    // toque simples: seleciona; tocar numa vizinha da selecionada faz a troca
    const s = this.selecionada;
    if (s && this.motor.adjacentes(s, a.pos)) {
      this.marcar(null);
      void this.trocar(s, a.pos);
    } else if (s && s.r === a.pos.r && s.c === a.pos.c) this.marcar(null);
    else this.marcar(a.pos);
  }

  private marcar(pos: Pos | null) {
    this.selecionada = pos;
    if (!pos) {
      this.anelSel.setVisible(false);
      return;
    }
    const { x, y } = this.xy(pos);
    this.anelSel.setPosition(x, y).setVisible(true);
  }

  // ================================================================ jogada

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((ok) => this.tweens.add({ ...cfg, onComplete: () => ok() }));
  }

  private async trocar(a: Pos, b: Pos) {
    this.ocupado = true;
    this.pararDica();
    const pa = this.motor.peca(a)!;
    const pb = this.motor.peca(b)!;
    const va = this.vistas.get(pa.id)!;
    const vb = this.vistas.get(pb.id)!;
    const xa = this.xy(a);
    const xb = this.xy(b);
    va.setDepth(11);
    const res = this.motor.trocar(a, b);
    await Promise.all([
      this.tween({ targets: va, x: xb.x, y: xb.y, duration: 170, ease: 'Quad.InOut' }),
      this.tween({ targets: vb, x: xa.x, y: xa.y, duration: 170, ease: 'Quad.InOut' }),
    ]);
    va.setDepth(10);
    if (!res) {
      // não combinou: volta para o lugar com um balancinho
      await Promise.all([
        this.tween({ targets: va, x: xa.x, y: xa.y, duration: 200, ease: 'Back.Out' }),
        this.tween({ targets: vb, x: xb.x, y: xb.y, duration: 200, ease: 'Back.Out' }),
      ]);
      this.dizerUmaVez('invalida', 'Ops! A troca só vale se formar 3 ou mais iguais em linha.');
      this.liberar();
      return;
    }
    this.fase.registrar(res);
    this.atualizarHud();
    this.tweens.add({ targets: this.hud.jogadas, scale: 1.25, duration: 100, yoyo: true });
    await this.animarResultado(res);
    // garante que o que aparece bate com a conta das regras
    this.mostrado = { pontos: this.fase.pontos, coletadas: [...this.fase.coletadas] };
    this.atualizarHud();

    if (this.fase.venceu()) return this.vencer();
    if (this.fase.perdeu()) return this.perder();
    if (this.fase.jogadas === 3) this.dizer('Faltam só 3 jogadas. Capricha!');
    this.liberar();
  }

  private liberar() {
    this.ocupado = false;
    this.agendarDica();
  }

  private async animarResultado(res: ResultadoTroca) {
    for (const passo of res.passos) await this.animarPasso(passo);
    if (res.embaralho) await this.animarEmbaralho(res.embaralho);
  }

  private async animarPasso(passo: Passo) {
    // 1) especiais disparando
    for (const at of passo.ativadas) this.efeitoEspecial(at.pos, at.peca);
    if (passo.ativadas.some((a) => a.peca.especial === 'bomba' || a.peca.especial === 'arcoiris')) this.cameras.main.shake(160, 0.006);

    // 2) peças somem (as atingidas por especiais somem em onda, a partir de onde a especial estava)
    const origens = passo.ativadas.map((a) => a.pos);
    let fim = 0;
    const vistas = new Set<number>();
    let sx = 0;
    let sy = 0;
    for (const rem of passo.removidas) {
      if (vistas.has(rem.peca.id)) continue;
      vistas.add(rem.peca.id);
      const v = this.vistas.get(rem.peca.id);
      const { x, y } = this.xy(rem.pos);
      sx += x;
      sy += y;
      if (!v) continue;
      this.vistas.delete(rem.peca.id);
      const dist = origens.length ? Math.min(...origens.map((o) => Math.max(Math.abs(o.r - rem.pos.r), Math.abs(o.c - rem.pos.c)))) : 0;
      const atraso = dist * 28;
      fim = Math.max(fim, atraso + 230);
      this.tweens.add({ targets: v, scale: 1.22, duration: 90, delay: atraso, ease: 'Quad.Out' });
      this.tweens.add({
        targets: v,
        scale: 0,
        alpha: 0,
        duration: 140,
        delay: atraso + 90,
        ease: 'Quad.In',
        onStart: () => {
          this.faiscas.particleTint = rem.peca.cor >= 0 ? PECAS[rem.peca.cor].cor : 0xffffff;
          this.faiscas.explode(7, x, y);
        },
        onComplete: () => v.destroy(),
      });
      this.voarParaObjetivo(rem.peca, x, y, atraso);
    }
    const n = vistas.size || 1;
    this.textoFlutuante(sx / n, sy / n, `+${passo.pontos}`, 30 + Math.min(4, passo.cascata) * 3);
    if (passo.cascata >= 3) {
      this.elogio(ELOGIOS[Math.min(ELOGIOS.length - 1, passo.cascata - 3)]);
      if (passo.cascata >= 4) this.dizerUmaVez('cascata', 'Que sequência! Quando as peças caem e combinam sozinhas, os pontos se multiplicam.');
    }
    this.mostrado.pontos += passo.pontos;
    for (const r of passo.removidas) if (r.peca.cor >= 0 && r.peca.cor < this.mostrado.coletadas.length) this.mostrado.coletadas[r.peca.cor]++;
    this.atualizarHud();
    await espera(this, fim);

    // 3) especiais novas nascem
    for (const cr of passo.criadas) {
      const { x, y } = this.xy(cr.pos);
      const v = this.criarVista(cr.peca, x, y);
      v.setScale(0);
      this.tweens.add({ targets: v, scale: 1, duration: 260, ease: 'Back.Out' });
      const flash = this.add.image(x, y, 'brilho').setDisplaySize(150, 150).setDepth(15).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: flash, alpha: 0, scale: flash.scale * 1.5, duration: 400, onComplete: () => flash.destroy() });
      const e = cr.peca.especial;
      if (e === 'linhaH' || e === 'linhaV') this.dizerUmaVez('linha', 'Quatro iguais fazem um petisco listrado. Combine ele para limpar a fileira inteira!');
      if (e === 'bomba') this.dizerUmaVez('bomba', 'Juntou em L ou T? Virou um petisco brilhante que estoura tudo em volta!');
      if (e === 'arcoiris') this.dizerUmaVez('arcoiris', 'Cinco iguais formam o novelo arco-íris! Troque ele com um petisco para levar todos daquela cor.');
    }

    // 4) gravidade: o que estava em cima cai e nascem peças novas no alto
    let queda = 0;
    const cair = (v: Vista, para: Pos, linhas: number, atraso: number) => {
      const { x, y } = this.xy(para);
      const dur = 110 + 55 * Math.sqrt(linhas) * 2;
      queda = Math.max(queda, atraso + dur);
      this.tweens.add({ targets: v, x, y, duration: dur, delay: atraso, ease: 'Quad.In', onComplete: () => this.pousar(v) });
    };
    for (const q of passo.quedas) {
      const v = this.vistas.get(q.peca.id);
      if (v) cair(v, q.para, q.para.r - q.de.r, passo.criadas.length ? 120 : 0);
    }
    for (const nv of passo.novas) {
      const { x, y } = this.xy(nv.para);
      const v = this.criarVista(nv.peca, x, y - nv.acima * STEP);
      cair(v, nv.para, nv.acima, (passo.criadas.length ? 120 : 0) + 20);
    }
    await espera(this, queda + 90);
  }

  private efeitoEspecial(pos: Pos, peca: Peca) {
    const { x, y } = this.xy(pos);
    const cor = peca.cor >= 0 ? PECAS[peca.cor].cor : 0xffffff;
    const raio = (larg: number, alt: number, horizontal: boolean) => {
      const cx = horizontal ? BX + BW / 2 : x;
      const cy = horizontal ? y : BY + BW / 2;
      const fora = this.add.rectangle(cx, cy, horizontal ? BW : larg, horizontal ? larg : BW, cor, 0.75).setDepth(15);
      const meio = this.add.rectangle(cx, cy, horizontal ? BW : alt, horizontal ? alt : BW, 0xffffff, 1).setDepth(15);
      for (const r of [fora, meio]) {
        if (horizontal) r.setScale(0, 1);
        else r.setScale(1, 0);
        this.tweens.add({ targets: r, scaleX: 1, scaleY: 1, duration: 150, ease: 'Quad.Out' });
        this.tweens.add({ targets: r, alpha: 0, delay: 150, duration: 260, onComplete: () => r.destroy() });
      }
    };
    if (peca.especial === 'linhaH') raio(46, 16, true);
    if (peca.especial === 'linhaV') raio(46, 16, false);
    if (peca.especial === 'bomba') {
      const onda = this.add.image(x, y, 'brilho').setDisplaySize(80, 80).setTint(cor).setDepth(15).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: onda, scale: onda.scale * 4.5, alpha: 0, duration: 420, ease: 'Quad.Out', onComplete: () => onda.destroy() });
      this.faiscas.particleTint = 0xfff0a0;
      this.faiscas.explode(18, x, y);
    }
    if (peca.especial === 'arcoiris') {
      const raios = this.add.image(x, y, 'raios').setDisplaySize(260, 260).setDepth(15).setAlpha(0.9);
      this.tweens.add({ targets: raios, angle: 180, scale: raios.scale * 2.2, alpha: 0, duration: 650, ease: 'Quad.Out', onComplete: () => raios.destroy() });
    }
  }

  /** Peças que contam para um objetivo de coleta voam até o ícone dele. */
  private voarParaObjetivo(peca: Peca, x: number, y: number, atraso: number) {
    const ob = this.hud.objetivos.find((o) => o.o.tipo === 'coletar' && o.o.cor === peca.cor);
    if (!ob || peca.cor < 0) return;
    const mini = this.add.image(x, y, PECAS[peca.cor].sprite).setDisplaySize(56, 56).setDepth(40).setAlpha(0);
    const meioX = (x + ob.icone.x) / 2 + Phaser.Math.Between(-60, 60);
    const meioY = Math.min(y, ob.icone.y) - 80;
    const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x, y), new Phaser.Math.Vector2(meioX, meioY), new Phaser.Math.Vector2(ob.icone.x, ob.icone.y));
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      delay: atraso + 60,
      duration: 520,
      ease: 'Sine.In',
      onStart: () => mini.setAlpha(1),
      onUpdate: () => {
        const p = curva.getPoint(t.v);
        mini.setPosition(p.x, p.y);
      },
      onComplete: () => {
        mini.destroy();
        if (!ob.icone.getData('pulando')) {
          ob.icone.setData('pulando', true);
          this.tweens.add({ targets: ob.icone, scale: ob.icone.scale * 1.2, duration: 80, yoyo: true, onComplete: () => ob.icone.setData('pulando', false) });
        }
      },
    });
  }

  private async animarEmbaralho(lista: { de: Pos; para: Pos; peca: Peca }[]) {
    this.dizer('Sem jogadas possíveis! Vou misturar os petiscos.');
    this.elogio('Misturando!');
    await espera(this, 500);
    if (!lista.length) {
      // as regras começaram uma grade nova
      for (const v of this.vistas.values()) v.destroy();
      this.vistas.clear();
      await this.encherTabuleiro();
      return;
    }
    const centro = { x: BX + BW / 2, y: BY + BW / 2 };
    const vs = lista.map((m) => this.vistas.get(m.peca.id)!).filter(Boolean);
    await this.tween({ targets: vs, x: centro.x, y: centro.y, scale: 0.6, duration: 320, ease: 'Quad.In' });
    await Promise.all(
      lista.map((m) => {
        const v = this.vistas.get(m.peca.id);
        if (!v) return Promise.resolve();
        const { x, y } = this.xy(m.para);
        return this.tween({ targets: v, x, y, scale: 1, duration: 380, delay: Phaser.Math.Between(0, 120), ease: 'Back.Out' });
      }),
    );
  }

  // ================================================================ dica quando o jogador fica parado

  private agendarDica() {
    this.dicaTimer?.remove();
    this.dicaTimer = this.time.delayedCall(6000, () => this.mostrarDica());
  }

  private mostrarDica() {
    if (this.ocupado) return;
    const d = this.motor.dica();
    if (!d) return;
    for (const pos of d) {
      const v = this.vistas.get(this.motor.peca(pos)!.id);
      if (!v) continue;
      const img = v.getData('img') as Phaser.GameObjects.Image;
      const base = img.scale;
      this.dicaTweens.push(this.tweens.add({ targets: img, scale: base * 1.18, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut', onStop: () => img.setScale(base) }));
    }
  }

  private pararDica() {
    this.dicaTimer?.remove();
    for (const t of this.dicaTweens) {
      t.stop();
    }
    this.dicaTweens = [];
  }

  // ================================================================ textos

  private textoFlutuante(x: number, y: number, msg: string, size: number) {
    const t = outlinedText(this, x, y, msg, size, '#ffffff', TXT.roxoEscuro).setDepth(30);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 800, delay: 150, ease: 'Quad.Out', onComplete: () => t.destroy() });
  }

  private elogio(msg: string) {
    const t = outlinedText(this, W / 2, BY + BW / 2, msg, 64, '#ffe14d', TXT.roxoEscuro).setDepth(30).setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 50, delay: 650, duration: 300, onComplete: () => t.destroy() });
  }

  // ================================================================ início, vitória e derrota

  private camada() {
    const layer = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, COR.noite, 0.62).setInteractive();
    layer.add(dim);
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 200 });
    return layer;
  }

  private cartao(layer: Phaser.GameObjects.Container, y: number, h: number) {
    const c = this.add.container(W / 2, y);
    c.add(panel(this, -300, -h / 2, 600, h, COR.fundo, COR.lavandaBorda, 36));
    layer.add(c);
    c.setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 320, ease: 'Back.Out' });
    return c;
  }

  private linhaObjetivos(c: Phaser.GameObjects.Container, y: number, falta: boolean) {
    const objs = this.fase.def.objetivos;
    const larg = 190;
    objs.forEach((o, k) => {
      const x = (k - (objs.length - 1) / 2) * larg;
      const n = falta ? this.fase.falta(o) : o.tipo === 'pontos' ? o.valor : o.qtd;
      const ic = this.add.image(x - 46, y, o.tipo === 'pontos' ? 'hud-estrela' : PECAS[o.cor].sprite).setDisplaySize(70, 70);
      const t = outlinedText(this, x + 30, y, n.toLocaleString('pt-BR'), 32, TXT.texto, '#ffffff').setOrigin(0, 0.5);
      c.add([ic, t]);
    });
  }

  private popupInicio() {
    const def = this.fase.def;
    const pac = PATIENTS.find((p) => p.id === def.paciente) ?? PATIENTS[0];
    const nome = PET_NAMES[(def.numero - 1) % PET_NAMES.length];
    const layer = this.camada();
    const c = this.cartao(layer, 640, 720);
    const titulo = outlinedText(this, 0, -300, `Fase ${def.numero}`, 60, '#ffffff', TXT.roxoEscuro);
    const melhor = this.g.state.combina.estrelas[def.numero - 1] ?? 0;
    const estrelas = [0, 1, 2].map((k) =>
      this.add.image((k - 1) * 70, -228 + (k === 1 ? -10 : 0), 'hud-estrela').setDisplaySize(64, 64).setTint(k < melhor ? 0xffffff : 0x9a8aa8),
    );
    const pet = this.add.image(0, -40, pac.sprite).setOrigin(0.5, 1).setDisplaySize(170, 170);
    this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.04, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const sub = this.add
      .text(0, 10, `Sessão de fisioterapia de ${nome} (${pac.species.toLowerCase()})`, {
        fontFamily: FONT,
        fontSize: '26px',
        color: TXT.texto,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5);
    const obj = this.add.text(0, 78, 'Objetivo', { fontFamily: FONT, fontSize: '24px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5);
    c.add([titulo, ...estrelas, pet, sub, obj]);
    this.linhaObjetivos(c, 135, false);
    const jog = this.add.text(0, 196, `em ${def.jogadas} jogadas`, { fontFamily: FONT, fontSize: '24px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5);
    c.add(jog);
    c.add(
      button(this, 0, 282, 300, 84, 'Jogar', COR.verde, COR.verdeEscuro, () => {
        this.tweens.add({
          targets: layer,
          alpha: 0,
          duration: 200,
          onComplete: async () => {
            layer.destroy();
            await this.encherTabuleiro();
            this.liberar();
          },
        });
      }, 36),
    );
    // escolher outra fase já liberada
    const liberada = Math.min(this.g.state.combina.nivel, FASES.length);
    const seta = (dir: -1 | 1) => {
      const alvo = def.numero + dir;
      if (alvo < 1 || alvo > liberada) return;
      const s = this.add.container(dir * 250, -300);
      const g = this.add.graphics();
      g.fillStyle(COR.roxoEscuro, 1).fillCircle(0, 4, 30);
      g.fillStyle(COR.roxo, 1).fillCircle(0, 0, 30);
      g.fillStyle(0xffffff, 1).fillTriangle(dir * 13, 0, -dir * 9, -13, -dir * 9, 13);
      s.add(g).setSize(64, 64).setInteractive({ useHandCursor: true });
      s.on('pointerup', () => this.scene.restart({ fase: alvo }));
      c.add(s);
    };
    seta(-1);
    seta(1);
  }

  private async vencer() {
    this.pararDica();
    this.ocupado = true;
    this.dizer(`Sessão concluída! ${PET_NAMES[(this.fase.def.numero - 1) % PET_NAMES.length]} já está bem melhor.`);
    this.elogio('Fase concluída!');
    await espera(this, 900);
    // jogadas que sobraram viram pontos, uma por uma
    const sobra = this.fase.jogadas;
    const estrelas = this.fase.estrelasDaVitoria();
    for (let k = 0; k < sobra; k++) {
      const alvo = this.xy({ r: Phaser.Math.Between(0, LINHAS - 1), c: Phaser.Math.Between(0, COLUNAS - 1) });
      const bola = this.add.image(360, 205, 'faisca').setDepth(40).setScale(0.8).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: bola,
        x: alvo.x,
        y: alvo.y,
        duration: 360,
        ease: 'Quad.In',
        onComplete: () => {
          bola.destroy();
          this.faiscas.particleTint = 0xffe14d;
          this.faiscas.explode(10, alvo.x, alvo.y);
          this.textoFlutuante(alvo.x, alvo.y, '+250', 30);
          this.mostrado.pontos += 250;
          this.atualizarHud();
        },
      });
      this.fase.jogadas--;
      this.hud.jogadas.setText(String(this.fase.jogadas));
      await espera(this, 150);
    }
    await espera(this, sobra ? 600 : 100);
    const pontos = this.fase.pontos + sobra * 250;
    const moedas = moedasDaFase(estrelas);
    const s = this.g.state;
    s.combina = progressoAposVitoria(s.combina, this.fase.def.numero, estrelas, FASES.length);
    s.coins += moedas;
    writeSave(s);
    this.popupVitoria(estrelas, pontos, moedas);
  }

  private popupVitoria(estrelas: number, pontos: number, moedas: number) {
    const layer = this.camada();
    const raios = this.add.image(W / 2, 470, 'raios').setDisplaySize(900, 900).setAlpha(0.8);
    layer.add(raios);
    this.tweens.add({ targets: raios, angle: 360, duration: 12000, repeat: -1 });
    const c = this.cartao(layer, 680, 640);
    const titulo = outlinedText(this, 0, -265, 'Muito bem!', 64, '#ffe14d', TXT.roxoEscuro);
    c.add(titulo);
    [0, 1, 2].forEach((k) => {
      const x = (k - 1) * 130;
      const y = -150 + (k === 1 ? -24 : 0);
      const vazia = this.add.image(x, y, 'hud-estrela').setDisplaySize(120, 120).setTint(0x9a8aa8).setAlpha(0.6);
      c.add(vazia);
      if (k < estrelas) {
        const cheia = this.add.image(x, y, 'hud-estrela').setDisplaySize(120, 120).setScale(0);
        c.add(cheia);
        this.tweens.add({
          targets: cheia,
          scale: 120 / cheia.width,
          duration: 360,
          delay: 400 + k * 350,
          ease: 'Back.Out',
          onStart: () => {
            this.faiscas.particleTint = 0xffe14d;
            this.faiscas.explode(20, W / 2 + x, 680 + y);
          },
        });
      }
    });
    c.add(outlinedText(this, 0, -30, `${pontos.toLocaleString('pt-BR')} pontos`, 40, TXT.texto, '#ffffff'));
    const moeda = this.add.image(-50, 50, 'hud-moeda').setDisplaySize(70, 70);
    c.add([moeda, outlinedText(this, 30, 50, `+${moedas}`, 44, TXT.dourado, TXT.contorno)]);
    const proxima = this.fase.def.numero < FASES.length;
    c.add(
      button(this, proxima ? -140 : 0, 210, 250, 84, 'Menu', COR.roxo, COR.roxoEscuro, () => goTo(this, 'menu'), 32),
    );
    if (proxima) c.add(button(this, 140, 210, 250, 84, 'Próxima', COR.verde, COR.verdeEscuro, () => goTo(this, 'combina', { fase: this.fase.def.numero + 1 }), 32));
    else c.add(this.add.text(0, 130, 'Você completou todas as fases! Novas fases em breve.', { fontFamily: FONT, fontSize: '22px', color: TXT.suave, fontStyle: 'bold', align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5));
  }

  private perder() {
    this.pararDica();
    this.ocupado = true;
    this.dizer('Quase! Vamos tentar de novo?');
    const layer = this.camada();
    const c = this.cartao(layer, 640, 560);
    c.add(outlinedText(this, 0, -210, 'Acabaram as jogadas', 46, '#ffffff', TXT.roxoEscuro));
    const pac = PATIENTS.find((p) => p.id === this.fase.def.paciente) ?? PATIENTS[0];
    c.add(this.add.image(0, -40, pac.sprite).setOrigin(0.5, 1).setDisplaySize(130, 130));
    c.add(this.add.text(0, 0, 'Faltou:', { fontFamily: FONT, fontSize: '24px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5));
    this.linhaObjetivos(c, 60, true);
    c.add(button(this, -140, 180, 250, 84, 'Menu', COR.roxo, COR.roxoEscuro, () => goTo(this, 'menu'), 32));
    c.add(button(this, 140, 180, 250, 84, 'De novo', COR.verde, COR.verdeEscuro, () => goTo(this, 'combina', { fase: this.fase.def.numero }), 32));
  }

  private sair() {
    this.pararDica();
    goTo(this, 'menu');
  }
}
