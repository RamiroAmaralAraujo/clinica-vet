// O que todo minigame da cidade tem em comum: fundo, topo, cartão de início com as fases, cartão de fim com
// estrelas e prêmio, e a volta para a cidade. Cada jogo só monta a brincadeira dele.
import * as Phaser from 'phaser';
import type { Game } from '../../core/Game';
import type { Limite } from '../../core/limite';
import type { Resultado } from '../../core/minigames';
import { writeSave } from '../../core/save';
import { dureza, faseDificil, SEGUIDAS, SEGUNDA_CHANCE } from '../../data/desafio';
import { cenaDoMinigame, minigame, MINIGAMES, type MinigameDef, type MinigameId } from '../../data/minigames';
import { rotuloDeEnergia, semEnergia } from '../../ui/energia';
import { confettiFx, floatText, punch } from '../../ui/fx';
import { pedirFundos, soltarFundos } from '../../ui/fundos';
import { button, goTo, hudPill, iconButton, mostrarMoedas, outlinedText, plainText, popupFrame, preloadAssets } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada, fileiraDePremio, mostrarGanho } from '../../ui/premio';
import { barra, botao, caixa } from '../../ui/quadros';
import { som, vibrar } from '../../ui/som';
import { cobrir, FOLGA, prepararCamera, toque, ALTURA, W } from '../../ui/tela';

/** Põe na fila a arte de minigames: sem lista, só os ícones do mapa. */
export function carregarMinigames(scene: Phaser.Scene, pecas: string[] = MINIGAMES.map((m) => m.icone).filter((i) => i.startsWith('mg-')).map((i) => i.slice(3))) {
  for (const p of pecas) if (!scene.textures.exists(`mg-${p}`)) scene.load.image(`mg-${p}`, `assets/minigames/${p}.webp`);
}

/** Estrela dourada (ou o buraco dela), desenhada na hora. */
export function estrela(scene: Phaser.Scene, x: number, y: number, r: number, cheia: boolean) {
  const g = scene.add.graphics({ x, y });
  const pontas = (raio: number) => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? raio * 0.5 : raio;
    return new Phaser.Math.Vector2(Math.cos(a) * d, Math.sin(a) * d);
  });
  g.fillStyle(cheia ? 0xc97a0a : 0xa795bd, 1).fillPoints(pontas(r + 6), true);
  g.fillStyle(cheia ? 0xffc42e : 0xd9cbe8, 1).fillPoints(pontas(r), true);
  if (cheia) g.fillStyle(0xffe58a, 1).fillPoints(pontas(r * 0.55), true);
  return g;
}

/** Barra que enche até o fim da partida, com uma estrela em cada meta. */
export function barraDeMetas(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, parte: number, metas: number[]) {
  const pontas = (px: number, r: number) => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.5 : r;
    return new Phaser.Math.Vector2(px + Math.cos(a) * d, y + Math.sin(a) * d);
  });
  const p = Phaser.Math.Clamp(parte, 0, 1);
  g.fillStyle(0xd9c9ef, 1).fillRoundedRect(x, y - 14, w, 28, 14);
  if (p > 0.05) g.fillStyle(COR.verde, 1).fillRoundedRect(x, y - 14, w * p, 28, 14);
  for (const m of metas) {
    const cheia = p >= m;
    g.fillStyle(cheia ? 0xc97a0a : 0x8e7ca3, 1).fillPoints(pontas(x + w * m, 21), true).fillStyle(cheia ? 0xffc42e : 0xffffff, 1).fillPoints(pontas(x + w * m, 16), true);
  }
}

export interface FimDePartida {
  estrelas: number;
  pontos?: number;
  /** Uma linha dizendo como foi. */
  texto: string;
  /** Na derrota: o que a segunda chance dá ("+15 segundos") e como a partida continua. */
  socorro?: { da: string; usar: () => void };
}

export abstract class CenaMinigame extends Phaser.Scene {
  protected g!: Game;
  protected def!: MinigameDef;
  protected fase = 1;
  /** A partida está valendo (fora dos cartões). */
  protected jogando = false;
  private direto = false;
  private moedas!: Phaser.GameObjects.Text;
  private energia!: Phaser.GameObjects.Text;
  private socorrido = false;
  private perigo?: Phaser.GameObjects.Graphics;
  private emUso: string[] = [];

  constructor(protected readonly id: MinigameId) {
    super(cenaDoMinigame(id));
  }

  /** Arte só deste minigame, na fase atual (public/assets/minigames/<nome>.webp). */
  protected abstract pecas(): string[];
  /** Desenha a cena parada, atrás do cartão de início. */
  protected abstract montar(): void;
  /** A partida começou. */
  protected comecar() {}
  /** Cada quadro da partida, em segundos. */
  protected passo(_s: number) {}
  /** Mais arquivos além das peças e do fundo. */
  protected carregar() {}

  init(d: { fase?: number; direto?: boolean } = {}) {
    this.g = this.registry.get('game');
    this.def = minigame(this.id);
    const liberada = this.g.minigames.progresso(this.id).nivel;
    this.fase = this.def.recorde ? 1 : Phaser.Math.Clamp(d.fase ?? liberada, 1, liberada);
    this.direto = !!d.direto;
    this.jogando = this.socorrido = false;
    this.perigo = undefined;
  }

  preload() {
    if (!this.textures.exists('hud-moeda')) preloadAssets(this);
    soltarFundos(this, [this.def.fundo]);
    pedirFundos(this, [this.def.fundo]);
    this.emUso = this.pecas();
    carregarMinigames(this, this.emUso);
    this.carregar();
  }

  create() {
    prepararCamera(this);
    this.cameras.main.fadeIn(220, 243, 231, 254);
    cobrir(this.add.image(0, 0, this.textures.exists(this.def.fundo) ? this.def.fundo : 'fundo-clinica-dentro'));
    this.topo();
    this.montar();
    if (this.direto) this.pagarEEntrar();
    else this.cartaoDeInicio();
    // a arte grande sai da memória do celular junto com a tela (os ícones do mapa ficam)
    const icones = MINIGAMES.map((m) => m.icone);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.removeAllListeners();
      this.time.delayedCall(0, () => {});
      for (const p of this.emUso) if (p.startsWith('paciente-') && !icones.includes(`mg-${p}`)) this.textures.remove(`mg-${p}`);
    });
  }

  update(_t: number, ms: number) {
    if (this.jogando) this.passo(Math.min(ms, 60) / 1000);
  }

  /** Paga a energia e começa. Sem ela, mostra a espera e o lanche. */
  private pagarEEntrar() {
    const m = this.g.minigames;
    const custo = m.custo(this.id);
    if (!m.entrar(this.id)) return semEnergia(this, this.g, custo, () => this.pagarEEntrar(), () => this.sair(), () => goTo(this, 'mundo', { diversao: true }));
    writeSave(this.g.state);
    this.mostrarEnergia();
    if (custo) floatText(this, 440, 96, `-${custo}`, '#9be3f0', 95);
    this.valendo();
  }

  private mostrarEnergia() {
    this.energia.setText(String(this.g.state.energy));
    this.energia.setScale(Math.min(1, 62 / this.energia.width));
  }

  private valendo() {
    this.jogando = true;
    this.comecar();
  }

  protected sair() {
    if (this.jogando) this.g.minigames.desistir();
    writeSave(this.g.state);
    goTo(this, 'mundo');
  }

  private topo() {
    const d = 60;
    iconButton(this, 48, 52, 'casa', () => this.sair()).setDepth(d);
    hudPill(this, 92, 52, 284).setDepth(d);
    const t = outlinedText(this, 234, 52, this.def.recorde ? this.def.nome : `${this.def.nome} ${this.fase}`, 28, '#ffffff', TXT.roxoEscuro).setDepth(d);
    t.setScale(Math.min(1, 262 / t.width));
    hudPill(this, 412, 52, 98).setDepth(d);
    this.add.image(410, 52, 'hud-energia').setDisplaySize(54, 54).setDepth(d);
    this.energia = outlinedText(this, 470, 52, '', 26, TXT.texto, '#ffffff').setDepth(d);
    this.g.tickEnergy();
    this.mostrarEnergia();
    hudPill(this, 536, 52, 156).setDepth(d);
    this.add.image(530, 52, 'hud-moeda').setDisplaySize(60, 60).setDepth(d);
    this.moedas = outlinedText(this, 618, 52, '', 27, TXT.texto, '#ffffff').setDepth(d);
    mostrarMoedas(this.moedas, this.g.state.coins, 100);
  }

  private cartaoDeInicio() {
    const s = this.g.minigames.progresso(this.id);
    const p = popupFrame(this, this.def.nome, 620, 640, () => this.sair(), { cy: 640 });
    const { card } = p;
    card.add([this.add.image(0, -165, 'brilho').setDisplaySize(300, 300).setTint(0xd9b8ff), encaixada(this, 0, -165, this.def.icone, 160)]);
    card.add(plainText(this, 0, -22, this.def.como, 25, TXT.texto, 520));
    if (this.def.recorde) {
      card.add(plainText(this, 0, 84, s.recorde ? `Seu recorde: ${s.recorde}` : 'Primeira partida: faça o seu recorde!', 26, TXT.roxoEscuro));
      this.fileiraDeEstrelas(card, 128, s.estrelas[0] ?? 0, 18);
    } else {
      card.add(outlinedText(this, 0, 78, `Fase ${this.fase}`, 38, '#ffffff', TXT.roxoEscuro));
      this.fileiraDeEstrelas(card, 128, s.estrelas[this.fase - 1] ?? 0, 18);
      const ir = (f: number) => {
        som('toque');
        this.scene.restart({ fase: f });
      };
      for (const [x, seta, f] of [[-190, '◀', this.fase - 1], [190, '▶', this.fase + 1]] as [number, string, number][]) {
        if (f < 1 || f > s.nivel) continue;
        card.add(button(this, x, 88, 80, 66, seta, COR.ciano, COR.cianoEscuro, () => ir(f), 28));
      }
    }
    if (!this.def.recorde && faseDificil(this.fase)) card.add(this.placaDificil(-196, -228));
    const seguidas = this.g.minigames.seguidas;
    if (seguidas > 1) card.add(this.seloDaSequencia(200, -226, seguidas));
    if (this.g.minigames.temExtra(this.id)) card.add(plainText(this, 0, 172, 'Primeira vitória do dia: patinhas e um ingresso!', 20, TXT.verdeEscuro, 540));
    const custo = this.g.minigames.custo(this.id);
    const jogar = botao(this, 0, 236, 340, 90, custo ? '' : 'Jogar grátis', true, () => {
      p.layer.destroy();
      this.pagarEEntrar();
    }, 38);
    if (custo) rotuloDeEnergia(this, jogar, 'Jogar', custo, 38);
    card.add(jogar);
  }

  private fileiraDeEstrelas(card: Phaser.GameObjects.Container, y: number, n: number, r: number) {
    for (let k = 0; k < 3; k++) card.add(estrela(this, (k - 1) * r * 2.6, y, r, k < n));
  }

  private placaDificil(x: number, y: number) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x8a1020, 1).fillRoundedRect(-88, -30, 176, 66, 18).fillStyle(0xe5405e, 1).fillRoundedRect(-88, -34, 176, 64, 18);
    return c.add([g, outlinedText(this, 0, -14, 'Fase difícil', 23, '#ffffff', '#8a1020'), outlinedText(this, 0, 12, 'moedas em dobro', 17, '#ffe14d', '#8a1020')]);
  }

  /** Quantas vitórias seguidas, e o que elas rendem. */
  private seloDaSequencia(x: number, y: number, n: number) {
    const c = this.add.container(x, y);
    const b = this.g.minigames.bonus(n);
    const g = this.add.graphics();
    g.fillStyle(0xb85c00, 1).fillRoundedRect(-84, -30, 168, 66, 18).fillStyle(0xff9a3c, 1).fillRoundedRect(-84, -34, 168, 64, 18);
    const falta = SEGUIDAS.find((q) => n < q.de);
    return c.add([g, outlinedText(this, 0, -14, `${n} seguidas`, 23, '#ffffff', '#8a4500'), outlinedText(this, 0, 12, b ? `+${b * 100}% moedas` : `mais ${falta!.de - n}: +${falta!.bonus * 100}%`, 17, '#fff3b0', '#8a4500')]);
  }

  /** Acabou. Na derrota, a segunda chance aparece uma vez por partida, antes do resultado. */
  protected terminar(fim: FimDePartida) {
    if (!this.jogando) return;
    this.jogando = false;
    this.aperto(1);
    if ((fim.estrelas > 0 && !this.def.recorde) || !fim.socorro || this.socorrido) return this.resultado(fim);
    this.time.delayedCall(350, () => this.oferecerSocorro(fim));
  }

  private oferecerSocorro(fim: FimDePartida) {
    som('erro');
    const seguidas = this.g.minigames.seguidas;
    const p = popupFrame(this, 'Quer continuar?', 600, 560, () => {}, { cy: 640, closable: false, fill: 0xff9a3c, edge: 0xb85c00 });
    const { card } = p;
    card.add(plainText(this, 0, -164, fim.texto, 26, TXT.texto, 500));
    card.add(outlinedText(this, 0, -62, fim.socorro!.da, 42, '#ffffff', TXT.roxoEscuro));
    card.add(plainText(this, 0, -4, seguidas > 1 ? `Continue de onde parou e salve a sua sequência de ${seguidas} vitórias!` : 'Continue de onde parou!', 22, TXT.suave, 480));
    const pode = this.g.state.coins >= SEGUNDA_CHANCE;
    const b = botao(this, 0, 92, 380, 88, `Continuar    ${SEGUNDA_CHANCE}`, pode, () => {
      if (!this.g.minigames.segundaChance()) return;
      writeSave(this.g.state);
      mostrarMoedas(this.moedas, this.g.state.coins, 100);
      this.socorrido = true;
      p.layer.destroy();
      this.jogando = true;
      fim.socorro!.usar();
    }, 32);
    b.add(this.add.image(160, -3, 'hud-moeda').setDisplaySize(46, 46));
    card.add(b);
    card.add(button(this, 0, 196, 260, 68, 'Desistir', COR.roxo, COR.roxoBorda, () => {
      p.layer.destroy();
      this.resultado(fim);
    }, 26));
  }

  /** Guarda, paga e mostra o cartão com o resultado. */
  private resultado(fim: FimDePartida) {
    const r = this.g.minigames.terminar(this.id, this.fase, fim.estrelas, fim.pontos ?? 0);
    writeSave(this.g.state);
    const venceu = fim.estrelas > 0;
    this.time.delayedCall(450, () => {
      som(venceu ? 'festa' : 'erro');
      vibrar(venceu ? 30 : 12);
      const titulo = r.recorde ? 'Novo recorde!' : ['Não foi dessa vez', 'Muito bem!', 'Que beleza!', 'Perfeito!'][fim.estrelas];
      const p = popupFrame(this, titulo, 620, 760, () => {}, { cy: 640, closable: false, fill: venceu ? COR.verde : COR.roxo, edge: venceu ? COR.verdeEscuro : COR.roxoBorda });
      const { card } = p;
      for (let k = 0; k < 3; k++) {
        const y = -226 - (k === 1 ? 24 : 0);
        card.add(estrela(this, (k - 1) * 140, y, 52, false));
        if (k >= fim.estrelas) continue;
        const e = estrela(this, (k - 1) * 140, y, 52, true).setScale(0);
        card.add(e);
        this.tweens.add({ targets: e, scale: 1, angle: 360, duration: 420, delay: 300 + k * 260, ease: 'Back.Out', onStart: () => som('juntar', k * 2) });
      }
      card.add(plainText(this, 0, -118, fim.texto, 25, TXT.texto, 520));
      if (venceu) {
        card.add(caixa(this, 0, -8, 500, 122, 0xf3e7fe, 0xcdb8e6, 26));
        card.add(fileiraDePremio(this, 0, -22, r.premio, 62, 128));
        confettiFx(this, W / 2, 400, 50, 330);
        this.time.delayedCall(500, () => {
          som('moeda');
          mostrarMoedas(this.moedas, this.g.state.coins, 100);
          this.mostrarEnergia();
        });
      } else card.add(plainText(this, 0, -14, r.quebrou > 2 ? `A sequência de ${r.quebrou} vitórias acabou. Comece outra agora!` : 'Agora você já conhece o jeito: tente de novo!', 23, TXT.suave, 480));
      this.linhaDoDesafio(card, r, venceu);
      this.barraDoBau(card, 160, fim.estrelas);
      const seguir = venceu && !this.def.recorde;
      const custo = this.g.minigames.custo(this.id);
      card.add(button(this, -160, 290, 230, 84, 'Cidade', COR.roxo, COR.roxoBorda, () => this.sair(), 30));
      const b = botao(this, 126, 290, 310, 84, '', true, () => this.scene.restart({ fase: seguir ? this.fase + 1 : this.fase, direto: true }), 30);
      card.add(rotuloDeEnergia(this, b, seguir ? 'Próxima' : 'De novo', custo, 30));
    });
  }

  /** De onde veio o prêmio (fase difícil, sequência) e quanto falta para o próximo degrau. */
  private linhaDoDesafio(card: Phaser.GameObjects.Container, r: Resultado, venceu: boolean) {
    if (!venceu) return;
    const n = this.g.minigames.seguidas;
    const falta = SEGUIDAS.find((q) => n < q.de);
    const partes = [r.dificil && 'Fase difícil: em dobro', n > 1 && `${n} vitórias seguidas${r.bonus ? `: +${r.bonus * 100}%` : ''}`, !r.dificil && falta && `mais ${falta.de - n} para +${falta.bonus * 100}%`].filter(Boolean);
    const t = plainText(this, 0, 84, partes.join('  ·  '), 21, '#b85c00');
    card.add(t.setScale(Math.min(1, 540 / t.width)));
  }

  /** Barra do baú de estrelas: enche com as estrelas desta partida e abre quando completa. */
  private barraDoBau(card: Phaser.GameObjects.Container, y: number, ganhou: number) {
    const { tem, de, prontos } = this.g.minigames.bau();
    const parte = prontos ? 1 : tem / de;
    const bau = encaixada(this, 214, y - 4, 'tile-bau', 84);
    card.add([estrela(this, -226, y, 24, true), barra(this, -18, y, 360, 34, parte, 0xffb020), outlinedText(this, -18, y - 1, prontos ? 'Baú pronto!' : `${tem} de ${de} estrelas`, 22, '#ffffff', TXT.roxoEscuro), bau]);
    if (ganhou) this.time.delayedCall(900, () => punch(this, bau));
    if (!prontos) return;
    this.tweens.add({ targets: bau, angle: { from: -8, to: 8 }, duration: 160, yoyo: true, repeat: -1 });
    this.time.delayedCall(1500, () => {
      const premio = this.g.minigames.abrirBau();
      if (!premio) return;
      writeSave(this.g.state);
      mostrarGanho(this, premio, 'Baú de estrelas!', () => {
        mostrarMoedas(this.moedas, this.g.state.coins, 100);
        this.mostrarEnergia();
      });
    });
  }

  // ---------------------------------------------------------------- ajudas

  /** Aviso grande no meio da tela, que some sozinho. */
  protected anuncio(texto: string, y = 420, cor = '#ffffff', ms = 900) {
    const t = outlinedText(this, W / 2, y, texto, 58, cor, TXT.contorno).setDepth(90).setScale(0);
    t.setData('s', Math.min(1, 660 / t.width));
    this.tweens.add({ targets: t, scale: t.getData('s'), duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, y: y - 40, delay: ms, duration: 260, onComplete: () => t.destroy() });
    return t;
  }

  /** O quanto esta fase aperta: é o número que as tabelas de dificuldade recebem. */
  protected get grau(): number {
    return dureza(this.fase);
  }

  /** Escreve quantos movimentos restam e avisa quando está acabando. */
  protected contarLimite(t: Phaser.GameObjects.Text, l: Limite, usados: number, depois = '') {
    const r = l.resta(usados);
    t.setText(`${r === 1 ? 'Resta 1 movimento' : `Restam ${r} movimentos`}${depois}`).setColor(r <= 3 ? '#ffb3bf' : '#ffffff');
    this.aperto(r / l.total);
  }

  /** Acabaram os movimentos: a segunda chance dá mais alguns. */
  protected semMovimentos(l: Limite, usados: number, texto: string, aoVoltar: () => void) {
    this.terminar({ estrelas: 0, texto, socorro: { da: `+${l.ajuda} movimentos`, usar: () => {
      l.ajudar(usados);
      aoVoltar();
    } } });
  }

  /** Barra de fôlego no canto da cena: some conforme ele cansa. */
  protected barraDeFolego(x: number, y: number, w: number): (parte: number) => void {
    const c = this.add.container(x, y).setDepth(42);
    const g = this.add.graphics();
    c.add([hudPill(this, -30, 0, w + 48), g, encaixada(this, -26, 0, 'combina-coracao', 42)]);
    return (parte) => {
      const pouco = parte <= 0.3;
      g.clear().fillStyle(0xd9c9ef, 1).fillRoundedRect(4, -8, w, 16, 8);
      if (parte > 0) g.fillStyle(pouco ? 0xff5a6e : parte < 0.6 ? 0xffb52e : 0x25d366, 1).fillRoundedRect(4, -8, Math.max(16, w * Math.min(1, parte)), 16, 8);
      this.aperto(pouco ? 0 : 1);
    };
  }

  /** Relógio que corre para trás. A função devolvida o atualiza. */
  protected criarRelogio(x: number, y: number): (resta: number, total: number) => void {
    const c = this.add.container(x, y).setDepth(42);
    const g = this.add.graphics();
    const t = outlinedText(this, 18, 0, '', 32, '#ffffff', TXT.roxoEscuro);
    c.add([hudPill(this, -62, 0, 130), g, t]);
    let antes = -1;
    return (resta, total) => {
      const s = Math.ceil(resta);
      if (s === antes) return;
      antes = s;
      const pouco = resta <= Math.max(5, total * 0.25);
      t.setText(`${s} s`).setColor(pouco ? '#ffb3bf' : '#ffffff');
      const parte = Math.min(1, resta / total);
      g.clear().fillStyle(COR.roxoBorda, 1).fillCircle(-58, 0, 31).fillStyle(0xffffff, 1).fillCircle(-58, 0, 27);
      g.fillStyle(pouco ? 0xff5a6e : COR.ciano, 1).slice(-58, 0, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, parte), false).fillPath();
      this.aperto(pouco ? 0 : 1);
      if (!pouco || !this.jogando) return;
      som('tique');
      this.tweens.add({ targets: t, scale: { from: 1.25, to: 1 }, duration: 160 });
    };
  }

  /** Quanto resta do limite, de 0 a 1: no fim, a borda da tela pulsa em vermelho. */
  protected aperto(resta: number) {
    const liga = this.jogando && resta <= 0.25;
    if (liga === !!this.perigo) return;
    if (!liga) {
      this.perigo!.destroy();
      this.perigo = undefined;
      return;
    }
    const g = (this.perigo = this.add.graphics().setDepth(58).setAlpha(0.25));
    for (let k = 0; k < 10; k++) g.lineStyle(8, 0xff2e4d, 0.5 * (1 - k / 10)).strokeRect(4 + k * 8, -FOLGA + 4 + k * 8, W - 8 - k * 16, ALTURA - 8 - k * 16);
    this.tweens.add({ targets: g, alpha: 1, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    vibrar(20);
  }

  /** Acertos em sequência: o aviso cresce com o número. */
  protected combo(n: number, x: number, y: number) {
    if (n < 3) return;
    som('juntar', Math.min(9, n));
    floatText(this, x, y, `${n} seguidos!`, n >= 10 ? '#ff9de0' : n >= 6 ? '#ffd23f' : '#ffffff', 92);
  }

  /** Arrastar na tela inteira, em coordenadas do jogo. Só chama com a partida valendo. */
  protected aoArrastar(fn: (p: { x: number; y: number }, fase: 'desce' | 'move' | 'sobe', andou: number) => void) {
    let antes: { x: number; y: number } | null = null;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.jogando) return;
      antes = toque(p);
      fn(antes, 'desce', 0);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.jogando || !antes || !p.isDown) return;
      const q = toque(p);
      const andou = Math.hypot(q.x - antes.x, q.y - antes.y);
      antes = q;
      fn(q, 'move', andou);
    });
    const fim = (p: Phaser.Input.Pointer) => {
      if (!antes) return;
      antes = null;
      if (this.jogando) fn(toque(p), 'sobe', 0);
    };
    this.input.on('pointerup', fim);
    this.input.on('pointerupoutside', fim);
  }

  /** Véu escuro ou claro sobre o fundo, para a brincadeira se destacar. */
  protected veu(cor: number, alfa: number) {
    return this.add.rectangle(W / 2, ALTURA / 2 - FOLGA, W, ALTURA, cor, alfa);
  }
}
