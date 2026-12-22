// Regras do Caça-bugs (sem Phaser): eles entram pela direita e comem a linha de código até o começo.
import { BUGS, CACA, type CfgBugs, type TipoBug } from '../data/bugs';
import { pick, seeded, type Rng } from './rng';

export interface Bug {
  id: number;
  tipo: TipoBug;
  linha: number;
  /** 1 = acabou de entrar pela direita; 0 = comeu a linha inteira. */
  x: number;
  vida: number;
  filhote: boolean;
}

export type EventoBug =
  | { tipo: 'entrou'; bug: Bug }
  | { tipo: 'saiu'; bug: Bug } // a borboleta foi embora sozinha
  | { tipo: 'estragou'; bug: Bug }
  | { tipo: 'acordou' };

export type Toque =
  | { tipo: 'pegou'; bug: Bug; filhotes: Bug[]; caneca: boolean }
  | { tipo: 'trincou'; bug: Bug }
  | { tipo: 'engano'; bug: Bug };

export class CacaBugs {
  readonly bugs: Bug[] = [];
  /** Linhas estragadas. */
  estragos = 0;
  vidas = CACA.vidas;
  pegos = 0;
  seguidos = 0;
  melhor = 0;
  /** Bugs que já contaram para a caneca atual, e canecas cheias esperando. */
  gole = 0;
  canecas = 0;
  /** Segundos que faltam para eles acordarem do café. */
  congelado = 0;
  entraram = 0;
  private espera = 0.5;
  private proximo = 1;
  private readonly rng: Rng;

  constructor(readonly cfg: CfgBugs, semente: number) {
    this.rng = seeded(semente * 7411 + 19);
  }

  get perdeu(): boolean {
    return this.estragos >= this.vidas;
  }
  get acabou(): boolean {
    return this.perdeu || (this.entraram >= this.cfg.total && !this.bugs.length);
  }
  /** Parte da fase que já passou, de 0 a 1. */
  get parte(): number {
    return Math.max(0, this.entraram - this.bugs.filter((b) => !b.filhote).length) / this.cfg.total;
  }

  private sortearTipo(): TipoBug {
    // os primeiros são sempre comuns, para pegar o jeito
    if (this.entraram < 3) return 'comum';
    let k = this.rng() * this.cfg.tipos.reduce((s, t) => s + BUGS[t].peso, 0);
    for (const t of this.cfg.tipos) if ((k -= BUGS[t].peso) < 0) return t;
    return 'comum';
  }

  private criar(tipo: TipoBug, linha: number, x: number, filhote = false): Bug {
    const b = { id: this.proximo++, tipo, linha, x, vida: BUGS[tipo].vida, filhote };
    this.bugs.push(b);
    return b;
  }

  private tirar(b: Bug) {
    this.bugs.splice(this.bugs.indexOf(b), 1);
  }

  passo(s: number): EventoBug[] {
    const ev: EventoBug[] = [];
    if (this.acabou) return ev;
    if (this.congelado > 0) {
      this.congelado = Math.max(0, this.congelado - s);
      if (!this.congelado) ev.push({ tipo: 'acordou' });
      return ev;
    }
    for (const b of [...this.bugs]) {
      b.x -= (s * BUGS[b.tipo].ritmo * (b.filhote ? 1.25 : 1)) / this.cfg.travessia;
      if (b.x > 0) continue;
      this.tirar(b);
      if (b.tipo === 'borboleta') ev.push({ tipo: 'saiu', bug: b });
      else {
        this.estragos++;
        this.seguidos = 0;
        ev.push({ tipo: 'estragou', bug: b });
        if (this.perdeu) return ev;
      }
    }
    this.espera -= s;
    if (this.espera <= 0 && this.entraram < this.cfg.total) {
      const parte = this.entraram / this.cfg.total;
      this.espera += this.cfg.intervalo[0] + (this.cfg.intervalo[1] - this.cfg.intervalo[0]) * parte;
      // de preferência numa linha em que ninguém acabou de entrar
      const livres = Array.from({ length: CACA.linhas }, (_, i) => i).filter((l) => !this.bugs.some((b) => b.linha === l && b.x > 0.72));
      const tipo = this.sortearTipo();
      this.entraram++;
      ev.push({ tipo: 'entrou', bug: this.criar(tipo, livres.length ? pick(livres, this.rng) : Math.floor(this.rng() * CACA.linhas), 1) });
    }
    return ev;
  }

  tocar(id: number): Toque | null {
    const b = this.bugs.find((q) => q.id === id);
    if (!b || this.perdeu) return null;
    if (b.tipo === 'borboleta') {
      this.tirar(b);
      this.estragos++;
      this.seguidos = 0;
      return { tipo: 'engano', bug: b };
    }
    if (--b.vida > 0) return { tipo: 'trincou', bug: b };
    this.tirar(b);
    this.pegos++;
    this.melhor = Math.max(this.melhor, ++this.seguidos);
    let caneca = false;
    if (++this.gole >= CACA.cafe) {
      this.gole = 0;
      this.canecas++;
      caneca = true;
    }
    const filhotes: Bug[] = [];
    if (b.tipo === 'duplo') {
      const linhas = [b.linha - 1, b.linha + 1].map((l) => Math.min(CACA.linhas - 1, Math.max(0, l)));
      for (const l of linhas) filhotes.push(this.criar('comum', l, Math.min(1, b.x + 0.06), true));
    }
    return { tipo: 'pegou', bug: b, filhotes, caneca };
  }

  /** Tomar um café: todo mundo para por alguns segundos. */
  cafe(): boolean {
    if (!this.canecas || this.congelado > 0 || this.acabou) return false;
    this.canecas--;
    this.congelado = CACA.pausa;
    return true;
  }

  /** Segunda chance: conserta uma linha e limpa a tela. */
  socorrer() {
    this.vidas++;
    this.bugs.length = 0;
  }

  estrelas(): number {
    if (this.perdeu) return 0;
    return Math.max(1, 3 - this.estragos);
  }
}
