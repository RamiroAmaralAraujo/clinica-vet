// O que todo minigame da cidade tem em comum: fundo, topo, cartão de início com as fases, cartão de fim com
// estrelas e prêmio, e a volta para a cidade. Cada jogo só monta a brincadeira dele.
import * as Phaser from 'phaser';
import type { Game } from '../../core/Game';
import { writeSave } from '../../core/save';
import { cenaDoMinigame, minigame, MINIGAMES, type MinigameDef, type MinigameId } from '../../data/minigames';
import { confettiFx } from '../../ui/fx';
import { pedirFundos, soltarFundos } from '../../ui/fundos';
import { button, goTo, hudPill, iconButton, mostrarMoedas, outlinedText, plainText, popupFrame, preloadAssets } from '../../ui/kit';
import { COR, TXT } from '../../ui/paleta';
import { encaixada, fileiraDePremio } from '../../ui/premio';
import { botao, caixa } from '../../ui/quadros';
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
}

export abstract class CenaMinigame extends Phaser.Scene {
  protected g!: Game;
  protected def!: MinigameDef;
  protected fase = 1;
  /** A partida está valendo (fora dos cartões). */
  protected jogando = false;
  private direto = false;
  private moedas!: Phaser.GameObjects.Text;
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
    this.jogando = false;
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
    if (this.direto) this.valendo();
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

  private valendo() {
    this.jogando = true;
    this.comecar();
  }

  protected sair() {
    writeSave(this.g.state);
    goTo(this, 'mundo');
  }

  private topo() {
    const d = 60;
    iconButton(this, 48, 52, 'casa', () => this.sair()).setDepth(d);
    hudPill(this, 200, 52, 300).setDepth(d);
    const t = outlinedText(this, 350, 52, this.def.recorde ? this.def.nome : `${this.def.nome} ${this.fase}`, 28, '#ffffff', TXT.roxoEscuro).setDepth(d);
    t.setScale(Math.min(1, 270 / t.width));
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
    if (this.g.minigames.temExtra(this.id)) card.add(plainText(this, 0, 172, 'Primeira vitória do dia: patinhas e um ingresso!', 20, TXT.verdeEscuro, 540));
    card.add(botao(this, 0, 236, 320, 90, 'Jogar', true, () => {
      p.layer.destroy();
      this.valendo();
    }, 38));
  }

  private fileiraDeEstrelas(card: Phaser.GameObjects.Container, y: number, n: number, r: number) {
    for (let k = 0; k < 3; k++) card.add(estrela(this, (k - 1) * r * 2.6, y, r, k < n));
  }

  /** Acabou: guarda, paga e mostra o cartão com o resultado. */
  protected terminar(fim: FimDePartida) {
    if (!this.jogando) return;
    this.jogando = false;
    const r = this.g.minigames.terminar(this.id, this.fase, fim.estrelas, fim.pontos ?? 0);
    writeSave(this.g.state);
    const venceu = fim.estrelas > 0;
    this.time.delayedCall(450, () => {
      som(venceu ? 'festa' : 'erro');
      vibrar(venceu ? 30 : 12);
      const titulo = r.recorde ? 'Novo recorde!' : ['Quase!', 'Muito bem!', 'Que beleza!', 'Perfeito!'][fim.estrelas];
      const p = popupFrame(this, titulo, 620, 640, () => {}, { cy: 640, closable: false, fill: venceu ? COR.verde : COR.roxo, edge: venceu ? COR.verdeEscuro : COR.roxoBorda });
      const { card } = p;
      for (let k = 0; k < 3; k++) {
        const y = -170 - (k === 1 ? 24 : 0);
        card.add(estrela(this, (k - 1) * 140, y, 52, false));
        if (k >= fim.estrelas) continue;
        const e = estrela(this, (k - 1) * 140, y, 52, true).setScale(0);
        card.add(e);
        this.tweens.add({ targets: e, scale: 1, angle: 360, duration: 420, delay: 300 + k * 260, ease: 'Back.Out', onStart: () => som('juntar', k * 2) });
      }
      card.add(plainText(this, 0, -62, fim.texto, 26, TXT.texto, 520));
      if (venceu) {
        card.add(caixa(this, 0, 52, 500, 128, 0xf3e7fe, 0xcdb8e6, 26));
        card.add(fileiraDePremio(this, 0, 38, r.premio, 64, 140));
        confettiFx(this, W / 2, 430, 50, 330);
        this.time.delayedCall(500, () => {
          som('moeda');
          mostrarMoedas(this.moedas, this.g.state.coins, 100);
        });
      } else card.add(plainText(this, 0, 46, 'Tente de novo: agora você já conhece o jeito!', 23, TXT.suave, 480));
      const seguir = venceu && !this.def.recorde;
      card.add(button(this, -150, 226, 250, 84, 'Cidade', COR.roxo, COR.roxoBorda, () => this.sair(), 30));
      card.add(botao(this, 140, 226, 270, 84, seguir ? 'Próxima fase' : 'De novo', true, () => this.scene.restart({ fase: seguir ? this.fase + 1 : this.fase, direto: true }), 30));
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
