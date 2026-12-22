// O mascote e o Toninho soltos no terreno da clínica: passeiam, deitam, dormem, brincam com a bola azul e roxa e um com o outro.
// O que fazem e por onde passam são regras de src/core/mascote.ts; aqui fica só o que aparece na tela.
import * as Phaser from 'phaser';
import { telaDaGrade, type Ponto } from '../core/construcao';
import {
  aoLadoDoAmigo, caminhoDoMascote, casaLivrePerto, destinoDoPasseio, estaLivre, ladoDaBola, passeioAteOAmigo, pegaPega, proximaAtividade, proximaBrincadeira, rolarBola, sentidoDoPasso,
  type Atividade, type Brincadeira, type Livres, type Sentido,
} from '../core/mascote';
import { CASA } from '../data/construcao';
import type { Fujao } from '../data/fuga';
import { FOLHAS_PERSONAGENS } from '../data/folhasPersonagens';
import { heartsFx } from './fx';
import { FONT } from './kit';
import { ESCALA_MASCOTE, sombra, tocar } from './personagens';

const PASSO = 520; // ms para andar uma casa
const PX_POR_UNIDADE = 31.61; // px do mapa por unidade do mundo
/** Casas que a bola anda numa volta inteira: o contorno dela (0,4 m de diâmetro no modelo, 71 px por metro na tela). */
const VOLTA_DA_BOLA = (Math.PI * 0.4 * 209 * ESCALA_MASCOTE) / (CASA * PX_POR_UNIDADE);

const meio = (c: Ponto) => telaDaGrade(c.x + 0.5, c.y + 0.5);

/** A bola do terreno: uma só, dividida entre os dois. */
class Bola {
  readonly sprite: Phaser.GameObjects.Sprite;
  private giro = 0; // voltas que já deu
  /** Quem está brincando com ela. */
  dono: CaoDaCidade | null = null;

  constructor(private cena: Phaser.Scene, public casa: Ponto, private fundo: (p: Ponto) => number) {
    this.sprite = cena.add.sprite(0, 0, 'mundo-bola-mascote').setScale(ESCALA_MASCOTE).setOrigin(0.5, FOLHAS_PERSONAGENS['bola-mascote'].pe);
    this.por(casa);
    sombra(cena, this.sprite, 24, 9);
  }

  por(c: Ponto) {
    this.casa = c;
    const p = meio(c);
    this.cena.tweens.killTweensOf(this.sprite);
    this.sprite.setPosition(p.x, p.y);
    this.ordenar();
  }

  private ordenar() {
    this.sprite.setDepth(this.fundo(this.sprite));
  }

  /** Rola sem escorregar: o desenho gira junto com o caminho andado. */
  rolar(r: { sentido: Sentido; fim: Ponto; casas: number }) {
    const de = meio(this.casa);
    const ate = meio(r.fim);
    const volta = this.giro;
    // a folha mostra a bola rolando para -x: para trás é ao contrário e, no outro eixo, espelhada
    const tras = r.sentido === 'xp' || r.sentido === 'yp' ? -1 : 1;
    this.sprite.setFlipX(r.sentido === 'ym' || r.sentido === 'yp');
    this.casa = r.fim;
    return new Promise<void>((ok) =>
      this.cena.tweens.add({
        targets: this.sprite,
        x: { from: de.x, to: ate.x },
        y: { from: de.y, to: ate.y },
        duration: 420 + r.casas * 260,
        ease: 'Quad.Out',
        onUpdate: () => {
          const andou = Phaser.Math.Distance.BetweenPoints(this.sprite, de) / Math.max(1, Phaser.Math.Distance.BetweenPoints(ate, de));
          this.giro = volta + (tras * andou * r.casas) / VOLTA_DA_BOLA;
          const n = FOLHAS_PERSONAGENS['bola-mascote'].quadros;
          this.sprite.setFrame(Phaser.Math.Wrap(Math.floor(this.giro * n), 0, n));
          this.ordenar();
        },
        onComplete: () => ok(),
      }),
    );
  }
}

export class CaoDaCidade {
  readonly sprite: Phaser.GameObjects.Sprite;
  casa: Ponto;
  /** Fugiu do quarteirão: não está no terreno. */
  fora = false;
  amigo?: CaoDaCidade;
  /** Os dois estavam brincando juntos e este parou: avisa a dupla. */
  aoParar?: () => void;
  private feito: Atividade | null = null;
  private lado: Sentido = 'xm'; // do último passo
  private deitado = false;
  private naBola = false;
  private ocupado = false; // correndo para a porta ou fugindo: o toque não interrompe
  private relogio?: Phaser.Time.TimerEvent;
  private sonho?: Phaser.Time.TimerEvent;

  /**
   * `terreno` diz as casas livres naquele momento; `fundo` dá a profundidade de quem está num ponto.
   * `podeTocar` é falso enquanto o jogador arrasta o mapa.
   */
  constructor(
    private cena: Phaser.Scene,
    readonly nome: Fujao,
    onde: Ponto,
    readonly bola: Bola,
    private terreno: () => Livres,
    private fundo: (p: Ponto) => number,
    podeTocar: () => boolean,
  ) {
    this.casa = casaLivrePerto(terreno(), onde) ?? onde;
    const m = this.meio(this.casa);
    this.sprite = tocar(cena.add.sprite(m.x, m.y, `mundo-${nome}-abanando`).setScale(ESCALA_MASCOTE), `${nome}-abanando`);
    this.ordenar();
    sombra(cena, this.sprite, 46, 13);
    const f = FOLHAS_PERSONAGENS[`${nome}-abanando`];
    // o quadro é bem maior que o corpo: só o meio dele responde ao toque
    this.sprite.setInteractive(new Phaser.Geom.Rectangle(f.w * 0.15, f.h * 0.15, f.w * 0.7, f.h * 0.75), Phaser.Geom.Rectangle.Contains).on('pointerup', () => podeTocar() && this.carinho());
  }

  /** Casas livres para ele: a do amigo não conta. */
  private livres(): Livres {
    const l = this.terreno();
    const a = this.amigo;
    if (a && !a.fora && l[a.casa.y]) l[a.casa.y][a.casa.x] = false;
    return l;
  }

  /** Começa a cuidar da própria vida. */
  viver() {
    if (!this.fora) void this.rotina(true);
  }

  /** Pode ser chamado para brincar: está no terreno e não está ocupado. */
  get disponivel() {
    return !this.fora && !this.ocupado && !this.naBola;
  }

  /** O terreno mudou (reforma): se puseram algo em cima dele, vai para a casa livre mais perto. */
  refazer() {
    const l = this.livres();
    if (this.fora || (estaLivre(l, this.casa) && !this.naBola)) return;
    this.parar();
    this.casa = casaLivrePerto(l, this.casa) ?? this.casa;
    void (async () => {
      await this.pular(this.meio(this.casa));
      void this.rotina(true);
    })();
  }

  /** Corre até a casa `c`, sobe na bola e comemora. */
  festejar(c: Ponto) {
    if (this.fora) return;
    this.parar();
    this.ocupado = true;
    const l = this.livres();
    this.bola.por(casaLivrePerto(l, c) ?? c);
    this.bola.dono = this;
    void (async () => {
      const rota = ladoDaBola(l, this.casa, this.bola.casa);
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
      else if (this.bola.dono && this.bola.dono !== this) await this.passear();
      else {
        this.bola.dono = this;
        await this.brincar();
        this.bola.dono = null;
      }
      this.feito = a;
    }
  }

  private async passear() {
    const l = this.semBola();
    const a = this.amigo;
    const para = a && !a.fora && Math.random() < 0.6 ? passeioAteOAmigo(l, this.casa, a.casa, Math.random()) : destinoDoPasseio(l, this.casa, Math.random());
    await this.andar(caminhoDoMascote(l, this.casa, para));
    await this.descansar(Phaser.Math.Between(1200, 3000));
  }

  async deitar(ms: number) {
    this.deitado = true;
    tocar(this.sprite, `${this.nome}-deitando`);
    await this.fimDaAnimacao();
    tocar(this.sprite, `${this.nome}-deitado`);
    await this.espera(ms);
  }

  async dormir(ms: number) {
    tocar(this.sprite, `${this.nome}-dormindo`);
    this.sonho = this.cena.time.addEvent({ delay: 1100, loop: true, callback: () => this.soltarZ() });
    await this.espera(ms);
    this.sonho.remove();
  }

  async levantar() {
    if (!this.deitado) return;
    tocar(this.sprite, `${this.nome}-deitando`).playReverse(`${this.nome}-deitando`);
    await this.fimDaAnimacao();
    this.deitado = false;
    await this.descansar(700);
  }

  /** Chama a bola para brincar, empurra, corre atrás e, no fim, o mascote sobe nela. */
  private async brincar() {
    for (let k = Phaser.Math.Between(2, 3); k > 0; k--) {
      const l = this.livres();
      const rota = ladoDaBola(l, this.casa, this.bola.casa);
      if (!rota) return this.passear(); // a bola ficou cercada
      await this.andar(rota, 0.62);
      await this.empurrar();
    }
    if (this.nome !== 'mascote') return void (await this.descansar(900));
    const rota = ladoDaBola(this.livres(), this.casa, this.bola.casa);
    if (!rota) return;
    await this.andar(rota, 0.62);
    await this.equilibrar(Phaser.Math.Between(4500, 7000));
  }

  /** Reverência de brincar para a bola e um empurrão nela. */
  async empurrar() {
    this.olharPara(this.bola.casa);
    tocar(this.sprite, `${this.nome}-brincando`);
    await this.espera(1500);
    const r = rolarBola(this.livres(), this.bola.casa, this.casa, Math.random());
    if (r) await this.bola.rolar(r);
  }

  /** Em cima da bola: ela amassa um pouquinho e ele se inclina para manter o equilíbrio. */
  private async equilibrar(ms: number) {
    const m = this.sprite;
    const chao = this.casa;
    this.naBola = true;
    tocar(m, `${this.nome}-brincando`);
    await this.pular(this.meio(this.bola.casa));
    this.bola.sprite.setVisible(false);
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
    this.bola.sprite.setVisible(true);
    this.naBola = false;
    tocar(this.sprite, `${this.nome}-abanando`);
  }

  /** Toque: corações e um pulinho; dormindo ou deitado, ele acorda e levanta. */
  private carinho() {
    const m = this.sprite;
    heartsFx(this.cena, m.x, m.y - 40, 5);
    if (this.fora || this.ocupado || this.naBola) return;
    this.parar();
    void (async () => {
      await this.levantar();
      tocar(m, `${this.nome}-abanando`);
      await this.pular(this.meio(this.casa));
      this.feito = null;
      void this.rotina(true);
    })();
  }

  // ---------------------------------------------------------------- movimentos

  /** Interrompe o que ele estiver fazendo: as esperas pendentes nunca terminam e a rotina antiga fica para trás. */
  parar() {
    this.relogio?.remove();
    this.sonho?.remove();
    this.cena.tweens.killTweensOf(this.sprite);
    this.sprite.anims.timeScale = 1;
    this.sprite.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
    if (this.naBola) this.descer();
    // a bola que estava rolando para onde ia parar
    if (this.bola.dono === this) {
      this.bola.por(this.bola.casa);
      this.bola.dono = null;
    }
    this.ocupado = false;
    const avisar = this.aoParar;
    this.aoParar = undefined;
    avisar?.();
  }

  espera(ms: number) {
    return new Promise<void>((ok) => (this.relogio = this.cena.time.delayedCall(ms, ok)));
  }

  private fimDaAnimacao() {
    return new Promise<void>((ok) => this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ok()));
  }

  async descansar(ms: number) {
    tocar(this.sprite, `${this.nome}-abanando`);
    await this.espera(ms);
  }

  /** Anda de casa em casa; `ritmo` menor que 1 é correndo. */
  async andar(rota: Ponto[], ritmo = 1) {
    for (const c of rota) {
      const alvo = this.meio(c);
      const dist = Phaser.Math.Distance.BetweenPoints(this.sprite, alvo);
      if (dist < 2) continue;
      if (c.x !== this.casa.x || c.y !== this.casa.y) {
        const s = sentidoDoPasso(this.casa, c);
        tocar(this.sprite.setFlipX(false), `${this.nome}-andando-${s}`);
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

  olharPara(c: Ponto) {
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

  private soltarZ() {
    const m = this.sprite;
    const lado = m.flipX ? 1 : -1;
    const z = this.cena.add.text(m.x + lado * 20, m.y - 26, 'z', { fontFamily: FONT, fontSize: '20px', color: '#ffffff', fontStyle: 'bold', stroke: '#6a4fa0', strokeThickness: 4 }).setOrigin(0.5).setDepth(m.depth + 0.3).setScale(0.6);
    this.cena.tweens.add({ targets: z, x: z.x + lado * 12, y: z.y - 34, scale: 1.15, alpha: { from: 1, to: 0 }, duration: 1900, ease: 'Sine.Out', onComplete: () => z.destroy() });
  }

  private ordenar() {
    this.sprite.setDepth(this.fundo(this.sprite) + (this.naBola ? 0.2 : 0));
  }

  private semBola(): Livres {
    const l = this.livres();
    const b = this.bola.casa;
    if (l[b.y]) l[b.y][b.x] = false;
    return l;
  }

  private meio(c: Ponto) {
    return meio(c);
  }

  // ---------------------------------------------------------------- a fuga

  /** Corre até a calçada e some rua afora. */
  async fugir(saida: Ponto) {
    this.parar();
    this.ocupado = true;
    await this.levantar();
    const l = this.livres();
    await this.andar(caminhoDoMascote(l, this.casa, casaLivrePerto(l, saida) ?? this.casa), 0.45);
    const m = this.sprite;
    tocar(m.setFlipX(false), `${this.nome}-andando-xm`);
    m.anims.timeScale = 2.2;
    const de = { x: m.x, y: m.y };
    const [a, b] = [meio({ x: 0, y: 0 }), meio({ x: -1, y: 0 })];
    await new Promise<void>((ok) => this.cena.tweens.add({ targets: m, x: de.x + (b.x - a.x) * 6, y: de.y + (b.y - a.y) * 6, duration: 1300, onUpdate: () => this.ordenar(), onComplete: () => ok() }));
    this.sumir();
  }

  /** Não está no terreno. */
  sumir() {
    this.parar();
    this.fora = true;
    this.deitado = false;
    this.sprite.setVisible(false).disableInteractive();
  }

  /** Voltou para casa: entra pela calçada, faz festa e segue a vida. */
  voltar(entrada: Ponto) {
    const l = this.livres();
    this.fora = false;
    this.casa = casaLivrePerto(l, entrada) ?? this.casa;
    const p = meio(this.casa);
    this.sprite.setPosition(p.x, p.y).setVisible(true).setInteractive();
    this.ordenar();
    this.feito = null;
    void this.rotina(true);
  }
}

// ---------------------------------------------------------------- os dois juntos

/** Os cães do terreno. Com o Toninho, a cada pouco um chama o outro para brincar. */
export class CaesDaCidade {
  readonly todos: CaoDaCidade[];
  private readonly bola: Bola;
  private antes: Brincadeira | null = null;
  private brincando = false;
  private espera = 0;

  constructor(
    private cena: Phaser.Scene,
    onde: Ponto,
    private livres: () => Livres,
    fundo: (p: Ponto) => number,
    podeTocar: () => boolean,
    temToninho: boolean,
    /** Quem está solto pela cidade. */
    fujao: Fujao | null,
  ) {
    const l = livres();
    const casa = casaLivrePerto(l, onde) ?? onde;
    this.bola = new Bola(cena, destinoDoPasseio(l, casa, Math.random(), 2, 3), fundo);
    const novo = (nome: Fujao, c: Ponto) => new CaoDaCidade(cena, nome, c, this.bola, livres, fundo, podeTocar);
    this.todos = [novo('mascote', casa)];
    if (temToninho) {
      const b = novo('toninho', aoLadoDoAmigo(l, casa, casa)?.at(-1) ?? destinoDoPasseio(l, casa, 0.5, 1, 2));
      [this.todos[0].amigo, b.amigo] = [b, this.todos[0]];
      this.todos.push(b);
    }
    for (const c of this.todos) {
      if (c.nome === fujao) c.sumir();
      else c.viver();
    }
    this.descanso(4000, 8000);
    cena.time.addEvent({ delay: 1000, loop: true, callback: () => this.talvezBrincar() });
  }

  cao(nome: Fujao) {
    return this.todos.find((c) => c.nome === nome);
  }

  /** O terreno mudou: quem ficou embaixo de alguma coisa sai de lá, e a bola também. */
  refazer() {
    const l = this.livres();
    if (!estaLivre(l, this.bola.casa)) this.bola.por(casaLivrePerto(l, this.bola.casa) ?? this.bola.casa);
    for (const c of this.todos) c.refazer();
  }

  festejar(c: Ponto) {
    this.todos[0].festejar(c);
  }

  private descanso(min: number, max: number) {
    this.espera = this.cena.time.now + Phaser.Math.Between(min, max);
  }

  private talvezBrincar() {
    const [a, b] = this.todos;
    if (!b || this.brincando || this.cena.time.now < this.espera || !a.disponivel || !b.disponivel) return;
    this.brincando = true;
    for (const c of this.todos) c.parar();
    // um toque (ou uma fuga) em qualquer um dos dois acaba com a brincadeira, e o outro volta à rotina dele
    a.aoParar = () => this.acabou(b);
    b.aoParar = () => this.acabou(a);
    void this.brincar(a, b);
  }

  private acabou(outro: CaoDaCidade) {
    this.brincando = false;
    this.descanso(9000, 16000);
    outro.aoParar = undefined;
    if (!outro.disponivel) return;
    outro.parar();
    outro.viver();
  }

  private async brincar(a: CaoDaCidade, b: CaoDaCidade) {
    await Promise.all([a.levantar(), b.levantar()]);
    this.antes = proximaBrincadeira(this.antes, Math.random());
    const jogos = { pegapega: this.pegapega, bola: this.bolaADois, carinho: this.carinho, soneca: this.soneca };
    await jogos[this.antes].call(this, a, b);
    a.aoParar = b.aoParar = undefined;
    this.brincando = false;
    this.descanso(9000, 18000);
    a.viver();
    b.viver();
  }

  /** Um do lado do outro, frente a frente. */
  private async juntar(a: CaoDaCidade, b: CaoDaCidade, ritmo = 0.62) {
    const rota = aoLadoDoAmigo(this.livres(), b.casa, a.casa);
    if (rota) await b.andar(rota, ritmo);
    a.olharPara(b.casa);
    b.olharPara(a.casa);
    return !!rota;
  }

  private coracoes(...caes: CaoDaCidade[]) {
    for (const c of caes) heartsFx(this.cena, c.sprite.x, c.sprite.y - 44, 3);
  }

  /** Reverência de brincar de um para o outro. */
  private async convite(a: CaoDaCidade, b: CaoDaCidade, ms = 1300) {
    for (const c of [a, b]) tocar(c.sprite, `${c.nome}-brincando`);
    await a.espera(ms);
  }

  private async pegapega(a: CaoDaCidade, b: CaoDaCidade) {
    await this.juntar(a, b);
    await this.convite(a, b);
    for (let k = 0; k < 3; k++) {
      const [foge, pega] = k % 2 ? [b, a] : [a, b];
      const r = pegaPega(this.livres(), foge.casa, pega.casa, Math.random());
      if (!r) break;
      await Promise.all([foge.andar(r.foge, 0.5), pega.espera(260).then(() => pega.andar(r.pega, 0.46))]);
      foge.olharPara(pega.casa);
      pega.olharPara(foge.casa);
      await this.convite(foge, pega, 900);
    }
    this.coracoes(a, b);
    await Promise.all([a.descansar(1400), b.descansar(1400)]);
  }

  private async bolaADois(a: CaoDaCidade, b: CaoDaCidade) {
    for (let k = 0; k < 4; k++) {
      const [vai, olha] = k % 2 ? [b, a] : [a, b];
      const rota = ladoDaBola(this.livres(), vai.casa, this.bola.casa);
      if (!rota) break;
      this.bola.dono = vai;
      tocar(olha.sprite, `${olha.nome}-abanando`);
      await vai.andar(rota, 0.55);
      olha.olharPara(vai.casa);
      await vai.empurrar();
      this.bola.dono = null;
    }
    this.coracoes(a, b);
    await Promise.all([a.descansar(1200), b.descansar(1200)]);
  }

  private async carinho(a: CaoDaCidade, b: CaoDaCidade) {
    await this.juntar(a, b);
    for (const c of [a, b]) tocar(c.sprite, `${c.nome}-abanando`);
    this.coracoes(a, b);
    await a.espera(1600);
    await this.convite(a, b, 1600);
    this.coracoes(a, b);
    await Promise.all([a.descansar(1500), b.descansar(1500)]);
  }

  private async soneca(a: CaoDaCidade, b: CaoDaCidade) {
    await this.juntar(a, b, 1);
    await Promise.all([a.deitar(1500), b.espera(500).then(() => b.deitar(1500))]);
    await Promise.all([a.dormir(12000), b.dormir(12000)]);
    await Promise.all([a.levantar(), b.levantar()]);
    this.coracoes(a, b);
  }
}
