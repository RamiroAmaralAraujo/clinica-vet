// O mascote solto no terreno da clínica: passeia, deita, dorme e brinca com a bola azul e roxa.
// O que ele faz e por onde passa são regras de src/core/mascote.ts; aqui fica só o que aparece na tela.
import * as Phaser from 'phaser';
import { telaDaGrade, type Ponto } from '../core/construcao';
import { caminhoDoMascote, casaLivrePerto, destinoDoPasseio, estaLivre, ladoDaBola, proximaAtividade, rolarBola, sentidoDoPasso, type Atividade, type Livres, type Sentido } from '../core/mascote';
import { CASA } from '../data/construcao';
import { FOLHAS_PERSONAGENS } from '../data/folhasPersonagens';
import { heartsFx } from './fx';
import { FONT } from './kit';
import { ESCALA_MASCOTE, sombra, tocar } from './personagens';

const PASSO = 520; // ms para andar uma casa
const PX_POR_UNIDADE = 31.61; // px do mapa por unidade do mundo
/** Casas que a bola anda numa volta inteira: o contorno dela (0,4 m de diâmetro no modelo, 71 px por metro na tela). */
const VOLTA_DA_BOLA = (Math.PI * 0.4 * 209 * ESCALA_MASCOTE) / (CASA * PX_POR_UNIDADE);

export class MascoteDaCidade {
  readonly sprite: Phaser.GameObjects.Sprite;
  private bola: Phaser.GameObjects.Sprite;
  private casa: Ponto;
  private casaBola: Ponto;
  private giro = 0; // voltas que a bola já deu
  private feito: Atividade | null = null;
  private lado: Sentido = 'xm'; // do último passo
  private deitado = false;
  private naBola = false;
  private ocupado = false; // correndo para a porta: o toque não interrompe
  private relogio?: Phaser.Time.TimerEvent;
  private sonho?: Phaser.Time.TimerEvent;

  /**
   * `livres` diz as casas livres do terreno naquele momento; `fundo` dá a profundidade de quem está num ponto.
   * `podeTocar` é falso enquanto o jogador arrasta o mapa.
   */
  constructor(
    private cena: Phaser.Scene,
    onde: Ponto,
    private livres: () => Livres,
    private fundo: (p: Ponto) => number,
    podeTocar: () => boolean,
  ) {
    const l = livres();
    this.casa = casaLivrePerto(l, onde) ?? onde;
    this.casaBola = destinoDoPasseio(l, this.casa, Math.random(), 2, 3);
    const p = this.meio(this.casaBola);
    this.bola = cena.add.sprite(p.x, p.y, 'mundo-bola-mascote').setScale(ESCALA_MASCOTE).setOrigin(0.5, FOLHAS_PERSONAGENS['bola-mascote'].pe);
    const m = this.meio(this.casa);
    this.sprite = tocar(cena.add.sprite(m.x, m.y, 'mundo-mascote-abanando').setScale(ESCALA_MASCOTE), 'mascote-abanando');
    this.ordenar();
    sombra(cena, this.bola, 24, 9);
    sombra(cena, this.sprite, 46, 13);
    const f = FOLHAS_PERSONAGENS['mascote-abanando'];
    // o quadro é bem maior que o corpo: só o meio dele responde ao toque
    this.sprite.setInteractive(new Phaser.Geom.Rectangle(f.w * 0.15, f.h * 0.15, f.w * 0.7, f.h * 0.75), Phaser.Geom.Rectangle.Contains).on('pointerup', () => podeTocar() && this.carinho());
    void this.rotina(true);
  }

  /** O terreno mudou (reforma): se puseram algo em cima dele ou da bola, os dois vão para a casa livre mais perto. */
  refazer() {
    const l = this.livres();
    if (!estaLivre(l, this.casaBola)) this.porBola(casaLivrePerto(l, this.casaBola) ?? this.casaBola);
    if (estaLivre(l, this.casa) && !this.naBola) return;
    this.parar();
    this.casa = casaLivrePerto(l, this.casa) ?? this.casa;
    void (async () => {
      await this.pular(this.meio(this.casa));
      void this.rotina(true);
    })();
  }

  /** Corre até a casa `c`, sobe na bola e comemora. */
  festejar(c: Ponto) {
    this.parar();
    this.ocupado = true;
    const l = this.livres();
    this.porBola(casaLivrePerto(l, c) ?? c);
    void (async () => {
      const rota = ladoDaBola(l, this.casa, this.casaBola);
      if (rota) await this.andar(rota, 0.5);
      this.ocupado = false;
      await this.equilibrar(6000);
      void this.rotina();
    })();
  }

  // ---------------------------------------------------------------- a rotina

  /** Uma atividade depois da outra, para sempre. Quem interrompe chama parar() e começa outra rotina. */
  private async rotina(espera = false) {
    if (espera) await this.descansar(Phaser.Math.Between(900, 2200));
    for (;;) {
      const a = proximaAtividade(this.feito, Math.random());
      if (a !== 'dormir') await this.levantar();
      if (a === 'passear') await this.passear();
      else if (a === 'deitar') await this.deitar(Phaser.Math.Between(5000, 9000));
      else if (a === 'dormir') await this.dormir(Phaser.Math.Between(9000, 16000));
      else await this.brincar();
      this.feito = a;
    }
  }

  private async passear() {
    const l = this.semBola();
    await this.andar(caminhoDoMascote(l, this.casa, destinoDoPasseio(l, this.casa, Math.random())));
    await this.descansar(Phaser.Math.Between(1200, 3000));
  }

  private async deitar(ms: number) {
    this.deitado = true;
    tocar(this.sprite, 'mascote-deitando');
    await this.fimDaAnimacao();
    tocar(this.sprite, 'mascote-deitado');
    await this.espera(ms);
  }

  private async dormir(ms: number) {
    tocar(this.sprite, 'mascote-dormindo');
    this.sonho = this.cena.time.addEvent({ delay: 1100, loop: true, callback: () => this.soltarZ() });
    await this.espera(ms);
    this.sonho.remove();
  }

  private async levantar() {
    if (!this.deitado) return;
    tocar(this.sprite, 'mascote-deitando').playReverse('mascote-deitando');
    await this.fimDaAnimacao();
    this.deitado = false;
    await this.descansar(700);
  }

  /** Chama a bola para brincar, empurra, corre atrás e, no fim, sobe nela. */
  private async brincar() {
    for (let k = Phaser.Math.Between(2, 3); k > 0; k--) {
      const l = this.livres();
      const rota = ladoDaBola(l, this.casa, this.casaBola);
      if (!rota) return this.passear(); // a bola ficou cercada
      await this.andar(rota, 0.62);
      this.olharPara(this.casaBola);
      tocar(this.sprite, 'mascote-brincando');
      await this.espera(1500);
      const r = rolarBola(l, this.casaBola, this.casa, Math.random());
      if (r) await this.rolar(r);
    }
    const rota = ladoDaBola(this.livres(), this.casa, this.casaBola);
    if (!rota) return;
    await this.andar(rota, 0.62);
    await this.equilibrar(Phaser.Math.Between(4500, 7000));
  }

  /** Em cima da bola: ela amassa um pouquinho e ele se inclina para manter o equilíbrio. */
  private async equilibrar(ms: number) {
    const m = this.sprite;
    const chao = this.casa;
    this.naBola = true;
    tocar(m, 'mascote-brincando');
    await this.pular(this.meio(this.casaBola));
    this.bola.setVisible(false);
    tocar(m.setFlipX(false).setAngle(-2), 'mascote-bola');
    heartsFx(this.cena, m.x, m.y - 50, 4);
    this.cena.tweens.add({ targets: m, scaleY: ESCALA_MASCOTE * 0.97, scaleX: ESCALA_MASCOTE * 1.02, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.cena.tweens.add({ targets: m, angle: 2.5, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    await this.espera(ms);
    this.descer();
    await this.pular(this.meio(chao));
    await this.descansar(900);
  }

  private descer() {
    this.cena.tweens.killTweensOf(this.sprite);
    this.sprite.setAngle(0).setScale(ESCALA_MASCOTE);
    this.bola.setVisible(true);
    this.naBola = false;
    tocar(this.sprite, 'mascote-abanando');
  }

  /** Toque: corações e um pulinho; dormindo ou deitado, ele acorda e levanta. */
  private carinho() {
    const m = this.sprite;
    heartsFx(this.cena, m.x, m.y - 40, 5);
    if (this.ocupado || this.naBola) return;
    this.parar();
    void (async () => {
      await this.levantar();
      tocar(m, 'mascote-abanando');
      await this.pular(this.meio(this.casa));
      this.feito = null;
      void this.rotina(true);
    })();
  }

  // ---------------------------------------------------------------- movimentos

  /** Interrompe o que ele estiver fazendo: as esperas pendentes nunca terminam e a rotina antiga fica para trás. */
  private parar() {
    this.relogio?.remove();
    this.sonho?.remove();
    this.cena.tweens.killTweensOf([this.sprite, this.bola]);
    this.sprite.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
    if (this.naBola) this.descer();
    // a bola que estava rolando para onde ia parar
    this.porBola(this.casaBola);
    this.ocupado = false;
  }

  private espera(ms: number) {
    return new Promise<void>((ok) => (this.relogio = this.cena.time.delayedCall(ms, ok)));
  }

  private fimDaAnimacao() {
    return new Promise<void>((ok) => this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ok()));
  }

  private async descansar(ms: number) {
    tocar(this.sprite, 'mascote-abanando');
    await this.espera(ms);
  }

  /** Anda de casa em casa; `ritmo` menor que 1 é correndo. */
  private async andar(rota: Ponto[], ritmo = 1) {
    for (const c of rota) {
      const alvo = this.meio(c);
      const dist = Phaser.Math.Distance.BetweenPoints(this.sprite, alvo);
      if (dist < 2) continue;
      if (c.x !== this.casa.x || c.y !== this.casa.y) {
        const s = sentidoDoPasso(this.casa, c);
        tocar(this.sprite.setFlipX(false), `mascote-andando-${s}`);
        this.sprite.anims.timeScale = 1 / ritmo;
        this.casa = c;
        this.lado = s;
      }
      await new Promise<void>((ok) =>
        this.cena.tweens.add({ targets: this.sprite, x: alvo.x, y: alvo.y, duration: PASSO * ritmo, onUpdate: () => this.ordenar(), onComplete: () => ok() }),
      );
    }
    this.sprite.anims.timeScale = 1;
    // as folhas paradas olham para -x: quem vinha para a direita da tela fica espelhado
    this.sprite.setFlipX(this.lado === 'xp' || this.lado === 'ym');
  }

  private olharPara(c: Ponto) {
    this.sprite.setFlipX(this.meio(c).x > this.sprite.x);
  }

  private async pular(alvo: Ponto) {
    const m = this.sprite;
    const de = { x: m.x, y: m.y };
    await new Promise<void>((ok) =>
      this.cena.tweens.add({
        targets: { t: 0 },
        t: 1,
        duration: 320,
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          m.setPosition(Phaser.Math.Linear(de.x, alvo.x, t), Phaser.Math.Linear(de.y, alvo.y, t) - Math.sin(Math.PI * t) * 16);
        },
        onComplete: () => ok(),
      }),
    );
    this.ordenar();
  }

  /** A bola rola sem escorregar: o desenho gira junto com o caminho andado. */
  private rolar(r: { sentido: Sentido; fim: Ponto; casas: number }) {
    const de = this.meio(this.casaBola);
    const ate = this.meio(r.fim);
    const volta = this.giro;
    // a folha mostra a bola rolando para -x: para trás é ao contrário e, no outro eixo, espelhada
    const tras = r.sentido === 'xp' || r.sentido === 'yp' ? -1 : 1;
    this.bola.setFlipX(r.sentido === 'ym' || r.sentido === 'yp');
    this.casaBola = r.fim;
    return new Promise<void>((ok) =>
      this.cena.tweens.add({
        targets: this.bola,
        x: { from: de.x, to: ate.x },
        y: { from: de.y, to: ate.y },
        duration: 420 + r.casas * 260,
        ease: 'Quad.Out',
        onUpdate: () => {
          const andou = Phaser.Math.Distance.BetweenPoints(this.bola, de) / Math.max(1, Phaser.Math.Distance.BetweenPoints(ate, de));
          this.giro = volta + (tras * andou * r.casas) / VOLTA_DA_BOLA;
          const n = FOLHAS_PERSONAGENS['bola-mascote'].quadros;
          this.bola.setFrame(Phaser.Math.Wrap(Math.floor(this.giro * n), 0, n));
          this.ordenar();
        },
        onComplete: () => ok(),
      }),
    );
  }

  private porBola(c: Ponto) {
    this.casaBola = c;
    const p = this.meio(c);
    this.bola.setPosition(p.x, p.y);
    this.ordenar();
  }

  private soltarZ() {
    const m = this.sprite;
    const lado = m.flipX ? 1 : -1;
    const z = this.cena.add.text(m.x + lado * 20, m.y - 26, 'z', { fontFamily: FONT, fontSize: '20px', color: '#ffffff', fontStyle: 'bold', stroke: '#6a4fa0', strokeThickness: 4 }).setOrigin(0.5).setDepth(m.depth + 0.3).setScale(0.6);
    this.cena.tweens.add({ targets: z, x: z.x + lado * 12, y: z.y - 34, scale: 1.15, alpha: { from: 1, to: 0 }, duration: 1900, ease: 'Sine.Out', onComplete: () => z.destroy() });
  }

  private ordenar() {
    this.bola.setDepth(this.fundo(this.bola));
    this.sprite?.setDepth(this.fundo(this.sprite) + (this.naBola ? 0.2 : 0));
  }

  private semBola(): Livres {
    const l = this.livres();
    if (l[this.casaBola.y]) l[this.casaBola.y][this.casaBola.x] = false;
    return l;
  }

  private meio(c: Ponto) {
    return telaDaGrade(c.x + 0.5, c.y + 0.5);
  }
}
