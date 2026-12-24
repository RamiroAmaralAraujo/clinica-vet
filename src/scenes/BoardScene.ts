import * as Phaser from 'phaser';
import { BALANCE } from '../data/balance';
import { BAUS } from '../data/baus';
import { TAREFAS_REFORMA } from '../data/reforma';
import { IMAGEM_DA_TAREFA } from '../data/mundo';
import { telaInicial } from '../core/mundo';
import { caso, type CasoDef } from '../data/casos';
import { CAPITULOS, lugarDoTabuleiro, PERSONAGENS, type FundoId } from '../data/historia';
import { CESTA, CORRIDA, ELOGIO, TURBO, VALOR_MOEDA } from '../data/premios';
import { CHAINS, MAX_LEVEL, itemDef, itemSprite, type ChainId } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { PATIENTS } from '../data/patients';
import { levelDef } from '../data/progression';
import { Game, type GameEvent } from '../core/Game';
import { writeSave } from '../core/save';
import type { Cell, Order } from '../core/types';
import { COR, TXT } from '../ui/paleta';
import { FONT, button, goTo, hudPill, iconButton, outlinedText, panel, plainText, popupFrame, ribbon, mostrarMoedas } from '../ui/kit';
import { avatar } from '../ui/avatar';
import { confettiFx, floatText, flyArc, heartsFx, punch, smokeFx } from '../ui/fx';
import { tocarCena } from '../ui/dialogo';
import { lanchesDeHoje, textoDaRecarga } from '../ui/energia';
import { comPintura, guardarFundos, pedirFundos, soltarFundos } from '../ui/fundos';
import { fileiraDePremio, mostrarGanho, partesDoPremio } from '../ui/premio';
import { som, vibrar } from '../ui/som';
import { abrirDiversao } from './DiversaoScene';
import { abrirPremios } from './PremiosScene';

import { ALTURA, cobrir, FOLGA, H, prepararCamera, toque, W } from '../ui/tela';

const COLS = BALANCE.boardCols;
const ROWS = BALANCE.boardRows;
const CELL = 96; // casas encostadas, sem vão, como no padrão do gênero
const BOARD_X = (W - CELL * COLS) / 2;
const BOARD_Y = 308;
const BW = CELL * COLS;
const BH = CELL * ROWS;
const ITEM_SIZE = 88; // o item ocupa quase a casa inteira
const ORDERS_Y = 92;
const BAR_Y = BOARD_Y + BH + 12;
const HUD_Y = 46;
const MALETA = { x: 66, y: BAR_Y + 42, w: 96, h: 84 };
const BOTAO_TURBO = { x: W - 62, y: BAR_Y + 42, w: 92, h: 84 };
const BARRA_FIM = BOTAO_TURBO.x - BOTAO_TURBO.w / 2 - 10; // onde termina o painel da dica
const SEGURAR_MS = 380; // tempo com o dedo no gerador até ele soltar vários
const SEGURAR_PASSO_MS = 200;

/** O que abre em cada capítulo, mostrado na faixa. */
const NOVIDADES: Record<number, string> = {
  2: 'Novidade: a cidade abriu! Toque na casinha lá no alto para passear.',
  3: 'Novidade: o Combina Pet abriu na cidade! São 60 fases.',
};

type CellView = Phaser.GameObjects.Container;

/** Segundos em "m:ss". */
function relogio(segundos: number) {
  const s = Math.max(0, Math.ceil(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

type AcaoDaBarra = 'none' | 'sell' | 'buy' | 'undo' | 'organizar';
const ACOES: Record<Exclude<AcaoDaBarra, 'none'>, { w: number; fill: number; edge: number; txt: string }> = {
  sell: { w: 116, fill: 0xff4d6d, edge: 0xb8233b, txt: '#8a1020' },
  buy: { w: 188, fill: COR.verde, edge: COR.verdeEscuro, txt: TXT.verdeEscuro },
  undo: { w: 176, fill: 0xffa52e, edge: 0xc26a00, txt: '#8a4a00' },
  organizar: { w: 136, fill: COR.ciano, edge: COR.cianoEscuro, txt: TXT.cianoEscuro },
};

/** O que a barra de baixo diz em cada passo da mãozinha (g: gerador, m: juntar, o: entregar). */
const PASSOS_DA_MAOZINHA: Record<string, [string, string]> = {
  g: ['Primeiro passo', 'Toque no armário: ele solta um item e gasta 1 de energia'],
  m: ['Segundo passo', 'Arraste um item para cima do outro igual: eles viram um melhor'],
  o: ['Terceiro passo', 'O pedido está pronto! Toque no cartão para entregar'],
};

/** Altura (px da pintura) em que começa o pedaço da clínica à venda mostrado na janela da história. */
const VENDA_TOPO = 330;

export class BoardScene extends Phaser.Scene {
  private g!: Game;
  private cellViews: (CellView | null)[] = [];
  private lockViews: (Phaser.GameObjects.Container | null)[] = [];
  private selected: number | null = null;
  private selectTween?: Phaser.Tweens.Tween;
  private drag: { from: number; startX: number; startY: number; moved: boolean } | null = null;
  private busy = false; // trava toques durante animações curtas de entrega
  private popupQueue: (() => void)[] = [];
  private popupOpen = false;
  private bannerPending = false; // segura a cena de conversa até a faixa do capítulo novo aparecer
  private lastInput = 0;
  private seconds = 0;
  private segurando?: Phaser.Time.TimerEvent; // dedo parado em cima de um gerador
  private soltando = false; // o gerador já está soltando itens em sequência
  private cestaBadge: { text: Phaser.GameObjects.Text; index: number } | null = null;
  private turboBtn!: Phaser.GameObjects.Container;

  private bgLayer!: Phaser.GameObjects.Container;
  private needGfx!: Phaser.GameObjects.Graphics;
  private selFrame!: Phaser.GameObjects.Container;
  private dragFrame!: Phaser.GameObjects.Container;
  private hand: Phaser.GameObjects.Container | null = null;
  private handKey = '';
  private orderTimers: { text: Phaser.GameObjects.Text; expiresAt: number }[] = [];
  private chestBadges: { text: Phaser.GameObjects.Text; index: number }[] = [];
  private hud!: {
    paws: Phaser.GameObjects.Text;
    pawIcon: Phaser.GameObjects.Image;
    taskAlert: Phaser.GameObjects.Container;
    premiosAlert: Phaser.GameObjects.Container;
    ajudantesAlert: Phaser.GameObjects.Container;
    premiosBtn: Phaser.GameObjects.Container;
    taskBtn: Phaser.GameObjects.Container;
    level: Phaser.GameObjects.Text;
    badge: Phaser.GameObjects.Container;
    xpRing: Phaser.GameObjects.Graphics;
    energy: Phaser.GameObjects.Text;
    energyTimer: Phaser.GameObjects.Text;
    energyIcon: Phaser.GameObjects.Image;
    coins: Phaser.GameObjects.Text;
    coinIcon: Phaser.GameObjects.Image;
  };
  private ordersLayer!: Phaser.GameObjects.Container;
  private info!: {
    tab: Phaser.GameObjects.Graphics;
    title: Phaser.GameObjects.Text;
    hint: Phaser.GameObjects.Text;
    hintName: Phaser.GameObjects.Text;
    action: Phaser.GameObjects.Container;
    actionKey: string;
    run: () => void;
    bagCount: Phaser.GameObjects.Text;
    bag: Phaser.GameObjects.Container;
    bookAlert: Phaser.GameObjects.Container;
  };
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;

  private abrirHistoria = false;

  constructor() {
    super('board');
  }

  init(data?: { abrir?: string }) {
    // a mesma cena é reaberta toda vez que o jogador volta do mapa: zera o que é da visita anterior
    this.g = this.registry.get('game');
    this.abrirHistoria = data?.abrir === 'historia';
    this.cellViews = [];
    this.lockViews = [];
    this.selected = null;
    this.selectTween = undefined;
    this.drag = null;
    this.busy = false;
    this.popupQueue = [];
    this.popupOpen = false;
    this.bannerPending = false;
    this.orderTimers = [];
    this.chestBadges = [];
    this.hand = null;
    this.handKey = '';
    this.seconds = 0;
    this.segurando = undefined;
    this.soltando = false;
    this.cestaBadge = null;
  }

  /** Do capítulo 1 até a reforma dá para jogar sem passar pela cidade: garante aqui as peças dela que esta tela mostra. */
  preload() {
    const lugar = this.lugarDoCapitulo();
    soltarFundos(this, [lugar]);
    pedirFundos(this, [lugar]);
    if (this.g.chapter() > 3) return;
    for (const n of new Set([...Object.values(IMAGEM_DA_TAREFA), 'obj-clinica-nova-0'])) {
      if (!this.textures.exists(`mundo-${n}`)) this.load.image(`mundo-${n}`, `assets/mundo/${n}.webp`);
    }
  }

  create() {
    prepararCamera(this);
    this.cameras.main.fadeIn(220, 243, 231, 254);
    const stopListening = this.g.on((e) => this.onGameEvent(e));
    this.g.tickEnergy();
    this.lastInput = this.time.now;
    guardarFundos();

    this.bgLayer = this.add.container(0, 0);
    this.drawBackground();
    this.createHud();
    this.ordersLayer = this.add.container(0, 0);
    this.createBoardPanel();
    this.createInfoBar();
    this.sparks = this.add.particles(0, 0, 'faisca', {
      speed: { min: 140, max: 380 },
      lifespan: { min: 350, max: 750 },
      scale: { start: 0.55, end: 0 },
      rotate: { min: 0, max: 180 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    }).setDepth(60);

    this.renderAll();
    // a história entra sozinha: se houver cena de conversa pendente, ela toca agora
    this.time.delayedCall(350, () => {
      // veio do martelo (ou da chave) no mapa: abre direto o painel da história
      if (this.abrirHistoria) this.popupQueue.push(() => this.showStory());
      if (!this.popupOpen) this.nextPopup();
    });

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);

    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.everySecond() });
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.save() });
    const onVisibility = () => {
      if (document.hidden) this.save();
      else {
        this.g.tickEnergy();
        this.updateHud();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    // voltou da central de prêmios: moedas, energia e o que foi para o tabuleiro podem ter mudado
    const aoVoltar = () => {
      this.lastInput = this.time.now;
      this.renderAll();
      if (!this.popupOpen) this.nextPopup();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, aoVoltar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopListening();
      this.events.off(Phaser.Scenes.Events.RESUME, aoVoltar);
      document.removeEventListener('visibilitychange', onVisibility);
      this.save();
    });
  }

  private save() {
    writeSave(this.g.state);
  }

  /** Relógio: energia, bolhas que estouram, pacientes VIP que vão embora, contadores e dicas. */
  private everySecond() {
    if (this.drag?.moved) return; // não redesenha no meio de um arraste
    this.seconds++;
    const { popped, expired } = this.g.tick();
    for (const i of popped) {
      const { x, y } = this.cellXY(i);
      this.bubblePopFx(x, y);
      if (this.selected === i) this.selected = null;
    }
    if (popped.length) this.renderBoard();
    if (expired.length) {
      this.renderOrders();
      this.toast(expired.length === 1 ? `${expired[0].petName} cansou de esperar e foi embora` : 'Pacientes VIP foram embora');
    }
    if (popped.length || expired.length) this.save();
    const now = Date.now();
    // presente-relâmpago que passou do prazo some do cartão
    if (this.orderTimers.some((t) => t.expiresAt <= now)) this.renderOrders();
    for (const t of this.orderTimers) {
      const secs = Math.max(0, Math.ceil((t.expiresAt - now) / 1000));
      t.text.setText(relogio(secs)).setColor(secs <= 60 ? '#ff8097' : '#ffffff');
    }
    for (const b of this.chestBadges) {
      const c = this.g.state.board[b.index];
      if (c?.kind !== 'chest' || c.openAt === undefined) continue;
      const secs = Math.max(0, Math.ceil((c.openAt - now) / 1000));
      if (secs === 0) {
        this.renderBoard();
        break;
      }
      b.text.setText(relogio(secs));
    }
    if (this.cestaBadge?.text.active) this.cestaBadge.text.setText(this.textoDaCesta(this.cestaBadge.index));
    this.updateHud();
    this.updateInfo();
    this.updateTutorial();
    // dica automática: parado há um tempo, dois itens iguais dão um pulinho um para o outro
    if (!this.popupOpen && !this.busy && !this.hand && this.time.now - this.lastInput > 8000 && this.seconds % 4 === 0) this.hintPair();
  }

  // =============================================================== fundo

  private drawBackground() {
    this.bgLayer.removeAll(true);
    const cap = this.g.chapter();
    const sky = this.add.graphics();
    sky.fillGradientStyle(0xffd9a0, 0xffd9a0, 0xb48fe0, 0xb48fe0, 1).fillRect(0, -FOLGA, W, 340 + FOLGA);
    this.bgLayer.add(sky);
    // capítulo 1: rua do bairro; 2: a clínica à venda; 3: a clínica em obra; 4 em diante: o lugar da última conversa (recepção, sítio, parque...)
    const lugar = this.lugarAtual();
    const certo = this.lugarDoCapitulo();
    // a pintura do lugar novo ainda está chegando: fica a de reserva e troca quando ela vier
    if (lugar !== certo) comPintura(this, certo, () => {
      if (this.sys.isActive() && this.textures.exists(certo) && this.lugarDoCapitulo() === certo) this.drawBackground();
    });
    // nas pinturas vistas da rua o prédio fica no meio: sobe para aparecer em cima dos pedidos
    this.bgLayer.add(cobrir(this.add.image(0, 0, lugar)).setY(cap === 2 || cap === 3 ? H / 2 - 330 : H / 2));
    for (let i = 0; i < 3; i++) {
      const c = this.add.image(Phaser.Math.Between(0, W), 30 + i * 44, 'fumaca').setAlpha(0.55).setScale(1.3 - i * 0.3);
      this.bgLayer.add(c);
      this.tweens.add({ targets: c, x: c.x + W + 200, duration: 40000 + i * 9000, repeat: -1, onRepeat: () => (c.x = -150) });
    }
    // anoitecer roxo atrás dos pedidos e do tabuleiro: as peças claras saltam aos olhos
    const veu = this.add.graphics();
    veu.fillGradientStyle(0x4a2d78, 0x4a2d78, 0x4a2d78, 0x4a2d78, 0, 0, 0.85, 0.85).fillRect(0, 96, W, 214);
    veu.fillGradientStyle(0x4a2d78, 0x4a2d78, 0x2c1a4e, 0x2c1a4e, 0.85, 0.85, 1, 1).fillRect(0, 310, W, H + FOLGA - 310);
    this.bgLayer.add(veu);
  }

  private lugarAtual() {
    const lugar = this.lugarDoCapitulo();
    return this.textures.exists(lugar) ? lugar : this.g.chapter() <= 3 ? 'fundo-bairro' : 'fundo-clinica-dentro'; // pintura que não chegou
  }

  private lugarDoCapitulo(): FundoId {
    const cap = this.g.chapter();
    return cap <= 1 ? 'fundo-bairro' : cap === 2 ? 'fundo-clinica-venda' : cap === 3 ? 'fundo-clinica-obra' : lugarDoTabuleiro(this.g.state.seenChapters);
  }

  /** A clínica do mini mundo: a velha até a última tarefa da reforma, depois a nova. */
  private clinicTexture() {
    return this.g.state.reforma.length >= TAREFAS_REFORMA.length ? 'mundo-obj-clinica-nova-0' : 'mundo-obj-clinica-velha-0';
  }

  /** Imagem do painel da reforma: a próxima peça em silhueta (ou a clínica pronta, no fim). */
  private imagemDaReforma() {
    const t = this.g.nextRenovation();
    return `mundo-${t ? IMAGEM_DA_TAREFA[t.id] : 'obj-clinica-nova-0'}`;
  }

  /** Ajusta a imagem para caber num quadrado de `lado` px sem distorcer. */
  private encaixar<T extends Phaser.GameObjects.Image>(img: T, lado: number): T {
    return img.setScale(Math.min(lado / img.width, lado / img.height));
  }

  // =============================================================== HUD

  private createHud() {
    const y = HUD_Y;
    // nível: medalha dourada com o número e anel de experiência em volta
    const xpRing = this.add.graphics();
    const badge = this.add.container(50, y);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.25).fillCircle(0, 5, 38);
    bg.fillStyle(0xc98a12, 1).fillCircle(0, 3, 36);
    bg.fillStyle(0xffd23f, 1).fillCircle(0, 0, 36);
    bg.fillStyle(COR.roxoEscuro, 1).fillCircle(0, 0, 28);
    bg.fillStyle(COR.roxo, 1).fillCircle(0, -2, 26);
    bg.fillStyle(0xffffff, 0.25).fillEllipse(-6, -14, 30, 14);
    const level = outlinedText(this, 0, 0, '1', 34, '#ffffff', TXT.contorno);
    badge.add([bg, level]);

    // energia: tocar abre o lanche (energia por moedas)
    hudPill(this, 104, y, 132);
    const energyIcon = this.add.image(108, y, 'hud-energia').setDisplaySize(62, 62);
    this.plusBadge(128, y + 18);
    const energy = outlinedText(this, 186, y, '100', 28, TXT.texto, '#ffffff');
    const energyTimer = this.add.text(186, y + 33, '', { fontFamily: FONT, fontSize: '17px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setStroke(TXT.roxoEscuro, 5);
    this.add.rectangle(170, y, 150, 64, 0, 0).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.busy || this.popupOpen) return;
      this.queuePopup(() => this.showEnergyShop());
    });
    // moedas
    hudPill(this, 258, y, 118);
    const coinIcon = this.add.image(262, y, 'hud-moeda').setDisplaySize(60, 60);
    const coins = outlinedText(this, 330, y, '0', 28, TXT.texto, '#ffffff');
    // patinhas (moeda da reforma)
    hudPill(this, 394, y, 100);
    const pawIcon = this.add.image(396, y, 'combina-patinha').setDisplaySize(56, 56);
    const paws = outlinedText(this, 456, y, '0', 28, TXT.texto, '#ffffff');
    // depois da reforma, as patinhas são dos ajudantes: tocar abre a lista
    const ajudantesAlert = this.alertBadge(486, y - 24);
    this.add.rectangle(440, y, 112, 64, 0, 0).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.busy || this.popupOpen) return;
      if (this.g.ajudantes.abertos()) abrirDiversao(this, 'ajudantes');
      else this.toast('As patinhas são para a reforma da clínica!', 1800);
    });
    // central de prêmios (presente diário, tarefas do dia, roleta, cofrinho...)
    const premiosBtn = this.squareButton(536, y, 0xff7aa8, 0xc23a6e, () => abrirPremios(this));
    premiosBtn.add(this.add.image(0, -4, 'tile-presente').setDisplaySize(52, 52));
    const premiosAlert = this.alertBadge(560, y - 26);
    // tarefas da história (compra da clínica e reforma)
    const taskBtn = this.squareButton(604, y, 0xffd23f, 0xc98a12, () => this.queuePopup(() => this.showStory()));
    taskBtn.add(this.add.image(0, -3, 'hud-martelo').setDisplaySize(50, 50));
    const taskAlert = this.alertBadge(628, y - 26);
    // volta ao menu principal (onde ficam os outros minigames e os ajustes)
    iconButton(this, 672, y, 'casa', () => {
      if (this.busy || this.popupOpen) return;
      goTo(this, telaInicial(this.g.chapter()));
    });
    this.hud = { level, badge, xpRing, energy, energyTimer, energyIcon, coins, coinIcon, paws, pawIcon, taskAlert, taskBtn, premiosAlert, premiosBtn, ajudantesAlert };
  }

  /** Botão quadrado do topo (60 px) com volume; o desenho de dentro é colocado por quem chama. */
  private squareButton(x: number, y: number, fill: number, edge: number, onTap: () => void) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.2).fillRoundedRect(-30, -26, 60, 60, 17);
    g.fillStyle(edge, 1).fillRoundedRect(-30, -30, 60, 60, 17);
    g.fillStyle(fill, 1).fillRoundedRect(-30, -30, 60, 52, 17);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(-22, -26, 44, 10, 5);
    c.add(g);
    c.setSize(60, 60).setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => c.setScale(0.92));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => {
      c.setScale(1);
      if (this.busy || this.popupOpen) return;
      som('toque');
      onTap();
    });
    return c;
  }

  /** Bolinha vermelha com "!" que pulsa quando há algo para pegar. */
  private alertBadge(x: number, y: number) {
    const c = this.add.container(x, y);
    const ag = this.add.graphics();
    ag.fillStyle(0xffffff, 1).fillCircle(0, 0, 15);
    ag.fillStyle(0xd7263d, 1).fillCircle(0, 0, 12);
    c.add([ag, outlinedText(this, 0, -1, '!', 19, '#ffffff', '#8a1020')]).setVisible(false);
    this.tweens.add({ targets: c, scale: 1.2, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return c;
  }

  /** Bolinha verde com "+" ao lado de um contador (dá para conseguir mais). */
  private plusBadge(x: number, y: number) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillCircle(x, y, 13);
    g.fillStyle(COR.verdeEscuro, 1).fillCircle(x, y + 1, 11);
    g.fillStyle(COR.verde, 1).fillCircle(x, y, 11);
    g.fillStyle(0xffffff, 1).fillRoundedRect(x - 6, y - 2, 12, 4, 2).fillRoundedRect(x - 2, y - 6, 4, 12, 2);
    return g;
  }

  private updateHud() {
    const s = this.g.state;
    this.g.tickEnergy();
    this.hud.level.setText(String(s.level));
    const ratio = this.g.isMaxLevel() ? 1 : Math.min(1, s.xp / this.g.xpToNext());
    const r = this.hud.xpRing.clear();
    r.lineStyle(9, COR.noite, 0.45).strokeCircle(50, HUD_Y, 41);
    if (ratio > 0) {
      r.lineStyle(7, COR.ciano, 1).beginPath();
      r.arc(50, HUD_Y, 41, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      r.strokePath();
    }
    mostrarMoedas(this.hud.coins, s.coins, 88);
    this.hud.paws.setText(String(s.patinhas));
    this.hud.taskAlert.setVisible(this.g.canRenovate() || this.g.canBuyClinic());
    this.hud.ajudantesAlert.setVisible(this.g.ajudantes.algumPode());
    this.hud.premiosAlert.setVisible(this.g.premios.pendentes().length > 0);
    this.info.bookAlert.setVisible(this.g.unclaimedCollection() > 0);
    this.hud.energy.setText(String(s.energy));
    const secs = this.g.secondsToNextEnergy();
    this.hud.energyTimer.setText(secs > 0 ? relogio(secs) : '');
    this.info.bagCount.setText(`${s.inventario.length}/${s.inventarioVagas}`);
  }

  // =============================================================== pedidos

  private renderOrders() {
    this.ordersLayer.removeAll(true);
    this.orderTimers = [];
    const cardW = 226;
    const gap = (W - cardW * 3) / 4;
    this.g.state.orders.forEach((order, i) => {
      this.ordersLayer.add(this.makeOrderCard(order, gap + i * (cardW + gap), ORDERS_Y, cardW));
    });
  }

  /** Cartão de pedido: retrato grande do paciente à esquerda, bandeja com os itens e a recompensa à direita. */
  private makeOrderCard(order: Order, x: number, y: number, w: number) {
    const c = this.add.container(x, y);
    c.setData('orderId', order.id);
    const ready = this.g.canComplete(order);
    const match = this.g.matchOrder(order);
    const patient = PATIENTS.find((p) => p.id === order.patientId)!;
    const especial = caso(order.caso); // o caso da história: cartão roxo, com a etiqueta e quem trouxe o paciente
    const vip = !!order.vip;
    const relampago = order.relampagoAte !== undefined;

    // bandeja creme (fica verde-limão quando dá para entregar)
    const tx = 58;
    const tw = w - tx;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.28).fillRoundedRect(tx, 36, tw, 150, 24);
    g.fillStyle(ready ? 0x5fa52c : especial ? 0x6a3fa0 : vip ? 0xc98a12 : relampago ? 0xc23a6e : 0xcdb8e6, 1).fillRoundedRect(tx, 30, tw, 152, 24);
    g.fillStyle(ready ? 0xe6f9a8 : especial ? 0xf0e0ff : vip ? 0xfff1c2 : relampago ? 0xffe3ee : 0xfff8ec, 1).fillRoundedRect(tx, 28, tw, 148, 24);
    g.fillStyle(ready ? 0xcdee7a : especial ? 0xcfaef2 : vip ? 0xffe08a : relampago ? 0xffbcd4 : 0xf1e4d2, 1).fillRoundedRect(tx, 140, tw, 36, { tl: 0, tr: 0, bl: 24, br: 24 });
    c.add(g);

    // retrato: o pet grande, saindo da bandeja, respirando
    if (vip || especial) {
      const aura = this.add.image(60, 96, 'brilho').setDisplaySize(210, 210).setTint(especial ? 0xe0b0ff : 0xffd23f).setAlpha(0.8);
      c.add(aura);
      this.tweens.add({ targets: aura, alpha: 0.35, duration: 800, yoyo: true, repeat: -1 });
    }
    const pet = this.add.image(60, 180, patient.sprite).setOrigin(0.5, 1).setDisplaySize(156, 156);
    pet.setData('pet', true);
    this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.04, duration: 900 + (order.id % 3) * 120, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    c.add(pet);
    c.add(outlinedText(this, 60, 186, order.petName, 19, '#ffffff', TXT.contorno));

    // itens pedidos
    const n = order.items.length;
    const size = n === 1 ? 78 : 50;
    const cx = tx + 62 + (tw - 62) / 2 - 2;
    const pos = n === 1 ? [[cx, 86]] : n === 2 ? [[cx - 27, 86], [cx + 27, 86]] : [[cx - 27, 58], [cx + 27, 58], [cx, 110]];
    const small = n === 3 ? 46 : size;
    order.items.forEach((it, k) => {
      const [ix, iy] = pos[k];
      const has = match[k] !== null;
      const sg = this.add.graphics();
      const half = small / 2 + 2;
      sg.fillStyle(has ? 0x3fa845 : 0xd9c9ef, 1).fillRoundedRect(ix - half, iy - half + 2, half * 2, half * 2, 12);
      sg.fillStyle(has ? 0x86e07a : 0xffffff, 1).fillRoundedRect(ix - half, iy - half, half * 2, half * 2 - 1, 12);
      c.add([sg, this.add.image(ix, iy, itemSprite(it.chain, it.level)).setDisplaySize(small, small)]);
      if (has) c.add(this.checkMark(ix + half - 9, iy + half - 9, 10));
      // tocar no item pedido abre a ficha dele (com o pedido pronto, o cartão inteiro entrega)
      if (!ready) {
        const zona = this.add.rectangle(ix, iy, half * 2 + 6, half * 2 + 6, 0, 0).setInteractive({ useHandCursor: true });
        zona.on('pointerup', () => {
          if (this.busy || this.popupOpen || this.drag) return;
          som('toque');
          this.queuePopup(() => this.showItemSheet(it.chain, it.level));
        });
        c.add(zona);
      }
    });

    // recompensa
    const reward = this.g.orderReward(order);
    const ry = 158;
    c.add([
      this.add.image(tx + 66, ry, 'hud-moeda').setDisplaySize(26, 26),
      outlinedText(this, tx + 96, ry, String(reward.coins), 19, '#7a4a12', '#ffffff'),
      this.add.image(tx + 128, ry, 'combina-patinha').setDisplaySize(24, 24),
      outlinedText(this, tx + 150, ry, String(reward.patinhas), 19, '#7a4a12', '#ffffff'),
    ]);
    if (reward.gift && !especial) c.add(this.add.image(w - 14, 38, 'tile-presente').setDisplaySize(38, 38));

    if (order.elogio) {
      // paciente que deixa um elogio no mural
      const selo = this.add.container(18, vip ? 66 : 34);
      const sg = this.add.graphics();
      sg.fillStyle(0xffffff, 1).fillCircle(0, 0, 21).fillStyle(0xffd23f, 1).fillCircle(0, 0, 18);
      selo.add([sg, this.add.image(0, -1, 'hud-estrela').setDisplaySize(28, 28)]);
      c.add(selo);
      this.tweens.add({ targets: selo, scale: 1.12, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    if (relampago) {
      const presente = this.add.image(w - 16, 34, 'tile-presente').setDisplaySize(50, 50);
      c.add(presente);
      this.tweens.add({ targets: presente, angle: { from: -10, to: 10 }, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.prazoNoCartao(c, tx + 98, 15, order.relampagoAte!);
    }
    if (vip) {
      const tag = this.add.container(22, 30);
      const tg = this.add.graphics();
      tg.fillStyle(0xb07800, 1).fillRoundedRect(-30, -13, 60, 30, 14);
      tg.fillStyle(0xffd23f, 1).fillRoundedRect(-30, -15, 60, 28, 14);
      tag.add([tg, outlinedText(this, 0, -1, 'VIP', 18, '#ffffff', '#8a5a00')]);
      c.add(tag);
      this.tweens.add({ targets: tag, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.prazoNoCartao(c, tx + 112, 15, order.expiresAt ?? 0);
    }

    if (especial) {
      const tag = this.add.container(38, 30);
      const tg = this.add.graphics();
      tg.fillStyle(COR.roxoEscuro, 1).fillRoundedRect(-40, -13, 80, 30, 14);
      tg.fillStyle(COR.roxo, 1).fillRoundedRect(-40, -15, 80, 28, 14);
      tag.add([tg, outlinedText(this, 0, -1, 'CASO', 18, '#ffffff', TXT.contorno)]);
      c.add(tag);
      this.tweens.add({ targets: tag, angle: { from: -5, to: 5 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      c.add([this.add.circle(w - 22, 32, 28, 0xffffff), avatar(this, w - 22, 32, especial.quem, 50)]);
      if (!ready) {
        // tocar no paciente conta de quem é o caso e o que ele rende
        const zona = this.add.rectangle(56, 100, 112, 170, 0, 0).setInteractive({ useHandCursor: true });
        zona.on('pointerup', () => {
          if (this.busy || this.popupOpen || this.drag) return;
          som('toque');
          this.queuePopup(() => this.showCase(especial));
        });
        c.add(zona);
      }
    }

    if (ready) {
      // botão verde grande de atender, pulsando
      const btn = this.add.container(cx, 118);
      const bg = this.add.graphics();
      bg.fillStyle(0x000000, 0.2).fillRoundedRect(-52, -20, 104, 50, 18);
      bg.fillStyle(COR.verdeEscuro, 1).fillRoundedRect(-52, -24, 104, 50, 18);
      bg.fillStyle(COR.verde, 1).fillRoundedRect(-52, -24, 104, 44, 18);
      bg.fillStyle(0xffffff, 0.35).fillRoundedRect(-44, -20, 88, 10, 5);
      btn.add([bg, outlinedText(this, 0, -3, '✓', 34, '#ffffff', TXT.verdeEscuro)]);
      c.add(btn);
      this.tweens.add({ targets: btn, scale: 1.1, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const hit = this.add.rectangle(w / 2, 104, w, 200, 0, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => this.deliver(order, c));
      c.addAt(hit, 0);
    }
    return c;
  }

  /** Reloginho escuro no alto do cartão (VIP e presente-relâmpago). */
  private prazoNoCartao(c: Phaser.GameObjects.Container, x: number, y: number, ate: number) {
    const g = this.add.graphics();
    g.fillStyle(COR.noite, 0.85).fillRoundedRect(x - 40, y - 13, 80, 26, 13);
    const t = this.add.text(x, y, relogio((ate - Date.now()) / 1000), { fontFamily: FONT, fontSize: '17px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    c.add([g, t]);
    this.orderTimers.push({ text: t, expiresAt: ate });
  }

  /** Bolinha verde com o visto branco. */
  private checkMark(x: number, y: number, r: number) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, r + 2.5);
    g.fillStyle(COR.verdeEscuro, 1).fillCircle(0, 0, r);
    g.lineStyle(Math.max(3, r / 3), 0xffffff, 1).beginPath();
    g.moveTo(-r * 0.45, 0).lineTo(-r * 0.1, r * 0.38).lineTo(r * 0.5, -r * 0.35);
    g.strokePath();
    c.add(g);
    return c;
  }

  /** Entrega: itens voam do tabuleiro até o pet, moedas voam até o contador. */
  private deliver(order: Order, card: Phaser.GameObjects.Container) {
    if (this.busy || this.popupOpen) return;
    const match = this.g.matchOrder(order);
    if (match.some((i) => i === null)) return;
    this.busy = true;
    this.lastInput = this.time.now;
    const target = { x: card.x + 60, y: card.y + 100 };
    match.forEach((idx, k) => {
      const v = this.cellViews[idx!];
      v?.setVisible(false);
      const { x, y } = this.cellXY(idx!);
      const it = order.items[k];
      const fly = this.add.image(x, y, itemSprite(it.chain, it.level)).setDisplaySize(ITEM_SIZE, ITEM_SIZE).setDepth(50);
      flyArc(this, fly, target.x, target.y, 520, () => {
        fly.destroy();
        this.sparks.explode(10, target.x, target.y);
      }, k * 80);
    });
    // o pet comemora: pulinho e corações
    const petImg = card.list.find((o) => o.getData('pet')) as Phaser.GameObjects.Image | undefined;
    if (petImg) this.tweens.add({ targets: petImg, y: petImg.y - 40, duration: 180, yoyo: true, repeat: 1, ease: 'Quad.Out', delay: 420 });
    this.time.delayedCall(480, () => {
      heartsFx(this, target.x, target.y);
      som('entregar');
      vibrar(20);
    });
    this.time.delayedCall(560 + match.length * 80, () => {
      const before = this.g.state.coins;
      const pawsBefore = this.g.state.patinhas;
      this.g.completeOrder(order.id);
      const gained = this.g.state.coins - before;
      this.coinShower(target.x, target.y, Math.min(8, 3 + Math.floor(gained / 10)));
      floatText(this, target.x, target.y - 40, `+${gained}`, '#ffd23f');
      const pawsGained = this.g.state.patinhas - pawsBefore;
      for (let k = 0; k < pawsGained; k++) {
        const pw = this.add.image(target.x, target.y, 'combina-patinha').setDisplaySize(36, 36).setDepth(70);
        flyArc(this, pw, this.hud.pawIcon.x, this.hud.pawIcon.y, 520, () => { pw.destroy(); punch(this, this.hud.pawIcon); }, 150 + k * 90);
      }
      this.selected = null;
      this.busy = false;
      this.renderAll();
      this.save();
      const corrida = this.g.state.premios.corrida;
      if (corrida && corrida.lugar === null) this.toast(`Corrida do bairro: ${corrida.eu} de ${CORRIDA.meta}`);
    });
  }

  private coinShower(x: number, y: number, n: number) {
    const to = { x: this.hud.coinIcon.x, y: this.hud.coinIcon.y };
    for (let i = 0; i < n; i++) {
      const c = this.add.image(x, y, 'hud-moeda').setDisplaySize(40, 40).setDepth(70);
      const ox = Phaser.Math.Between(-60, 60);
      const oy = Phaser.Math.Between(-70, -20);
      this.tweens.add({
        targets: c, x: x + ox, y: y + oy, duration: 220, ease: 'Quad.Out', delay: i * 40,
        onComplete: () => flyArc(this, c, to.x, to.y, 420, () => { c.destroy(); punch(this, this.hud.coinIcon); }),
      });
    }
  }

  // =============================================================== tabuleiro

  private createBoardPanel() {
    const g = this.add.graphics();
    const tema = this.g.diversao.tema();
    // moldura fina na cor do tema, com sombra: o tabuleiro parece uma bandeja pousada na tela
    g.fillStyle(0x000000, 0.35).fillRoundedRect(BOARD_X - 8, BOARD_Y - 2, BW + 16, BH + 16, 14);
    g.fillStyle(tema.borda, 1).fillRoundedRect(BOARD_X - 7, BOARD_Y - 7, BW + 14, BH + 14, 13);
    g.fillStyle(tema.moldura, 1).fillRoundedRect(BOARD_X - 4, BOARD_Y - 4, BW + 8, BH + 8, 10);
    // casas encostadas em xadrez suave
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        g.fillStyle((r + c) % 2 === 0 ? tema.clara : tema.escura, 1).fillRect(BOARD_X + c * CELL, BOARD_Y + r * CELL, CELL, CELL);
      }
    }
    g.fillStyle(0x4a2a6a, 0.18).fillRect(BOARD_X, BOARD_Y, BW, 8); // sombra interna no alto
    this.needGfx = this.add.graphics();
    this.selFrame = this.cornerFrame(0xffd23f).setVisible(false).setDepth(5);
    this.dragFrame = this.cornerFrame(0xffffff).setVisible(false).setDepth(5);
  }

  /** Quatro cantoneiras em volta de uma casa (seleção e alvo do arraste). */
  private cornerFrame(cor: number) {
    const c = this.add.container(0, 0);
    const g = this.add.graphics();
    const a = CELL / 2 - 5;
    const l = 22;
    const tra = (largura: number, c2: number) => {
      g.lineStyle(largura, c2, 1);
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.beginPath();
        g.moveTo(sx * a, sy * (a - l)).lineTo(sx * a, sy * a).lineTo(sx * (a - l), sy * a);
        g.strokePath();
      }
    };
    tra(11, 0x6b4a00);
    tra(6, cor);
    c.add(g);
    return c;
  }

  private cellXY(i: number) {
    return { x: BOARD_X + (i % COLS) * CELL + CELL / 2, y: BOARD_Y + Math.floor(i / COLS) * CELL + CELL / 2 };
  }

  private indexAt(x: number, y: number): number | null {
    const col = Math.floor((x - BOARD_X) / CELL);
    const row = Math.floor((y - BOARD_Y) / CELL);
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
    return row * COLS + col;
  }

  private renderLocks() {
    this.lockViews.forEach((v) => v?.destroy());
    this.lockViews = this.g.state.board.map((_, i) => {
      const lv = this.g.lockLevel(i);
      if (!lv) return null;
      const { x, y } = this.cellXY(i);
      const c = this.add.container(x, y);
      c.add(this.add.image(0, 0, 'tile-caixa').setDisplaySize(CELL, CELL));
      // selo com o nível que libera a casa
      const badge = this.add.graphics();
      badge.fillStyle(0x8a5a2a, 0.55).fillCircle(0, 2, 25);
      badge.fillStyle(0xf3d9ae, 1).fillCircle(0, 0, 24);
      badge.lineStyle(3, 0xc99a62, 1).strokeCircle(0, 0, 19);
      c.add([badge, outlinedText(this, 0, 0, String(lv), 24, '#ffffff', '#8a5a2a')]);
      return c;
    });
  }

  private makeCellView(cell: Cell, i: number, needed: boolean): CellView | null {
    if (!cell) return null;
    const { x, y } = this.cellXY(i);
    const c = this.add.container(x, y);
    // sombrinha de contato: o item "pousa" na casa
    if (!(cell.kind === 'item' && cell.wrapped)) c.add(this.add.ellipse(0, CELL / 2 - 13, ITEM_SIZE * 0.74, 16, 0x2b1250, 0.26));
    if (cell.kind === 'chest') {
      const def = BAUS[cell.chest];
      const ready = cell.openAt === undefined ? def.segundos === 0 : Date.now() >= cell.openAt;
      if (ready) {
        const glow = this.add.image(0, 0, 'brilho').setDisplaySize(CELL * 1.3, CELL * 1.3).setTint(0xfff0a0).setAlpha(0.85);
        c.add(glow);
        this.tweens.add({ targets: glow, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
      }
      const img = this.add.image(0, -2, def.sprite).setDisplaySize(ITEM_SIZE, ITEM_SIZE);
      c.add(img);
      c.setData('main', img);
      if (ready) this.tweens.add({ targets: img, angle: { from: -6, to: 6 }, duration: 160, yoyo: true, repeat: 3, loopDelay: 1600, loop: -1 });
      if (cell.openAt !== undefined && !ready) {
        const tg = this.add.graphics();
        tg.fillStyle(COR.noite, 0.85).fillRoundedRect(-36, CELL / 2 - 30, 72, 26, 13);
        const t = this.add.text(0, CELL / 2 - 17, relogio((cell.openAt - Date.now()) / 1000), { fontFamily: FONT, fontSize: '18px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
        c.add([tg, t]);
        this.chestBadges.push({ text: t, index: i });
      } else if (!ready) {
        // baú fechado: cadeadinho dourado
        const lk = this.add.graphics();
        const lx = CELL / 2 - 18;
        const ly = CELL / 2 - 16;
        lk.fillStyle(0xffffff, 1).fillCircle(lx, ly, 16);
        lk.fillStyle(0xffd23f, 1).fillCircle(lx, ly, 13);
        lk.lineStyle(3, 0x8a5a00, 1).beginPath().arc(lx, ly - 3, 5, Math.PI, 0).strokePath();
        lk.fillStyle(0x8a5a00, 1).fillRoundedRect(lx - 7, ly - 3, 14, 10, 3);
        c.add(lk);
      }
      return c;
    }
    if (cell.kind === 'item' && cell.bubbleUntil) {
      // item dentro de uma bolha que balança; some quando o tempo acaba
      const img = this.add.image(0, 0, itemSprite(cell.chain, cell.level)).setDisplaySize(ITEM_SIZE * 0.74, ITEM_SIZE * 0.74).setAlpha(0.92);
      const bolha = this.add.graphics();
      bolha.fillStyle(0xbfefff, 0.32).fillCircle(0, 0, CELL / 2 - 3);
      bolha.lineStyle(3, 0xffffff, 0.9).strokeCircle(0, 0, CELL / 2 - 3);
      bolha.fillStyle(0xffffff, 0.8).fillEllipse(-15, -20, 20, 11);
      bolha.fillStyle(0xffffff, 0.5).fillCircle(18, 18, 3);
      c.add([img, bolha]);
      c.setData('main', img);
      this.tweens.add({ targets: c, scaleX: 1.05, scaleY: 0.96, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      return c;
    }
    if (cell.kind === 'tool') {
      // ferramenta: brilho dourado girando atrás
      const glow = this.add.image(0, 0, 'brilho').setDisplaySize(CELL * 1.25, CELL * 1.25).setTint(0xffe27a).setAlpha(0.7);
      c.add(glow);
      this.tweens.add({ targets: glow, angle: 360, duration: 6000, repeat: -1 });
      const timg = this.add.image(0, -2, `item-${cell.tool}`).setDisplaySize(ITEM_SIZE - 4, ITEM_SIZE - 4);
      c.add(timg);
      c.setData('main', timg);
      return c;
    }
    if (cell.kind === 'coin') {
      const mimg = this.add.image(0, -2, `moedas-${cell.level}`);
      this.encaixar(mimg, ITEM_SIZE);
      c.add(mimg);
      c.setData('main', mimg);
      return c;
    }
    if (cell.kind === 'cesta') {
      const { estoque } = this.g.estoqueDaCesta(i);
      if (estoque > 0) {
        const glow = this.add.image(0, 0, 'brilho').setDisplaySize(CELL * 1.35, CELL * 1.35).setTint(0xffd6a0).setAlpha(0.7);
        c.add(glow);
        this.tweens.add({ targets: glow, alpha: 0.2, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      const cimg = this.encaixar(this.add.image(0, -4, 'gerador-cesta'), ITEM_SIZE + 4).setAlpha(estoque > 0 ? 1 : 0.75);
      const sg = this.add.graphics();
      sg.fillStyle(COR.noite, 0.85).fillRoundedRect(-36, CELL / 2 - 28, 72, 25, 12);
      const t = this.add.text(0, CELL / 2 - 16, this.textoDaCesta(i), { fontFamily: FONT, fontSize: '17px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
      c.add([cimg, sg, t]);
      c.setData('main', cimg);
      this.cestaBadge = { text: t, index: i };
      return c;
    }
    if (cell.kind === 'generator') {
      const gen = GENERATORS.find((g) => g.id === cell.id)!;
      if (this.g.state.energy >= gen.energyCost) {
        // brilho suave convidando a tocar
        const glow = this.add.image(0, 0, 'brilho').setDisplaySize(CELL * 1.35, CELL * 1.35).setTint(0x9be3f0).setAlpha(0.6);
        c.add(glow);
        this.tweens.add({ targets: glow, alpha: 0.15, scale: glow.scale * 0.9, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      const gimg = this.add.image(0, -2, gen.sprite).setDisplaySize(ITEM_SIZE + 6, ITEM_SIZE + 6);
      c.add(gimg);
      c.setData('main', gimg);
      // raio no canto: gasta energia ao tocar
      c.add(this.add.image(CELL / 2 - 17, CELL / 2 - 17, 'hud-energia').setDisplaySize(36, 36));
      if (this.g.turboLigado()) c.add(outlinedText(this, -CELL / 2 + 21, CELL / 2 - 17, 'x2', 24, '#ffe14d', '#8a1020'));
      // selo com o nível de melhoria
      const nv = cell.nivel ?? 1;
      if (nv > 1) {
        const sg = this.add.graphics();
        sg.fillStyle(0xffffff, 1).fillCircle(-CELL / 2 + 17, -CELL / 2 + 17, 15);
        sg.fillStyle(COR.verdeEscuro, 1).fillCircle(-CELL / 2 + 17, -CELL / 2 + 17, 12);
        c.add([sg, outlinedText(this, -CELL / 2 + 17, -CELL / 2 + 16, String(nv), 18, '#ffffff', TXT.verdeEscuro)]);
      }
    } else {
      if (cell.wrapped) c.add(this.add.image(0, 0, 'tile-embalagem').setDisplaySize(CELL - 2, CELL - 2).setAlpha(0.9));
      const img = this.add.image(0, -1, itemSprite(cell.chain, cell.level)).setDisplaySize(ITEM_SIZE, ITEM_SIZE);
      c.add(img);
      c.setData('main', img);
      if (cell.wrapped) {
        img.setDisplaySize(ITEM_SIZE * 0.82, ITEM_SIZE * 0.82).setAlpha(0.8);
        c.add(this.add.image(0, 0, 'tile-embalagem').setDisplaySize(CELL - 2, CELL - 2).setAlpha(0.3));
      }
      if (cell.level === MAX_LEVEL) {
        const glow = this.add.image(0, 0, 'brilho').setDisplaySize(CELL * 1.2, CELL * 1.2).setTint(0xffe27a).setAlpha(0.6);
        c.addAt(glow, 0);
        this.tweens.add({ targets: glow, alpha: 0.25, duration: 900, yoyo: true, repeat: -1 });
      }
      if (needed) c.add(this.checkMark(0, CELL / 2 - 13, 11)); // este item serve a um pedido
      if (cell.pulga) {
        // a pulguinha dá uns pulinhos em cima do item preso
        const pulga = this.add.image(20, -20, 'pulga').setDisplaySize(44, 44);
        c.add(pulga);
        c.setData('pulga', pulga);
        this.tweens.add({ targets: pulga, y: -30, duration: 200, yoyo: true, repeat: 1, repeatDelay: 40, loop: -1, loopDelay: 1100 + (i % 5) * 130, ease: 'Quad.Out' });
      }
    }
    return c;
  }

  /** "3/5" com doações prontas, ou o tempo até a próxima. */
  private textoDaCesta(i: number) {
    const { estoque, segundos } = this.g.estoqueDaCesta(i);
    return estoque > 0 ? `${estoque}/${CESTA.capacidade}` : relogio(segundos);
  }

  private renderBoard() {
    this.selectTween?.stop();
    this.cellViews.forEach((v) => v?.destroy());
    this.chestBadges = [];
    this.cestaBadge = null;
    const needed = this.g.neededCells();
    // casa verde embaixo de cada item que algum paciente está pedindo
    const ng = this.needGfx.clear();
    for (const i of needed) {
      const { x, y } = this.cellXY(i);
      ng.fillStyle(0x4fc24a, 1).fillRect(x - CELL / 2, y - CELL / 2, CELL, CELL);
      ng.fillStyle(0x86e36f, 1).fillRect(x - CELL / 2 + 4, y - CELL / 2 + 4, CELL - 8, CELL - 8);
    }
    this.cellViews = this.g.state.board.map((cell, i) => this.makeCellView(cell, i, needed.has(i)));
    this.renderLocks();
    this.highlightSelected();
  }

  /** Cantoneiras amarelas pulsando em volta do item selecionado, que flutua de leve. */
  private highlightSelected() {
    this.tweens.killTweensOf(this.selFrame);
    this.selFrame.setVisible(false).setScale(1);
    if (this.selected === null) return;
    const v = this.cellViews[this.selected];
    if (!v) return;
    const { x, y } = this.cellXY(this.selected);
    this.selFrame.setPosition(x, y).setVisible(true);
    this.tweens.add({ targets: this.selFrame, scale: 1.08, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const img = v.getData('main') as Phaser.GameObjects.Image | undefined;
    if (img) this.selectTween = this.tweens.add({ targets: img, y: img.y - 6, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private renderAll() {
    this.renderBoard();
    this.renderOrders();
    this.updateHud();
    this.updateInfo();
  }

  // =============================================================== efeitos

  private mergeFx(i: number) {
    const c = this.g.state.board[i];
    som(c?.kind === 'coin' ? 'moeda' : 'juntar', c?.kind === 'item' ? c.level - 1 : 0);
    vibrar();
    const { x, y } = this.cellXY(i);
    const flash = this.add.image(x, y, 'brilho').setDisplaySize(CELL * 2.2, CELL * 2.2).setDepth(55).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: flash, alpha: 0, scale: flash.scale * 1.4, duration: 420, onComplete: () => flash.destroy() });
    const ring = this.add.circle(x, y, 20).setStrokeStyle(6, 0xfff3a0).setDepth(55);
    this.tweens.add({ targets: ring, radius: 76, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
    this.sparks.explode(14, x, y);
    // estrelinhas saindo para os lados
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.55;
      const s = this.add.image(x, y, 'hud-estrela').setDisplaySize(26, 26).setDepth(56).setTint(0xfff0a0);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 80, y: y + Math.sin(a) * 80, angle: 180, alpha: 0, duration: 520, ease: 'Quad.Out', onComplete: () => s.destroy() });
    }
    const v = this.cellViews[i];
    if (v) {
      v.setScale(1.45, 0.6);
      this.tweens.add({ targets: v, scaleX: 1, scaleY: 1, duration: 420, ease: 'Elastic.Out', easeParams: [1.1, 0.5] });
    }
  }

  private bubblePopFx(x: number, y: number) {
    const ring = this.add.circle(x, y, 30).setStrokeStyle(4, 0xffffff).setDepth(55);
    this.tweens.add({ targets: ring, radius: 60, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const d = this.add.circle(x, y, 5, 0xdff6ff).setDepth(55);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * 55, y: y + Math.sin(a) * 55, alpha: 0, scale: 0.3, duration: 380, ease: 'Quad.Out', onComplete: () => d.destroy() });
    }
    floatText(this, x, y - 10, 'Puf!', '#bfefff');
  }

  private tapChest(i: number) {
    const r = this.g.tapChest(i);
    const v = this.cellViews[i];
    if (v) {
      v.setScale(1.2, 0.82);
      this.tweens.add({ targets: v, scaleX: 1, scaleY: 1, duration: 380, ease: 'Elastic.Out', easeParams: [1.2, 0.45] });
    }
    if (r.kind === 'started') {
      this.toast(`Destrancando! Abre em ${Math.round(r.seconds / 60)} min`);
      this.selected = i;
      this.renderBoard();
      this.updateInfo();
      this.save();
    } else if (r.kind === 'waiting') {
      this.selected = i;
      this.renderBoard();
      this.updateInfo();
    } else if (r.kind === 'boardFull') {
      this.toast('Tabuleiro cheio! Junte, venda ou guarde itens.');
    } else if (r.kind === 'dropped') {
      const from = this.cellXY(i);
      if (r.emptied) {
        confettiFx(this, from.x, from.y, 24, 60);
        this.sparks.explode(16, from.x, from.y);
        this.selected = null;
      } else this.selected = i;
      this.renderAll();
      this.popInto(r.index, from);
      this.save();
    }
  }

  /** Item novo sai de `from` num arco e pousa na casa `index`. */
  private popInto(index: number, from: { x: number; y: number }) {
    const nv = this.cellViews[index];
    const to = this.cellXY(index);
    if (!nv) return;
    nv.setPosition(from.x, from.y).setScale(0.3).setDepth(30);
    this.tweens.add({ targets: nv, scale: 1, duration: 380, ease: 'Back.Out' });
    flyArc(this, nv, to.x, to.y, 380, () => {
      nv.setDepth(0);
      this.sparks.explode(5, to.x, to.y);
      nv.setScale(1.15, 0.85);
      this.tweens.add({ targets: nv, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.Out' });
    });
  }

  private unwrapFx(i: number) {
    const { x, y } = this.cellXY(i);
    for (let k = 0; k < 6; k++) {
      const shard = this.add.image(x, y, 'tile-embalagem').setDisplaySize(30, 30).setDepth(56).setAlpha(0.9);
      const a = (k / 6) * Math.PI * 2;
      this.tweens.add({ targets: shard, x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 90 + 40, angle: 200, alpha: 0, duration: 520, ease: 'Quad.Out', onComplete: () => shard.destroy() });
    }
  }

  private toast(msg: string, ms = 1300) {
    const c = this.add.container(W / 2, BOARD_Y + 380).setDepth(190);
    const t = outlinedText(this, 0, 0, msg, 27, '#ffffff', TXT.contorno);
    const g = this.add.graphics();
    g.fillStyle(COR.noite, 0.9).fillRoundedRect(-t.width / 2 - 24, -32, t.width + 48, 64, 30);
    c.add([g, t]);
    c.setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, y: c.y - 40, delay: ms, duration: 350, onComplete: () => c.destroy() });
  }

  /** Dica automática: dois itens iguais dão um pulinho um na direção do outro. */
  private hintPair() {
    const pair = this.g.findMergePair();
    if (!pair) return;
    const [a, b] = pair;
    const pa = this.cellXY(a);
    const pb = this.cellXY(b);
    const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
    [[a, 1], [b, -1]].forEach(([i, dir]) => {
      const v = this.cellViews[i];
      if (!v || this.tweens.isTweening(v)) return;
      const home = this.cellXY(i);
      this.tweens.add({
        targets: v, x: home.x + Math.cos(ang) * 12 * dir, y: home.y + Math.sin(ang) * 12 * dir, scale: 1.12, duration: 220, yoyo: true, repeat: 1, ease: 'Sine.InOut',
        onComplete: () => v.setPosition(home.x, home.y).setScale(1),
      });
    });
  }

  // =============================================================== tutorial (mãozinha)

  /** Nos primeiros passos uma mãozinha mostra onde tocar: gerador, depois juntar, depois entregar. */
  private updateTutorial() {
    const s = this.g.state;
    let key = '';
    let from: { x: number; y: number } | null = null;
    let to: { x: number; y: number } | null = null;
    if (s.ordersCompleted === 0 && !this.popupOpen && !this.busy && !this.drag) {
      const pronto = s.orders.findIndex((o) => this.g.canComplete(o));
      const juntou = s.discovered.some((d) => !d.endsWith(':1'));
      const pair = this.g.findMergePair();
      if (pronto >= 0) {
        const card = this.ordersLayer.list[pronto] as Phaser.GameObjects.Container | undefined;
        if (card) {
          key = `o${pronto}`;
          from = { x: card.x + 170, y: card.y + 130 };
        }
      } else if (!juntou && pair) {
        key = `m${pair[0]}-${pair[1]}`;
        from = this.cellXY(pair[0]);
        to = this.cellXY(pair[1]);
      } else if (!juntou) {
        const gi = s.board.findIndex((c) => c?.kind === 'generator');
        if (gi >= 0) {
          key = `g${gi}`;
          from = this.cellXY(gi);
        }
      }
    }
    if (key === this.handKey) return;
    this.handKey = key;
    this.hand?.destroy();
    this.hand = null;
    this.updateInfo(); // a barra de baixo explica o passo que a mãozinha mostra
    if (!from) return;
    const h = this.add.container(from.x + 14, from.y + 20).setDepth(150);
    const g = this.add.graphics();
    // luva branca apontando para cima (a ponta do dedo fica em 0,0)
    const forma = (cor: number, e: number) => {
      g.fillStyle(cor, 1);
      g.fillRoundedRect(-9 - e, -2 - e, 18 + e * 2, 46 + e * 2, 9 + e);
      g.fillRoundedRect(-12 - e, 30 - e, 50 + e * 2, 40 + e * 2, 14 + e);
      g.fillRoundedRect(-26 - e, 36 - e, 22 + e * 2, 18 + e * 2, 9 + e);
    };
    forma(0x3a2460, 4);
    forma(0xffffff, 0);
    g.fillStyle(0xe6dcf5, 1).fillRoundedRect(-6, 58, 40, 8, 4);
    h.add(g);
    h.setAngle(-18);
    if (to) {
      // arrasta de um item até o outro, em laço
      this.tweens.add({ targets: h, x: to.x + 14, y: to.y + 20, duration: 900, ease: 'Sine.InOut', repeat: -1, repeatDelay: 500, hold: 300 });
    } else {
      this.tweens.add({ targets: h, y: h.y + 16, scale: 0.92, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    this.hand = h;
  }

  // =============================================================== pop-ups

  private queuePopup(fn: () => void) {
    this.popupQueue.push(fn);
    if (!this.popupOpen) this.nextPopup();
  }

  /** Cena da história da vez, desde que os fundos pintados dela tenham carregado. */
  private cenaPendente() {
    return this.g.pendingScene();
  }

  /** Abre o próximo pop-up da fila. Com a fila vazia, toca a cena de conversa da história que estiver pendente. */
  private nextPopup() {
    const fn = this.popupQueue.shift();
    this.popupOpen = !!fn;
    if (fn) {
      this.updateTutorial();
      fn();
      return;
    }
    const cena = this.bannerPending ? null : this.cenaPendente();
    if (!cena) {
      this.lastInput = this.time.now;
      return;
    }
    this.popupOpen = true;
    this.updateTutorial();
    tocarCena(this, cena, () => {
      const lugar = this.lugarDoCapitulo();
      this.g.markSceneSeen(cena.id);
      if (this.lugarDoCapitulo() !== lugar) this.drawBackground();
      this.save();
      this.nextPopup();
    });
  }

  /** Fundo escuro com raios girando e brilho, usado nos pop-ups de comemoração. Fecha com um toque. */
  private celebration(build: (layer: Phaser.GameObjects.Container) => void, cy = 560) {
    const layer = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, 0.78).setInteractive();
    const rays = this.add.image(W / 2, cy, 'raios').setDisplaySize(960, 960).setAlpha(0.85);
    const glow = this.add.image(W / 2, cy, 'brilho').setDisplaySize(560, 560).setTint(0xfff0a0);
    layer.add([dim, rays, glow]);
    this.tweens.add({ targets: rays, angle: 360, duration: 12000, repeat: -1 });
    build(layer);
    const tap = outlinedText(this, W / 2, 1080, 'Toque para continuar', 26, '#ffffff', TXT.contorno).setAlpha(0);
    layer.add(tap);
    this.tweens.add({ targets: tap, alpha: 1, delay: 700, duration: 300 });
    this.tweens.add({ targets: tap, alpha: 0.4, delay: 1000, duration: 700, yoyo: true, repeat: -1 });
    this.time.delayedCall(250, () => this.sparks.explode(30, W / 2, cy));
    this.time.delayedCall(500, () =>
      dim.once('pointerup', () => {
        this.tweens.add({ targets: layer, alpha: 0, duration: 200, onComplete: () => { layer.destroy(); this.nextPopup(); } });
      }),
    );
    return layer;
  }

  /** Fita de título que entra de cima, quicando. */
  private titleRibbon(layer: Phaser.GameObjects.Container, title: string, y: number, fill: number = COR.roxo, edge: number = COR.roxoBorda) {
    const c = this.add.container(W / 2, y - 200).setAlpha(0);
    const w = Math.min(640, Math.max(340, title.length * 34 + 140));
    c.add([ribbon(this, w, 92, fill, edge), outlinedText(this, 0, -3, title, 52, '#ffe14d', TXT.roxoEscuro)]);
    layer.add(c);
    this.tweens.add({ targets: c, y, alpha: 1, duration: 520, delay: 120, ease: 'Bounce.Out' });
    return c;
  }

  private bigIcon(layer: Phaser.GameObjects.Container, texture: string, y: number, size: number) {
    const item = this.add.image(W / 2, y, texture).setDisplaySize(size, size);
    const final = item.scale;
    item.setScale(0);
    layer.add(item);
    this.tweens.add({ targets: item, scale: final, duration: 500, ease: 'Back.Out' });
    this.tweens.add({ targets: item, y: y - 12, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 500 });
    return item;
  }

  /** "Item novo!": o item grande, o nome e a trilha da cadeia com o que já foi descoberto. */
  private showNewItem(chain: ChainId, level: number) {
    som('premio');
    const def = itemDef(chain, level);
    this.celebration((layer) => {
      this.titleRibbon(layer, 'Item novo!', 290);
      this.bigIcon(layer, itemSprite(chain, level), 560, 280);
      layer.add(outlinedText(this, W / 2, 780, def.name, 40, '#ffffff', TXT.contorno));
      layer.add(outlinedText(this, W / 2, 828, `${CHAINS[chain].name} · nível ${level}`, 24, '#d9c9ff', TXT.contorno));
      // trilha da cadeia
      const trilha = this.add.container(W / 2, 930);
      const tg = this.add.graphics();
      const passo = 78;
      const x0 = -((MAX_LEVEL - 1) * passo) / 2;
      tg.fillStyle(COR.noite, 0.55).fillRoundedRect(x0 - 50, -50, (MAX_LEVEL - 1) * passo + 100, 100, 30);
      trilha.add(tg);
      for (let lv = 1; lv <= MAX_LEVEL; lv++) {
        const px = x0 + (lv - 1) * passo;
        const achou = this.g.state.discovered.includes(`${chain}:${lv}`);
        const sg = this.add.graphics();
        sg.fillStyle(lv === level ? 0xffd23f : achou ? 0xfff8ec : 0x6a548f, 1).fillRoundedRect(px - 33, -33, 66, 66, 14);
        trilha.add(sg);
        if (achou) trilha.add(this.add.image(px, 0, itemSprite(chain, lv)).setDisplaySize(56, 56));
        else trilha.add(outlinedText(this, px, 0, '?', 34, '#c9b8ea', '#3a2460'));
      }
      layer.add(trilha);
    });
  }

  private showLevelUp(level: number) {
    som('festa');
    vibrar(40);
    const reward = levelDef(level).reward;
    this.celebration((layer) => {
      this.titleRibbon(layer, 'Subiu de nível!', 290);
      // medalhão com o número do nível
      const medal = this.add.container(W / 2, 560);
      const mg = this.add.graphics();
      mg.fillStyle(0xc98a12, 1).fillCircle(0, 8, 130);
      mg.fillStyle(0xffd23f, 1).fillCircle(0, 0, 130);
      mg.fillStyle(COR.roxoEscuro, 1).fillCircle(0, 0, 104);
      mg.fillStyle(COR.roxo, 1).fillCircle(0, -5, 98);
      mg.fillStyle(0xffffff, 0.22).fillEllipse(-22, -52, 110, 50);
      medal.add([mg, outlinedText(this, 0, 0, String(level), 130, '#ffffff', TXT.contorno)]);
      medal.setScale(0);
      layer.add(medal);
      this.tweens.add({ targets: medal, scale: 1, duration: 520, ease: 'Back.Out' });
      // recompensas
      const itens: [string, string][] = [];
      if (reward?.coins) itens.push(['hud-moeda', `+${reward.coins}`]);
      if (reward?.energy) itens.push(['hud-energia', `+${reward.energy}`]);
      itens.push(['tile-bau', 'Baú']);
      const passo = 170;
      const x0 = W / 2 - ((itens.length - 1) * passo) / 2;
      itens.forEach(([tex, txt], k) => {
        const cx = x0 + k * passo;
        const bg = this.add.graphics();
        bg.fillStyle(COR.roxoBorda, 1).fillRoundedRect(cx - 70, 776, 140, 150, 24);
        bg.fillStyle(0xfff8ec, 1).fillRoundedRect(cx - 70, 770, 140, 148, 24);
        const ic = this.add.image(cx, 826, tex).setDisplaySize(84, 84);
        layer.add([bg, ic, outlinedText(this, cx, 892, txt, 28, '#7a4a12', '#ffffff')]);
        ic.setScale(0);
        this.tweens.add({ targets: ic, scale: 84 / ic.width, duration: 320, delay: 500 + k * 140, ease: 'Back.Out' });
      });
      confettiFx(this, W / 2, 420, 50);
    });
  }

  private showNewGenerator(sprite: string, name: string, dica = 'Toque nele para criar itens novos') {
    som('premio');
    this.celebration((layer) => {
      this.titleRibbon(layer, 'Novo gerador!', 290);
      this.bigIcon(layer, sprite, 560, 300);
      layer.add(outlinedText(this, W / 2, 790, name, 40, '#ffffff', TXT.contorno));
      layer.add(outlinedText(this, W / 2, 840, dica, 24, '#d9c9ff', TXT.contorno));
    });
  }

  /** Faixa de capítulo novo da história. Depois dela vem a cena de conversa. */
  private showChapterBanner(numero: number) {
    som('festa');
    const cap = CAPITULOS[numero - 1];
    this.bannerPending = false;
    this.drawBackground();
    this.celebration((layer) => {
      this.titleRibbon(layer, `Capítulo ${numero}`, 330, COR.ciano, COR.cianoEscuro);
      layer.add(outlinedText(this, W / 2, 520, cap.titulo, Math.min(58, 1250 / cap.titulo.length), '#ffffff', TXT.contorno));
      const txt = this.add.text(W / 2, 640, cap.resumo, { fontFamily: FONT, fontSize: '28px', color: '#ffffff', fontStyle: 'bold', align: 'center', wordWrap: { width: 560 }, lineSpacing: 8 }).setOrigin(0.5).setStroke(TXT.contorno, 6);
      const meta = this.add.container(W / 2, 800);
      const mg = this.add.graphics();
      mg.fillStyle(COR.noite, 0.6).fillRoundedRect(-290, -44, 580, 88, 30);
      meta.add([mg, outlinedText(this, 0, -2, cap.meta, 26, '#ffe14d', TXT.contorno)]);
      layer.add([txt, meta]);
      const novidade = NOVIDADES[numero];
      if (novidade) {
        const nv = this.add.container(W / 2, 920);
        const ng = this.add.graphics();
        ng.fillStyle(COR.verdeEscuro, 1).fillRoundedRect(-300, -46, 600, 96, 30).fillStyle(COR.verde, 1).fillRoundedRect(-300, -50, 600, 92, 30);
        nv.add([ng, this.add.text(0, -4, novidade, { fontFamily: FONT, fontSize: '25px', color: '#ffffff', fontStyle: 'bold', align: 'center', wordWrap: { width: 560 } }).setOrigin(0.5).setStroke(TXT.verdeEscuro, 5)]);
        layer.add(nv);
        this.tweens.add({ targets: nv, scale: 1.04, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      confettiFx(this, W / 2, 380, 60);
    }, 520);
  }

  // =============================================================== história: compra da clínica e reforma

  /** Painel do capítulo: o que fazer agora, a compra da clínica ou a próxima tarefa da reforma. */
  private showStory() {
    const cap = this.g.chapter();
    // depois do final, o painel passa a contar a semana do bairro
    const semana = this.g.semana();
    const def = semana ? { titulo: semana.def.nome, resumo: semana.def.texto } : CAPITULOS[cap - 1];
    const p = popupFrame(this, semana ? `Semana ${semana.numero}` : `Capítulo ${cap}`, 660, 1000, () => this.nextPopup(), { cy: 650 });
    const { card, layer } = p;
    card.add(outlinedText(this, 0, -405, def.titulo, Math.min(44, 1150 / def.titulo.length), '#ffffff', TXT.roxoEscuro));
    // janela com a imagem do capítulo
    const jg = this.add.graphics();
    jg.fillStyle(0xcdb8e6, 1).fillRoundedRect(-270, -362, 540, 430, 30);
    jg.fillGradientStyle(0xffd9a0, 0xffd9a0, 0xc9a8ee, 0xc9a8ee, 1).fillRect(-262, -354, 524, 414);
    card.add(jg);
    let img: Phaser.GameObjects.Image;
    if (cap === 1) {
      img = this.add.image(-70, 60, 'fabrine').setOrigin(0.5, 1);
      img.setScale(400 / img.height);
      card.add([img, this.add.image(130, 56, 'pet-salsicha').setOrigin(0.5, 1).setDisplaySize(210, 210)]);
    } else {
      const venda = cap === 2 && this.textures.exists('fundo-clinica-venda');
      if (venda) {
        // só o pedaço da pintura em que a clínica aparece, no tamanho da janela
        const [k, topo, alto] = [524 / W, VENDA_TOPO, 414 / (524 / W)];
        img = this.add.image(0, -354 - topo * k, 'fundo-clinica-venda').setOrigin(0.5, 0).setScale(k).setCrop(0, topo, W, alto);
      } else img = this.encaixar(this.add.image(0, -150, this.imagemDaReforma()), 400);
      const proxima = this.g.nextRenovation();
      if (cap === 3 && proxima && proxima.id !== 'terreno') img.setTint(0x5a4a78).setTintMode(Phaser.TintModes.FILL).setAlpha(0.5);
      card.add(img);
    }
    card.add(plainText(this, 0, 112, def.resumo, def.resumo.length > 84 ? 20 : 23, TXT.texto, 590));
    // meta com barra de progresso
    const prog = semana ?? this.g.chapterProgress();
    const bar = this.add.graphics();
    bar.fillStyle(0xe3d0f7, 1).fillRoundedRect(-240, 166, 480, 30, 15);
    if (prog.done > 0) bar.fillStyle(COR.verde, 1).fillRoundedRect(-240, 166, Math.max(30, (480 * Math.min(prog.done, prog.goal)) / prog.goal), 30, 15);
    bar.fillStyle(0xffffff, 0.35).fillRoundedRect(-232, 170, 464, 8, 4);
    card.add([bar, outlinedText(this, 0, 181, `${prog.done.toLocaleString('pt-BR')} / ${prog.goal.toLocaleString('pt-BR')}`, 22, '#ffffff', TXT.contorno)]);

    if (cap === 1) {
      this.linhaDoCaso(card, 276);
      card.add(button(this, 0, 400, 320, 88, 'Atender', COR.verde, COR.verdeEscuro, p.close, 34));
    } else if (cap === 2) {
      const casos = this.g.casosFeitos();
      const faltamCasos = casos.done < casos.goal;
      if (faltamCasos) this.linhaDoCaso(card, 272);
      else card.add(plainText(this, 0, 258, 'Todos os casos resolvidos! Preço combinado com o Seu Antônio:', 24, TXT.roxoEscuro, 520));
      const pode = this.g.canBuyClinic();
      const faltaMoeda = BALANCE.clinicPrice - this.g.state.coins;
      const soCasos = faltamCasos && faltaMoeda <= 0;
      const btn = button(
        this, 0, 400, 400, 92,
        pode ? `Comprar   ${BALANCE.clinicPrice}` : soCasos ? `Casos: ${casos.done} de ${casos.goal}` : `Faltam ${faltaMoeda}`,
        pode ? COR.verde : 0xb9a9c9, pode ? COR.verdeEscuro : 0x8e7ca3,
        () => {
          if (!this.g.canBuyClinic()) {
            this.toast(soCasos ? 'O Seu Antônio quer ver os casos difíceis resolvidos primeiro!' : 'Atenda pacientes para juntar moedas!', 1900);
            return;
          }
          btn.disableInteractive();
          this.playPurchase(p.close, card, img);
        },
        34,
      );
      if (!soCasos) btn.add(this.add.image(pode ? 158 : 150, -3, 'hud-moeda').setDisplaySize(48, 48));
      card.add(btn);
    } else if (cap === 3) {
      const task = this.g.nextRenovation()!;
      const tc = this.add.container(0, 296);
      tc.add(panel(this, -280, -78, 560, 156, 0xf3e7fe, 0xcdb8e6, 24));
      tc.add(outlinedText(this, 0, -50, task.nome, 30, '#ffffff', TXT.roxo));
      tc.add(plainText(this, 0, -4, task.descricao, 20, TXT.texto, 520));
      // o que a obra devolve: energia e experiência
      tc.add(plainText(this, -170, 50, 'Você ganha:', 20, TXT.suave, 200));
      tc.add(this.add.image(-64, 50, 'hud-energia').setDisplaySize(36, 36));
      tc.add(outlinedText(this, -14, 50, `+${task.energia}`, 22, '#7a4a12', '#ffffff'));
      tc.add(this.add.image(70, 50, 'hud-estrela').setDisplaySize(32, 32));
      tc.add(outlinedText(this, 130, 50, `+${task.xp} XP`, 22, '#7a4a12', '#ffffff'));
      card.add(tc);
      const pode = this.g.canRenovate();
      const esperando = this.g.casoPendente();
      const faltaPata = task.patinhas - this.g.state.patinhas;
      const faltaMoeda = task.custo - this.g.state.coins;
      const btn = button(
        this, 0, 432, 460, 84, '',
        pode ? COR.verde : 0xb9a9c9, pode ? COR.verdeEscuro : 0x8e7ca3,
        () => {
          if (!this.g.canRenovate()) {
            this.toast(esperando ? `Primeiro resolva o caso especial: ${esperando.titulo}.` : faltaPata > 0 ? 'Atenda pedidos para ganhar patinhas!' : 'Atenda pacientes para juntar moedas!', 1900);
            return;
          }
          btn.disableInteractive();
          this.playRenovation(layer, card, img);
        },
        32,
      );
      if (esperando) btn.add(outlinedText(this, 0, -3, 'Tem um caso esperando!', 30, '#ffffff', TXT.contorno));
      else {
        // o preço da obra, com o que falta em vermelho
        btn.add(outlinedText(this, -122, -3, pode ? 'Reformar' : 'Custa', 32, '#ffffff', TXT.contorno));
        btn.add(this.add.image(-22, -3, 'combina-patinha').setDisplaySize(42, 42));
        btn.add(outlinedText(this, 24, -3, String(task.patinhas), 30, faltaPata > 0 ? '#ffd0d8' : '#ffffff', faltaPata > 0 ? '#8a1020' : TXT.contorno));
        btn.add(this.add.image(82, -3, 'hud-moeda').setDisplaySize(44, 44));
        btn.add(outlinedText(this, 148, -3, String(task.custo), 30, faltaMoeda > 0 ? '#ffd0d8' : '#ffffff', faltaMoeda > 0 ? '#8a1020' : TXT.contorno));
      }
      card.add(btn);
    } else {
      this.linhaDoCaso(card, 280);
      card.add(button(this, 0, 410, 320, 84, 'Atender', COR.verde, COR.verdeEscuro, p.close, 32));
    }
  }

  /** Quadro do caso especial: o que está esperando, ou quanto falta para o próximo chegar. */
  private linhaDoCaso(card: Phaser.GameObjects.Container, y: number) {
    const espera = this.g.casoPendente();
    const proximo = espera ?? this.g.proximoCaso();
    const c = this.add.container(0, y);
    c.add(panel(this, -280, -62, 560, 124, espera ? 0xf0e0ff : 0xf3e7fe, espera ? COR.roxo : 0xcdb8e6, 24));
    card.add(c);
    const semana = this.g.semana();
    if (!proximo && semana) {
      c.add(outlinedText(this, -120, -22, 'Prêmio da semana', 26, '#ffffff', TXT.roxo));
      c.add(plainText(this, -120, 22, `Pedidos com ${semana.def.destaque} valem 2.`, 20, TXT.texto, 290));
      c.add(fileiraDePremio(this, 150, -12, semana.def.premio, 54, 84));
      return;
    }
    if (!proximo) {
      c.add(outlinedText(this, 0, -22, 'História completa!', 34, TXT.dourado, TXT.roxoEscuro));
      c.add(plainText(this, 0, 26, 'O bairro inteiro agradece. A clínica continua aberta!', 22, TXT.suave, 520));
      return;
    }
    const pac = PATIENTS.find((x) => x.id === proximo.patientId)!;
    const img = this.add.image(-215, 52, pac.sprite).setOrigin(0.5, 1).setDisplaySize(116, 116);
    c.add(img);
    if (!espera) img.setTint(0x5a4a78).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45);
    const { done, goal } = this.g.casosFeitos();
    c.add(outlinedText(this, 60, -34, espera ? 'Caso especial esperando!' : `Caso especial ${done + 1} de ${goal}`, 26, '#ffffff', TXT.roxo));
    const faltam = 'atendidos' in proximo.quando ? proximo.quando.atendidos - 1 - this.g.state.historia.atendidos : 0;
    c.add(plainText(this, 60, 18, espera ? `${proximo.titulo}\nEle está no primeiro cartão de pedido.` : `Chega depois de mais ${faltam} atendimento${faltam === 1 ? '' : 's'}.`, 21, TXT.texto, 410));
  }

  /** Compra da clínica: a chave chega, a placa de vende-se sai e chove confete. Depois vem a conversa. */
  private playPurchase(close: () => void, card: Phaser.GameObjects.Container, img: Phaser.GameObjects.Image) {
    const cx = card.x + img.x;
    const cy = card.y + img.y;
    const key = this.add.image(W / 2, H + FOLGA + 80, 'hud-chave').setDisplaySize(170, 170).setDepth(240);
    this.tweens.add({ targets: key, y: cy, duration: 600, ease: 'Back.Out' });
    this.tweens.add({ targets: key, angle: { from: -20, to: 20 }, duration: 160, yoyo: true, repeat: 3, delay: 600 });
    this.time.delayedCall(1350, () => {
      if (!this.g.buyClinic()) {
        key.destroy();
        return;
      }
      this.sparks.explode(40, cx, cy);
      confettiFx(this, cx, cy - 80, 80);
      const nova = this.encaixar(this.add.image(img.x, img.y, this.clinicTexture()), 400).setAlpha(0);
      card.addAt(nova, card.getIndex(img) + 1);
      this.tweens.add({ targets: nova, alpha: 1, duration: 500 });
      this.tweens.add({ targets: key, alpha: 0, scale: key.scale * 1.6, duration: 450, onComplete: () => key.destroy() });
      floatText(this, cx, cy + 40, 'A clínica é sua!', '#ffe14d', 250);
      this.updateHud();
      this.save();
      this.time.delayedCall(1700, close);
    });
  }

  /** Animação da obra: poeira, tremidinha, a fachada nova aparece e chove confete. */
  private playRenovation(layer: Phaser.GameObjects.Container, card: Phaser.GameObjects.Container, img: Phaser.GameObjects.Image) {
    const cx = card.x + img.x;
    const cy = card.y + img.y;
    for (let k = 0; k < 14; k++) {
      const f = this.add.image(cx + Phaser.Math.Between(-200, 200), cy + Phaser.Math.Between(-60, 160), 'fumaca').setScale(0.3).setAlpha(0).setDepth(230);
      layer.add(f);
      this.tweens.add({ targets: f, alpha: 0.95, scale: Phaser.Math.FloatBetween(0.9, 1.5), duration: 450, delay: k * 50, ease: 'Quad.Out' });
      this.tweens.add({ targets: f, alpha: 0, y: f.y - 60, duration: 500, delay: 1150 + k * 20, onComplete: () => f.destroy() });
    }
    // marteladas: a imagem treme e o martelo bate
    const x0 = img.x;
    this.tweens.add({ targets: img, x: { from: x0 - 8, to: x0 + 8 }, duration: 60, yoyo: true, repeat: 9, delay: 200, onComplete: () => img.setX(x0) });
    const martelo = this.add.image(cx + 150, cy - 120, 'hud-martelo').setDisplaySize(150, 150).setDepth(235);
    layer.add(martelo);
    this.tweens.add({ targets: martelo, angle: { from: 30, to: -40 }, duration: 150, yoyo: true, repeat: 4, onComplete: () => martelo.destroy() });
    for (let k = 0; k < 5; k++) this.time.delayedCall(250 + k * 180, () => this.sparks.explode(8, cx + Phaser.Math.Between(-150, 150), cy + Phaser.Math.Between(-40, 120)));
    this.time.delayedCall(1100, () => {
      const t = this.g.renovate();
      if (!t) return;
      // a peça nova (que era só a silhueta) aparece colorida
      const nova = this.encaixar(this.add.image(img.x, img.y, img.texture.key), 400).setAlpha(0);
      img.setVisible(false);
      card.addAt(nova, card.getIndex(img) + 1);
      this.tweens.add({ targets: nova, alpha: 1, duration: 500 });
      nova.setScale(nova.scale * 0.92);
      this.tweens.add({ targets: nova, scale: nova.scale / 0.92, duration: 600, ease: 'Elastic.Out' });
      this.time.delayedCall(450, () => {
        confettiFx(this, cx, cy - 100, 70);
        floatText(this, cx, cy - 40, `+${t.energia} de energia`, '#bff3ff', 250);
        this.drawBackground();
        this.updateHud();
        this.save();
      });
      // reabre o painel com a próxima tarefa (ou segue para a história, se alguma cena destravou)
      this.time.delayedCall(1900, () => {
        layer.destroy();
        if (this.popupQueue.length || this.bannerPending || this.cenaPendente()) this.nextPopup();
        else this.showStory();
      });
    });
  }

  // =============================================================== energia e maleta

  /** Sem energia (ou toque no contador): o lanche da Fabrine troca moedas por energia. */
  private showEnergyShop() {
    const p = popupFrame(this, 'Energia', 600, this.g.diversao.aberta() ? 760 : 640, () => this.nextPopup(), { cy: 620 });
    const { card: base } = p;
    const card = this.add.container(0, this.g.diversao.aberta() ? -60 : 0);
    base.add(card);
    const glow = this.add.image(0, -130, 'brilho').setDisplaySize(330, 330).setTint(0x9be3f0);
    const ic = this.add.image(0, -130, 'hud-energia').setDisplaySize(190, 190);
    this.tweens.add({ targets: ic, scale: ic.scale * 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add([glow, ic]);
    card.add(outlinedText(this, 0, 6, `+${BALANCE.energyPack} de energia`, 40, '#ffffff', TXT.roxoEscuro));
    card.add(plainText(this, 0, 76, textoDaRecarga(this.g), 22, TXT.suave, 540));
    const preco = this.g.precoDaEnergia();
    const cheia = this.g.state.energy >= this.g.energiaMax();
    const pode = this.g.state.coins >= preco && this.g.lanchesHoje() > 0 && !cheia;
    card.add(plainText(this, 0, 146, lanchesDeHoje(this.g), 21, TXT.roxoEscuro, 540));
    const btn = button(this, 0, 214, 360, 92, this.g.lanchesHoje() ? `Lanche   ${preco}` : 'Mais amanhã', pode ? COR.verde : 0xb9a9c9, pode ? COR.verdeEscuro : 0x8e7ca3, () => {
      if (!this.g.buyEnergy()) {
        this.toast(cheia ? 'A bateria está cheia' : this.g.lanchesHoje() ? 'Moedas insuficientes' : 'Amanhã tem mais lanche');
        return;
      }
      this.sparks.explode(24, W / 2, 490);
      floatText(this, W / 2, 470, `+${BALANCE.energyPack}`, '#ffe14d', 250);
      punch(this, this.hud.energyIcon);
      this.renderAll();
      this.save();
      p.close();
    }, 32);
    if (this.g.lanchesHoje()) btn.add(this.add.image(130, -3, 'hud-moeda').setDisplaySize(46, 46));
    card.add(btn);
    // os jogos rápidos usam ingressos, não energia: dá para continuar brincando enquanto ela volta
    if (!this.g.diversao.aberta()) return;
    const n = this.g.state.diversao.ingressos;
    const jogar = button(this, 0, 312, 400, 76, n ? `     Jogar com ${n} ingresso${n === 1 ? '' : 's'}` : '     Ver os desafios', COR.roxo, COR.roxoBorda, () => {
      p.layer.destroy();
      this.nextPopup();
      abrirDiversao(this);
    }, 26);
    jogar.add(this.add.image(-160, -3, 'ingresso').setDisplaySize(50, 50));
    card.add(jogar);
  }

  /** Livro de coleção: tudo o que já foi descoberto em cada cadeia. Item brilhando tem prêmio para pegar. */
  private showCollection() {
    const p = popupFrame(this, 'Coleção', 680, 1010, () => this.nextPopup(), { cy: 640 });
    const { card } = p;
    const chains = Object.keys(CHAINS) as ChainId[];
    const total = chains.length * MAX_LEVEL;
    card.add(plainText(this, 0, -425, `${this.g.state.discovered.length} de ${total} itens descobertos`, 24, TXT.suave));
    const passo = 76;
    const x0 = -((MAX_LEVEL - 1) * passo) / 2;
    chains.forEach((chain, r) => {
      const cy = -308 + r * 194;
      card.add(outlinedText(this, 0, cy - 62, CHAINS[chain].name, 30, '#ffffff', TXT.roxo));
      const fg = this.add.graphics();
      fg.fillStyle(0xe9dcf8, 1).fillRoundedRect(x0 - 44, cy - 38, (MAX_LEVEL - 1) * passo + 88, 96, 24);
      card.add(fg);
      for (let lv = 1; lv <= MAX_LEVEL; lv++) {
        const px = x0 + (lv - 1) * passo;
        const achou = this.g.state.discovered.includes(`${chain}:${lv}`);
        const premio = this.g.canClaimCollection(chain, lv);
        const sg = this.add.graphics();
        sg.fillStyle(premio ? 0xc98a12 : achou ? 0xcdb8e6 : 0xb9a9c9, 1).fillRoundedRect(px - 33, cy - 23, 66, 66, 14);
        sg.fillStyle(premio ? 0xffd23f : achou ? 0xfff8ec : 0xd4cade, 1).fillRoundedRect(px - 33, cy - 26, 66, 66, 14);
        card.add(sg);
        if (!achou) {
          card.add(outlinedText(this, px, cy + 6, '?', 32, '#ffffff', '#8e7ca3'));
          continue;
        }
        const img = this.add.image(px, cy + 6, itemSprite(chain, lv)).setDisplaySize(58, 58);
        card.add(img);
        if (!premio) continue;
        const moeda = this.add.image(px + 24, cy + 32, 'hud-moeda').setDisplaySize(28, 28);
        card.add(moeda);
        this.tweens.add({ targets: [img], scale: img.scale * 1.12, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        img.setInteractive({ useHandCursor: true }).on('pointerup', () => {
          const ganho = this.g.claimCollection(chain, lv);
          if (!ganho) return;
          floatText(this, W / 2 + px, 640 + cy - 20, `+${ganho}`, '#ffd23f', 250);
          this.coinShower(W / 2 + px, 640 + cy, 4);
          this.updateHud();
          this.save();
          p.layer.destroy();
          this.showCollection();
        });
      }
    });
    card.add(plainText(this, 0, 412, 'Toque nos itens dourados para pegar o prêmio.', 22, TXT.roxoEscuro, 560));
  }

  /** Ficha de um item pedido: a trilha até ele, de onde sai e quanto já existe no tabuleiro. */
  private showItemSheet(chain: ChainId, level: number) {
    const def = itemDef(chain, level);
    const p = popupFrame(this, 'Ficha do item', 660, 820, () => this.nextPopup(), { cy: 640 });
    const { card } = p;
    card.add(this.add.image(0, -230, 'brilho').setDisplaySize(300, 300).setTint(0xffe9a8));
    card.add(this.add.image(0, -230, itemSprite(chain, level)).setDisplaySize(180, 180));
    card.add(outlinedText(this, 0, -110, def.name, 36, '#ffffff', TXT.roxo));
    // trilha: dois iguais viram o próximo
    const passo = 76;
    const x0 = -((MAX_LEVEL - 1) * passo) / 2;
    const fundo = this.add.graphics();
    fundo.fillStyle(0xe9dcf8, 1).fillRoundedRect(x0 - 46, -66, (MAX_LEVEL - 1) * passo + 92, 96, 24);
    card.add(fundo);
    for (let lv = 1; lv <= MAX_LEVEL; lv++) {
      const px = x0 + (lv - 1) * passo;
      const achou = lv <= level || this.g.state.discovered.includes(`${chain}:${lv}`);
      const sg = this.add.graphics();
      sg.fillStyle(lv === level ? 0xffd23f : lv < level ? 0xfff8ec : 0xd4cade, 1).fillRoundedRect(px - 33, -51, 66, 66, 14);
      card.add(sg);
      if (achou) card.add(this.add.image(px, -18, itemSprite(chain, lv)).setDisplaySize(56, 56).setAlpha(lv <= level ? 1 : 0.5));
      else card.add(outlinedText(this, px, -18, '?', 32, '#ffffff', '#8e7ca3'));
    }
    // progresso contado em peças de nível 1: cada nível vale o dobro do anterior
    const meta = 2 ** (level - 1);
    const tem = this.g.pecasPara(chain, level);
    const bar = this.add.graphics();
    bar.fillStyle(0xe3d0f7, 1).fillRoundedRect(-240, 66, 480, 34, 17);
    if (tem > 0) bar.fillStyle(COR.verde, 1).fillRoundedRect(-240, 66, Math.max(34, (480 * tem) / meta), 34, 17);
    card.add([bar, outlinedText(this, 0, 83, `${tem} / ${meta}`, 22, '#ffffff', TXT.contorno)]);
    card.add(plainText(this, 0, 132, tem >= meta ? 'Você já tem peças para montar: é só juntar!' : `Faltam ${meta - tem} ${meta - tem === 1 ? 'peça' : 'peças'} de nível 1 para montar este item.`, 22, TXT.suave, 560));
    const gen = GENERATORS.find((g) => g.chain === chain)!;
    card.add(panel(this, -270, 176, 540, 120, 0xf3e7fe, 0xcdb8e6, 24));
    card.add(this.encaixar(this.add.image(-200, 234, gen.sprite), 96));
    card.add(this.add.text(-130, 234, `Sai de: ${gen.name}`, { fontFamily: FONT, fontSize: '25px', color: TXT.roxoEscuro, fontStyle: 'bold', wordWrap: { width: 380 } }).setOrigin(0, 0.5));
    card.add(button(this, 0, 340, 280, 72, 'Entendi', COR.verde, COR.verdeEscuro, p.close, 30));
  }

  /** Maleta: itens guardados fora do tabuleiro. Tocar num item devolve ao tabuleiro; a casa com "+" compra mais uma vaga. */
  private showInventory() {
    const s = this.g.state;
    const p = popupFrame(this, 'Maleta', 640, 720, () => this.nextPopup(), { cy: 640 });
    const { card } = p;
    card.add(plainText(this, 0, -270, `${s.inventario.length} de ${s.inventarioVagas} vagas usadas`, 24, TXT.suave));
    const cols = 4;
    const tam = 124;
    const x0 = -((cols - 1) * (tam + 14)) / 2;
    for (let k = 0; k < BALANCE.inventorySlotsMax; k++) {
      const sx = x0 + (k % cols) * (tam + 14);
      const sy = -160 + Math.floor(k / cols) * (tam + 14);
      const aberta = k < s.inventarioVagas;
      const proxima = k === s.inventarioVagas;
      const sg = this.add.graphics();
      sg.fillStyle(aberta ? 0xcdb8e6 : 0xb9a9c9, 1).fillRoundedRect(sx - tam / 2, sy - tam / 2 + 4, tam, tam, 22);
      sg.fillStyle(aberta ? 0xf3e7fe : 0xd9d0e2, 1).fillRoundedRect(sx - tam / 2, sy - tam / 2, tam, tam - 2, 22);
      card.add(sg);
      const it = s.inventario[k];
      if (it) {
        const img = this.add.image(sx, sy, itemSprite(it.chain, it.level)).setDisplaySize(100, 100).setInteractive({ useHandCursor: true });
        img.on('pointerup', () => {
          const idx = this.g.takeFromInventory(k);
          if (idx === null) {
            this.toast('Tabuleiro cheio! Abra espaço primeiro.');
            return;
          }
          this.selected = idx;
          this.renderAll();
          this.popInto(idx, { x: MALETA.x, y: MALETA.y });
          this.save();
          p.close();
        });
        card.add(img);
      } else if (proxima) {
        const preco = this.g.inventorySlotPrice();
        const mais = this.add.container(sx, sy);
        const mg = this.add.graphics();
        mg.fillStyle(COR.verdeEscuro, 1).fillCircle(0, -12, 28);
        mg.fillStyle(COR.verde, 1).fillCircle(0, -15, 28);
        mg.fillStyle(0xffffff, 1).fillRoundedRect(-15, -19, 30, 8, 4).fillRoundedRect(-4, -30, 8, 30, 4);
        mais.add([mg, this.add.image(-24, 38, 'hud-moeda').setDisplaySize(30, 30), outlinedText(this, 14, 38, String(preco), 24, '#7a4a12', '#ffffff')]);
        mais.setSize(tam, tam).setInteractive({ useHandCursor: true });
        mais.on('pointerup', () => {
          if (!this.g.buyInventorySlot()) {
            this.toast('Moedas insuficientes');
            return;
          }
          this.updateHud();
          this.save();
          // redesenha a maleta com a vaga nova
          p.layer.destroy();
          this.showInventory();
        });
        card.add(mais);
      } else if (!aberta) {
        // cadeado
        const lk = this.add.graphics();
        lk.lineStyle(7, 0x8e7ca3, 1).beginPath().arc(sx, sy - 8, 14, Math.PI, 0).strokePath();
        lk.fillStyle(0x8e7ca3, 1).fillRoundedRect(sx - 20, sy - 8, 40, 32, 8);
        card.add(lk);
      }
    }
    card.add(plainText(this, 0, 290, 'Arraste um item do tabuleiro até a maleta para guardar.', 22, TXT.roxoEscuro, 540));
  }

  // =============================================================== entrada

  private overBag(x: number, y: number) {
    return Math.abs(x - MALETA.x) <= MALETA.w / 2 + 10 && Math.abs(y - MALETA.y) <= MALETA.h / 2 + 14;
  }

  private onDown(ptr: Phaser.Input.Pointer) {
    const p = { ...toque(ptr), isDown: ptr.isDown };
    this.lastInput = this.time.now;
    if (this.busy || this.popupOpen) return;
    const i = this.indexAt(p.x, p.y);
    if (i === null || this.g.isLocked(i)) {
      if (i !== null) this.toast(`Libera no nível ${this.g.lockLevel(i)}`);
      return;
    }
    if (!this.g.state.board[i]) {
      if (this.selected !== null) {
        this.selected = null;
        this.highlightSelected();
        this.updateInfo();
      }
      return;
    }
    this.drag = { from: i, startX: p.x, startY: p.y, moved: false };
    const k = this.g.state.board[i]?.kind;
    if (k === 'generator' || k === 'cesta') this.segurando = this.time.delayedCall(SEGURAR_MS, () => this.soltarEmSequencia(i));
  }

  /** Dedo parado no gerador: ele solta um item atrás do outro até levantar o dedo. */
  private soltarEmSequencia(i: number) {
    if (!this.drag || this.drag.moved || this.popupOpen) return this.pararDeSegurar();
    this.soltando = true;
    // sobram duas casas livres, para o tabuleiro não travar cheio
    if (this.onTap(i, true) && this.g.emptyCells().length > 2) this.segurando = this.time.delayedCall(SEGURAR_PASSO_MS, () => this.soltarEmSequencia(i));
  }

  private pararDeSegurar() {
    this.segurando?.remove();
    this.segurando = undefined;
    this.soltando = false;
  }

  private onMove(ptr: Phaser.Input.Pointer) {
    const p = { ...toque(ptr), isDown: ptr.isDown };
    if (!this.drag || !p.isDown || this.soltando) return;
    const d = this.drag;
    const cell = this.g.state.board[d.from];
    if (cell?.kind === 'item' && (cell.wrapped || cell.bubbleUntil)) return;
    if (!d.moved && Phaser.Math.Distance.Between(p.x, p.y, d.startX, d.startY) < 12) return;
    if (!d.moved) {
      this.pararDeSegurar();
      this.selectTween?.stop();
      this.selFrame.setVisible(false);
      this.startDragHints(d.from);
    }
    d.moved = true;
    this.cellViews[d.from]?.setPosition(p.x, p.y - 26).setDepth(40).setScale(1.18);
    // cantoneiras brancas na casa embaixo do dedo
    const over = this.indexAt(p.x, p.y);
    if (over !== null && over !== d.from && !this.g.isLocked(over)) {
      const { x, y } = this.cellXY(over);
      this.dragFrame.setPosition(x, y).setVisible(true);
    } else this.dragFrame.setVisible(false);
    this.info.bag.setScale(this.overBag(p.x, p.y) ? 1.15 : 1);
  }

  /** Ao levantar um item, os iguais a ele pulsam: é com eles que dá para juntar. */
  private startDragHints(from: number) {
    const a = this.g.state.board[from];
    if (a?.kind === 'tool') {
      // ferramenta: pulsam os itens em que ela pode ser usada
      this.g.state.board.forEach((c, i) => {
        if (c?.kind !== 'item' || c.wrapped) return;
        if (a.tool === 'tesoura' ? c.level <= 1 || c.bubbleUntil : c.level >= MAX_LEVEL) return;
        const v = this.cellViews[i];
        if (v) this.tweens.add({ targets: v, scale: 1.1, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      });
      return;
    }
    if (a?.kind === 'coin') {
      this.g.state.board.forEach((c, i) => {
        const v = this.cellViews[i];
        if (i === from || c?.kind !== 'coin' || c.level !== a.level || a.level >= VALOR_MOEDA.length || !v) return;
        this.tweens.add({ targets: v, scale: 1.14, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      });
      return;
    }
    if (a?.kind !== 'item' || a.level >= MAX_LEVEL) return;
    this.g.state.board.forEach((c, i) => {
      if (i === from || c?.kind !== 'item' || c.bubbleUntil || c.chain !== a.chain || c.level !== a.level) return;
      const v = this.cellViews[i];
      if (v) this.tweens.add({ targets: v, scale: 1.14, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
  }

  private onUp(ptr: Phaser.Input.Pointer) {
    const p = { ...toque(ptr), isDown: ptr.isDown };
    const d = this.drag;
    this.drag = null;
    this.dragFrame.setVisible(false);
    this.info.bag.setScale(1);
    const soltou = this.soltando;
    this.pararDeSegurar();
    if (!d || soltou) return; // já soltou os itens enquanto o dedo estava parado
    this.lastInput = this.time.now;
    if (!d.moved) {
      this.onTap(d.from);
      return;
    }
    // soltou em cima da maleta: guarda o item
    if (this.overBag(p.x, p.y)) {
      const cell = this.g.state.board[d.from];
      if (this.g.storeItem(d.from)) {
        const v = this.cellViews[d.from];
        this.cellViews[d.from] = null;
        if (v) this.tweens.add({ targets: v, x: MALETA.x, y: MALETA.y, scale: 0.3, duration: 220, ease: 'Quad.In', onComplete: () => v.destroy() });
        this.time.delayedCall(220, () => {
          punch(this, this.info.bag);
          this.sparks.explode(8, MALETA.x, MALETA.y);
          this.selected = null;
          this.renderAll();
          this.save();
        });
        return;
      }
      this.toast(cell?.kind === 'item' ? 'Maleta cheia! Toque nela para abrir.' : 'Só itens cabem na maleta.');
    }
    const to = this.overBag(p.x, p.y) ? null : this.indexAt(p.x, p.y);
    const result = to === null ? 'invalid' : this.g.move(d.from, to);
    if (result === 'invalid') {
      // volta para o lugar
      const v = this.cellViews[d.from];
      const home = this.cellXY(d.from);
      if (v) this.tweens.add({ targets: v, x: home.x, y: home.y, scale: 1, duration: 180, ease: 'Quad.Out', onComplete: () => this.renderAll() });
      else this.renderAll();
      return;
    }
    this.selected = to;
    this.renderAll();
    if (to !== null && (result === 'merged' || result === 'unwrapped' || result === 'wild')) {
      if (result === 'unwrapped') this.unwrapFx(to);
      this.mergeFx(to);
      if (result === 'wild') floatText(this, this.cellXY(to).x, this.cellXY(to).y - 40, 'Coringa!', '#ffe14d');
    } else if (to !== null && result === 'split') {
      // tesoura: os dois pedaços pulam para as casas
      for (const i of [to, d.from]) {
        const v = this.cellViews[i];
        if (!v) continue;
        v.setScale(0.4);
        this.tweens.add({ targets: v, scale: 1, duration: 380, ease: 'Back.Out' });
        this.sparks.explode(8, this.cellXY(i).x, this.cellXY(i).y);
      }
      floatText(this, this.cellXY(to).x, this.cellXY(to).y - 40, 'Corte!', '#bff4ff');
    } else if (to !== null) {
      // item solto: quica de leve na casa nova
      const v = this.cellViews[to];
      if (v) {
        v.setScale(1.12, 0.88);
        this.tweens.add({ targets: v, scaleX: 1, scaleY: 1, duration: 320, ease: 'Back.Out' });
      }
    }
    this.updateTutorial();
    this.save();
  }

  /** Toque numa casa. Devolve true se um gerador soltou item (quem segura o dedo continua). */
  private onTap(i: number, segurado = false): boolean {
    const cell = this.g.state.board[i];
    if (cell?.kind === 'generator' || cell?.kind === 'cesta') {
      const r = cell.kind === 'cesta' ? this.g.tapCesta(i) : this.g.tapGenerator(i);
      const gv = this.cellViews[i];
      if (gv) {
        gv.setScale(1.2, 0.82);
        this.tweens.add({ targets: gv, scaleX: 1, scaleY: 1, duration: 380, ease: 'Elastic.Out', easeParams: [1.2, 0.45] });
      }
      if (r.ok) {
        som('gerar');
        this.selected = i;
        this.renderAll();
        this.popInto(r.index, this.cellXY(i)); // o item sai do gerador num arco até a casa livre
        if (cell.kind === 'generator') punch(this, this.hud.energyIcon);
        this.updateTutorial();
        this.save();
        return true;
      }
      som('erro');
      if (r.reason === 'noEnergy') {
        // segurando o dedo o pop-up abriria embaixo dele: só avisa
        if (segurado) this.toast('A energia acabou');
        else this.queuePopup(() => this.showEnergyShop());
      } else if (r.reason === 'vazia') {
        this.selected = i;
        this.highlightSelected();
        this.updateInfo();
        this.toast(`Cesta vazia. Próxima doação em ${this.textoDaCesta(i)}`);
      } else this.toast('Tabuleiro cheio! Junte, venda ou guarde itens.');
      return false;
    }
    if (cell?.kind === 'coin' && this.selected === i) {
      this.recolherSelecionada();
      return false;
    }
    if (cell?.kind === 'chest') {
      this.tapChest(i);
      return false;
    }
    if (cell?.kind === 'item' && (cell.wrapped || cell.bubbleUntil)) {
      this.selected = i;
      this.renderBoard();
      this.updateInfo();
      return false;
    }
    som('toque');
    this.selected = this.selected === i ? null : i;
    this.renderBoard();
    this.updateInfo();
    return false;
  }

  // =============================================================== barra de baixo

  private createInfoBar() {
    const y = BAR_Y;
    // maleta (inventário): toque abre, arrastar um item até ela guarda
    const bag = this.add.container(MALETA.x, MALETA.y);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.3).fillRoundedRect(-MALETA.w / 2, -MALETA.h / 2 + 6, MALETA.w, MALETA.h, 22);
    bg.fillStyle(COR.cianoEscuro, 1).fillRoundedRect(-MALETA.w / 2, -MALETA.h / 2 + 3, MALETA.w, MALETA.h, 22);
    bg.fillStyle(COR.ciano, 1).fillRoundedRect(-MALETA.w / 2, -MALETA.h / 2, MALETA.w, MALETA.h - 4, 22);
    bg.fillStyle(0xffffff, 0.3).fillRoundedRect(-MALETA.w / 2 + 10, -MALETA.h / 2 + 5, MALETA.w - 20, 12, 6);
    const cg = this.add.graphics();
    cg.fillStyle(COR.noite, 0.8).fillRoundedRect(-30, 20, 60, 24, 12);
    const bagCount = this.add.text(0, 32, '0/4', { fontFamily: FONT, fontSize: '17px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    bag.add([bg, this.add.image(0, -8, 'hud-maleta').setDisplaySize(72, 72), cg, bagCount]);
    this.add.rectangle(MALETA.x, MALETA.y, MALETA.w, MALETA.h, 0, 0).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.busy || this.popupOpen || this.drag) return;
      this.queuePopup(() => this.showInventory());
    });

    // aba ciano com o nome do item e painel creme com a dica
    const tab = this.add.graphics();
    const pg = this.add.graphics();
    pg.fillStyle(0x000000, 0.3).fillRoundedRect(126, y + 24, BARRA_FIM - 126, 66, 22);
    pg.fillStyle(0xcdb8e6, 1).fillRoundedRect(126, y + 20, BARRA_FIM - 126, 66, 22);
    pg.fillStyle(0xfff8ec, 1).fillRoundedRect(126, y + 18, BARRA_FIM - 126, 64, 22);
    const title = outlinedText(this, 176, y + 4, '', 22, '#ffffff', TXT.cianoEscuro).setOrigin(0, 0.5);
    const hint = this.add.text(146, y + 50, '', { fontFamily: FONT, fontSize: '21px', color: '#7a4a12', fontStyle: 'bold' }).setOrigin(0, 0.5);
    const hintName = this.add.text(146, y + 50, '', { fontFamily: FONT, fontSize: '21px', color: '#1f9a3d', fontStyle: 'bold' }).setOrigin(0, 0.5);
    const action = this.add.container(BARRA_FIM - 60, y + 48);
    this.createTurboButton();
    // tocar na aba abre o livro de coleção
    this.add.rectangle(246, y + 4, 240, 44, 0, 0).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.busy || this.popupOpen || this.drag) return;
      this.queuePopup(() => this.showCollection());
    });
    const bookAlert = this.alertBadge(132, y - 12);
    this.info = { tab, title, hint, hintName, action, actionKey: '', run: () => {}, bagCount, bag, bookAlert };
  }

  /** Turbo: cada toque no gerador gasta o dobro e o item sai um nível acima. */
  private createTurboButton() {
    const { x, y, w, h } = BOTAO_TURBO;
    this.turboBtn = this.add.container(x, y).setSize(w, h).setInteractive({ useHandCursor: true });
    this.turboBtn.on('pointerup', () => {
      if (this.busy || this.popupOpen || this.drag) return;
      if (!this.g.alternarTurbo()) {
        som('erro');
        this.toast(`O turbo libera no nível ${TURBO.desdeNivel}`);
        return;
      }
      const ligado = this.g.turboLigado();
      som(ligado ? 'premio' : 'toque');
      this.drawTurboButton();
      punch(this, this.turboBtn);
      this.renderBoard();
      this.toast(ligado ? 'Turbo: dobro de energia, item um nível acima' : 'Turbo desligado', 1700);
      this.save();
    });
    this.drawTurboButton();
  }

  private drawTurboButton() {
    const { w, h } = BOTAO_TURBO;
    const livre = this.g.turboLiberado();
    const ligado = this.g.turboLigado();
    const b = this.turboBtn.removeAll(true) as Phaser.GameObjects.Container;
    b.setData('livre', livre);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 22);
    g.fillStyle(ligado ? 0xc23a1e : livre ? COR.roxoBorda : 0x6d6078, 1).fillRoundedRect(-w / 2, -h / 2 + 3, w, h, 22);
    g.fillStyle(ligado ? 0xff8a3d : livre ? COR.roxo : 0x9a8ea6, 1).fillRoundedRect(-w / 2, -h / 2, w, h - 4, 22);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(-w / 2 + 10, -h / 2 + 5, w - 20, 12, 6);
    const faixa = this.add.graphics();
    faixa.fillStyle(COR.noite, 0.8).fillRoundedRect(-38, 20, 76, 24, 12);
    const rotulo = this.add.text(0, 32, livre ? (ligado ? 'ligado' : 'turbo') : `nível ${TURBO.desdeNivel}`, { fontFamily: FONT, fontSize: '16px', color: ligado ? '#ffe14d' : '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    b.add([g, this.encaixar(this.add.image(0, -9, 'hud-turbo'), 64).setAlpha(livre ? 1 : 0.5), faixa, rotulo]);
  }

  /** Botão da barra: vender, desfazer, organizar, ou o verde de comprar e recolher. */
  private setAction(kind: AcaoDaBarra, label: string, run: () => void) {
    this.info.run = run;
    const key = `${kind}|${label}`;
    if (key === this.info.actionKey) return;
    this.info.actionKey = key;
    const a = this.info.action;
    a.removeAll(true);
    a.removeInteractive();
    if (kind === 'none') return;
    const { w, fill, edge, txt } = ACOES[kind];
    a.setX(BARRA_FIM - 6 - w / 2);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.25).fillRoundedRect(-w / 2, -26, w, 60, 20);
    g.fillStyle(edge, 1).fillRoundedRect(-w / 2, -30, w, 60, 20);
    g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -30, w, 54, 20);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(-w / 2 + 10, -26, w - 20, 10, 5);
    a.add(g);
    if (kind === 'sell') {
      // lixeira branca
      const t = this.add.graphics();
      t.fillStyle(0xffffff, 1).fillRoundedRect(-44, -16, 26, 5, 2).fillRoundedRect(-36, -21, 10, 6, 2).fillRoundedRect(-41, -9, 20, 24, 4);
      t.fillStyle(fill, 1).fillRect(-36, -5, 3, 16).fillRect(-30, -5, 3, 16);
      a.add([t, this.add.image(-2, -3, 'hud-moeda').setDisplaySize(26, 26), outlinedText(this, 30, -3, label, 22, '#ffffff', txt)]);
    } else if (kind === 'organizar') a.add(outlinedText(this, 0, -3, label, 21, '#ffffff', txt));
    else a.add([outlinedText(this, -16, -3, label, 21, '#ffffff', txt), this.add.image(w / 2 - 26, -3, 'hud-moeda').setDisplaySize(30, 30)]);
    a.setSize(w, 64).setInteractive({ useHandCursor: true });
    a.off('pointerup').on('pointerup', () => {
      if (this.busy || this.popupOpen || this.drag) return;
      this.lastInput = this.time.now;
      this.info.run();
    });
  }

  private recolherSelecionada() {
    if (this.selected === null) return;
    const { x, y } = this.cellXY(this.selected);
    const v = this.g.recolherMoeda(this.selected);
    if (!v) return;
    som('moeda');
    this.selected = null;
    this.coinShower(x, y, Math.min(8, 2 + Math.floor(v / 8)));
    floatText(this, x, y - 20, `+${v}`, '#ffd23f');
    this.renderAll();
    this.save();
  }

  /** Um toque arruma o tabuleiro: itens iguais ficam lado a lado. */
  private organizar() {
    const antes = this.g.state.board.slice();
    if (!this.g.organizar()) {
      this.toast('O tabuleiro já está arrumado');
      return;
    }
    som('premio');
    this.renderAll();
    // cada item desliza da casa antiga até a nova
    this.g.state.board.forEach((c, i) => {
      const de = c ? antes.indexOf(c) : i;
      const v = this.cellViews[i];
      if (de === i || de < 0 || !v) return;
      const a = this.cellXY(de);
      const b = this.cellXY(i);
      v.setPosition(a.x, a.y).setDepth(20);
      this.tweens.add({ targets: v, x: b.x, y: b.y, duration: 340, ease: 'Cubic.Out', onComplete: () => v.setDepth(0) });
    });
    this.save();
  }

  private desfazerVenda() {
    const i = this.g.desfazerVenda();
    if (i === null) {
      this.toast('Não dá mais para desfazer');
      this.updateInfo();
      return;
    }
    som('desfazer');
    this.selected = i;
    this.renderAll();
    this.popInto(i, { x: this.hud.coinIcon.x, y: this.hud.coinIcon.y });
    this.save();
  }

  private upgradeSelectedGenerator(i: number) {
    if (!this.g.upgradeGenerator(i)) {
      this.toast('Moedas insuficientes');
      return;
    }
    const { x, y } = this.cellXY(i);
    this.renderAll();
    this.mergeFx(i);
    confettiFx(this, x, y, 24, 60);
    floatText(this, x, y - 40, `Nível ${this.g.generatorLevel(i)}!`, '#bff4ff');
    this.save();
  }

  private sellSelected() {
    if (this.selected === null) return;
    const i = this.selected;
    const { x, y: cy } = this.cellXY(i);
    const v = this.g.sell(i);
    if (v > 0) {
      som('moeda');
      smokeFx(this, x, cy);
      floatText(this, x, cy - 20, `+${v}`, '#ffd23f');
      this.selected = null;
      this.renderAll();
      this.save();
    }
  }

  private buySelectedBubble() {
    if (this.selected === null) return;
    const i = this.selected;
    if (!this.g.buyBubble(i)) {
      this.toast('Moedas insuficientes');
      return;
    }
    const { x, y } = this.cellXY(i);
    this.bubblePopFx(x, y);
    this.renderAll();
    this.mergeFx(i);
    this.save();
  }

  private skipSelectedChest() {
    if (this.selected === null) return;
    if (!this.g.skipChest(this.selected)) {
      this.toast('Moedas insuficientes');
      return;
    }
    this.renderAll();
    this.save();
  }

  private updateInfo() {
    const cell = this.selected === null ? null : this.g.state.board[this.selected];
    const cap = CAPITULOS[this.g.chapter() - 1];
    let title = `Capítulo ${cap.numero}: ${cap.titulo}`;
    let hint = cap.meta;
    const semana = this.g.semana();
    if (semana) {
      title = semana.def.nome;
      hint = `${semana.done} de ${semana.goal} pontos. Pedidos com ${semana.def.destaque} valem 2!`;
    }
    const passo = this.handKey && PASSOS_DA_MAOZINHA[this.handKey[0]];
    let name = '';
    let kind: AcaoDaBarra = 'none';
    let label = '';
    let run = () => {};
    if (passo) [title, hint] = passo; // nos primeiros passos nem o item escolhido tira a explicação da barra
    else if (!cell) {
      const troco = this.g.valorParaDesfazer();
      if (troco > 0) {
        title = 'Item vendido';
        hint = 'Foi sem querer? Dá para desfazer agora.';
        kind = 'undo';
        label = `Desfazer ${troco}`;
        run = () => this.desfazerVenda();
      } else if (this.g.state.ordersCompleted > 0) {
        kind = 'organizar';
        label = 'Organizar';
        run = () => this.organizar();
      }
    } else if (cell.kind === 'coin') {
      title = 'Moedas';
      hint = cell.level < VALOR_MOEDA.length ? 'Junte iguais: a pilha vale mais' : 'A maior pilha de todas!';
      kind = 'buy';
      label = `Pegar +${VALOR_MOEDA[cell.level - 1]}`;
      run = () => this.recolherSelecionada();
    } else if (cell.kind === 'cesta') {
      title = 'Cesta de doações';
      const { estoque, segundos } = this.g.estoqueDaCesta(this.selected!);
      hint = estoque > 0 ? `${estoque} ${estoque === 1 ? 'doação pronta' : 'doações prontas'}. Não gasta energia!` : `Vazia. A próxima chega em ${relogio(segundos)}`;
    } else if (cell.kind === 'generator') {
      const gen = GENERATORS.find((g) => g.id === cell.id)!;
      const nv = this.g.generatorLevel(this.selected!);
      title = `${gen.name} Nv.${nv}`;
      const up = this.g.nextGeneratorUpgrade(this.selected!);
      if (up && this.g.state.level >= up.nivelJogador) {
        hint = 'Melhore para soltar itens melhores';
        kind = 'buy';
        label = `Melhorar ${up.preco}`;
        const idx = this.selected!;
        run = () => this.upgradeSelectedGenerator(idx);
      } else {
        hint = up ? `Melhora no nível ${up.nivelJogador}. Cria: ` : 'Gerador no máximo! Cria: ';
        name = CHAINS[gen.chain].name.toLowerCase();
      }
    } else if (cell?.kind === 'tool') {
      if (cell.tool === 'tesoura') {
        title = 'Tesoura';
        hint = 'Arraste num item: vira dois do nível de baixo';
      } else {
        title = 'Coringa';
        hint = 'Arraste num item: junta como se fosse igual';
      }
    } else if (cell?.kind === 'chest') {
      const def = BAUS[cell.chest];
      title = def.nome;
      const price = this.g.chestSkipPrice(this.selected!);
      if (price > 0) {
        hint = `Abre em ${relogio((cell.openAt! - Date.now()) / 1000)} (${cell.contents.length} itens)`;
        kind = 'buy';
        label = `Abrir já ${price}`;
        run = () => this.skipSelectedChest();
      } else hint = `Toque para tirar os itens (${cell.contents.length} dentro)`;
    } else if (cell?.kind === 'item') {
      const def = itemDef(cell.chain, cell.level);
      title = `${def.name} Nv.${cell.level}`;
      if (cell.bubbleUntil) {
        const secs = Math.max(0, Math.ceil((cell.bubbleUntil - Date.now()) / 1000));
        hint = `Bônus na bolha! Estoura em ${secs}s`;
        kind = 'buy';
        label = `Comprar ${this.g.bubblePrice(this.selected!)}`;
        run = () => this.buySelectedBubble();
      } else if (cell.pulga) hint = 'Pulguinha! Junte dois itens aqui do lado e ela vai embora';
      else if (cell.wrapped) hint = 'Embalado: junte um igual em cima';
      else {
        if (cell.level < MAX_LEVEL) {
          hint = 'Junte para criar: ';
          name = itemDef(cell.chain, cell.level + 1).name;
        } else hint = 'Nível máximo!';
        kind = 'sell';
        label = `+${def.sellValue}`;
        run = () => this.sellSelected();
      }
    }
    if (this.turboBtn.getData('livre') !== this.g.turboLiberado()) this.drawTurboButton(); // subiu de nível
    const { tab, title: tt, hint: ht, hintName: hn } = this.info;
    tt.setText(title);
    // aba do tamanho do título, com o "i" na ponta
    tt.setScale(Math.min(1, (BARRA_FIM - 126 - 78) / tt.width));
    const tw = tt.displayWidth + 78;
    tab.clear();
    tab.fillStyle(COR.cianoEscuro, 1).fillRoundedRect(126, BAR_Y - 14, tw, 44, { tl: 18, tr: 18, bl: 0, br: 0 });
    tab.fillStyle(COR.ciano, 1).fillRoundedRect(126, BAR_Y - 16, tw, 42, { tl: 18, tr: 18, bl: 0, br: 0 });
    tab.fillStyle(0xffffff, 1).fillCircle(152, BAR_Y + 4, 13);
    tab.fillStyle(COR.cianoEscuro, 1).fillCircle(152, BAR_Y - 2, 2.6).fillRoundedRect(150, BAR_Y + 2, 4, 9, 2);
    this.setAction(kind, label, run);
    // dica + nome colorido; se não couber numa linha, o nome desce
    const maxW = BARRA_FIM - 146 - (kind === 'none' ? 14 : ACOES[kind].w + 18);
    ht.setStyle({ wordWrap: { width: maxW } }).setText(hint);
    hn.setText(name ? `${name}.` : '');
    if (name && ht.width + hn.width > maxW) {
      ht.setPosition(146, BAR_Y + 38);
      hn.setPosition(146, BAR_Y + 62);
    } else {
      ht.setPosition(146, BAR_Y + 50);
      hn.setPosition(146 + ht.width, BAR_Y + 50);
    }
  }

  /** A pulguinha entra pulando pelo lado. Na primeira vez, um aviso conta como espantar. */
  private pulgaChegou(index: number) {
    const img = this.cellViews[index]?.getData('pulga') as Phaser.GameObjects.Image | undefined;
    if (!img) return;
    const { x, y } = this.cellXY(index);
    img.setVisible(false);
    const p = this.add.image(-40, y - 60, 'pulga').setDisplaySize(52, 52).setDepth(58);
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      duration: 900,
      onUpdate: () => p.setPosition(-40 + (x + 60) * t.v, y - 20 - Math.abs(Math.sin(t.v * Math.PI * 3)) * 90 * (1.2 - t.v)),
      onComplete: () => {
        p.destroy();
        if (img.active) img.setVisible(true);
      },
    });
    const s = this.g.state;
    if (s.seenChapters.includes('dica_pulga')) {
      floatText(this, x, y - 40, 'Pulguinha!', '#ffb38a');
      return;
    }
    s.seenChapters.push('dica_pulga');
    this.time.delayedCall(1000, () => this.queuePopup(() => this.showFleaHint()));
  }

  /** Espantadas por uma junção: saltam para fora da tela. */
  private pulgasForam(cells: number[]) {
    for (const i of cells) {
      const { x, y } = this.cellXY(i);
      const p = this.add.image(x + 20, y - 20, 'pulga').setDisplaySize(48, 48).setDepth(58);
      const dir = x < W / 2 ? -1 : 1;
      this.tweens.add({ targets: p, x: x + dir * 420, angle: dir * 540, duration: 800, ease: 'Sine.In', onComplete: () => p.destroy() });
      this.tweens.add({ targets: p, y: y - 220, duration: 380, yoyo: true, ease: 'Quad.Out' });
      floatText(this, x, y - 30, 'Xô, pulga!', '#c8f7a0');
    }
  }

  private showFleaHint() {
    const { card, close } = popupFrame(this, 'Pulguinha!', 600, 620, () => this.nextPopup(), { cy: 620 });
    const img = this.add.image(0, -120, 'pulga').setDisplaySize(190, 190);
    this.tweens.add({ targets: img, y: -160, duration: 260, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Quad.Out' });
    card.add([this.add.ellipse(0, -28, 150, 26, 0x2b1250, 0.18), img]);
    card.add(plainText(this, 0, 70, 'Uma pulguinha pulou num item e prendeu ele no lugar.\nJunte dois itens numa casa vizinha e ela vai embora!', 25, TXT.texto, 500));
    card.add(button(this, 0, 215, 300, 84, 'Entendi', COR.verde, COR.verdeEscuro, close, 32));
  }

  /** Ficha do caso especial: quem trouxe, o que pede e o prêmio. */
  private showCase(c: CasoDef) {
    const { card, close } = popupFrame(this, 'Caso especial', 640, 780, () => this.nextPopup(), { cy: 630 });
    const quem = PERSONAGENS[c.quem];
    const pac = PATIENTS.find((x) => x.id === c.patientId)!;
    card.add(outlinedText(this, 0, -285, c.titulo, Math.min(36, 1000 / c.titulo.length), '#ffffff', TXT.roxoEscuro));
    const pet = this.add.image(0, -50, pac.sprite).setOrigin(0.5, 1).setDisplaySize(200, 200);
    this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.04, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add([this.add.ellipse(0, -52, 200, 34, 0xcdb8e6, 1), pet]);
    pet.setX(80);
    card.add(avatar(this, -110, -140, c.quem, 144));
    card.add(plainText(this, 0, 0, `${c.pet} veio com ${quem.nome}.\nEnquanto este caso espera, a história não anda.`, 23, TXT.texto, 540));
    card.add(plainText(this, 0, 72, 'Prêmio', 22, TXT.suave, 540));
    const partes = partesDoPremio(c.premio);
    partes.forEach(([tex, txt], k) => {
      const x = (k - (partes.length - 1) / 2) * 150;
      card.add([this.encaixar(this.add.image(x, 140, tex), 84), outlinedText(this, x, 194, txt, 24, '#ffffff', TXT.contorno)]);
    });
    card.add(button(this, 0, 300, 300, 84, 'Vamos lá!', COR.verde, COR.verdeEscuro, close, 32));
  }

  /** O elogio sai do cartão como estrela e voa até o botão de prêmios. */
  private voarElogio() {
    const e = this.add.image(W / 2, 230, 'hud-estrela').setDisplaySize(64, 64).setDepth(75);
    floatText(this, W / 2, 250, 'Elogio!', '#ffe14d');
    flyArc(this, e, this.hud.premiosBtn.x, this.hud.premiosBtn.y, 650, () => {
      e.destroy();
      punch(this, this.hud.premiosBtn);
    }, 250);
  }

  // =============================================================== eventos do jogo

  private onGameEvent(e: GameEvent) {
    if (e.type === 'discovered') {
      if (e.level === 1) return; // itens básicos não abrem pop-up
      this.time.delayedCall(450, () => this.queuePopup(() => this.showNewItem(e.chain, e.level)));
    } else if (e.type === 'levelUp') {
      this.time.delayedCall(900, () => this.queuePopup(() => this.showLevelUp(e.level)));
    } else if (e.type === 'generatorUnlocked') {
      this.time.delayedCall(1200, () => this.queuePopup(() => this.showNewGenerator(e.generator.sprite, e.generator.name)));
    } else if (e.type === 'chapterChanged') {
      // primeiro a faixa do capítulo, depois a cena de conversa (nextPopup cuida disso)
      this.bannerPending = true;
      this.time.delayedCall(1300, () => {
        this.queuePopup(() => mostrarGanho(this, e.premio, `Capítulo ${e.chapter - 1} concluído!`, () => this.nextPopup()));
        this.queuePopup(() => this.showChapterBanner(e.chapter));
      });
    } else if (e.type === 'storyFinished') {
      this.time.delayedCall(1300, () => this.queuePopup(() => mostrarGanho(this, e.premio, 'Fim da história!', () => this.nextPopup())));
    } else if (e.type === 'weekFinished') {
      this.time.delayedCall(1300, () => this.queuePopup(() => mostrarGanho(this, e.premio, 'Semana cumprida!', () => this.nextPopup())));
    } else if (e.type === 'bubbleSpawned') {
      // aparece depois do redesenho do merge
      this.time.delayedCall(60, () => {
        const v = this.cellViews[e.index];
        const { x, y } = this.cellXY(e.index);
        if (v) {
          v.setScale(0);
          this.tweens.add({ targets: v, scale: 1, duration: 420, ease: 'Back.Out' });
        }
        floatText(this, x, y - 30, 'Bônus!', '#bfefff');
      });
    } else if (e.type === 'flashStarted') {
      this.renderOrders();
      som('premio');
      this.toast(`${e.order.petName} trouxe um presente: atenda rápido!`, 1900);
    } else if (e.type === 'flashWon') {
      this.time.delayedCall(700, () => this.queuePopup(() => mostrarGanho(this, e.premio, 'Presente-relâmpago!', () => this.nextPopup())));
    } else if (e.type === 'praised') {
      this.voarElogio();
      if (e.muralCheio) this.time.delayedCall(900, () => this.queuePopup(() => mostrarGanho(this, ELOGIO.premio, 'Mural cheio!', () => this.nextPopup())));
    } else if (e.type === 'caseSolved') {
      this.time.delayedCall(800, () => this.queuePopup(() => mostrarGanho(this, e.caso.premio, 'Caso resolvido!', () => this.nextPopup())));
    } else if (e.type === 'fleaJumped') {
      this.time.delayedCall(80, () => this.pulgaChegou(e.index));
    } else if (e.type === 'fleasGone') {
      this.pulgasForam(e.cells);
    } else if (e.type === 'raceFinished') {
      som('festa');
      this.time.delayedCall(600, () => this.toast(`Corrida do bairro: ${e.lugar}º lugar! Pegue o prêmio.`, 2200));
    } else if (e.type === 'basketPlaced') {
      this.time.delayedCall(1300, () => this.queuePopup(() => this.showNewGenerator('gerador-cesta', 'Cesta de doações', 'Os vizinhos doam itens: não gasta energia')));
    } else if (e.type === 'toolPlaced' || e.type === 'coinPlaced') {
      this.time.delayedCall(80, () => {
        const v = this.cellViews[e.index];
        const { x, y } = this.cellXY(e.index);
        if (v) {
          v.setPosition(x, y - 160).setAlpha(0);
          this.tweens.add({ targets: v, y, alpha: 1, duration: 450, ease: 'Bounce.Out' });
        }
        floatText(this, x, y - 40, e.type === 'coinPlaced' ? 'Moedas!' : e.tool === 'tesoura' ? 'Tesoura!' : 'Coringa!', '#ffe14d');
      });
    } else if (e.type === 'chestPlaced') {
      this.time.delayedCall(80, () => {
        const v = this.cellViews[e.index];
        const { x, y } = this.cellXY(e.index);
        if (v) {
          v.setPosition(x, y - 160).setAlpha(0);
          this.tweens.add({ targets: v, y, alpha: 1, duration: 450, ease: 'Bounce.Out' });
        }
        this.time.delayedCall(420, () => this.sparks.explode(12, x, y));
      });
    } else if (e.type === 'cellsUnlocked') {
      // os caixotes quebram: fumaça e lascas
      this.time.delayedCall(1000, () => {
        for (const i of e.cells) {
          const { x, y } = this.cellXY(i);
          smokeFx(this, x, y);
          this.sparks.explode(8, x, y);
          for (let k = 0; k < 5; k++) {
            const lasca = this.add.rectangle(x, y, 22, 12, 0xe2b67c).setDepth(56).setAngle(Phaser.Math.Between(0, 180));
            const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
            this.tweens.add({ targets: lasca, x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 90 + 50, angle: lasca.angle + 300, alpha: 0, duration: 600, ease: 'Quad.Out', onComplete: () => lasca.destroy() });
          }
        }
      });
    }
  }
}
