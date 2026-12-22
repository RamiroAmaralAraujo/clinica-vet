// Regras do Quente e frio (sem Phaser): virar gel de um pote no outro até cada pote ter uma cor só.
import { GEL, type CfgGel } from '../data/gel';
import { Limite } from './limite';
import { seeded } from './rng';

/** Camadas de baixo para cima. */
type Potes = number[][];
export type Virada = [number, number];

const topo = (p: number[]) => {
  let n = 0;
  while (n < p.length && p[p.length - 1 - n] === p[p.length - 1]) n++;
  return n;
};
const cheio = (p: number[]) => p.length === GEL.cabe && topo(p) === GEL.cabe;
const cabeEm = (ps: Potes, de: number, para: number) =>
  de !== para && ps[de].length > 0 && ps[para].length < GEL.cabe && !cheio(ps[de]) && (!ps[para].length || ps[para][ps[para].length - 1] === ps[de][ps[de].length - 1]);
const passar = (ps: Potes, de: number, para: number) => {
  const n = Math.min(topo(ps[de]), GEL.cabe - ps[para].length);
  ps[para].push(...ps[de].splice(ps[de].length - n, n));
  return n;
};
/** Emendas entre cores diferentes: cada virada desfaz no máximo uma. */
const emendas = (ps: Potes) => ps.reduce((n, p) => n + p.filter((c, i) => i > 0 && c !== p[i - 1]).length, 0);
const pedacos = (ps: Potes) => {
  const fundos = ps.filter((p) => p.length).map((p) => p[0]);
  return emendas(ps) + fundos.length - new Set(fundos).size;
};

/** Um caminho curto até tudo separado, ou null se não achou. */
export function resolver(inicio: Potes, limite = 12000): Virada[] | null {
  const chave = (ps: Potes) => ps.map((p) => p.join('')).sort().join('|');
  interface No { ps: Potes; antes: No | null; v: Virada | null; g: number }
  const filas: No[][] = [];
  const guarda = (no: No) => (filas[no.g + pedacos(no.ps) * 2] ??= []).push(no);
  const visto = new Set([chave(inicio)]);
  guarda({ ps: inicio.map((p) => [...p]), antes: null, v: null, g: 0 });
  for (let k = 0; k < limite; k++) {
    const f = filas.find((q) => q?.length);
    if (!f) return null;
    const no = f.pop()!;
    if (no.ps.every((p) => !p.length || cheio(p))) {
      const r: Virada[] = [];
      for (let q: No | null = no; q?.v; q = q.antes) r.unshift(q.v);
      return r;
    }
    for (let de = 0; de < no.ps.length; de++) {
      let vazio = false;
      for (let para = 0; para < no.ps.length; para++) {
        if (!cabeEm(no.ps, de, para)) continue;
        if (!no.ps[para].length) {
          // um pote vazio é igual ao outro, e trocar um pote de uma cor só de lugar não adianta
          if (vazio || topo(no.ps[de]) === no.ps[de].length) continue;
          vazio = true;
        }
        const ps = no.ps.map((p) => [...p]);
        passar(ps, de, para);
        const c = chave(ps);
        if (visto.has(c)) continue;
        visto.add(c);
        guarda({ ps, antes: no, v: [de, para], g: no.g + 1 });
      }
    }
  }
  return null;
}

export class QuenteFrio {
  readonly potes: Potes = [];
  /** Quantas camadas de baixo de cada pote ainda estão escondidas. */
  readonly ocultas: number[] = [];
  viradas = 0;
  ideal = 0;
  limite!: Limite;
  private readonly historia: Potes[] = [];

  constructor(readonly cfg: CfgGel, semente: number) {
    const rng = seeded(semente * 9013 + 37);
    for (;;) {
      const tudo = Array.from({ length: cfg.geis * GEL.cabe }, (_, i) => i % cfg.geis);
      for (let i = tudo.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [tudo[i], tudo[j]] = [tudo[j], tudo[i]];
      }
      this.potes.length = 0;
      for (let k = 0; k < cfg.geis; k++) this.potes.push(tudo.slice(k * GEL.cabe, (k + 1) * GEL.cabe));
      if (this.potes.some(cheio)) continue;
      for (let k = 0; k < cfg.vazios; k++) this.potes.push([]);
      const s = resolver(this.potes);
      if (!s) continue;
      this.ideal = s.length;
      this.limite = new Limite(this.ideal, cfg.folga, 3);
      break;
    }
    this.potes.forEach((p) => this.ocultas.push(cfg.misterio ? Math.max(0, p.length - 1) : 0));
    this.revelar();
  }

  /** A camada de cima sempre aparece, e o pote que se completa aparece inteiro. */
  private revelar() {
    this.potes.forEach((p, i) => (this.ocultas[i] = cheio(p) ? 0 : Math.min(this.ocultas[i], Math.max(0, p.length - 1))));
  }

  /** Quantas camadas iguais e visíveis estão em cima. */
  private solta(i: number): number {
    return Math.min(topo(this.potes[i]), this.potes[i].length - this.ocultas[i]);
  }

  pode(de: number, para: number): boolean {
    return cabeEm(this.potes, de, para);
  }

  /** Vira um pote no outro. Devolve quantas camadas passaram. */
  virar(de: number, para: number): number {
    if (!this.pode(de, para)) return 0;
    this.historia.push(this.potes.map((p) => [...p]));
    const n = Math.min(this.solta(de), GEL.cabe - this.potes[para].length);
    this.potes[para].push(...this.potes[de].splice(this.potes[de].length - n, n));
    this.viradas++;
    this.revelar();
    return n;
  }

  /** Volta a última virada. A virada continua contando. */
  desfazer(): boolean {
    const h = this.historia.pop();
    if (!h) return false;
    h.forEach((p, i) => (this.potes[i] = p));
    return true;
  }

  /** Volta tudo como no começo. As viradas já feitas continuam contando. */
  doInicio(): boolean {
    if (!this.historia.length) return false;
    this.historia.length = 1;
    return this.desfazer();
  }

  get perdeu(): boolean {
    return !this.limite.resta(this.viradas) && !this.resolvido;
  }

  pronto(i: number): boolean {
    return cheio(this.potes[i]);
  }

  get resolvido(): boolean {
    return this.potes.every((p, i) => !p.length || this.pronto(i));
  }

  /** Nenhuma virada que mude alguma coisa. */
  get preso(): boolean {
    return !this.resolvido && !this.potes.some((p, de) => this.potes.some((q, para) => this.pode(de, para) && (q.length > 0 || topo(p) < p.length)));
  }

  /** A próxima virada de um caminho que dá certo, ou null se daqui não dá. */
  dica(): Virada | null {
    const s = resolver(this.potes);
    if (!s?.length) return null;
    this.viradas += GEL.dica - 1; // a virada em si conta mais um
    return s[0];
  }

  estrelas(): number {
    return this.limite.estrelas(this.viradas);
  }
}
