// Regras do Memória cheia (sem Phaser): encaixar as peças; linha ou coluna completa se apaga e leva as pastas embora.
import { CORES_DOS_BLOCOS, MEMORIA_CHEIA, PECAS, PESO_DA_PECA, type CfgBlocos } from '../data/blocos';
import { Limite } from './limite';
import { seeded, type Rng } from './rng';

const L = MEMORIA_CHEIA.lado;

/** 0 = vazia; de 1 em diante, a cor + 1. */
type Grade = number[];

export interface Peca { forma: number; cor: number }
export interface Encaixe { linhas: number[]; colunas: number[]; casas: number[]; pastas: number[] }

const medida = (f: number) => PECAS[f].reduce((m, [x, y]) => ({ w: Math.max(m.w, x + 1), h: Math.max(m.h, y + 1) }), { w: 0, h: 0 });
export const tamanhoDaPeca = medida;

const cabe = (g: Grade, f: number, x: number, y: number) => PECAS[f].every(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < L && y + b < L && !g[(y + b) * L + x + a]);

/** Linhas e colunas completas de uma grade. */
function completas(g: Grade) {
  const linhas: number[] = [];
  const colunas: number[] = [];
  for (let k = 0; k < L; k++) {
    let [l, c] = [true, true];
    for (let i = 0; i < L; i++) {
      if (!g[k * L + i]) l = false;
      if (!g[i * L + k]) c = false;
    }
    if (l) linhas.push(k);
    if (c) colunas.push(k);
  }
  return { linhas, colunas };
}
const casasDe = (r: { linhas: number[]; colunas: number[] }) => {
  const s = new Set<number>();
  for (const l of r.linhas) for (let i = 0; i < L; i++) s.add(l * L + i);
  for (const c of r.colunas) for (let i = 0; i < L; i++) s.add(i * L + c);
  return [...s];
};

/** O quanto uma grade é boa para continuar: poucas casas cheias, sem buracos soltos, linhas de pasta quase completas. */
function nota(g: Grade, pastas: Set<number>): number {
  let n = 0;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x;
    // cada troca entre cheia e vazia é uma borda: quanto menos, mais arrumado
    if (x && !!g[i] !== !!g[i - 1]) n -= 1;
    if (y && !!g[i] !== !!g[i - L]) n -= 1;
    if (g[i]) n -= 0.6;
  }
  for (const p of pastas) {
    let [l, c] = [0, 0];
    for (let i = 0; i < L; i++) {
      if (g[Math.floor(p / L) * L + i]) l++;
      if (g[i * L + (p % L)]) c++;
    }
    n += Math.max(l, c) * 1.1 - 26;
  }
  return n;
}

export class MemoriaCheia {
  grade: Grade = [];
  readonly pastas = new Set<number>();
  bandeja: (Peca | null)[] = [];
  usadas = 0;
  /** Linhas e colunas apagadas ao todo, e a maior quantidade de uma vez. */
  apagadas = 0;
  maior = 0;
  readonly totalDePastas: number;
  limite!: Limite;
  private rng!: Rng;

  constructor(readonly cfg: CfgBlocos, semente: number) {
    this.totalDePastas = cfg.pastas;
    for (let t = 0; ; t++) {
      const s = semente * 6007 + 83 + t * 977;
      this.comecar(s);
      const robo = this.copia();
      const n = robo.jogarSozinho();
      if (n === null) continue;
      this.limite = new Limite(n, cfg.folga, 3);
      return;
    }
  }

  private comecar(s: number) {
    this.rng = seeded(s);
    this.grade = Array<number>(L * L).fill(0);
    this.pastas.clear();
    const total = this.cfg.pastas + this.cfg.lixo;
    const porLinha = Array<number>(L).fill(0);
    const porColuna = Array<number>(L).fill(0);
    while (this.pastas.size < this.cfg.pastas || this.grade.filter(Boolean).length < total) {
      const i = Math.floor(this.rng() * L * L);
      const [x, y] = [i % L, Math.floor(i / L)];
      if (this.grade[i] || porLinha[y] > 5 || porColuna[x] > 5) continue;
      porLinha[y]++;
      porColuna[x]++;
      this.grade[i] = 1 + Math.floor(this.rng() * CORES_DOS_BLOCOS.length);
      if (this.pastas.size < this.cfg.pastas) this.pastas.add(i);
    }
    this.encher();
  }

  /** Uma partida igual, com o mesmo sorteio daqui para a frente. */
  private copia(): MemoriaCheia {
    const c: MemoriaCheia = Object.create(MemoriaCheia.prototype);
    Object.assign(c, { cfg: this.cfg, grade: [...this.grade], pastas: new Set(this.pastas), bandeja: [...this.bandeja], usadas: 0, apagadas: 0, maior: 0, totalDePastas: this.totalDePastas });
    // o sorteio das próximas bandejas depende só de quantas já saíram, não de quem joga
    c.saidas = this.saidas;
    c.base = this.base;
    return c;
  }

  private saidas = 0;
  private base = 0;

  /** Três peças novas; ao menos uma cabe, e as três cabem em alguma ordem quando dá. */
  private encher() {
    if (!this.saidas) this.base = Math.floor(this.rng() * 1e9);
    const rng = seeded(this.base + this.saidas++ * 7919);
    const pesos = PECAS.map((p) => PESO_DA_PECA(p.length, this.cfg.dureza));
    const soma = pesos.reduce((a, b) => a + b, 0);
    for (let t = 0; t < 60; t++) {
      this.bandeja = Array.from({ length: MEMORIA_CHEIA.bandeja }, () => {
        let k = rng() * soma;
        let forma = pesos.findIndex((p) => (k -= p) < 0);
        if (forma < 0) forma = 0;
        return { forma, cor: Math.floor(rng() * CORES_DOS_BLOCOS.length) };
      });
      if (this.todasCabem(this.grade, this.bandeja.map((p) => p!.forma))) return;
    }
    // memória muito cheia: peças pequenas
    this.bandeja = [0, 1, 2].map((forma) => ({ forma, cor: Math.floor(rng() * CORES_DOS_BLOCOS.length) }));
  }

  private todasCabem(g: Grade, formas: number[]): boolean {
    if (!formas.length) return true;
    return formas.some((f, i) => {
      const resto = formas.filter((_, k) => k !== i);
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (!cabe(g, f, x, y)) continue;
        if (!resto.length) return true;
        const h = [...g];
        for (const [a, b] of PECAS[f]) h[(y + b) * L + x + a] = 1;
        for (const c of casasDe(completas(h))) h[c] = 0;
        // basta o primeiro lugar que serve: é só para não vir bandeja impossível
        if (this.todasCabem(h, resto)) return true;
        break;
      }
      return false;
    });
  }

  pode(k: number, x: number, y: number): boolean {
    const p = this.bandeja[k];
    return !!p && cabe(this.grade, p.forma, x, y);
  }

  /** O que se apagaria com a peça ali, para a tela mostrar antes de soltar. */
  previa(k: number, x: number, y: number): number[] {
    if (!this.pode(k, x, y)) return [];
    const h = [...this.grade];
    for (const [a, b] of PECAS[this.bandeja[k]!.forma]) h[(y + b) * L + x + a] = 1;
    return casasDe(completas(h));
  }

  por(k: number, x: number, y: number): Encaixe | null {
    if (!this.pode(k, x, y) || this.perdeu) return null;
    const p = this.bandeja[k]!;
    for (const [a, b] of PECAS[p.forma]) this.grade[(y + b) * L + x + a] = p.cor + 1;
    const r = completas(this.grade);
    const casas = casasDe(r);
    const pastas = casas.filter((c) => this.pastas.has(c));
    for (const c of casas) {
      this.grade[c] = 0;
      this.pastas.delete(c);
    }
    const n = r.linhas.length + r.colunas.length;
    this.apagadas += n;
    this.maior = Math.max(this.maior, n);
    this.bandeja[k] = null;
    this.usadas++;
    if (this.bandeja.every((q) => !q) && this.pastas.size) this.encher();
    return { ...r, casas, pastas };
  }

  get venceu(): boolean {
    return !this.pastas.size;
  }

  /** Nenhuma peça da bandeja cabe. */
  get travou(): boolean {
    if (this.venceu) return false;
    return !this.bandeja.some((p, k) => p && Array.from({ length: L * L }, (_, i) => i).some((i) => this.pode(k, i % L, Math.floor(i / L))));
  }

  get perdeu(): boolean {
    return !this.venceu && !!this.limite && !this.limite.resta(this.usadas);
  }

  /** Segunda chance: mais peças e o meio da memória livre (as pastas ficam). */
  socorrer() {
    this.limite.ajudar(this.usadas);
    for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) if (!this.pastas.has(y * L + x)) this.grade[y * L + x] = 0;
    if (this.travou) this.encher();
  }

  estrelas(): number {
    return this.venceu ? this.limite.estrelas(this.usadas) : 0;
  }

  /** A melhor jogada para um robô que só olha a bandeja de agora. */
  melhorJogada(): { k: number; x: number; y: number } | null {
    let melhor: { k: number; x: number; y: number } | null = null;
    let maior = -Infinity;
    this.bandeja.forEach((p, k) => {
      if (!p) return;
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (!cabe(this.grade, p.forma, x, y)) continue;
        const h = [...this.grade];
        for (const [a, b] of PECAS[p.forma]) h[(y + b) * L + x + a] = 1;
        const casas = casasDe(completas(h));
        for (const c of casas) h[c] = 0;
        const n = nota(h, casas.length ? new Set([...this.pastas].filter((q) => !casas.includes(q))) : this.pastas);
        if (n > maior) [maior, melhor] = [n, { k, x, y }];
      }
    });
    return melhor;
  }

  /** Quantas peças o robô gasta até tirar todas as pastas, ou null se ele trava. */
  private jogarSozinho(): number | null {
    while (!this.venceu) {
      const j = this.melhorJogada();
      if (!j || this.usadas > 90) return null;
      this.por(j.k, j.x, j.y);
    }
    return this.usadas;
  }
}
