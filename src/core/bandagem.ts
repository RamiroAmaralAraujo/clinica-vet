// Regras da Bandagem colorida (sem Phaser): ligar as pontas de cada cor sem cruzar e cobrir a pata inteira.
import { BANDAGEM, type CfgBandagem } from '../data/bandagem';
import { Limite } from './limite';
import { seeded } from './rng';

export class Bandagem {
  readonly colunas: number;
  readonly linhas: number;
  /** Casas que fazem parte da pata. */
  readonly casas: number[] = [];
  /** As duas pontas de cada faixa. */
  readonly pontas: [number, number][] = [];
  /** O que já foi enrolado de cada faixa, da ponta em que começou. */
  caminhos: number[][] = [];
  gestos = 0;
  readonly limite: Limite;
  private readonly solucao: number[][] = [];
  private readonly dentro = new Set<number>();
  private ativa = -1;
  private antes = '';

  constructor(cfg: CfgBandagem, semente: number) {
    const rng = seeded(semente * 5189 + 67);
    this.colunas = cfg.pe.largura;
    this.linhas = cfg.perna.altura + cfg.pe.altura;
    for (let i = 0; i < this.colunas * this.linhas; i++) {
      if (i % this.colunas < cfg.perna.largura || i >= cfg.perna.altura * this.colunas) this.casas.push(i);
    }
    this.casas.forEach((c) => this.dentro.add(c));
    let feito = false;
    while (!feito) feito = this.montar(cfg.faixas, rng);
    this.caminhos = this.pontas.map(() => []);
    this.limite = new Limite(this.pontas.length, cfg.folga, 2);
  }

  /** Tira todas as faixas. Os gestos já feitos continuam contando. */
  limpar() {
    this.ativa = -1;
    this.caminhos = this.pontas.map(() => []);
  }

  get perdeu(): boolean {
    return !this.limite.resta(this.gestos) && !this.pronta;
  }

  vizinhas(c: number): number[] {
    const x = c % this.colunas;
    return [x > 0 ? c - 1 : -1, x < this.colunas - 1 ? c + 1 : -1, c - this.colunas, c + this.colunas].filter((v) => this.dentro.has(v));
  }

  /** Uma volta só por toda a pata, cortada em faixas. */
  private montar(faixas: number, rng: () => number): boolean {
    const rota = this.volta(rng);
    if (!rota) return false;
    // embaralha a volta: liga uma ponta a uma vizinha e inverte o pedaço que sobrou
    for (let k = 0; k < 160; k++) {
      if (rng() < 0.5) rota.reverse();
      const v = this.vizinhas(rota[0]).filter((c) => c !== rota[1]);
      if (!v.length) continue;
      const j = rota.indexOf(v[Math.floor(rng() * v.length)]);
      rota.splice(0, j, ...rota.slice(0, j).reverse());
    }
    const total = rota.length;
    const cortes: number[] = [];
    for (let k = 1; k < faixas; k++) cortes.push(Math.round((total * k) / faixas + (rng() - 0.5) * (total / faixas) * 0.8));
    this.solucao.length = this.pontas.length = 0;
    let de = 0;
    for (const ate of [...cortes, total]) {
      const f = rota.slice(de, ate);
      // pontas coladas deixariam a faixa boba
      if (f.length < 3 || this.vizinhas(f[0]).includes(f[f.length - 1])) return false;
      this.solucao.push(f);
      this.pontas.push([f[0], f[f.length - 1]]);
      de = ate;
    }
    return true;
  }

  /** Procura um caminho que passe uma vez por cada casa, começando pelas mais apertadas. */
  private volta(rng: () => number): number[] | null {
    const rota = [this.casas[Math.floor(rng() * this.casas.length)]];
    const visto = new Set(rota);
    let tentativas = 0;
    const anda = (): boolean => {
      if (rota.length === this.casas.length) return true;
      if (++tentativas > 3000) return false;
      const saidas = (c: number) => this.vizinhas(c).filter((v) => !visto.has(v)).length;
      const ops = this.vizinhas(rota[rota.length - 1]).filter((v) => !visto.has(v)).map((v) => ({ v, k: saidas(v) + rng() * 0.9 })).sort((a, b) => a.k - b.k);
      for (const { v } of ops) {
        rota.push(v);
        visto.add(v);
        if (anda()) return true;
        rota.pop();
        visto.delete(v);
      }
      return false;
    };
    return anda() ? rota : null;
  }

  /** De que faixa é a ponta desta casa, ou -1. */
  pontaEm(casa: number): number {
    return this.pontas.findIndex((p) => p.includes(casa));
  }

  /** Que faixa cobre esta casa, ou -1. */
  faixaEm(casa: number): number {
    return this.caminhos.findIndex((c) => c.includes(casa));
  }

  ligada(f: number): boolean {
    const c = this.caminhos[f];
    return c.length > 1 && this.pontas[f].includes(c[0]) && this.pontas[f].includes(c[c.length - 1]);
  }

  get cobertas(): number {
    return this.caminhos.reduce((n, c) => n + c.length, 0);
  }

  get pronta(): boolean {
    return this.cobertas === this.casas.length && this.pontas.every((_, f) => this.ligada(f));
  }

  /** O dedo encostou: pega a faixa pela ponta ou de onde ela já passou. */
  pegar(casa: number): number {
    const antes = JSON.stringify(this.caminhos);
    const p = this.pontaEm(casa);
    const f = p >= 0 ? p : this.faixaEm(casa);
    if (f < 0) return -1;
    this.ativa = f;
    this.antes = antes;
    const c = this.caminhos[f];
    this.caminhos[f] = p >= 0 ? [casa] : c.slice(0, c.indexOf(casa) + 1);
    return f;
  }

  /** O dedo andou até outra casa. Devolve se a faixa mudou. */
  levar(casa: number): boolean {
    if (this.ativa < 0) return false;
    const c = this.caminhos[this.ativa];
    const fim = c[c.length - 1];
    if (casa === fim) return false;
    const volta = c.indexOf(casa);
    if (volta >= 0) {
      c.length = volta + 1; // voltou por cima da própria faixa: desenrola
      return true;
    }
    if (this.ligada(this.ativa) || !this.vizinhas(fim).includes(casa)) return false;
    const p = this.pontaEm(casa);
    if (p >= 0 && p !== this.ativa) return false;
    // passou por cima de outra faixa: ela é cortada ali
    const outra = this.faixaEm(casa);
    if (outra >= 0) this.caminhos[outra].length = this.caminhos[outra].indexOf(casa);
    c.push(casa);
    return true;
  }

  /** O dedo saiu da tela. Uma ponta só encostada não conta como faixa. */
  soltar() {
    if (this.ativa < 0) return;
    if (this.caminhos[this.ativa].length === 1) this.caminhos[this.ativa] = [];
    this.ativa = -1;
    if (JSON.stringify(this.caminhos) !== this.antes) this.gestos++;
  }

  /** Enrola uma faixa inteira do jeito certo e devolve qual foi. */
  dica(): number {
    const igual = (a: number[], b: number[]) => a.length === b.length && (a.every((v, i) => v === b[i]) || a.every((v, i) => v === b[b.length - 1 - i]));
    const f = this.solucao.findIndex((s, i) => !igual(s, this.caminhos[i]));
    if (f < 0) return -1;
    this.ativa = -1;
    for (const casa of this.solucao[f]) {
      const o = this.faixaEm(casa);
      if (o < 0 || o === f) continue;
      const c = this.caminhos[o];
      c.length = c.indexOf(casa);
      if (c.length === 1) c.length = 0;
    }
    this.caminhos[f] = [...this.solucao[f]];
    this.gestos += BANDAGEM.dica;
    return f;
  }

  estrelas(): number {
    return this.limite.estrelas(this.gestos);
  }
}
