// Minigame "Combina Pet": combinar 3 petiscos iguais numa grade 8x8.
// As regras ficam em core/combina.ts; aqui é só desenho, toque e animação dos passos que as regras devolvem.
import * as Phaser from 'phaser';
import {
  COR_CAIXA,
  COR_LAMA,
  COR_REMEDIO,
  Combina,
  Fase,
  estadoDoMapa,
  totalDeEstrelas,
  progressoAposVitoria,
  faseAtual,
  type Especial,
  type Objetivo,
  type Passo,
  type Peca,
  type Pos,
  type ResultadoTroca,
} from '../core/combina';
import { SEGUNDOS_EXTRAS } from '../data/combina';
import type { Game } from '../core/Game';
import { writeSave } from '../core/save';
import { PARTIDA } from '../data/desafio';
import { rotuloDeEnergia, semEnergia } from '../ui/energia';
import { COLUNAS, ELOGIOS, FASES, FERRAMENTAS, LINHAS, MAIS_JOGADAS, NOVELO, PECAS, REFORCOS, moedasDaFase, patinhasDaFase, type FerramentaId } from '../data/combina';
import { MASCOTE_AJUDA } from '../data/diversao';
import { PATIENTS, PET_NAMES } from '../data/patients';
import { REFORCO_SEQUENCIA } from '../data/premios';
import { FONT, button, closeButton, goTo, ribbon, hudPill, iconButton, outlinedText, panel, mostrarMoedas } from '../ui/kit';
import { pedirFundos, soltarFundos } from '../ui/fundos';
import { COR, TXT } from '../ui/paleta';
import { encaixada, mostrarGanho } from '../ui/premio';
import { som, vibrar } from '../ui/som';

import { ALTURA, FOLGA, H, prepararCamera, toque, W } from '../ui/tela';
const CELL = 80;
const GAP = 2;
const STEP = CELL + GAP;
const BW = COLUNAS * STEP - GAP; // 654
const BX = (W - BW) / 2;
const BY = 410;
const BORDA = 14;
const PECA = 72; // tamanho do desenho da peça dentro da casa
const BARRA_W = 500; // barra de pontos

const REMEDIO_SPRITE = 'remedios-4'; // o xarope da clínica é o "remédio" que desce até o paciente
const COR_GELATINA = 0xff6fae;

/** Número de fase que não vale para a ladeira (a fase do dia não é do mapa). */
const FORA_DO_MAPA = -Infinity;

const LUGARES = ['fundo-fisio', 'fundo-parque', 'fundo-hidro', 'fundo-petshop', 'fundo-sitio', 'fundo-praca-festa', 'fundo-hidro', 'fundo-parque', 'fundo-estrada', 'fundo-padaria', 'fundo-quitanda', 'fundo-rede', 'fundo-rio', 'fundo-camara']; // um lugar a cada 10 fases

type Vista = Phaser.GameObjects.Container;
const espera = (cena: Phaser.Scene, ms: number) => new Promise<void>((ok) => cena.time.delayedCall(ms, () => ok()));

export class CombinaScene extends Phaser.Scene {
  private g!: Game;
  private motor!: Combina;
  private fase!: Fase;
  private numero = 1;
  private dia = false; // fase do dia: não mexe no mapa nem na ladeira
  private carga = 0; // petiscos já juntados para o mascote ajudar
  private botaoMascote?: { c: Phaser.GameObjects.Container; anel: Phaser.GameObjects.Graphics; cao: Phaser.GameObjects.Image };
  private vistas = new Map<number, Vista>();
  private ocupado = true;
  private arraste: { pos: Pos; x: number; y: number; feito: boolean } | null = null;
  private selecionada: Pos | null = null;
  private anelSel!: Phaser.GameObjects.Image;
  private dicaTimer?: Phaser.Time.TimerEvent;
  private dicaTweens: Phaser.Tweens.Tween[] = [];
  private faiscas!: Phaser.GameObjects.Particles.ParticleEmitter;
  private mostrado!: Fase; // o que já apareceu na tela (anda junto com a animação)
  private gelatinaG!: Phaser.GameObjects.Graphics;
  private ferramentas: Record<FerramentaId, number> = { martelo: 1, troca: 1, misturar: 1 };
  private modo: { id: FerramentaId; primeira?: Pos } | null = null;
  private botoesFerramenta = new Map<FerramentaId, Phaser.GameObjects.Container>();
  private moedasTxt!: Phaser.GameObjects.Text;
  private reforcos = new Set<Especial>();
  private dicasDitas = new Set<string>();
  private abrirComMapa = false;
  private pagou = false; // esta fase gastou energia
  private emJogo = false; // já fez uma jogada e ainda não venceu: sair agora conta como derrota
  /** Relógio das fases com tempo: só corre durante o jogo (não nos cartões). */
  private cronometro = false;
  private hud!: {
    jogadas: Phaser.GameObjects.Text;
    rotulo: Phaser.GameObjects.Text;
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

  init(data: { fase?: number; mapa?: boolean; dia?: boolean }) {
    this.g = this.registry.get('game');
    // entrando pelo menu (sem fase escolhida) ou pelo botão "Mapa": abre o mapa de fases primeiro
    this.abrirComMapa = data?.mapa === true || data?.fase === undefined;
    const liberada = faseAtual(this.g.state.combina, FASES.length);
    this.dia = !!data?.dia;
    this.numero = this.dia ? data.fase! : Phaser.Math.Clamp(data?.fase ?? liberada, 1, liberada);
    this.carga = 0;
    this.botaoMascote = undefined;
    this.vistas = new Map();
    this.ocupado = true;
    this.arraste = null;
    this.selecionada = null;
    this.dicaTweens = [];
    this.dicasDitas = new Set();
    this.ferramentas = { martelo: 1, troca: 1, misturar: 1 };
    this.modo = null;
    this.botoesFerramenta = new Map();
    this.reforcos = new Set();
    this.emJogo = this.pagou = false;
  }

  private lugarDaFase() {
    return LUGARES[Math.min(LUGARES.length - 1, Math.floor((this.numero - 1) / 10))];
  }

  preload() {
    soltarFundos(this, [this.lugarDaFase()]);
    pedirFundos(this, [this.lugarDaFase()]);
  }

  create() {
    prepararCamera(this);
    this.cameras.main.fadeIn(220, 243, 231, 254);
    const def = FASES[this.numero - 1];
    this.fase = new Fase(def);
    this.motor = new Combina({
      linhas: LINHAS,
      colunas: COLUNAS,
      cores: def.cores,
      rng: Math.random,
      mapa: def.mapa,
      remedios: def.remedios,
      portais: def.portais,
      relogio: def.relogio,
    });
    this.cronometro = false;
    this.mostrado = new Fase(def);

    this.criarTexturas();
    this.porFundo(0);
    this.criarTabuleiro();
    this.gelatinaG = this.add.graphics().setDepth(6);
    this.desenharGelatina();
    // capa: o mesmo fundo por cima da grade, escondendo as peças novas enquanto descem do alto
    this.porFundo(20, BY - BORDA);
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

    // saiu no meio da fase ou depois de perder: a sequência de vitórias volta a zero
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (!this.emJogo) return;
      this.g.premios.aoJogarFase(false);
      this.g.diversao.aoJogarFase(false, this.dia ? FORA_DO_MAPA : this.numero);
      writeSave(this.g.state);
    });

    this.input.on('pointerdown', this.aoTocar, this);
    this.input.on('pointermove', this.aoMover, this);
    this.input.on('pointerup', this.aoSoltar, this);
    this.input.on('pointerupoutside', this.aoSoltar, this);

    this.atualizarHud();
    if (this.abrirComMapa) this.mapaDeFases();
    else this.popupInicio();
    // fases com tempo: um segundo de cada vez, só enquanto se joga
    if (this.fase.porTempo) {
      this.time.addEvent({
        delay: 1000,
        loop: true,
        callback: () => {
          if (!this.cronometro || this.fase.venceu()) return;
          this.fase.passarTempo(1);
          this.mostrado.tempo = this.fase.tempo;
          this.atualizarHud();
          if (this.fase.tempo <= 10 && this.fase.tempo > 0) this.tweens.add({ targets: this.hud.jogadas, scale: 1.3, duration: 120, yoyo: true });
          if (this.fase.tempo === 10) this.dizer('Faltam 10 segundos! Rápido!');
          if (this.fase.tempo <= 0 && !this.ocupado) this.perder();
        },
      });
    }
  }

  /** Cenário da sessão: a cada dez fases muda o lugar. Um véu claro deixa as peças em destaque. */
  private porFundo(depth: number, altura = H + FOLGA) {
    const lugar = this.lugarDaFase();
    if (!this.textures.exists(lugar)) {
      this.add.image(0, -FOLGA, 'combina-fundo').setOrigin(0).setCrop(0, 0, W, altura + FOLGA).setDepth(depth);
      return;
    }
    const img = this.add.image(0, -FOLGA, lugar).setOrigin(0).setDepth(depth);
    const esc = Math.max(W / img.width, ALTURA / img.height);
    img.setScale(esc).setX((W - img.width * esc) / 2).setCrop(0, 0, img.width, (altura + FOLGA) / esc);
    this.add.rectangle(0, -FOLGA, W, altura + FOLGA, 0xf3e7fe, 0.42).setOrigin(0).setDepth(depth);
  }

  // ================================================================ texturas desenhadas na hora

  private criarTexturas() {
    const tex = this.textures;
    if (!tex.exists('combina-fundo')) {
      const t = tex.createCanvas('combina-fundo', W, ALTURA)!;
      const ctx = t.getContext();
      const grad = ctx.createLinearGradient(0, 0, 0, ALTURA);
      // as pontas batem com o fundo da página, que aparece nas sobras da tela do iPhone
      grad.addColorStop(0, '#d6f3fa');
      grad.addColorStop(0.35, '#e4d5f8');
      grad.addColorStop(0.85, '#dcc9f3');
      grad.addColorStop(1, '#f3e7fe');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, ALTURA);
      // patinhas clarinhas espalhadas
      const rnd = Phaser.Math.RND;
      rnd.sow(['combina']);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let k = 0; k < 26; k++) {
        const x = rnd.between(0, W);
        const y = rnd.between(0, ALTURA);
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
    if (!tex.exists('combina-gelo')) {
      // bloco de gelo por cima da peça: azul translúcido, brilhos e rachadinhas
      const t = tex.createCanvas('combina-gelo', 88, 88)!;
      const ctx = t.getContext();
      ctx.beginPath();
      ctx.roundRect(3, 3, 82, 82, 18);
      const g = ctx.createLinearGradient(0, 0, 88, 88);
      g.addColorStop(0, 'rgba(225,248,255,0.78)');
      g.addColorStop(0.5, 'rgba(150,220,250,0.5)');
      g.addColorStop(1, 'rgba(110,190,240,0.7)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.roundRect(12, 10, 34, 9, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(12, 23, 12, 7, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(60, 50);
      ctx.lineTo(70, 62);
      ctx.lineTo(66, 76);
      ctx.moveTo(70, 62);
      ctx.lineTo(80, 64);
      ctx.stroke();
      t.refresh();
    }
    if (!tex.exists('combina-grade')) {
      // grade roxa trançada por cima da peça
      const t = tex.createCanvas('combina-grade', 88, 88)!;
      const ctx = t.getContext();
      ctx.lineCap = 'round';
      for (const [cor, larg] of [
        ['#2b1a44', 11],
        ['#b48ae0', 6],
      ] as [string, number][]) {
        ctx.strokeStyle = cor;
        ctx.lineWidth = larg;
        for (const k of [22, 44, 66]) {
          ctx.beginPath();
          ctx.moveTo(k, 6);
          ctx.lineTo(k, 82);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(6, k);
          ctx.lineTo(82, k);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffe14d';
      for (const x of [22, 44, 66]) for (const y of [22, 44, 66]) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      t.refresh();
    }
    if (!tex.exists('combina-gelatina')) {
      // ícone do objetivo "gelatina": quadradinho rosa brilhante
      const t = tex.createCanvas('combina-gelatina', 88, 88)!;
      const ctx = t.getContext();
      ctx.beginPath();
      ctx.roundRect(6, 10, 76, 70, 20);
      ctx.fillStyle = '#c2407f';
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(6, 6, 76, 68, 20);
      ctx.fillStyle = '#ff6fae';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.roundRect(16, 14, 30, 10, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(62, 22, 5, 0, Math.PI * 2);
      ctx.fill();
      t.refresh();
    }
    if (!tex.exists('combina-espuma')) {
      // ícone do objetivo "espuma": um montinho de bolhas
      const t = tex.createCanvas('combina-espuma', 88, 88)!;
      const ctx = t.getContext();
      for (const [x, y, raio] of [[28, 54, 22], [60, 56, 20], [44, 32, 24], [66, 28, 10], [18, 26, 8]]) {
        const luz = ctx.createRadialGradient(x - raio * 0.3, y - raio * 0.4, 1, x, y, raio);
        luz.addColorStop(0, '#ffffff');
        luz.addColorStop(0.7, '#d5f4ff');
        luz.addColorStop(1, '#8edcf5');
        ctx.fillStyle = luz;
        ctx.beginPath();
        ctx.arc(x, y, raio, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4bb8dc';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      t.refresh();
    }
    if (!tex.exists('combina-seta-baixo')) {
      const t = tex.createCanvas('combina-seta-baixo', 40, 40)!;
      const ctx = t.getContext();
      ctx.beginPath();
      ctx.moveTo(20, 36);
      ctx.lineTo(4, 16);
      ctx.lineTo(13, 16);
      ctx.lineTo(13, 4);
      ctx.lineTo(27, 4);
      ctx.lineTo(27, 16);
      ctx.lineTo(36, 16);
      ctx.closePath();
      ctx.fillStyle = '#42C9E0';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fill();
      t.refresh();
    }
    if (!tex.exists('combina-lama')) {
      // lama: montinho marrom com bolhas e brilho
      const t = tex.createCanvas('combina-lama', 88, 88)!;
      const ctx = t.getContext();
      const blob = (cor: string, dy: number) => {
        ctx.fillStyle = cor;
        ctx.beginPath();
        ctx.moveTo(8, 70 + dy);
        ctx.bezierCurveTo(2, 40 + dy, 20, 12 + dy, 44, 14 + dy);
        ctx.bezierCurveTo(70, 10 + dy, 88, 40 + dy, 80, 70 + dy);
        ctx.bezierCurveTo(70, 84 + dy, 20, 86 + dy, 8, 70 + dy);
        ctx.fill();
      };
      blob('#4a2c17', 3);
      blob('#7a4a26', 0);
      ctx.fillStyle = '#5e3719';
      for (const [x, y, r] of [
        [30, 50, 8],
        [56, 40, 6],
        [50, 64, 5],
      ])
        ctx.beginPath(), ctx.arc(x, y, r, 0, Math.PI * 2), ctx.fill();
      ctx.fillStyle = 'rgba(255,220,170,0.45)';
      ctx.beginPath();
      ctx.ellipse(34, 26, 14, 5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(62, 28, 3, 0, Math.PI * 2);
      ctx.fill();
      t.refresh();
    }
    if (!tex.exists('combina-bolha')) {
      // bolha de sabão em volta do petisco (especial que flutua até um obstáculo)
      const t = tex.createCanvas('combina-bolha', 96, 96)!;
      const ctx = t.getContext();
      const g = ctx.createRadialGradient(48, 48, 26, 48, 48, 46);
      g.addColorStop(0, 'rgba(120,230,255,0)');
      g.addColorStop(0.75, 'rgba(120,230,255,0.25)');
      g.addColorStop(1, 'rgba(200,120,255,0.75)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(48, 48, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(30, 24, 11, 6, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(70, 70, 4, 0, Math.PI * 2);
      ctx.fill();
      t.refresh();
    }
    if (!tex.exists('combina-portal')) {
      const t = tex.createCanvas('combina-portal', 80, 26)!;
      const ctx = t.getContext();
      const g = ctx.createRadialGradient(40, 13, 2, 40, 13, 40);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(66,201,224,1)');
      g.addColorStop(0.8, 'rgba(136,89,177,0.9)');
      g.addColorStop(1, 'rgba(136,89,177,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(40, 13, 39, 12, 0, 0, Math.PI * 2);
      ctx.fill();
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
        if (this.motor.buraco[r][c]) {
          // buraco: a moldura "entra" no tabuleiro
          g.fillStyle(COR.roxo, 1).fillRect(x - 1, y - 1, CELL + 2, CELL + 2);
          continue;
        }
        g.fillStyle((r + c) % 2 ? 0x3b2858 : 0x4a3470, 1).fillRoundedRect(x, y, CELL, CELL, 12);
        g.fillStyle(0x000000, 0.22).fillRoundedRect(x, y, CELL, 10, { tl: 12, tr: 12, bl: 0, br: 0 }); // sombra interna em cima
        g.fillStyle(0xffffff, 0.06).fillRoundedRect(x + 4, y + CELL - 8, CELL - 8, 5, 2); // luz embaixo
      }
    }
    // esteira: setinhas nas casas, andando devagar
    for (const [k, para] of this.motor.esteira) {
      const de = { r: Math.floor(k / 100), c: k % 100 };
      const { x, y } = this.xy(de);
      const ang = Math.atan2(para.r - de.r, para.c - de.c);
      const seta = this.add.graphics().setDepth(5).setPosition(x, y).setRotation(ang);
      seta.fillStyle(0x42c9e0, 0.28).fillRoundedRect(-CELL / 2 + 2, -CELL / 2 + 2, CELL - 4, CELL - 4, 12);
      seta.lineStyle(6, 0xffffff, 0.35);
      for (const dx of [-14, 8]) {
        seta.beginPath();
        seta.moveTo(dx - 6, -12);
        seta.lineTo(dx + 6, 0);
        seta.lineTo(dx - 6, 12);
        seta.strokePath();
      }
    }
    // portais: entrada no fundo de uma casa e saída no alto de outra
    for (const pt of this.motor.portais) {
      const a = this.xy(pt.de);
      const b = this.xy(pt.para);
      const ent = this.add.image(a.x, a.y + CELL / 2 - 2, 'combina-portal').setDepth(13);
      const sai = this.add.image(b.x, b.y - CELL / 2 + 2, 'combina-portal').setDepth(13);
      for (const im of [ent, sai]) this.tweens.add({ targets: im, scaleX: 1.15, alpha: 0.7, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    // aro de cima: fica por cima das peças, para elas "saírem" de trás da moldura ao cair
    const aro = this.add.graphics().setDepth(21);
    aro.lineStyle(BORDA, COR.roxo, 1).strokeRoundedRect(BX - BORDA / 2, BY - BORDA / 2, BW + BORDA, BW + BORDA, 21);
    aro.fillStyle(0xffffff, 0.22).fillRoundedRect(BX + 20, BY - BORDA + 3, BW - 40, 4, 2);
  }

  private criarVista(peca: Peca, x: number, y: number): Vista {
    const v = this.add.container(x, y).setDepth(10);
    if (peca.cor === COR_LAMA) {
      const img = this.add.image(0, 0, 'combina-lama').setDisplaySize(CELL, CELL);
      this.tweens.add({ targets: img, scaleY: img.scaleY * 0.94, scaleX: img.scaleX * 1.04, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      v.add(img);
      v.setData('img', img);
      this.vistas.set(peca.id, v);
      return v;
    }
    if (peca.cor === COR_CAIXA) {
      const img = this.add.image(0, 0, 'tile-caixa').setDisplaySize(CELL, CELL);
      v.add(img);
      v.setData('img', img);
      this.pintarCaixa(v, peca.camadas ?? 1);
      this.vistas.set(peca.id, v);
      return v;
    }
    if (peca.cor === COR_REMEDIO) {
      const aura = this.add.image(0, 0, 'brilho').setDisplaySize(120, 120).setTint(0x42c9e0).setAlpha(0.8);
      this.tweens.add({ targets: aura, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
      const img = this.add.image(0, -4, REMEDIO_SPRITE).setDisplaySize(PECA, PECA);
      const seta = this.add.image(0, 34, 'combina-seta-baixo').setDisplaySize(26, 26);
      this.tweens.add({ targets: seta, y: 40, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      v.add([aura, img, seta]);
      v.setData('img', img);
      this.vistas.set(peca.id, v);
      return v;
    }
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
    if (peca.especial === 'peixe') {
      img.setDisplaySize(58, 58);
      const bolha = this.add.image(0, 0, 'combina-bolha').setDisplaySize(84, 84);
      v.add(bolha);
      this.tweens.add({ targets: [img, bolha], y: -4, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    v.setData('img', img);
    if (peca.trava) this.colocarTrava(v, peca);
    if (peca.relogio !== undefined) this.colocarRelogio(v, peca.relogio);
    if (peca.pulga) this.colocarPulga(v);
    this.vistas.set(peca.id, v);
    return v;
  }

  /** Selo da bomba-relógio: um despertador com quantas jogadas faltam. */
  /** A pulguinha fica no alto da peça, dando pulinhos. */
  private colocarPulga(v: Vista) {
    const img = this.add.image(20, -20, 'pulga').setDisplaySize(46, 46);
    v.add(img);
    v.setData('pulga', img);
    this.tweens.add({ targets: img, y: -29, duration: 190, yoyo: true, repeat: 1, loop: -1, loopDelay: Phaser.Math.Between(900, 1600), ease: 'Quad.Out' });
  }

  /** Depois da jogada, cada pulguinha que sobrou salta para a peça vizinha. */
  private async animarPulos(pulos: NonNullable<ResultadoTroca['pulos']>) {
    await Promise.all(
      pulos.map(async (p) => {
        const de = this.xy(p.de);
        const para = this.xy(p.para);
        (this.vistas.get(p.sai.id)?.getData('pulga') as Phaser.GameObjects.Image | undefined)?.destroy();
        const img = this.add.image(de.x + 20, de.y - 20, 'pulga').setDisplaySize(50, 50).setDepth(18);
        const t = { v: 0 };
        await this.tween({
          targets: t,
          v: 1,
          duration: 280,
          onUpdate: () => img.setPosition(de.x + 20 + (para.x - de.x) * t.v, de.y - 20 + (para.y - de.y) * t.v - Math.sin(t.v * Math.PI) * 60),
        });
        img.destroy();
        const v = this.vistas.get(p.entra.id);
        if (v) this.colocarPulga(v);
      }),
    );
    this.dizerUmaVez('pulga', 'As pulguinhas pulam para o vizinho depois de cada jogada. Combine a peça em que elas estão!');
  }

  private colocarRelogio(v: Vista, restam: number) {
    let selo = v.getData('relogio') as Phaser.GameObjects.Container | undefined;
    if (!selo) {
      selo = this.add.container(22, 22);
      const g = this.add.graphics();
      const t = outlinedText(this, 0, 1, '', 22, '#ffffff', '#5a1020');
      selo.add([g, t]);
      selo.setData({ g, t });
      v.add(selo);
      v.setData('relogio', selo);
    }
    const g = selo.getData('g') as Phaser.GameObjects.Graphics;
    const urgente = restam <= 3;
    g.clear();
    g.fillStyle(0x000000, 0.25).fillCircle(0, 3, 18);
    g.fillStyle(urgente ? 0xff3355 : 0xff8a2a, 1).fillCircle(0, 0, 18);
    g.lineStyle(3, 0xffffff, 1).strokeCircle(0, 0, 18);
    g.fillStyle(0xffffff, 1).fillRect(-10, -22, 6, 5).fillRect(4, -22, 6, 5);
    (selo.getData('t') as Phaser.GameObjects.Text).setText(String(restam));
    this.tweens.killTweensOf(selo);
    selo.setScale(1);
    if (urgente) this.tweens.add({ targets: selo, scale: 1.2, duration: 260, yoyo: true, repeat: -1 });
  }

  /** Caixinha com 2 camadas é mais escura e tem fita roxa; com 1 camada, papelão claro. */
  private pintarCaixa(v: Vista, camadas: number) {
    const img = v.getData('img') as Phaser.GameObjects.Image;
    img.setTint(camadas >= 2 ? 0xc79a6c : 0xffffff);
    (v.getData('fita') as Phaser.GameObjects.Graphics | undefined)?.destroy();
    if (camadas >= 2) {
      const fita = this.add.graphics();
      fita.fillStyle(COR.roxo, 1).fillRect(-6, -CELL / 2 + 4, 12, CELL - 8);
      fita.fillStyle(0xffffff, 0.35).fillRect(-6, -CELL / 2 + 4, 4, CELL - 8);
      v.add(fita);
      v.setData('fita', fita);
    } else v.setData('fita', undefined);
  }

  /** Gelo ou grade por cima da peça. */
  private colocarTrava(v: Vista, peca: Peca) {
    (v.getData('trava') as Phaser.GameObjects.Image | undefined)?.destroy();
    if (!peca.trava) {
      v.setData('trava', undefined);
      return;
    }
    const img = this.add.image(0, 0, peca.trava === 'gelo' ? 'combina-gelo' : 'combina-grade').setDisplaySize(CELL - 2, CELL - 2);
    if (peca.trava === 'gelo') img.setAlpha((peca.camadas ?? 1) >= 2 ? 1 : 0.72);
    v.add(img);
    v.setData('trava', img);
  }

  /** Gelatina rosa no fundo das casas (mais forte com 2 camadas). */
  private desenharGelatina() {
    const g = this.gelatinaG.clear();
    for (let r = 0; r < LINHAS; r++) {
      for (let c = 0; c < COLUNAS; c++) {
        const n = this.motor.gelatina[r][c];
        const x = BX + c * STEP;
        const y = BY + r * STEP;
        if (this.motor.espuma[r][c]) {
          // espuma do banho: a casa fica azul clarinha, com bolhas nos cantos
          g.fillStyle(0xdff7ff, 0.95).fillRoundedRect(x + 1, y + 1, CELL - 2, CELL - 2, 14);
          g.lineStyle(3, 0x8edcf5, 1).strokeRoundedRect(x + 2, y + 2, CELL - 4, CELL - 4, 13);
          const lado = (r + c) % 2 ? 1 : -1;
          for (const [bx, by, raio] of [[0.36, -0.36, 9], [0.22, -0.42, 5], [-0.38, 0.36, 7], [-0.25, 0.42, 4]]) {
            g.fillStyle(0xffffff, 1).fillCircle(x + CELL / 2 + bx * lado * CELL, y + CELL / 2 + by * CELL, raio);
            g.lineStyle(2, 0x8edcf5, 1).strokeCircle(x + CELL / 2 + bx * lado * CELL, y + CELL / 2 + by * CELL, raio);
          }
        }
        if (n <= 0) continue;
        g.fillStyle(COR_GELATINA, n >= 2 ? 0.95 : 0.6).fillRoundedRect(x + 2, y + 2, CELL - 4, CELL - 4, 12);
        g.lineStyle(3, n >= 2 ? 0xffd0e6 : 0xff9fcb, 1).strokeRoundedRect(x + 3, y + 3, CELL - 6, CELL - 6, 11);
        g.fillStyle(0xffffff, 0.35).fillRoundedRect(x + 10, y + 8, 26, 6, 3);
      }
    }
  }

  /** Começo da fase: todas as peças descem de cima, linha por linha. */
  private async encherTabuleiro() {
    let maior = 0;
    for (let r = LINHAS - 1; r >= 0; r--) {
      for (let c = 0; c < COLUNAS; c++) {
        const p = this.motor.grade[r][c];
        if (!p) continue; // buraco
        const { x, y } = this.xy({ r, c });
        if (p.cor === COR_CAIXA || p.cor === COR_LAMA || p.trava) {
          // obstáculos já estão no lugar: só aparecem
          const v = this.criarVista(p, x, y);
          v.setScale(0);
          this.tweens.add({ targets: v, scale: 1, duration: 300, delay: 200 + (r + c) * 20, ease: 'Back.Out' });
          continue;
        }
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
    outlinedText(this, 360, topo, this.dia ? 'Fase do dia' : `Fase ${def.numero}`, 30, '#ffffff', TXT.roxoEscuro).setDepth(d);
    hudPill(this, 520, topo, 170).setDepth(d);
    this.add.image(510, topo, 'hud-moeda').setDisplaySize(62, 62).setDepth(d);
    this.moedasTxt = outlinedText(this, 594, topo, String(this.g.state.coins), 28, TXT.texto, '#ffffff').setDepth(d);
    mostrarMoedas(this.moedasTxt, this.g.state.coins, 88);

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
    const rotulo = this.add
      .text(360, 245, this.fase.porTempo ? 'segundos' : 'jogadas', { fontFamily: FONT, fontSize: '22px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(d);

    this.add.text(588, 122, 'Objetivo', { fontFamily: FONT, fontSize: '22px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5).setDepth(d);
    const objetivos = def.objetivos.map((o, k) => {
      // 1 ou 2 em coluna; 3 ou 4 em duas colunas, para caber no cartão
      const muitos = def.objetivos.length > 2;
      const y = def.objetivos.length === 1 ? 210 : 175 + (muitos ? Math.floor(k / 2) : k) * 78;
      const x = muitos ? 484 + (k % 2) * 118 : 530;
      const xt = muitos ? x + 52 : 620;
      const icone = this.add.image(x, y, this.iconeObjetivo(o)).setDisplaySize(muitos ? 50 : 64, muitos ? 50 : 64).setDepth(d);
      const texto = outlinedText(this, xt, y, '', o.tipo === 'pontos' ? (muitos ? 21 : 28) : muitos ? 29 : 34, TXT.texto, '#ffffff').setDepth(d);
      const ok = outlinedText(this, xt, y, '✓', 44, '#ffffff', TXT.verdeEscuro).setDepth(d).setVisible(false);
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

    // ferramentas embaixo do tabuleiro
    this.criarFerramentas(1098);
    // Fabrine embaixo, dando dicas
    const rosto = this.add.graphics().setDepth(d);
    rosto.fillStyle(COR.roxoBorda, 1).fillCircle(66, 1228, 46);
    rosto.fillStyle(COR.fundo, 1).fillCircle(66, 1225, 44);
    this.add.image(66, 1225, 'fabrine-rosto').setDisplaySize(84, 84).setDepth(d);
    const balao = this.add.container(0, 0).setDepth(d);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.12).fillRoundedRect(124, 1190 + 4, 580, 78, 24);
    bg.fillStyle(COR.fundo, 1).fillRoundedRect(124, 1190, 580, 78, 24);
    bg.fillTriangle(126, 1214, 126, 1242, 106, 1228);
    const fala = this.add
      .text(414, 1229, '', { fontFamily: FONT, fontSize: '20px', color: TXT.texto, fontStyle: 'bold', align: 'center', wordWrap: { width: 550 }, lineSpacing: 2 })
      .setOrigin(0.5);
    balao.add([bg, fala]);
    this.hud = { jogadas, rotulo, pontos, barra, estrelas, objetivos, fala, balao, pet };
    this.dizer('Arraste um petisco para trocar com o vizinho. Junte 3 iguais!');
  }

  private iconeObjetivo(o: Objetivo) {
    switch (o.tipo) {
      case 'pontos':
        return 'hud-estrela';
      case 'coletar':
        return PECAS[o.cor].sprite;
      case 'gelatina':
        return 'combina-gelatina';
      case 'espuma':
        return 'combina-espuma';
      case 'caixas':
        return 'tile-caixa';
      case 'remedios':
        return REMEDIO_SPRITE;
      case 'travas':
        return this.fase.def.mapa?.join('').includes('#') && !this.fase.def.mapa?.join('').match(/[iI]/) ? 'combina-grade' : 'combina-gelo';
      case 'lama':
        return 'combina-lama';
      case 'pulgas':
        return 'pulga';
    }
  }

  // ================================================================ ferramentas (martelinho, troca livre, misturar)

  private criarFerramentas(y: number) {
    const d = 22;
    FERRAMENTAS.forEach((f, k) => {
      const x = 230 + k * 160;
      const c = this.add.container(x, y).setDepth(d);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.18).fillCircle(0, 6, 40);
      g.fillStyle(COR.roxoBorda, 1).fillCircle(0, 3, 40);
      g.fillStyle(COR.roxo, 1).fillCircle(0, 0, 40);
      g.fillStyle(0xffffff, 0.22).fillEllipse(0, -22, 50, 14);
      const anel = this.add.graphics();
      anel.lineStyle(6, 0xffe14d, 1).strokeCircle(0, 0, 45);
      anel.setVisible(false);
      const icone = this.add.text(0, 0, f.icone, { fontSize: '40px' }).setOrigin(0.5);
      const selo = this.add.container(28, -28);
      const sg = this.add.graphics();
      const st = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '18px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
      const moeda = this.add.image(-12, 0, 'hud-moeda').setDisplaySize(20, 20);
      selo.add([sg, st, moeda]);
      c.add([g, anel, icone, selo]);
      c.setData({ anel, sg, st, moeda });
      c.setSize(90, 90).setInteractive({ useHandCursor: true });
      c.on('pointerup', () => this.tocarFerramenta(f.id));
      this.botoesFerramenta.set(f.id, c);
      const nome = this.add.text(x, y + 50, f.nome, { fontFamily: FONT, fontSize: '17px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(d);
      nome.setStroke(TXT.contorno, 4);
    });
    this.criarMascote(78, y);
    this.atualizarFerramentas();
  }

  // ================================================================ ajuda do mascote

  /** O mascote enche a barriga com os petiscos juntados; cheio, leva vários de uma vez quando tocado. */
  private criarMascote(x: number, y: number) {
    const c = this.add.container(x, y).setDepth(22);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18).fillCircle(0, 6, 46).fillStyle(0x2a9fb6, 1).fillCircle(0, 3, 46).fillStyle(0xd8f5fb, 1).fillCircle(0, 0, 46);
    const anel = this.add.graphics();
    const cao = encaixada(this, 0, 0, 'fig-mascote-bola', 66);
    c.add([g, anel, cao]).setSize(100, 100).setInteractive({ useHandCursor: true });
    c.on('pointerup', () => void this.soltarMascote());
    const nome = this.add.text(x, y + 56, 'Mascote', { fontFamily: FONT, fontSize: '17px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(22);
    nome.setStroke(TXT.contorno, 4);
    this.botaoMascote = { c, anel, cao };
    this.carregarMascote(0);
  }

  private carregarMascote(n: number) {
    const b = this.botaoMascote;
    if (!b) return;
    const antes = this.carga;
    this.carga = Math.min(MASCOTE_AJUDA.carga, this.carga + n);
    const parte = this.carga / MASCOTE_AJUDA.carga;
    const cheio = parte >= 1;
    b.anel.clear().lineStyle(9, 0x9adbe8, 1).strokeCircle(0, 0, 41);
    if (parte > 0) b.anel.lineStyle(9, cheio ? 0xffd23f : 0x7ed957, 1).beginPath().arc(0, 0, 41, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * parte).strokePath();
    b.cao.setAlpha(cheio ? 1 : 0.75);
    if (!cheio || antes >= MASCOTE_AJUDA.carga) return;
    som('premio');
    this.tweens.add({ targets: b.c, scale: 1.12, duration: 330, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.dizerUmaVez('mascote', 'O mascote está pronto! Toque nele para levar vários petiscos de uma vez.');
  }

  private async soltarMascote() {
    if (this.ocupado) return;
    if (this.carga < MASCOTE_AJUDA.carga) {
      this.dizer(`Junte mais ${MASCOTE_AJUDA.carga - this.carga} petiscos e o mascote vem ajudar!`);
      return;
    }
    this.modo = null;
    this.marcar(null);
    this.atualizarFerramentas();
    this.ocupado = true;
    this.pararDica();
    const b = this.botaoMascote!;
    this.tweens.killTweensOf(b.c);
    b.c.setScale(1);
    this.carga = 0;
    this.carregarMascote(0);
    // ele atravessa o tabuleiro correndo antes de os petiscos sumirem
    const cao = encaixada(this, -110, BY + 300, 'fig-mascote-bola', 190).setDepth(41);
    this.tweens.add({ targets: cao, y: cao.y - 60, duration: 130, yoyo: true, repeat: 3, ease: 'Quad.Out' });
    som('gerar');
    await this.tween({ targets: cao, x: W + 130, duration: 850, ease: 'Sine.InOut' });
    cao.destroy();
    this.cameras.main.shake(140, 0.006);
    await this.aplicarFerramenta(this.motor.ajudaDoMascote(MASCOTE_AJUDA.leva));
  }

  private atualizarFerramentas() {
    for (const f of FERRAMENTAS) {
      const c = this.botoesFerramenta.get(f.id);
      if (!c) continue;
      const n = this.ferramentas[f.id];
      const sg = c.getData('sg') as Phaser.GameObjects.Graphics;
      const st = c.getData('st') as Phaser.GameObjects.Text;
      sg.clear();
      if (n > 0) {
        sg.fillStyle(COR.verdeEscuro, 1).fillCircle(0, 2, 15);
        sg.fillStyle(COR.verde, 1).fillCircle(0, 0, 15);
        st.setText(String(n));
      } else {
        sg.fillStyle(0x8a5a00, 1).fillRoundedRect(-24, -12, 48, 26, 12);
        sg.fillStyle(0xffc93c, 1).fillRoundedRect(-24, -14, 48, 26, 12);
        st.setText(String(f.custo)).setFontSize(15).setX(8);
      }
      (c.getData('moeda') as Phaser.GameObjects.Image).setVisible(n <= 0);
      if (n > 0) st.setX(0);
      if (n > 0) st.setFontSize(18);
      (c.getData('anel') as Phaser.GameObjects.Graphics).setVisible(this.modo?.id === f.id);
    }
    if (this.moedasTxt) mostrarMoedas(this.moedasTxt, this.g.state.coins, 88);
  }

  /** Paga a ferramenta: usa a de graça ou desconta moedas. Devolve false se não deu. */
  private pagarFerramenta(id: FerramentaId) {
    if (this.ferramentas[id] > 0) {
      this.ferramentas[id]--;
      return true;
    }
    const custo = FERRAMENTAS.find((f) => f.id === id)!.custo;
    if (this.g.state.coins < custo) {
      this.dizer(`Faltam moedas: essa ferramenta custa ${custo}. Ganhe moedas vencendo fases e atendendo na clínica.`);
      return false;
    }
    this.g.state.coins -= custo;
    writeSave(this.g.state);
    return true;
  }

  private tocarFerramenta(id: FerramentaId) {
    if (this.ocupado) return;
    const def = FERRAMENTAS.find((f) => f.id === id)!;
    if (this.modo?.id === id) {
      this.modo = null;
      this.marcar(null);
      this.atualizarFerramentas();
      this.dizer('Ferramenta guardada.');
      return;
    }
    const temMoeda = this.ferramentas[id] > 0 || this.g.state.coins >= def.custo;
    if (!temMoeda) {
      this.dizer(`Faltam moedas: ${def.nome.toLowerCase()} custa ${def.custo}.`);
      return;
    }
    if (id === 'misturar') {
      if (!this.pagarFerramenta(id)) return;
      this.atualizarFerramentas();
      void this.usarMisturar();
      return;
    }
    this.modo = { id };
    this.marcar(null);
    this.atualizarFerramentas();
    this.dizer(def.ajuda);
  }

  private async usarMisturar() {
    this.ocupado = true;
    this.pararDica();
    const lista = this.motor.embaralhar();
    await this.animarEmbaralho(lista, false);
    this.liberar();
  }

  /** Toque no tabuleiro com uma ferramenta escolhida. */
  private async usarNaCasa(pos: Pos) {
    const modo = this.modo!;
    if (modo.id === 'martelo') {
      const peca = this.motor.peca(pos);
      if (!peca) return;
      if (peca.cor === COR_REMEDIO) {
        this.dizer('O martelinho não quebra o remédio: ele precisa chegar lá embaixo!');
        return;
      }
      if (!this.pagarFerramenta('martelo')) return;
      this.modo = null;
      this.atualizarFerramentas();
      this.ocupado = true;
      this.pararDica();
      await this.animarMartelo(pos);
      const res = this.motor.martelo(pos)!;
      await this.aplicarFerramenta(res);
      return;
    }
    // troca livre: primeira casa, depois a vizinha
    if (!modo.primeira) {
      if (!this.motor.movel(pos)) {
        this.dizer('Essa peça está presa. Escolha uma peça solta.');
        return;
      }
      modo.primeira = pos;
      this.marcar(pos);
      return;
    }
    const a = modo.primeira;
    if (!this.motor.adjacentes(a, pos) || !this.motor.movel(pos)) {
      modo.primeira = this.motor.movel(pos) ? pos : undefined;
      this.marcar(modo.primeira ?? null);
      return;
    }
    if (!this.pagarFerramenta('troca')) return;
    this.modo = null;
    this.marcar(null);
    this.atualizarFerramentas();
    this.ocupado = true;
    this.pararDica();
    const va = this.vistas.get(this.motor.peca(a)!.id)!;
    const vb = this.vistas.get(this.motor.peca(pos)!.id)!;
    const xa = this.xy(a);
    const xb = this.xy(pos);
    const res = this.motor.trocaLivre(a, pos)!;
    await Promise.all([
      this.tween({ targets: va, x: xb.x, y: xb.y, duration: 200, ease: 'Back.Out' }),
      this.tween({ targets: vb, x: xa.x, y: xa.y, duration: 200, ease: 'Back.Out' }),
    ]);
    await this.aplicarFerramenta(res);
  }

  private async animarMartelo(pos: Pos) {
    const { x, y } = this.xy(pos);
    const m = this.add.text(x + 60, y - 120, '🔨', { fontSize: '76px' }).setOrigin(0.8, 0.8).setDepth(40).setAngle(-50);
    await this.tween({ targets: m, x: x + 30, y: y + 10, angle: 20, duration: 220, ease: 'Back.In' });
    this.cameras.main.shake(120, 0.006);
    this.faiscas.particleTint = 0xffffff;
    this.faiscas.explode(14, x, y);
    this.tweens.add({ targets: m, alpha: 0, y: y - 30, duration: 250, onComplete: () => m.destroy() });
  }

  private async aplicarFerramenta(res: ResultadoTroca) {
    this.fase.registrarFerramenta(res);
    await this.animarResultado(res);
    this.sincronizarMostrado();
    this.atualizarHud();
    if (this.fase.venceu()) return this.vencer();
    this.liberar();
  }

  /** Garante que o que aparece na tela bate com a conta das regras. */
  private sincronizarMostrado() {
    const f = this.fase;
    Object.assign(this.mostrado, {
      pontos: f.pontos,
      coletadas: [...f.coletadas],
      gelatinas: f.gelatinas,
      caixas: f.caixas,
      remedios: f.remedios,
      travas: f.travas,
      lama: f.lama,
      pulgas: f.pulgas,
      espuma: f.espuma,
      jogadas: f.jogadas,
    });
  }

  private maxBarra() {
    return this.fase.def.estrelas[2] * 1.1;
  }

  private atualizarHud() {
    const f = this.fase;
    if (f.porTempo) {
      const t = Math.max(0, f.tempo);
      this.hud.jogadas.setText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`).setFontSize(t >= 60 ? 50 : 56);
      this.hud.jogadas.setColor(t <= 10 ? '#ffd0d8' : '#ffffff');
    } else this.hud.jogadas.setText(String(f.jogadas));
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
      const falta = this.mostrado.falta(ob.o);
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

  private aoTocar(ptr: Phaser.Input.Pointer) {
    const p = { ...toque(ptr), isDown: ptr.isDown };
    if (this.ocupado) return;
    const pos = this.casaEm(p.x, p.y);
    if (!pos) return;
    if (this.modo) {
      void this.usarNaCasa(pos);
      return;
    }
    this.arraste = { pos, x: p.x, y: p.y, feito: false };
    const peca = this.motor.peca(pos);
    const v = peca && this.vistas.get(peca.id);
    if (v && !this.tweens.isTweening(v)) this.tweens.add({ targets: v, scaleX: 0.88, scaleY: 1.1, duration: 70, yoyo: true, ease: 'Quad.Out' });
  }

  private aoMover(ptr: Phaser.Input.Pointer) {
    const p = { ...toque(ptr), isDown: ptr.isDown };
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
    if (!this.motor.movel(a) || !this.motor.movel(b)) {
      // peça presa ou caixinha: só balança
      for (const pos of [a, b]) {
        if (this.motor.movel(pos)) continue;
        const v = this.vistas.get(this.motor.peca(pos)!.id);
        if (v) this.tweens.add({ targets: v, x: v.x + 6, duration: 50, yoyo: true, repeat: 3 });
      }
      this.dizerUmaVez('presa', 'Peças no gelo ou na grade não saem do lugar, e caixinhas e lama também não. Combine do lado delas!');
      return;
    }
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
      som('erro');
      this.dizerUmaVez('invalida', 'Ops! A troca só vale se formar 3 ou mais iguais em linha.');
      this.liberar();
      return;
    }
    this.emJogo = true;
    this.fase.registrar(res);
    this.atualizarHud();
    this.tweens.add({ targets: this.hud.jogadas, scale: 1.25, duration: 100, yoyo: true });
    await this.animarResultado(res);
    // garante que o que aparece bate com a conta das regras
    this.sincronizarMostrado();
    this.atualizarHud();

    if (res.relogios) this.atualizarRelogios(res.relogios);
    if (this.fase.venceu()) return this.vencer();
    if (this.fase.perdeu()) {
      if (this.fase.estourou) await this.estourarRelogio(res.relogios ?? []);
      return this.perder();
    }
    if (!this.fase.porTempo && this.fase.jogadas === 3) this.dizer('Faltam só 3 jogadas. Capricha!');
    const perto = res.relogios?.find((r) => r.restam <= 3);
    if (perto) this.dizer(`Cuidado! A bomba-relógio estoura em ${perto.restam} jogada${perto.restam > 1 ? 's' : ''}. Combine ela antes!`);
    this.liberar();
  }

  private liberar() {
    this.ocupado = false;
    // o tempo pode ter acabado no meio de uma animação
    if (this.fase.porTempo && this.cronometro && this.fase.perdeu()) return this.perder();
    this.agendarDica();
  }

  private atualizarRelogios(lista: NonNullable<ResultadoTroca['relogios']>) {
    for (const r of lista) {
      const v = this.vistas.get(r.peca.id);
      if (!v) continue;
      this.colocarRelogio(v, r.restam);
      const selo = v.getData('relogio') as Phaser.GameObjects.Container;
      this.tweens.add({ targets: selo, angle: { from: -20, to: 20 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => selo.setAngle(0) });
    }
    if (lista.length) this.dizerUmaVez('relogio', 'Bomba-relógio! O número diminui a cada jogada. Combine ela antes de chegar a zero!');
  }

  private async estourarRelogio(lista: NonNullable<ResultadoTroca['relogios']>) {
    const r = lista.find((x) => x.restam <= 0);
    if (!r) return;
    const { x, y } = this.xy(r.pos);
    const onda = this.add.image(x, y, 'brilho').setDisplaySize(90, 90).setTint(0xff3355).setDepth(30).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: onda, scale: onda.scale * 6, alpha: 0, duration: 700, ease: 'Quad.Out', onComplete: () => onda.destroy() });
    this.cameras.main.shake(400, 0.012);
    this.faiscas.particleTint = 0xff8a2a;
    this.faiscas.explode(30, x, y);
    await espera(this, 800);
  }

  private async animarResultado(res: ResultadoTroca) {
    for (const [k, passo] of res.passos.entries()) {
      som('estouro', k);
      if (k === 0) vibrar();
      await this.animarPasso(passo);
    }
    if (res.pulos?.length) await this.animarPulos(res.pulos);
    if (res.embaralho) await this.animarEmbaralho(res.embaralho);
  }

  private async animarPasso(passo: Passo) {
    // 0) esteira andando e lama se espalhando (passos próprios, sem peças sumindo)
    if (passo.esteira.length) {
      for (const m of passo.esteira) {
        const v = this.vistas.get(m.peca.id);
        if (!v) continue;
        const { x, y } = this.xy(m.para);
        this.tweens.add({ targets: v, x, y, duration: 260, ease: 'Sine.InOut' });
      }
      this.dizerUmaVez('esteira', 'A esteira anda uma casa depois de cada jogada. Use isso a seu favor!');
      await espera(this, 300);
    }
    for (const l of passo.lamas) {
      const velha = this.vistas.get(l.antiga.id);
      if (velha) {
        this.vistas.delete(l.antiga.id);
        this.tweens.add({ targets: velha, scale: 0, duration: 200, onComplete: () => velha.destroy() });
      }
      const { x, y } = this.xy(l.pos);
      const v = this.criarVista(l.peca, x, y);
      v.setScale(0);
      this.tweens.add({ targets: v, scale: 1, duration: 360, ease: 'Back.Out' });
      this.faiscas.particleTint = 0x7a4a26;
      this.faiscas.explode(10, x, y);
      this.dizerUmaVez('lama', 'A lama cresce quando uma jogada não limpa nenhuma. Combine do lado dela para limpar!');
    }
    if (passo.lamas.length) {
      this.mostrado.contar([passo]);
      this.atualizarHud();
      await espera(this, 420);
      return;
    }
    // 1) bolhas flutuando até o alvo, depois especiais disparando
    if (passo.peixes.length) {
      for (const pe of passo.peixes) {
        const a = this.xy(pe.de);
        const b = this.xy(pe.para);
        const bolha = this.add.image(a.x, a.y, 'combina-bolha').setDisplaySize(84, 84).setDepth(30);
        const dentro = this.add.image(a.x, a.y, pe.peca.cor >= 0 ? PECAS[pe.peca.cor].sprite : NOVELO.sprite).setDisplaySize(52, 52).setDepth(30);
        const meio = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 90 };
        const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(a.x, a.y), new Phaser.Math.Vector2(meio.x, meio.y), new Phaser.Math.Vector2(b.x, b.y));
        const t = { v: 0 };
        this.tweens.add({
          targets: t,
          v: 1,
          duration: 420,
          ease: 'Sine.InOut',
          onUpdate: () => {
            const pt = curva.getPoint(t.v);
            bolha.setPosition(pt.x, pt.y);
            dentro.setPosition(pt.x, pt.y);
          },
          onComplete: () => {
            this.faiscas.particleTint = 0x9fefff;
            this.faiscas.explode(14, b.x, b.y);
            bolha.destroy();
            dentro.destroy();
          },
        });
      }
      await espera(this, 440);
    }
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
          const tint = rem.peca.cor >= 0 ? PECAS[rem.peca.cor].cor : 0xffffff;
          this.faiscas.particleTint = tint;
          this.faiscas.explode(7, x, y);
          this.estouro(x, y, tint);
        },
        onComplete: () => v.destroy(),
      });
      this.voarParaObjetivo(rem.peca, x, y, atraso);
    }
    fim = Math.max(fim, this.animarObstaculos(passo));
    const n = vistas.size || 1;
    if (vistas.size || passo.pontos) {
      const cx = vistas.size ? sx / n : BX + BW / 2;
      const cy = vistas.size ? sy / n : BY + BW / 2;
      this.textoFlutuante(cx, cy, `+${passo.pontos}`, 30 + Math.min(4, passo.cascata) * 3);
      if (vistas.size) this.comemorarPasso(passo, cx, cy);
      if (passo.multiplicador >= 2) this.mostrarMultiplicador(passo.multiplicador);
    }
    if (passo.cascata >= 3 && vistas.size) {
      this.elogio(ELOGIOS[Math.min(ELOGIOS.length - 1, passo.cascata - 3)]);
      if (passo.cascata >= 4) this.dizerUmaVez('cascata', 'Que sequência! Cada cascata seguida multiplica os pontos: x2, x3, x4...');
    }
    this.mostrado.contar([passo]);
    this.carregarMascote(passo.removidas.length);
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
      if (e === 'peixe') this.dizerUmaVez('peixe', 'Quatro iguais em quadrado fazem um petisco na bolha! Quando estoura, ele flutua até um obstáculo.');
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
      if (!v) continue;
      if (q.porPortal) {
        // entra no portal, some, e sai pelo outro lado
        const { x, y } = this.xy(q.para);
        const atraso = passo.criadas.length ? 120 : 0;
        this.tweens.add({
          targets: v,
          scale: 0,
          duration: 140,
          delay: atraso,
          ease: 'Quad.In',
          onComplete: () => {
            v.setPosition(x, y);
            this.tweens.add({ targets: v, scale: 1, duration: 200, ease: 'Back.Out' });
          },
        });
        queda = Math.max(queda, atraso + 360);
        this.dizerUmaVez('portal', 'Portal mágico! O que cai nele sai do outro lado do tabuleiro.');
        continue;
      }
      cair(v, q.para, q.para.r - q.de.r, passo.criadas.length ? 120 : 0);
    }
    for (const nv of passo.novas) {
      const { x, y } = this.xy(nv.para);
      if (nv.surge || nv.porPortal || nv.para.r - nv.acima >= 0) {
        // abaixo de um bloqueio: nasce no lugar
        const v = this.criarVista(nv.peca, x, y);
        v.setScale(0);
        this.tweens.add({ targets: v, scale: 1, duration: 260, delay: 80, ease: 'Back.Out' });
        queda = Math.max(queda, 340);
        continue;
      }
      const v = this.criarVista(nv.peca, x, y - nv.acima * STEP);
      cair(v, nv.para, nv.acima, (passo.criadas.length ? 120 : 0) + 20);
      if (nv.peca.cor === COR_REMEDIO) this.dizerUmaVez('remedio', 'Chegou um remédio! Leve ele até a última linha para entregar ao paciente.');
    }
    await espera(this, queda + 90);
  }

  /** Gelo/grade rachando, caixinha quebrando, gelatina saindo e remédio entregue. Devolve quanto tempo leva. */
  private animarObstaculos(passo: Passo) {
    let fim = 0;
    for (const t of passo.travas) {
      const v = this.vistas.get(t.peca.id);
      if (!v) continue;
      const { x, y } = this.xy(t.pos);
      const img = v.getData('trava') as Phaser.GameObjects.Image | undefined;
      this.faiscas.particleTint = t.peca.trava === 'grade' || (!t.peca.trava && img?.texture.key === 'combina-grade') ? 0xb48ae0 : 0xbfeaff;
      this.faiscas.explode(12, x, y);
      if (t.restam <= 0 && img) {
        v.setData('trava', undefined);
        this.tweens.add({ targets: img, scale: img.scale * 1.4, alpha: 0, duration: 260, ease: 'Quad.Out', onComplete: () => img.destroy() });
      } else if (img) {
        img.setAlpha(0.72);
        this.tweens.add({ targets: v, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => v.setAngle(0) });
      }
      fim = Math.max(fim, 280);
    }
    for (const cx of passo.caixas) {
      const v = this.vistas.get(cx.peca.id);
      if (!v) continue;
      const { x, y } = this.xy(cx.pos);
      this.faiscas.particleTint = 0xd9a066;
      this.faiscas.explode(cx.restam <= 0 ? 18 : 8, x, y);
      if (cx.restam <= 0) {
        this.vistas.delete(cx.peca.id);
        for (let k = 0; k < 4; k++) {
          // tábuas voando
          const tabua = this.add.rectangle(x, y, 34, 12, 0xc98f55).setDepth(16).setStrokeStyle(2, 0x8a5a2b);
          this.tweens.add({
            targets: tabua,
            x: x + Phaser.Math.Between(-90, 90),
            y: y + Phaser.Math.Between(-90, 30),
            angle: Phaser.Math.Between(-200, 200),
            alpha: 0,
            duration: 520,
            ease: 'Quad.Out',
            onComplete: () => tabua.destroy(),
          });
        }
        this.tweens.add({ targets: v, scale: 0, alpha: 0, duration: 200, onComplete: () => v.destroy() });
        this.voarIcone('tile-caixa', x, y, 'caixas', 0);
      } else {
        this.pintarCaixa(v, cx.restam);
        this.tweens.add({ targets: v, scaleX: 1.12, scaleY: 0.9, duration: 80, yoyo: true });
      }
      fim = Math.max(fim, 300);
    }
    if (passo.gelatinas.length) {
      for (const gl of passo.gelatinas) {
        const { x, y } = this.xy(gl.pos);
        const gota = this.add.image(x, y, 'combina-gelatina').setDisplaySize(CELL, CELL).setDepth(7).setAlpha(0.9);
        this.tweens.add({ targets: gota, scale: gota.scale * 1.35, alpha: 0, duration: 320, ease: 'Quad.Out', onComplete: () => gota.destroy() });
        if (gl.restam <= 0) this.voarIcone('combina-gelatina', x, y, 'gelatina', 60);
      }
      this.desenharGelatina();
      fim = Math.max(fim, 320);
    }
    if (passo.espumas.length) {
      for (const p of passo.espumas) {
        const { x, y } = this.xy(p);
        const bolha = this.add.image(x, y, 'combina-espuma').setDepth(7).setScale(0.2);
        this.tweens.add({ targets: bolha, scale: 1.05, alpha: 0, y: y - 26, angle: Phaser.Math.Between(-25, 25), duration: 460, ease: 'Quad.Out', onComplete: () => bolha.destroy() });
        this.voarIcone('combina-espuma', x, y, 'espuma', 60);
      }
      this.desenharGelatina();
      fim = Math.max(fim, 320);
    }
    for (const t of passo.travas) {
      if (t.restam > 0) continue;
      const { x, y } = this.xy(t.pos);
      this.voarIcone(this.iconeObjetivo({ tipo: 'travas', qtd: 0 }), x, y, 'travas', 80);
    }
    for (const en of passo.entregues) {
      const v = this.vistas.get(en.peca.id);
      if (!v) continue;
      this.vistas.delete(en.peca.id);
      const { x, y } = this.xy(en.pos);
      this.faiscas.particleTint = 0x42c9e0;
      this.faiscas.explode(20, x, y);
      this.textoFlutuante(x, y - 30, 'Entregue!', 30);
      const ob = this.hud.objetivos.find((o) => o.o.tipo === 'remedios');
      const alvo = ob ? { x: ob.icone.x, y: ob.icone.y } : { x: this.hud.pet.x, y: this.hud.pet.y - 80 };
      this.tweens.add({
        targets: v,
        x: alvo.x,
        y: alvo.y,
        scale: 0.6,
        duration: 650,
        ease: 'Back.In',
        onComplete: () => {
          v.destroy();
          this.tweens.add({ targets: this.hud.pet, scaleY: this.hud.pet.scaleY * 1.15, duration: 120, yoyo: true });
        },
      });
      fim = Math.max(fim, 500);
    }
    return fim;
  }

  /** Brilho e anel que abrem no lugar de uma peça que sumiu. */
  private estouro(x: number, y: number, tint: number) {
    const flash = this.add.image(x, y, 'brilho').setDisplaySize(70, 70).setTint(tint).setDepth(15).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: flash, scale: flash.scale * 1.8, alpha: 0, duration: 260, ease: 'Quad.Out', onComplete: () => flash.destroy() });
    const anel = this.add.graphics().setDepth(15).setPosition(x, y);
    const r = { v: 10 };
    this.tweens.add({
      targets: r,
      v: 42,
      duration: 280,
      ease: 'Quad.Out',
      onUpdate: (tw) => {
        anel.clear();
        anel.lineStyle(5 * (1 - tw.progress) + 1, 0xffffff, 1 - tw.progress).strokeCircle(0, 0, r.v);
      },
      onComplete: () => anel.destroy(),
    });
  }

  /** Combinação grande ou cascata longa: estrelinhas douradas e um "tranco" na câmera. */
  private comemorarPasso(passo: Passo, cx: number, cy: number) {
    const grande = passo.removidas.length >= 5 || passo.criadas.length > 0;
    if (grande) {
      this.faiscas.particleTint = 0xffe14d;
      this.faiscas.explode(16, cx, cy);
    }
    if (passo.cascata >= 3) {
      const cam = this.cameras.main;
      this.tweens.add({ targets: cam, zoom: 1 + Math.min(0.05, 0.012 * passo.cascata), duration: 110, yoyo: true, ease: 'Quad.Out', onComplete: () => cam.setZoom(1) });
    }
  }

  /** Selo "x3" que aparece quando a cascata multiplica os pontos. */
  private mostrarMultiplicador(m: number) {
    const x = BX + BW - 70;
    const y = BY + 40;
    const c = this.add.container(x, y).setDepth(31);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.25).fillCircle(0, 6, 44);
    g.fillStyle(m >= 5 ? 0xff4d6d : m >= 3 ? 0xff8a2a : COR.ciano, 1).fillCircle(0, 0, 44);
    g.lineStyle(5, 0xffffff, 1).strokeCircle(0, 0, 44);
    const t = outlinedText(this, 0, 0, `x${m}`, 40, '#ffffff', TXT.contorno);
    c.add([g, t]).setScale(0);
    this.tweens.add({ targets: c, scale: 1, angle: { from: -30, to: 0 }, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, scale: 1.3, delay: 700, duration: 250, onComplete: () => c.destroy() });
  }

  /** Um iconezinho voa da casa até o objetivo correspondente. */
  private voarIcone(tex: string, x: number, y: number, tipo: Objetivo['tipo'], atraso: number) {
    const ob = this.hud.objetivos.find((o) => o.o.tipo === tipo);
    if (!ob) return;
    const mini = this.add.image(x, y, tex).setDisplaySize(52, 52).setDepth(40).setAlpha(0);
    this.tweens.add({
      targets: mini,
      x: ob.icone.x,
      y: ob.icone.y,
      delay: atraso,
      duration: 560,
      ease: 'Sine.In',
      onStart: () => mini.setAlpha(1),
      onComplete: () => {
        mini.destroy();
        if (!ob.icone.getData('pulando')) {
          ob.icone.setData('pulando', true);
          this.tweens.add({ targets: ob.icone, scale: ob.icone.scale * 1.2, duration: 80, yoyo: true, onComplete: () => ob.icone.setData('pulando', false) });
        }
      },
    });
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
    if (peca.especial === 'peixe') {
      const pop = this.add.image(x, y, 'combina-bolha').setDisplaySize(84, 84).setDepth(15);
      this.tweens.add({ targets: pop, scale: pop.scale * 1.6, alpha: 0, duration: 260, ease: 'Quad.Out', onComplete: () => pop.destroy() });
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

  private async animarEmbaralho(lista: { de: Pos; para: Pos; peca: Peca }[], semJogada = true) {
    if (semJogada) this.dizer('Sem jogadas possíveis! Vou misturar os petiscos.');
    this.elogio('Misturando!');
    await espera(this, 500);
    if (!lista.length) {
      // as regras trocaram as peças soltas por novas: redesenha só elas
      for (const [id, v] of [...this.vistas]) {
        const aindaExiste = this.motor.grade.flat().some((p) => p?.id === id);
        if (!aindaExiste) {
          v.destroy();
          this.vistas.delete(id);
        }
      }
      for (let r = 0; r < LINHAS; r++) {
        for (let c = 0; c < COLUNAS; c++) {
          const p = this.motor.grade[r][c];
          if (!p || this.vistas.has(p.id)) continue;
          const { x, y } = this.xy({ r, c });
          const v = this.criarVista(p, x, y);
          v.setScale(0);
          this.tweens.add({ targets: v, scale: 1, duration: 300, delay: (r + c) * 15, ease: 'Back.Out' });
        }
      }
      await espera(this, 520);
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
    const dim = this.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, 0.62).setInteractive();
    layer.add(dim);
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 200 });
    return layer;
  }

  /**
   * Cartão dos pop-ups no desenho novo: creme com moldura roxa, fita ciano de título com as pontas dobradas
   * e, se houver onde voltar, um X vermelho no canto.
   */
  private cartao(layer: Phaser.GameObjects.Container, y: number, h: number, titulo?: string, aoFechar?: () => void) {
    const c = this.add.container(W / 2, y);
    const larg = 600;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.22).fillRoundedRect(-larg / 2, -h / 2 + 12, larg, h, 40);
    g.fillStyle(COR.roxoEscuro, 1).fillRoundedRect(-larg / 2, -h / 2 + 5, larg, h, 40);
    g.fillStyle(COR.roxo, 1).fillRoundedRect(-larg / 2, -h / 2, larg, h, 40);
    g.fillStyle(0xfff8ec, 1).fillRoundedRect(-larg / 2 + 12, -h / 2 + 12, larg - 24, h - 24, 30);
    g.fillStyle(0xffffff, 0.6).fillRoundedRect(-larg / 2 + 30, -h / 2 + 20, larg - 60, 8, 4);
    c.add(g);
    if (titulo) c.add(this.fita(titulo, -h / 2 + 4));
    if (aoFechar) c.add(closeButton(this, larg / 2 - 18, -h / 2 + 18, aoFechar));
    layer.add(c);
    c.setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 320, ease: 'Back.Out' });
    return c;
  }

  /** Fita ciano de título (a mesma dos pop-ups da clínica). */
  private fita(texto: string, y: number) {
    const tam = texto.length > 14 ? 34 : 44;
    const larg = Math.max(340, Math.min(480, texto.length * tam * 0.62 + 90));
    const f = this.add.container(0, y);
    f.add([ribbon(this, larg, 78, COR.ciano, COR.cianoEscuro), outlinedText(this, 0, 2, texto, tam, '#ffffff', TXT.cianoEscuro)]);
    return f;
  }

  private linhaObjetivos(c: Phaser.GameObjects.Container, y: number, falta: boolean) {
    const objs = this.fase.def.objetivos;
    const doComeco = new Fase(this.fase.def); // a espuma que já está no tabuleiro conta: o número é o mesmo do placar
    const larg = Math.min(250, 560 / objs.length); // com 3 ou 4 objetivos, mais juntinhos
    const tam = objs.length > 3 ? 54 : 70;
    objs.forEach((o, k) => {
      const x = (k - (objs.length - 1) / 2) * larg;
      const n = (falta ? this.fase : doComeco).falta(o);
      const ic = this.add.image(x - 35, y, this.iconeObjetivo(o)).setDisplaySize(tam, tam);
      const t = outlinedText(this, x + 8, y, n.toLocaleString('pt-BR'), 32, TXT.texto, '#ffffff').setOrigin(0, 0.5);
      c.add([ic, t]);
    });
  }

  // ================================================================ mapa de fases

  /** Caminho com as fases (a 1 embaixo), estrelas ganhas e cadeado nas que ainda não abriram. */
  private mapaDeFases() {
    const fases = estadoDoMapa(this.g.state.combina, FASES.length);
    const ESP = 165; // distância entre fases
    const MARGEM_TOPO = 300;
    const MARGEM_BAIXO = 230;
    const altura = MARGEM_TOPO + (fases.length - 1) * ESP + MARGEM_BAIXO;
    const ponto = (i: number) => ({ x: W / 2 + Math.sin(i * 0.95) * 200, y: altura - MARGEM_BAIXO - i * ESP });

    const layer = this.add.container(0, 0).setDepth(300);
    const fundo = this.add.rectangle(W / 2, H / 2, W, ALTURA, 0xf3e7fe).setInteractive();
    layer.add(fundo);
    const mundo = this.add.container(0, 0);
    layer.add(mundo);

    // céu que vai do lilás (embaixo) ao azul clarinho (em cima), com nuvens e patinhas
    const ceu = this.add.graphics();
    const faixas = 24;
    for (let k = 0; k < faixas; k++) {
      const t = k / (faixas - 1);
      const cor = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0xd8f3ff),
        Phaser.Display.Color.ValueToColor(0xf0dcff),
        100,
        t * 100,
      );
      ceu.fillStyle(Phaser.Display.Color.GetColor(cor.r, cor.g, cor.b), 1).fillRect(0, (altura / faixas) * k, W, altura / faixas + 1);
    }
    mundo.add(ceu);
    const nuvens = Math.max(14, Math.round(altura / 700));
    for (let k = 0; k < nuvens; k++) {
      const y = (altura / nuvens) * k + 60;
      const x = k % 2 ? 90 + (k * 37) % 80 : W - 90 - (k * 53) % 80;
      mundo.add(this.add.ellipse(x, y, 150, 46, 0xffffff, 0.55));
      mundo.add(this.add.ellipse(x + 30, y - 16, 90, 40, 0xffffff, 0.55));
      mundo.add(this.add.image(W - x, y + 70, PECAS[k % PECAS.length].sprite).setDisplaySize(46, 46).setAlpha(0.18).setAngle(k * 25));
    }

    // caminho: sombra, trilha clara e pontinhos
    const PASSO = 12; // pontos do traçado entre uma fase e outra
    const curva = new Phaser.Curves.Spline(fases.map((_, i) => new Phaser.Math.Vector2(ponto(i).x, ponto(i).y)));
    const pts = curva.getPoints((fases.length - 1) * PASSO);
    const trilha = this.add.graphics();
    for (const [larg, cor, alfa] of [
      [46, 0x8859b1, 0.25],
      [36, 0xffffff, 1],
    ] as [number, number, number][]) {
      trilha.lineStyle(larg, cor, alfa);
      trilha.beginPath();
      trilha.moveTo(pts[0].x, pts[0].y + (larg === 46 ? 6 : 0));
      for (const p of pts) trilha.lineTo(p.x, p.y + (larg === 46 ? 6 : 0));
      trilha.strokePath();
    }
    // trecho já percorrido em ciano
    const atualIdx = fases.findIndex((f) => f.atual);
    trilha.lineStyle(14, COR.ciano, 1);
    trilha.beginPath();
    trilha.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(0, atualIdx * PASSO + 1)) trilha.lineTo(p.x, p.y);
    trilha.strokePath();
    mundo.add(trilha);

    // pacientes à beira do caminho, a cada 4 fases
    for (let i = 2; i < fases.length; i += 4) {
      const p = ponto(i);
      const lado = p.x > W / 2 ? -1 : 1;
      const pac = PATIENTS[(i / 4) % PATIENTS.length | 0];
      const img = this.add.image(p.x + lado * 210, p.y + 40, pac.sprite).setOrigin(0.5, 1).setDisplaySize(120, 120);
      this.tweens.add({ targets: img, scaleY: img.scaleY * 1.05, duration: 900 + i * 20, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      mundo.add([this.add.ellipse(img.x, img.y - 2, 110, 24, 0x8859b1, 0.18), img]);
    }

    // as fases
    let vez: Phaser.GameObjects.Container | undefined;
    for (const f of fases) {
      const { x, y } = ponto(f.numero - 1);
      const no = this.add.container(x, y);
      const g = this.add.graphics();
      const cor = f.atual ? COR.ciano : f.liberada ? COR.roxo : 0xb7a8c8;
      const borda = f.atual ? 0xffffff : f.liberada ? 0xffe14d : 0x8f80a3;
      g.fillStyle(0x000000, 0.2).fillCircle(0, 8, 50);
      g.fillStyle(borda, 1).fillCircle(0, 0, 50);
      g.fillStyle(cor, 1).fillCircle(0, 0, 42);
      g.fillStyle(0xffffff, 0.25).fillEllipse(0, -20, 54, 18);
      no.add(g);
      if (f.liberada) no.add(outlinedText(this, 0, 2, String(f.numero), 38, '#ffffff', TXT.contorno));
      else no.add(this.add.text(0, 2, '🔒', { fontSize: '34px' }).setOrigin(0.5));
      if (f.liberada && !f.atual) {
        for (let k = 0; k < 3; k++) {
          const est = this.add.image((k - 1) * 30, 52 + (k === 1 ? 6 : 0), 'hud-estrela').setDisplaySize(34, 34);
          if (k >= f.estrelas) est.setTint(0x9a8aa8).setAlpha(0.7);
          no.add(est);
        }
      }
      const def = FASES[f.numero - 1];
      if (def.dificil) {
        // fase difícil: plaquinha vermelha (paga em dobro)
        const pg = this.add.graphics();
        pg.fillStyle(0x8a1020, 1).fillRoundedRect(-48, 27, 96, 30, 14).fillStyle(0xe5405e, 1).fillRoundedRect(-48, 25, 96, 28, 14);
        if (f.liberada && !f.atual) pg.setY(-88);
        no.add([pg, outlinedText(this, 0, 39 + pg.y, 'Difícil', 20, '#ffffff', '#8a1020')]);
      }
      if (def.tempo || def.relogio) no.add(this.add.text(38, -38, def.tempo ? '⏱️' : '💣', { fontSize: '26px' }).setOrigin(0.5));
      if (f.atual) {
        vez = no;
        this.tweens.add({ targets: no, scale: 1.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        // a Fabrine fica em cima da fase da vez
        const rosto = this.add.container(0, -104);
        const rg = this.add.graphics();
        rg.fillStyle(COR.roxoBorda, 1).fillCircle(0, 2, 40);
        rg.fillStyle(0xffffff, 1).fillCircle(0, 0, 38);
        rg.fillStyle(0xffffff, 1).fillTriangle(-12, 32, 12, 32, 0, 50);
        rosto.add([rg, this.add.image(0, 0, 'fabrine-rosto').setDisplaySize(72, 72)]);
        no.add(rosto);
        this.tweens.add({ targets: rosto, y: -114, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      if (f.liberada) {
        no.setSize(110, 110).setInteractive({ useHandCursor: true });
        no.on('pointerup', () => {
          if (arrastou) return;
          this.tweens.add({ targets: no, scale: 0.9, duration: 80, yoyo: true });
          if (f.numero === this.numero) {
            this.tweens.add({ targets: layer, alpha: 0, duration: 220, onComplete: () => layer.destroy() });
            this.popupInicio();
          } else goTo(this, 'combina', { fase: f.numero });
        });
      }
      mundo.add(no);
    }

    if (vez) mundo.bringToTop(vez); // o retrato da Fabrine fica na frente da fase seguinte
    // só desenha o pedaço do caminho que está na tela
    const pecas = (mundo.list as (Phaser.GameObjects.GameObject & { y: number; visible: boolean })[]).filter((o) => o !== ceu && o !== trilha);
    const podar = () => {
      for (const o of pecas) o.visible = o.y + mundo.y > -FOLGA - 200 && o.y + mundo.y < ALTURA + 200;
    };
    this.events.on('update', podar);
    layer.once('destroy', () => this.events.off('update', podar));

    // barra do topo (fixa): casa, título e total de estrelas
    const topo = this.add.container(0, 0);
    const tg = this.add.graphics();
    tg.fillStyle(0x000000, 0.12).fillRect(0, -FOLGA, W, 112 + FOLGA);
    tg.fillStyle(COR.roxo, 1).fillRect(0, -FOLGA, W, 104 + FOLGA);
    tg.fillStyle(0xffffff, 0.15).fillRect(0, -FOLGA, W, 10);
    topo.add(tg);
    topo.add(iconButton(this, 48, 54, 'casa', () => this.sair()));
    topo.add(outlinedText(this, W / 2 - 20, 54, 'Combina Pet', 40, '#ffffff', TXT.roxoEscuro));
    topo.add(this.add.image(W - 120, 54, 'hud-estrela').setDisplaySize(52, 52));
    topo.add(outlinedText(this, W - 70, 54, String(totalDeEstrelas(this.g.state.combina)), 32, '#ffffff', TXT.contorno));
    layer.add(topo);

    // rolar arrastando, começando na fase da vez
    const minY = H + FOLGA - altura;
    const centro = ponto(atualIdx).y;
    mundo.y = Phaser.Math.Clamp(H / 2 + 80 - centro, minY, 0);
    let arrastou = false;
    let inicio: { y: number; mundo: number } | null = null;
    let vel = 0;
    let ultimo = 0;
    const tocar = (ptr: Phaser.Input.Pointer) => {
      const p = toque(ptr);
      inicio = { y: p.y, mundo: mundo.y };
      arrastou = false;
      vel = 0;
      ultimo = p.y;
    };
    const mover = (ptr: Phaser.Input.Pointer) => {
      const p = { ...toque(ptr), isDown: ptr.isDown };
      if (!inicio || !p.isDown) return;
      if (Math.abs(p.y - inicio.y) > 10) arrastou = true;
      vel = p.y - ultimo;
      ultimo = p.y;
      mundo.y = Phaser.Math.Clamp(inicio.mundo + p.y - inicio.y, minY, 0);
    };
    const soltar = () => {
      inicio = null;
      // embalo
      if (Math.abs(vel) > 2) {
        this.tweens.add({ targets: mundo, y: Phaser.Math.Clamp(mundo.y + vel * 18, minY, 0), duration: 500, ease: 'Quad.Out' });
      }
      this.time.delayedCall(30, () => (arrastou = false));
    };
    this.input.on('pointerdown', tocar);
    this.input.on('pointermove', mover);
    this.input.on('pointerup', soltar);
    layer.once('destroy', () => {
      this.input.off('pointerdown', tocar);
      this.input.off('pointermove', mover);
      this.input.off('pointerup', soltar);
    });
  }

  /** Energia para jogar a fase: a primeira de todas e a fase do dia são grátis. */
  private custo() {
    return this.dia || !this.g.state.combina.estrelas.length ? 0 : PARTIDA.custo;
  }

  private botaoJogar(aoPagar: () => void) {
    const custo = this.custo();
    const pagar = () => {
      if (this.g.gastarEnergia(custo)) return aoPagar();
      semEnergia(this, this.g, custo, pagar, () => {}, () => goTo(this, 'mundo', { diversao: true }));
    };
    const b = button(this, 0, 402, 320, 84, custo ? '' : 'Jogar grátis', COR.verde, COR.verdeEscuro, pagar, 36);
    if (!custo) return b;
    this.g.tickEnergy();
    // o saldo, ao lado do botão
    b.add([this.add.image(202, -10, 'hud-energia').setDisplaySize(44, 44), outlinedText(this, 246, -10, String(this.g.state.energy), 24, '#ffffff', TXT.roxoEscuro)]);
    return rotuloDeEnergia(this, b, 'Jogar', custo, 36);
  }

  private popupInicio() {
    const def = this.fase.def;
    const pac = PATIENTS.find((p) => p.id === def.paciente) ?? PATIENTS[0];
    const nome = PET_NAMES[(def.numero - 1) % PET_NAMES.length];
    const layer = this.camada();
    const c = this.cartao(layer, 640, 900, this.dia ? 'Fase do dia' : `Fase ${def.numero}`, () => this.voltarAoMapa());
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
    c.add([...estrelas, pet, sub, obj]);
    this.seloDaSequencia(c, -322);
    if (def.dificil) {
      const dg = this.add.graphics();
      dg.fillStyle(0x8a1020, 1).fillRoundedRect(-300, -178, 170, 66, 18).fillStyle(0xe5405e, 1).fillRoundedRect(-300, -182, 170, 64, 18);
      c.add([dg, outlinedText(this, -215, -162, 'Fase difícil', 23, '#ffffff', '#8a1020'), outlinedText(this, -215, -136, 'moedas em dobro', 17, '#ffe14d', '#8a1020')]);
    }
    this.linhaObjetivos(c, 135, false);
    const jog = this.add.text(0, 196, `em ${def.jogadas} jogadas`, { fontFamily: FONT, fontSize: '24px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5);
    c.add(jog);
    // reforços: especiais que já começam no tabuleiro (pagos com moedas)
    c.add(this.add.text(0, 238, 'Levar reforços?', { fontFamily: FONT, fontSize: '22px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5));
    REFORCOS.forEach((rf, k) => {
      const x = (k - 1) * 170;
      const b = this.add.container(x, 300);
      const g = this.add.graphics();
      const desenhar = () => {
        const on = this.reforcos.has(rf.tipo);
        g.clear();
        g.fillStyle(on ? COR.verdeEscuro : COR.lavandaBorda, 1).fillRoundedRect(-75, -40, 150, 84, 22);
        g.fillStyle(on ? COR.verde : COR.lavanda, 1).fillRoundedRect(-75, -44, 150, 84, 22);
      };
      desenhar();
      const amostra: Peca = { id: -1 - k, cor: rf.tipo === 'arcoiris' ? -1 : 2, especial: rf.tipo };
      const v = this.criarVista(amostra, -38, -4);
      this.vistas.delete(amostra.id);
      v.setScale(0.62).setDepth(0);
      const nome = this.add.text(22, -18, rf.nome, { fontFamily: FONT, fontSize: '17px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0.5);
      const moeda = this.add.image(8, 14, 'hud-moeda').setDisplaySize(24, 24);
      const preco = this.add.text(22, 14, String(rf.custo), { fontFamily: FONT, fontSize: '18px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5);
      b.add([g, v, nome, moeda, preco]);
      b.setSize(150, 84).setInteractive({ useHandCursor: true });
      b.on('pointerup', () => {
        if (this.reforcos.has(rf.tipo)) this.reforcos.delete(rf.tipo);
        else {
          const total = [...this.reforcos].reduce((s2, t) => s2 + REFORCOS.find((x2) => x2.tipo === t)!.custo, 0) + rf.custo;
          if (total > this.g.state.coins) {
            this.tweens.add({ targets: b, x: x + 8, duration: 50, yoyo: true, repeat: 2 });
            return;
          }
          this.reforcos.add(rf.tipo);
        }
        desenhar();
        this.tweens.add({ targets: b, scale: 1.08, duration: 90, yoyo: true });
      });
      c.add(b);
    });
    c.add(
      this.botaoJogar(() => {
        this.pagou = this.custo() > 0;
        writeSave(this.g.state);
        this.tweens.add({
          targets: layer,
          alpha: 0,
          duration: 200,
          onComplete: async () => {
            layer.destroy();
            await this.encherTabuleiro();
            await this.aplicarReforcos();
            this.dicaDaFase();
            this.liberar();
          },
        });
      }),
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
    if (this.dia) return;
    seta(-1);
    seta(1);
  }

  /** Especiais de graça pela sequência de vitórias. */
  private gratis(): Especial[] {
    const n = this.g.state.combina.sequencia ?? 0;
    return REFORCO_SEQUENCIA[Math.min(n, REFORCO_SEQUENCIA.length - 1)];
  }

  /** Quantas vitórias seguidas e o que elas dão de graça no começo da fase. */
  private seloDaSequencia(c: Phaser.GameObjects.Container, y: number) {
    const n = this.g.state.combina.sequencia ?? 0;
    const gratis = this.gratis();
    const g = this.add.graphics();
    const lw = 400;
    g.fillStyle(n ? 0xc98a12 : COR.lavandaBorda, 1).fillRoundedRect(-lw / 2, y - 31, lw, 66, 24);
    g.fillStyle(n ? 0xfff1c2 : COR.lavanda, 1).fillRoundedRect(-lw / 2, y - 34, lw, 64, 24);
    c.add(g);
    const txt = n ? `${n} ${n === 1 ? 'vitória' : 'vitórias seguidas'}! De graça:` : 'Vença fases seguidas e comece com petiscos especiais';
    c.add(this.add.text(n ? -lw / 2 + 24 : 0, y - 2, txt, { fontFamily: FONT, fontSize: n ? '21px' : '18px', color: TXT.texto, fontStyle: 'bold', align: 'center', wordWrap: { width: n ? 230 : 350 } }).setOrigin(n ? 0 : 0.5, 0.5));
    gratis.forEach((tipo, k) => {
      const amostra: Peca = { id: -10 - k, cor: tipo === 'arcoiris' ? -1 : 2, especial: tipo };
      const v = this.criarVista(amostra, lw / 2 - 34 - (gratis.length - 1 - k) * 50, y - 2);
      this.vistas.delete(amostra.id);
      c.add(v.setScale(0.6).setDepth(0));
    });
  }

  /** Coloca no tabuleiro os reforços comprados antes da fase e os da sequência de vitórias. */
  private async aplicarReforcos() {
    const comprados = REFORCOS.filter((rf) => this.reforcos.has(rf.tipo));
    const tipos = [...this.gratis(), ...comprados.map((rf) => rf.tipo)];
    if (!tipos.length) return;
    const custo = comprados.reduce((s2, rf) => s2 + rf.custo, 0);
    this.g.state.coins -= custo;
    writeSave(this.g.state);
    this.atualizarFerramentas();
    const antes = this.motor.grade.map((l) => l.map((p) => p?.id));
    const postas = this.motor.colocarEspeciais(tipos);
    for (const { pos, peca } of postas) {
      const velha = this.vistas.get(antes[pos.r][pos.c]!);
      velha?.destroy();
      this.vistas.delete(antes[pos.r][pos.c]!);
      const { x, y } = this.xy(pos);
      const v = this.criarVista(peca, x, y);
      v.setScale(0);
      this.tweens.add({ targets: v, scale: 1, duration: 320, ease: 'Back.Out' });
      const flash = this.add.image(x, y, 'brilho').setDisplaySize(160, 160).setDepth(15).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: flash, alpha: 0, scale: flash.scale * 1.6, duration: 450, onComplete: () => flash.destroy() });
      await espera(this, 160);
    }
    this.dizer('Seus petiscos especiais já estão no tabuleiro. Use bem!');
    await espera(this, 300);
  }

  /** Primeira dica da fase explica o obstáculo novo. */
  private dicaDaFase() {
    const def = this.fase.def;
    const tipos = def.objetivos.map((o) => o.tipo);
    if (this.fase.porTempo) {
      this.cronometro = true;
      this.dizer(`Contra o relógio! Você tem ${def.tempo} segundos. Jogue rápido e faça cascatas!`);
      return;
    }
    if (tipos.includes('espuma') && this.numero === 61) this.dizer('Hora do banho! Combine em cima da espuma e ela se espalha por toda a combinação.');
    else if (tipos.includes('pulgas')) this.dizer('Pulguinhas! Combine a peça em que elas estão antes que pulem para outra.');
    else if (tipos.includes('lama')) this.dizer('Limpe toda a lama! Ela cresce quando uma jogada não limpa nenhuma.');
    else if (def.relogio) this.dizer('Bombas-relógio! Combine cada uma antes que o número chegue a zero.');
    else if (def.portais?.length) this.dizer('Portais mágicos levam os petiscos de uma coluna para outra.');
    else if (this.motor.esteira.size) this.dizer('Tem esteira! Depois de cada jogada, os petiscos em cima dela andam uma casa.');
    else if (tipos.includes('gelatina')) this.dizer('Limpe a gelatina rosa: combine petiscos em cima das casas marcadas.');
    else if (tipos.includes('remedios')) this.dizer('Leve o xarope até a última linha para entregar ao paciente!');
    else if (tipos.includes('espuma')) this.dizer('Espalhe a espuma: comece as combinações em cima das casas azuis!');
    else if (tipos.includes('caixas')) this.dizer('Combine ao lado das caixinhas para quebrar. As de fita roxa aguentam dois golpes.');
    else if (tipos.includes('travas')) this.dizer('Petiscos no gelo ou na grade não saem do lugar. Combine com eles para soltar!');
  }

  private async vencer() {
    this.pararDica();
    this.ocupado = true;
    this.dizer(`Sessão concluída! ${PET_NAMES[(this.fase.def.numero - 1) % PET_NAMES.length]} já está bem melhor.`);
    this.emJogo = false;
    som('festa');
    vibrar(40);
    this.elogio('Fase concluída!');
    await espera(this, 900);
    this.cronometro = false;
    // festa final: cada jogada que sobrou (ou cada 5 segundos) vira um petisco listrado, e tudo dispara
    const sobra = this.fase.porTempo ? Math.ceil(this.fase.tempo / 5) : this.fase.jogadas;
    if (this.fase.porTempo) {
      this.fase.jogadas = sobra;
      this.fase.tempo = 0;
      this.mostrado.tempo = 0;
    }
    const festa = this.motor.comemoracao(sobra);
    if (festa.transformadas.length) {
      this.elogio('Hora da festa!');
      for (const { pos, peca } of festa.transformadas) {
        const alvo = this.xy(pos);
        const bola = this.add.image(360, 205, 'faisca').setDepth(40).setScale(0.9).setBlendMode(Phaser.BlendModes.ADD);
        const antes = [...this.vistas].find(([, v]) => Math.abs(v.x - alvo.x) < 2 && Math.abs(v.y - alvo.y) < 2);
        this.tweens.add({
          targets: bola,
          x: alvo.x,
          y: alvo.y,
          duration: 320,
          ease: 'Quad.In',
          onComplete: () => {
            bola.destroy();
            if (antes) {
              antes[1].destroy();
              this.vistas.delete(antes[0]);
            }
            const v = this.criarVista(peca, alvo.x, alvo.y);
            v.setScale(0);
            this.tweens.add({ targets: v, scale: 1, duration: 220, ease: 'Back.Out' });
            this.faiscas.particleTint = 0xffe14d;
            this.faiscas.explode(10, alvo.x, alvo.y);
          },
        });
        this.fase.jogadas--;
        this.mostrado.jogadas = this.fase.jogadas;
        this.hud.jogadas.setText(String(Math.max(0, this.fase.jogadas)));
        await espera(this, 110);
      }
      await espera(this, 450);
    }
    this.fase.jogadas = 0;
    this.fase.contar(festa.passos);
    for (const [k, passo] of festa.passos.entries()) {
      som('estouro', k);
      await this.animarPasso(passo);
    }
    this.sincronizarMostrado();
    this.atualizarHud();
    await espera(this, 500);
    const estrelas = this.fase.estrelasDaVitoria();
    const pontos = this.fase.pontos;
    const s = this.g.state;
    const { numero, dificil } = this.fase.def;
    const primeira = !this.dia && !(s.combina.estrelas[numero - 1] > 0);
    const moedas = moedasDaFase(estrelas, dificil, primeira) * (this.g.diversao.temBonus('fases') ? 2 : 1);
    // antes de o mapa andar: a ladeira olha se a fase era das últimas
    this.g.diversao.aoJogarFase(true, this.dia ? FORA_DO_MAPA : numero);
    const doDia = this.dia ? this.g.diversao.vencerFaseDoDia() : null;
    const patinhas = primeira ? patinhasDaFase(dificil) : 0;
    if (!this.dia) s.combina = progressoAposVitoria(s.combina, this.fase.def.numero, estrelas, FASES.length);
    s.coins += moedas;
    s.patinhas += patinhas;
    const energia = this.pagou && estrelas >= 3 ? PARTIDA.devolve : 0;
    s.energy += energia;
    this.g.premios.aoJogarFase(true);
    writeSave(s);
    this.popupVitoria(estrelas, pontos, moedas, patinhas, energia);
    if (doDia) mostrarGanho(this, doDia, 'Fase do dia vencida!');
  }

  private popupVitoria(estrelas: number, pontos: number, moedas: number, patinhas: number, energia: number) {
    const layer = this.camada();
    const raios = this.add.image(W / 2, 470, 'raios').setDisplaySize(900, 900).setAlpha(0.8);
    layer.add(raios);
    this.tweens.add({ targets: raios, angle: 360, duration: 12000, repeat: -1 });
    const c = this.cartao(layer, 680, 640, 'Muito bem!', () => this.voltarAoMapa());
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
    const mx = patinhas ? -150 : -50;
    const moeda = this.add.image(mx, 50, 'hud-moeda').setDisplaySize(70, 70);
    c.add([moeda, outlinedText(this, mx + 85, 50, `+${moedas}`, 44, TXT.dourado, TXT.contorno)]);
    // patinhas da reforma: só na primeira vitória
    if (patinhas) c.add([this.add.image(75, 50, 'combina-patinha').setDisplaySize(66, 66), outlinedText(this, 145, 50, `+${patinhas}`, 44, TXT.dourado, TXT.contorno)]);
    if (energia) c.add([this.add.image(-74, 126, 'hud-energia').setDisplaySize(40, 40), outlinedText(this, 24, 126, `+${energia} de energia`, 26, '#ffffff', TXT.roxoEscuro)]);
    this.voarMoedas(W / 2 + mx, 680 + 50, moedas, 400 + estrelas * 350 + 300);
    if (this.dia) {
      c.add(button(this, 0, 210, 300, 84, 'Continuar', COR.verde, COR.verdeEscuro, () => this.voltarAoMapa(), 32));
      return;
    }
    const proxima = this.fase.def.numero < FASES.length;
    c.add(
      button(this, proxima ? -140 : 0, 210, 250, 84, 'Mapa', COR.roxo, COR.roxoEscuro, () => goTo(this, 'combina', { mapa: true }), 32),
    );
    if (proxima) c.add(button(this, 140, 210, 250, 84, 'Próxima', COR.verde, COR.verdeEscuro, () => goTo(this, 'combina', { fase: this.fase.def.numero + 1 }), 32));
    else c.add(this.add.text(0, 130, 'Você completou todas as fases! Novas fases em breve.', { fontFamily: FONT, fontSize: '22px', color: TXT.suave, fontStyle: 'bold', align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5));
  }

  /** Moedinhas saem do cartão e voam até o contador, que vai subindo. */
  private voarMoedas(x: number, y: number, total: number, atraso: number) {
    const final = this.g.state.coins;
    const inicio = final - total;
    const n = Math.min(10, Math.max(3, Math.round(total / 5)));
    this.moedasTxt.setText(inicio.toLocaleString('pt-BR')).setDepth(260);
    const alvo = { x: 510, y: 52 };
    const icone = this.add.image(alvo.x, alvo.y, 'hud-moeda').setDisplaySize(62, 62).setDepth(259);
    const base = icone.scale;
    for (let k = 0; k < n; k++) {
      const m = this.add.image(x, y, 'hud-moeda').setDisplaySize(46, 46).setDepth(261).setAlpha(0);
      const meio = { x: x + Phaser.Math.Between(-140, 140), y: y - Phaser.Math.Between(120, 260) };
      const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x, y), new Phaser.Math.Vector2(meio.x, meio.y), new Phaser.Math.Vector2(alvo.x, alvo.y));
      const t = { v: 0 };
      this.tweens.add({
        targets: t,
        v: 1,
        delay: atraso + k * 90,
        duration: 650,
        ease: 'Sine.In',
        onStart: () => m.setAlpha(1),
        onUpdate: () => {
          const pt = curva.getPoint(t.v);
          m.setPosition(pt.x, pt.y).setAngle(t.v * 360);
        },
        onComplete: () => {
          m.destroy();
          this.moedasTxt.setText(Math.round(inicio + (total * (k + 1)) / n).toLocaleString('pt-BR'));
          this.tweens.killTweensOf(icone);
          this.tweens.add({ targets: icone, scale: { from: base * 1.25, to: base }, duration: 120, ease: 'Quad.Out' });
          this.faiscas.particleTint = 0xffe14d;
          this.faiscas.explode(5, alvo.x, alvo.y);
        },
      });
    }
  }

  private perder() {
    if (this.fase.venceu()) return;
    this.pararDica();
    this.ocupado = true;
    this.cronometro = false;
    som('erro');
    const estourou = this.fase.estourou;
    const tempo = this.fase.porTempo;
    this.dizer(estourou ? 'A bomba-relógio estourou! Vamos tentar de novo?' : 'Quase! Vamos tentar de novo?');
    const layer = this.camada();
    const titulo = estourou ? 'A bomba estourou!' : tempo ? 'Acabou o tempo' : 'Acabaram as jogadas';
    const c = this.cartao(layer, 640, 640, titulo, () => this.voltarAoMapa());
    const pac = PATIENTS.find((p) => p.id === this.fase.def.paciente) ?? PATIENTS[0];
    c.add(this.add.image(0, -40, pac.sprite).setOrigin(0.5, 1).setDisplaySize(130, 130));
    c.add(this.add.text(0, 0, 'Faltou:', { fontFamily: FONT, fontSize: '24px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0.5));
    this.linhaObjetivos(c, 60, true);
    const podeComprar = this.g.state.coins >= MAIS_JOGADAS.custo;
    c.add(
      button(this, 0, 145, 420, 80, `${tempo ? `+${SEGUNDOS_EXTRAS} segundos` : `+${MAIS_JOGADAS.qtd} jogadas`} (${MAIS_JOGADAS.custo} moedas)`, podeComprar ? COR.ciano : 0x9a8aa8, podeComprar ? COR.cianoEscuro : 0x6b5e78, () => {
        if (this.g.state.coins < MAIS_JOGADAS.custo) return;
        this.g.state.coins -= MAIS_JOGADAS.custo;
        writeSave(this.g.state);
        if (estourou) {
          // a bomba ganha mais tempo para ser desarmada
          this.fase.estourou = false;
          for (const l of this.motor.grade) {
            for (const p of l) {
              if (p?.relogio === undefined || p.relogio > 0) continue;
              p.relogio = MAIS_JOGADAS.qtd;
              const v = this.vistas.get(p.id);
              if (v) this.colocarRelogio(v, p.relogio);
            }
          }
        } else if (tempo) {
          this.fase.adicionarTempo(SEGUNDOS_EXTRAS);
          this.mostrado.tempo = this.fase.tempo;
          this.cronometro = true;
        } else this.fase.adicionarJogadas(MAIS_JOGADAS.qtd);
        this.mostrado.jogadas = this.fase.jogadas;
        this.atualizarFerramentas();
        this.atualizarHud();
        this.tweens.add({ targets: layer, alpha: 0, duration: 200, onComplete: () => layer.destroy() });
        this.dizer(estourou ? 'Bomba desarmada por um tempinho! Combine ela logo!' : tempo ? `Mais ${SEGUNDOS_EXTRAS} segundos! Vamos lá!` : `Mais ${MAIS_JOGADAS.qtd} jogadas! Vamos lá!`);
        this.tweens.add({ targets: this.hud.jogadas, scale: 1.4, duration: 160, yoyo: true });
        this.liberar();
      }, 30),
    );
    c.add(button(this, -140, 245, 250, 84, this.dia ? 'Cidade' : 'Mapa', COR.roxo, COR.roxoEscuro, () => this.voltarAoMapa(), 32));
    c.add(button(this, 140, 245, 250, 84, 'De novo', COR.verde, COR.verdeEscuro, () => goTo(this, 'combina', { fase: this.fase.def.numero, dia: this.dia }), 32));
  }

  /** Fecha a fase: volta ao mapa de fases, ou à cidade quando era a fase do dia. */
  private voltarAoMapa() {
    if (this.dia) goTo(this, 'mundo');
    else goTo(this, 'combina', { mapa: true });
  }

  private sair() {
    this.pararDica();
    goTo(this, 'mundo');
  }
}
