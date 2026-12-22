// Regras do Ache o bichinho (sem Phaser): monta uma cena cheia por semente, esconde os bichos e conta o tempo.
import { ACHE, BICHOS_DO_ACHE, CENA, COISAS, type Coisa } from '../data/ache';
import { seeded } from './rng';

/** Desenho na cena: `x` é o meio e `y` é o pé; a `ordem` maior fica na frente. */
export interface NaCena {
  tex: string;
  x: number;
  y: number;
  larg: number;
  alto: number;
  ordem: number;
  espelho: boolean;
}
export interface Escondido extends NaCena {
  bicho: string;
  achado: boolean;
  /** Parte do desenho que aparece, de 0 a 1. */
  mostra: number;
  /** O fujão tem um segundo esconderijo e fica indo de um para o outro. */
  outro?: NaCena & { mostra: number };
}

/** Quanto de `b` aparece por trás de tudo o que está na frente dele (as caixas dos desenhos, com sobra). */
export function aparece(b: NaCena, coisas: NaCena[]): number {
  const frente = coisas.filter((c) => c.ordem > b.ordem);
  let livres = 0;
  const N = 9;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = b.x + ((i + 0.5) / N - 0.5) * b.larg;
    const y = b.y - ((j + 0.5) / N) * b.alto;
    if (!frente.some((c) => Math.abs(x - c.x) < c.larg / 2 && y < c.y && y > c.y - c.alto)) livres++;
  }
  return livres / (N * N);
}

export class Ache {
  readonly coisas: NaCena[] = [];
  readonly bichos: Escondido[] = [];
  /** Estão na cena, mas não na lista: tocar neles custa tempo. */
  readonly intrusos: Escondido[] = [];
  /** O último toque errado foi num intruso. */
  tocouIntruso: Escondido | null = null;
  private relogioDoFujao = 0;
  resta: number;
  erros = 0;
  dicas = 0;

  constructor(readonly cfg: { bichos: number; segundos: number; fujoes: number; intrusos: number }, semente: number) {
    this.resta = cfg.segundos;
    const rng = seeded(semente * 6011 + 29);
    this.montar(rng);
    this.esconder(rng);
  }

  private montar(rng: () => number) {
    CENA.fileiras.forEach((pe, f) => {
      const e = CENA.escala[f];
      const lista = COISAS.filter((c) => !c.fundo || f <= CENA.casasAte);
      const total = lista.reduce((s, c) => s + c.peso, 0);
      let antes: Coisa | null = null;
      let x = -40 + rng() * 60;
      while (x < CENA.largura + 40) {
        let sorte = rng() * total;
        const c = lista.find((k) => (sorte -= k.peso) < 0) ?? lista[0];
        if (c === antes) continue; // nunca dois iguais lado a lado
        antes = c;
        const alto = c.alto * e;
        const larg = alto * c.razao;
        const y = pe + (rng() - 0.5) * 24;
        this.coisas.push({ tex: c.tex, x: x + larg / 2, y, larg, alto, ordem: f * 100 + (y - pe) + 20, espelho: rng() < 0.5 && !c.fundo });
        x += larg + (4 + rng() * 48) * e;
      }
    });
  }

  private esconder(rng: () => number) {
    let saco: string[] = [];
    for (let k = 0; k < this.cfg.bichos + this.cfg.intrusos; k++) {
      if (!saco.length) saco = [...BICHOS_DO_ACHE]; // todos aparecem antes de alguém repetir
      const bicho = saco.splice(Math.floor(rng() * saco.length), 1)[0];
      const b = this.esconderijo(rng, bicho);
      if (!b) continue;
      (k < this.cfg.bichos ? this.bichos : this.intrusos).push(b);
      if (k >= this.cfg.fujoes) continue;
      const o = this.esconderijo(rng, bicho);
      if (o) b.outro = o;
    }
  }

  private todos(): NaCena[] {
    return [...this.bichos, ...this.intrusos].flatMap((b) => (b.outro ? [b, b.outro] : [b]));
  }

  /** Um lugar em que só um pedaço do bicho aparece, longe dos outros. */
  private esconderijo(rng: () => number, bicho: string): Escondido | null {
    const [min, max] = ACHE.mostra;
    const outros = this.todos();
    let melhor: Escondido | null = null;
    for (let t = 0; t < 900; t++) {
      const c = this.coisas[Math.floor(rng() * this.coisas.length)];
      const f = Math.floor(c.ordem / 100);
      const alto = ACHE.alto * CENA.escala[f];
      // espia pelos lados ou por cima do que está na frente dele
      const x = c.x + (rng() - 0.5) * (c.larg + alto * 0.9);
      const y = c.y - 2 - rng() * Math.max(6, Math.min(c.alto * 0.7, 60 * CENA.escala[f]));
      const b: Escondido = { tex: `pet-${bicho}`, bicho, x, y, larg: alto * 0.8, alto, ordem: c.ordem - 0.5, espelho: rng() < 0.5, achado: false, mostra: 0 };
      if (x < 50 || x > CENA.largura - 50 || outros.some((o) => Math.hypot(o.x - x, o.y - y) < 130)) continue;
      b.mostra = aparece(b, this.coisas);
      if (b.mostra < min || b.mostra > max) {
        if (b.mostra > max && (!melhor || b.mostra < melhor.mostra)) melhor = b;
        continue;
      }
      melhor = b;
      break;
    }
    return melhor;
  }

  get faltam(): number {
    return this.bichos.filter((b) => !b.achado).length;
  }

  passar(s: number) {
    this.resta = Math.max(0, this.resta - s);
  }

  /** Hora de os fujões trocarem de esconderijo? Devolve os que mudaram. */
  fugir(s: number): Escondido[] {
    this.relogioDoFujao += s;
    if (this.relogioDoFujao < ACHE.muda) return [];
    this.relogioDoFujao = 0;
    const vao = this.bichos.filter((b) => b.outro && !b.achado);
    for (const b of vao) {
      const { tex, x, y, larg, alto, ordem, espelho, mostra } = b;
      const o = b.outro!;
      Object.assign(b, o, { achado: false, outro: { tex, x, y, larg, alto, ordem, espelho, mostra } });
    }
    return vao;
  }

  /** Toque na cena: devolve o bicho achado, ou null (e custa tempo). */
  tocar(x: number, y: number): Escondido | null {
    const perto = (lista: Escondido[]) => lista
      .filter((b) => !b.achado && Math.abs(x - b.x) < b.larg / 2 + 14 && y < b.y + 12 && y > b.y - b.alto - 12)
      .sort((a, b) => Math.hypot(a.x - x, a.y - a.alto / 2 - y) - Math.hypot(b.x - x, b.y - b.alto / 2 - y));
    const dentro = perto(this.bichos);
    this.tocouIntruso = null;
    if (!dentro.length) {
      this.erros++;
      this.tocouIntruso = perto(this.intrusos)[0] ?? null;
      this.passar(this.tocouIntruso ? ACHE.intruso : ACHE.erro);
      return null;
    }
    dentro[0].achado = true;
    return dentro[0];
  }

  dica(): Escondido | null {
    const b = this.bichos.find((q) => !q.achado);
    if (!b || this.resta <= ACHE.dica) return null;
    this.dicas++;
    this.passar(ACHE.dica);
    return b;
  }

  /** Pelo tempo que sobrou; toques errados e dicas já tiram tempo. */
  estrelas(): number {
    if (this.faltam > 0) return 0;
    const parte = this.resta / this.cfg.segundos;
    return parte >= 0.4 ? 3 : parte >= 0.18 ? 2 : 1;
  }
}
