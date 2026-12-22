// Capítulo 1: a tela inicial antes da cidade. A estrada do bairro com as seis casas das visitas, o carro
// prateado da Fabrine parado na casa da vez e um minigame só, os Atendimentos.
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import { diaDe } from '../core/dia';
import { caminhoDoCarro, paradaAtual, telaInicial, type Trecho } from '../core/mundo';
import { writeSave } from '../core/save';
import { casosDoCapitulo } from '../data/casos';
import { PARADAS } from '../data/domicilio';
import { CAPITULOS, PERSONAGENS } from '../data/historia';
import { ESCALA_ARTE, FOLHAS } from '../data/mundoCamadas';
import { balaoDoMapa, botaoPremios } from '../ui/botoes';
import { FONT, goTo, hudPill, iconButton, mostrarMoedas, outlinedText, preloadAssets, ribbon } from '../ui/kit';
import { COR, TXT } from '../ui/paleta';
import { som } from '../ui/som';
import { H, W, prepararCamera } from '../ui/tela';
import { abrirPremios } from './PremiosScene';

type Parada = keyof typeof PARADAS;
const NOMES = Object.keys(PARADAS) as Parada[];
const LADO_CARRO = 220; // lado da imagem do carro na tela (o chão embaixo dele é o centro)
const VELOCIDADE_CARRO = 330; // px por segundo
const ALTURA_FABRINE = 118;

const FALAS = [
  'Primeira parada: Dona Lurdes!', 'A coelha do Téo precisa de mim.', 'Cheiro de pão... é a padaria!',
  'Quarto andar, sem elevador!', 'Coragem. É o Seu Raul.', 'Última casa da estrada!',
];

export class DomicilioScene extends Phaser.Scene {
  private g!: Game;
  private carro!: Phaser.GameObjects.Image;
  private fabrine!: Phaser.GameObjects.Sprite;
  private balao?: Phaser.GameObjects.Container;
  private indo = false; // do toque no balão até a tela trocar, ou com o carro andando
  private moedas!: Phaser.GameObjects.Text;
  private alerta!: Phaser.GameObjects.Container;

  constructor() {
    super('domicilio');
  }

  init() {
    this.g = this.registry.get('game');
    this.indo = false;
    this.balao = undefined;
  }

  preload() {
    prepararCamera(this);
    if (this.textures.exists('domicilio')) return;
    const barra = this.add.graphics();
    const txt = this.add.text(W / 2, H / 2 - 50, 'Carregando...', { fontFamily: FONT, fontSize: '30px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0.5);
    this.load.on('progress', (v: number) => {
      barra.clear();
      barra.fillStyle(COR.lavandaMedia, 1).fillRoundedRect(160, H / 2, 400, 26, 13);
      barra.fillStyle(COR.roxo, 1).fillRoundedRect(160, H / 2, Math.max(26, 400 * v), 26, 13);
    });
    this.load.once('complete', () => {
      barra.destroy();
      txt.destroy();
    });
    if (!this.textures.exists('hud-moeda')) preloadAssets(this);
    const base = 'assets/mundo/';
    this.load.image('domicilio', `${base}domicilio.webp`);
    for (const k of ['x-mais', 'y-mais']) this.load.image(`carro-prata-${k}`, `${base}carro-prata-${k}.webp`);
    for (const n of ['fabrine-parada', 'fabrine-acenando']) {
      const f = FOLHAS[n];
      if (!this.textures.exists(`mundo-${n}`)) this.load.spritesheet(`mundo-${n}`, `${base}${n}.webp`, { frameWidth: f.w, frameHeight: f.h });
    }
  }

  create() {
    prepararCamera(this);
    this.cameras.main.fadeIn(260, 243, 231, 254);
    // quem voltou de um save em que o capítulo já passou vai para a cidade
    if (telaInicial(this.g.chapter()) !== 'domicilio') {
      this.scene.start('mundo');
      return;
    }
    this.add.image(W / 2, H / 2, 'domicilio').setScale(1 / ESCALA_ARTE).setDepth(-10);
    this.nuvens();
    const k = paradaAtual(this.g.casosFeitos().done, NOMES.length);
    this.casas(k);
    this.criarCarro(k);
    this.criarHud(k);
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.oferecerPremio() });
    const aoVoltar = () => this.atualizarHud();
    this.events.on(Phaser.Scenes.Events.RESUME, aoVoltar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, aoVoltar));
  }

  // =============================================================== cenário

  /** Sombras de nuvem passando devagar pelo gramado. */
  private nuvens() {
    for (let i = 0; i < 3; i++) {
      const n = this.add.image(Phaser.Math.Between(-200, W), 220 + i * 380, 'fumaca').setTint(0x1c3a2a).setAlpha(0.1).setScale(3.4, 2).setDepth(-9);
      this.tweens.add({ targets: n, x: W + 320, duration: 42000 + i * 9000, onComplete: () => n.setX(-320), repeat: -1, repeatDelay: 0 });
    }
  }

  /** Marca as casas: feita (✓), a da vez (o balão entra quando o carro chega) e as que ainda vêm (cadeado). */
  private casas(atual: number) {
    NOMES.forEach((n, i) => {
      if (i === atual) return;
      const { x, y } = PARADAS[n].alto;
      const c = this.add.container(x, y + 26).setDepth(50);
      const g = this.add.graphics();
      const feita = i < atual;
      g.fillStyle(0x000000, 0.2).fillCircle(0, 4, 27);
      g.fillStyle(0xffffff, 1).fillCircle(0, 0, 27);
      g.fillStyle(feita ? COR.verde : 0xaaa0b9, 1).fillCircle(0, 0, 22);
      if (feita) g.lineStyle(7, 0xffffff, 1).beginPath().moveTo(-10, 1).lineTo(-3, 9).lineTo(11, -8).strokePath();
      else {
        g.lineStyle(5, 0xffffff, 1).beginPath().arc(0, -3, 7, Math.PI, 0).strokePath();
        g.fillStyle(0xffffff, 1).fillRoundedRect(-10, -3, 20, 16, 4);
      }
      c.add(g);
    });
  }

  private criarCarro(k: number) {
    const antes = (this.registry.get('paradaVista') as number | undefined) ?? -1;
    this.registry.set('paradaVista', k);
    const alvo = PARADAS[NOMES[k]];
    this.carro = this.add.image(alvo.carro.x, alvo.carro.y, 'carro-prata-x-mais').setDisplaySize(LADO_CARRO, LADO_CARRO);
    this.fabrine = this.add.sprite(0, 0, 'mundo-fabrine-parada').setOrigin(0.5, 1).setVisible(false);
    if (!this.anims.exists('fabrine-acenando')) this.anims.create({ key: 'fabrine-acenando', frames: this.anims.generateFrameNumbers('mundo-fabrine-acenando', {}), frameRate: 10, repeat: 0 });
    const trechos = caminhoDoCarro(antes < 0 ? null : PARADAS[NOMES[Math.min(antes, k)]].carro, alvo.carro);
    const ultimo = trechos.at(-1);
    if (antes === k || !ultimo) {
      this.virar(caminhoDoCarro(null, alvo.carro).at(-1)!);
      this.carro.setPosition(alvo.carro.x, alvo.carro.y);
      this.chegou(k);
      return;
    }
    this.indo = true;
    const andar = (i: number) => {
      const t = trechos[i];
      if (!t) {
        this.indo = false;
        som('moeda');
        this.chegou(k);
        return;
      }
      this.virar(t);
      this.carro.setPosition(t.de.x, t.de.y);
      this.tweens.add({
        targets: this.carro,
        x: t.para.x,
        y: t.para.y,
        duration: (Phaser.Math.Distance.BetweenPoints(t.de, t.para) / VELOCIDADE_CARRO) * 1000,
        ease: i === trechos.length - 1 ? 'Quad.Out' : 'Linear',
        onComplete: () => andar(i + 1),
      });
    };
    // sacudidinha do motor velho e fumaça no escapamento
    const s = this.carro.scale;
    const motor = this.tweens.add({ targets: this.carro, scaleY: s * 1.02, duration: 110, yoyo: true, repeat: -1 });
    const fumaca = this.time.addEvent({
      delay: 170,
      loop: true,
      callback: () => {
        if (!this.indo) {
          fumaca.remove();
          motor.stop();
          this.carro.setScale(s);
          return;
        }
        const f = this.add.image(this.carro.x, this.carro.y + 6, 'fumaca').setScale(0.12).setAlpha(0.7).setDepth(this.carro.depth - 1);
        this.tweens.add({ targets: f, scale: 0.4, alpha: 0, y: f.y - 26, duration: 800, onComplete: () => f.destroy() });
      },
    });
    andar(0);
  }

  private virar(t: Trecho) {
    this.carro.setTexture(t.para.x > t.de.x ? 'carro-prata-x-mais' : 'carro-prata-y-mais').setDisplaySize(LADO_CARRO, LADO_CARRO).setDepth(10);
  }

  /** A Fabrine desce do carro, acena e o balão da visita aparece em cima da casa. */
  private chegou(k: number) {
    const p = PARADAS[NOMES[k]];
    const lado = p.porta.x < p.carro.x ? -1 : 1;
    this.fabrine.setPosition(p.carro.x + lado * 74, p.carro.y + 26).setDepth(20).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.fabrine, alpha: 1, duration: 200 });
    this.acenar();
    const nome = PERSONAGENS[casosDoCapitulo(1)[k].quem].nome;
    const b = balaoDoMapa(this, Phaser.Math.Clamp(p.alto.x, 120, W - 120), Math.max(p.alto.y + 30, 350), { icone: 'hud-maleta', rotulo: 'Atendimentos', acao: 'atendimentos', alerta: !!this.g.casoPendente() });
    this.balao = b.setDepth(100).setScale(0);
    b.add(outlinedText(this, 0, 54, nome, 22, '#ffffff', TXT.contorno));
    this.tweens.add({ targets: b, scale: 1, duration: 340, ease: 'Back.Out' });
    this.tweens.add({ targets: b, y: b.y - 8, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    b.on('pointerup', () => this.atender());
    for (const o of [this.carro, this.fabrine]) o.setInteractive({ useHandCursor: true, pixelPerfect: false }).on('pointerup', () => this.atender());
    this.falar(FALAS[k]);
  }

  private acenar(depois?: () => void) {
    this.tweens.killTweensOf(this.fabrine);
    this.fabrine.setAlpha(1).setScale(ALTURA_FABRINE / FOLHAS['fabrine-acenando'].h).play('fabrine-acenando');
    this.fabrine.once('animationcomplete', () => {
      const s = ALTURA_FABRINE / FOLHAS['fabrine-parada'].h;
      this.fabrine.setTexture('mundo-fabrine-parada').setScale(s);
      this.tweens.add({ targets: this.fabrine, scaleY: s * 1.02, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      depois?.();
    });
  }

  private falar(texto: string) {
    const f = this.fabrine;
    const t = this.add.text(0, 0, texto, { fontFamily: FONT, fontSize: '22px', color: TXT.texto, fontStyle: 'bold', align: 'center', wordWrap: { width: 230 } }).setOrigin(0.5);
    const bw = t.width + 34;
    const bh = t.height + 24;
    const c = this.add.container(Phaser.Math.Clamp(f.x, bw / 2 + 16, W - bw / 2 - 16), f.y + 22 + bh / 2).setDepth(110);
    const g = this.add.graphics();
    g.fillStyle(COR.roxoBorda, 1).fillRoundedRect(-bw / 2 - 3, -bh / 2 - 3, bw + 6, bh + 6, 22);
    g.fillStyle(0xfff8ec, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 20);
    g.fillTriangle(f.x - c.x - 12, -bh / 2 + 2, f.x - c.x + 12, -bh / 2 + 2, f.x - c.x, -bh / 2 - 16);
    c.add([g, t]).setScale(0);
    this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 3600, duration: 400, onComplete: () => c.destroy() });
  }

  private atender() {
    if (this.indo) return;
    this.indo = true;
    som('toque');
    if (this.balao) this.tweens.add({ targets: this.balao, scale: 0.9, duration: 80, yoyo: true });
    writeSave(this.g.state);
    this.acenar(() => goTo(this, 'board'));
  }

  // =============================================================== topo

  private criarHud(k: number) {
    const d = 200;
    hudPill(this, 52, 52, 170).setDepth(d);
    this.add.image(42, 52, 'hud-moeda').setDisplaySize(62, 62).setDepth(d);
    this.moedas = outlinedText(this, 126, 52, '', 28, TXT.texto, '#ffffff').setDepth(d);
    iconButton(this, 668, 52, 'engrenagem', () => window.dispatchEvent(new CustomEvent('open-menu'))).setDepth(d);
    const { botao, alerta } = botaoPremios(this, 656, 178, () => {
      if (this.indo) return;
      som('toque');
      abrirPremios(this);
    });
    botao.setDepth(d);
    this.alerta = alerta;
    // capítulo e quanto falta para a próxima parada
    const faixa = this.add.container(W / 2 - 40, 134).setDepth(d);
    faixa.add([ribbon(this, 440, 50, COR.ciano, COR.cianoEscuro), outlinedText(this, 0, -2, `Capítulo 1: ${CAPITULOS[0].titulo}`, 25, '#ffffff', TXT.cianoEscuro)]);
    const { done, goal } = this.g.chapterProgress();
    const larg = 340;
    const bg = this.add.graphics();
    bg.fillStyle(COR.noite, 0.65).fillRoundedRect(-larg / 2 - 6, 38, larg + 12, 36, 18);
    bg.fillStyle(COR.verde, 1).fillRoundedRect(-larg / 2, 44, Math.max(24, (larg * done) / goal), 24, 12);
    bg.fillStyle(0xffffff, 0.35).fillRoundedRect(-larg / 2 + 8, 47, Math.max(8, (larg * done) / goal - 16), 6, 3);
    faixa.add([bg, outlinedText(this, 0, 56, `${done} de ${goal} atendimentos  ·  parada ${k + 1} de ${NOMES.length}`, 19, '#ffffff', TXT.contorno)]);
    this.atualizarHud();
  }

  private atualizarHud() {
    mostrarMoedas(this.moedas, this.g.state.coins, 126);
    this.alerta.setVisible(this.g.premios.pendentes().length > 0);
  }

  /** Mostra sozinho o que rendeu enquanto o jogador esteve fora e, uma vez por dia, o presente diário. */
  private oferecerPremio() {
    this.atualizarHud();
    if (this.indo || this.registry.get('trocandoTela')) return;
    if (this.g.state.premios.ausencia.moedas > 0) return abrirPremios(this, 'fora');
    const hoje = diaDe(Date.now());
    if (!this.g.premios.podePegarDiario() || this.g.state.ordersCompleted < 1 || this.registry.get('diarioMostrado') === hoje) return;
    this.registry.set('diarioMostrado', hoje);
    abrirPremios(this, 'diario');
  }
}
