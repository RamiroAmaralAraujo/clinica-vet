// Regras do Desfaz-nó (sem Phaser): arrastar os pontos até nenhum fio do músculo cruzar com outro.
import { NO, type CfgNo } from '../data/desfazno';
import { Limite } from './limite';
import { seeded } from './rng';

export interface PontoDoNo {
  x: number;
  y: number;
  preso: boolean;
}
type P = { x: number; y: number };

const lado = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
const longeDoFio = (o: P, p: P, q: P) => {
  const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
  const t = d ? Math.max(0, Math.min(1, ((o.x - p.x) * (q.x - p.x) + (o.y - p.y) * (q.y - p.y)) / d)) : 0;
  return Math.hypot(p.x + (q.x - p.x) * t - o.x, p.y + (q.y - p.y) * t - o.y);
};

export class DesfazNo {
  readonly pontos: PontoDoNo[] = [];
  readonly fios: [number, number][] = [];
  movimentos = 0;
  limite!: Limite;
  /** Tamanho máximo de cada fio. */
  private readonly maximo: number[] = [];
  /** Um desenho sem nenhum cruzamento. */
  private readonly solto: P[] = [];

  constructor(readonly cfg: CfgNo, semente: number) {
    const rng = seeded(semente * 7331 + 19);
    let feito = false;
    while (!feito) feito = this.montar(rng);
    for (const [a, b] of this.fios) this.maximo.push(cfg.estica ? Math.max(NO.curto, Math.hypot(this.solto[a].x - this.solto[b].x, this.solto[a].y - this.solto[b].y) * cfg.estica) : Infinity);
    this.limite = new Limite(this.pontos.filter((p, i) => p.x !== this.solto[i].x || p.y !== this.solto[i].y).length, cfg.folga, 3);
  }

  private montar(rng: () => number): boolean {
    const { w, h } = NO.area;
    const { pontos, fios, presos, cruzamentos } = this.cfg;
    this.solto.length = this.fios.length = this.pontos.length = 0;
    for (let t = 0; t < 400 && this.solto.length < pontos; t++) {
      const p = { x: Math.round(rng() * w), y: Math.round(rng() * h) };
      if (this.solto.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= NO.longe)) this.solto.push(p);
    }
    if (this.solto.length < pontos) return false;
    // liga do par mais perto para o mais longe, sem cruzar; ninguém fica com mais de quatro fios
    const pares = this.solto.flatMap((p, a) => this.solto.slice(a + 1).map((q, k) => ({ a, b: a + 1 + k, d: Math.hypot(p.x - q.x, p.y - q.y) * (0.75 + rng() * 0.5) }))).sort((p, q) => p.d - q.d);
    const grau = this.solto.map(() => 0);
    for (const { a, b } of pares) {
      if (this.fios.length === fios) break;
      if (grau[a] > 3 || grau[b] > 3) continue;
      if (this.solto.some((o, i) => i !== a && i !== b && longeDoFio(o, this.solto[a], this.solto[b]) < NO.folga)) continue;
      if (this.fios.some(([c, d]) => this.cruza(this.solto, [a, b], [c, d]))) continue;
      this.fios.push([a, b]);
      grau[a]++;
      grau[b]++;
    }
    if (this.fios.length < fios || grau.some((g) => g < 2) || !this.inteiro()) return false;
    const fixos = new Set<number>();
    while (fixos.size < presos) fixos.add(Math.floor(rng() * pontos));
    for (let t = 0; t < 40; t++) {
      // embaralha: cada ponto solto vai para o lugar de outro
      const livres = this.solto.map((_, i) => i).filter((i) => !fixos.has(i));
      const lugares = [...livres];
      for (let i = lugares.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [lugares[i], lugares[j]] = [lugares[j], lugares[i]];
      }
      this.pontos.length = 0;
      this.solto.forEach((p, i) => this.pontos.push({ ...(fixos.has(i) ? p : this.solto[lugares[livres.indexOf(i)]]), preso: fixos.has(i) }));
      if (this.cruzamentos() >= cruzamentos) return true;
    }
    return false;
  }

  /** Dá para ir de qualquer ponto a qualquer outro pelos fios. */
  private inteiro(): boolean {
    const visto = new Set([0]);
    const fila = [0];
    while (fila.length) {
      const p = fila.pop()!;
      for (const [a, b] of this.fios) {
        const o = a === p ? b : b === p ? a : -1;
        if (o >= 0 && !visto.has(o)) {
          visto.add(o);
          fila.push(o);
        }
      }
    }
    return visto.size === this.solto.length;
  }

  private cruza(ps: P[], [a, b]: [number, number], [c, d]: [number, number]): boolean {
    if (a === c || a === d || b === c || b === d) return false;
    const [p, q, r, s] = [ps[a], ps[b], ps[c], ps[d]];
    return lado(p, q, r) * lado(p, q, s) <= 0 && lado(r, s, p) * lado(r, s, q) <= 0;
  }

  cruzamentos(): number {
    return this.fios.reduce((n, f, i) => n + this.fios.slice(i + 1).filter((o) => this.cruza(this.pontos, f, o)).length, 0);
  }

  /** Quais fios estão esticados além do que aguentam. */
  esticados(): boolean[] {
    return this.fios.map(([a, b], i) => Math.hypot(this.pontos[a].x - this.pontos[b].x, this.pontos[a].y - this.pontos[b].y) > this.maximo[i]);
  }

  get perdeu(): boolean {
    return !this.limite.resta(this.movimentos) && !this.desfeito;
  }

  /** Quais fios ainda estão tensos: cruzam outro fio, passam por cima de um ponto alheio ou esticaram demais. */
  tensos(): boolean[] {
    const longos = this.esticados();
    return this.fios.map((f, i) => longos[i] || this.fios.some((o, k) => k !== i && this.cruza(this.pontos, f, o))
      || this.pontos.some((p, k) => !f.includes(k) && longeDoFio(p, this.pontos[f[0]], this.pontos[f[1]]) < NO.toca));
  }

  get desfeito(): boolean {
    return !this.tensos().includes(true);
  }

  /** Leva um ponto até um lugar, sem sair da área. */
  levar(i: number, x: number, y: number) {
    const p = this.pontos[i];
    if (p.preso) return;
    p.x = Math.max(0, Math.min(NO.area.w, x));
    p.y = Math.max(0, Math.min(NO.area.h, y));
  }

  /** Põe no lugar certo o ponto que mais ajuda e o prende ali. Devolve qual foi, ou -1. */
  dica(): number {
    let melhor = -1;
    let menos = Infinity;
    this.pontos.forEach((p, i) => {
      const s = this.solto[i];
      if (p.preso || (p.x === s.x && p.y === s.y)) return;
      const { x, y } = p;
      Object.assign(p, s);
      const n = this.tensos().filter(Boolean).length;
      Object.assign(p, { x, y });
      if (n < menos) [melhor, menos] = [i, n];
    });
    if (melhor < 0) return -1;
    Object.assign(this.pontos[melhor], this.solto[melhor], { preso: true });
    this.movimentos += NO.dica;
    return melhor;
  }

  estrelas(): number {
    return this.limite.estrelas(this.movimentos);
  }
}
