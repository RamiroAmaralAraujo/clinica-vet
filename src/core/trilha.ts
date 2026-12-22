// Regras da Trilha de voltagem (sem Phaser): levar a corrente do aparelho até o paciente somando o valor exato.
import { CUSTO_DA_DICA, VOLTS, type CfgTrilha } from '../data/trilha';
import { Limite } from './limite';
import { pick, randInt, seeded } from './rng';

/** Lados: 0 cima, 1 direita, 2 baixo, 3 esquerda. */
export type Lado = 0 | 1 | 2 | 3;
export interface Peca {
  curva: boolean;
  giro: number; // quartos de volta
  volts: number;
  casa: number; // -1 = na bandeja
  presa: boolean;
}

export const bocas = (p: { curva: boolean; giro: number }): [Lado, Lado] => (p.curva ? [p.giro % 4, (p.giro + 1) % 4] : [p.giro % 2, (p.giro % 2) + 2]) as [Lado, Lado];

/** A peça que liga dois lados. */
function ligando(a: number, b: number): { curva: boolean; giro: number } {
  if ((a + 2) % 4 === b) return { curva: false, giro: a % 2 };
  return { curva: true, giro: (a + 1) % 4 === b ? a : b };
}

export class Trilha {
  readonly pecas: Peca[] = [];
  readonly paredes = new Set<number>();
  /** Coluna por onde o fio sobe até o paciente. O aparelho fica à esquerda da linha de baixo. */
  saida = 0;
  alvo = 0;
  movimentos = 0;
  /** Quantas peças o caminho certo pede da bandeja. */
  ideal = 0;
  /** A soma nunca pode passar disto no caminho: dá choque. */
  teto = Infinity;
  limite!: Limite;
  private certo: { peca: number; casa: number; giro: number }[] = [];

  constructor(readonly cfg: CfgTrilha, semente: number) {
    const rng = seeded(semente * 7919 + 13);
    while (!this.montar(rng));
    this.limite = new Limite(this.ideal, cfg.folga, 3);
  }

  get entrada() {
    return (this.cfg.linhas - 1) * this.cfg.colunas;
  }

  private vizinha(casa: number, lado: Lado): number {
    const { colunas, linhas } = this.cfg;
    const c = casa % colunas;
    const l = Math.floor(casa / colunas);
    if (lado === 0) return l > 0 ? casa - colunas : -1;
    if (lado === 2) return l < linhas - 1 ? casa + colunas : -1;
    if (lado === 1) return c < colunas - 1 ? casa + 1 : -1;
    return c > 0 ? casa - 1 : -1;
  }

  private montar(rng: () => number): boolean {
    const { colunas, linhas, caminho: [min, max], presas, sobras, paredes } = this.cfg;
    this.pecas.length = 0;
    this.paredes.clear();
    this.certo = [];
    this.saida = randInt(1, colunas - 1, rng);
    // passeio sorteado, sem voltar numa casa, do aparelho até a saída
    const casas = [this.entrada];
    const lados: Lado[] = [];
    while (casas[casas.length - 1] !== this.saida) {
      const aqui = casas[casas.length - 1];
      const livres = ([0, 1, 2, 3] as Lado[]).filter((l) => this.vizinha(aqui, l) >= 0 && !casas.includes(this.vizinha(aqui, l)));
      if (!livres.length || casas.length >= max) return false;
      const l = pick(livres, rng);
      lados.push(l);
      casas.push(this.vizinha(aqui, l));
    }
    if (casas.length < min) return false;
    lados.push(0);
    const doCaminho = casas.map((casa, k) => ({ casa, ...ligando(k ? (lados[k - 1] + 2) % 4 : 3, lados[k]), volts: pick(VOLTS, rng) }));
    this.alvo = doCaminho.reduce((n, p) => n + p.volts, 0);
    if (this.alvo < 3) return false;
    let soma = 0;
    this.teto = this.cfg.choque < 0 ? Infinity : Math.max(...doCaminho.map((p) => (soma += p.volts))) + this.cfg.choque;
    const fixas = new Set<number>();
    while (fixas.size < presas) fixas.add(randInt(1, casas.length - 1, rng));
    const bandeja: { p: Peca; casa: number; giro: number }[] = [];
    doCaminho.forEach((p, k) => {
      if (fixas.has(k)) this.pecas.push({ ...p, presa: true });
      else bandeja.push({ p: { curva: p.curva, giro: 0, volts: p.volts, casa: -1, presa: false }, casa: p.casa, giro: p.giro });
    });
    for (let k = 0; k < sobras; k++) {
      // a sobra tem a forma de uma peça certa, com um valor que as certas dessa forma não têm
      const { curva } = pick(bandeja, rng).p;
      const usados = bandeja.filter((b) => b.p.curva === curva).map((b) => b.p.volts);
      const outros = VOLTS.filter((v) => !usados.includes(v));
      bandeja.push({ p: { curva, giro: 0, volts: pick(outros.length ? outros : VOLTS, rng), casa: -1, presa: false }, casa: -1, giro: 0 });
    }
    for (let i = bandeja.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bandeja[i], bandeja[j]] = [bandeja[j], bandeja[i]];
    }
    for (const b of bandeja) {
      if (b.casa >= 0) this.certo.push({ peca: this.pecas.length, casa: b.casa, giro: b.giro });
      this.pecas.push(b.p);
    }
    this.ideal = this.certo.length;
    const vazias = Array.from({ length: colunas * linhas }, (_, i) => i).filter((i) => !casas.includes(i));
    for (let k = 0; k < paredes && vazias.length; k++) this.paredes.add(vazias.splice(Math.floor(rng() * vazias.length), 1)[0]);
    return true;
  }

  em(casa: number): number {
    return this.pecas.findIndex((p) => p.casa === casa);
  }

  /** Segue o fio desde o aparelho: por onde a corrente passa, quanto já somou e se chegou ao paciente. Passou do teto, dá choque e para ali. */
  corrente(): { casas: number[]; volts: number; chegou: boolean; choque: boolean } {
    const casas: number[] = [];
    let volts = 0;
    let casa = this.entrada;
    let vem: Lado = 3;
    while (casa >= 0 && !casas.includes(casa)) {
      const p = this.pecas[this.em(casa)];
      if (!p) break;
      const b = bocas(p);
      if (!b.includes(vem)) break;
      casas.push(casa);
      volts += p.volts;
      if (volts > this.teto) return { casas, volts, chegou: false, choque: true };
      const vai = b[0] === vem ? b[1] : b[0];
      if (casa === this.saida && vai === 0) return { casas, volts, chegou: true, choque: false };
      casa = this.vizinha(casa, vai);
      vem = ((vai + 2) % 4) as Lado;
    }
    return { casas, volts, chegou: false, choque: false };
  }

  get resolvida(): boolean {
    const c = this.corrente();
    return c.chegou && c.volts === this.alvo;
  }

  /** Solta a peça numa casa (ou -1, a bandeja). Quem estava lá volta para a bandeja. */
  por(i: number, casa: number): boolean {
    const p = this.pecas[i];
    if (p.presa || p.casa === casa || this.paredes.has(casa)) return false;
    const la = casa < 0 ? -1 : this.em(casa);
    if (la >= 0) {
      if (this.pecas[la].presa) return false;
      this.pecas[la].casa = -1;
    }
    p.casa = casa;
    if (casa >= 0) {
      this.movimentos++;
      this.ajeitar(p);
    }
    return true;
  }

  /** Já cai virada para o fio que vem do aparelho e, se der, para a próxima peça. */
  private ajeitar(p: Peca) {
    const antes = p.giro;
    let melhor = antes;
    let nota = -1;
    for (let k = 0; k < 4; k++) {
      p.giro = (antes + k) % 4;
      const c = this.corrente();
      const n = (c.casas.includes(p.casa) ? 100 : 0) + c.casas.length + (c.chegou ? 50 : 0);
      if (n <= nota) continue;
      nota = n;
      melhor = p.giro;
    }
    p.giro = melhor;
  }

  girar(i: number): boolean {
    const p = this.pecas[i];
    if (p.presa || p.casa < 0) return false;
    p.giro = (p.giro + 1) % 4;
    return true;
  }

  /** Devolve todas as peças soltas para a bandeja. Não gasta bateria. */
  recolher() {
    for (const p of this.pecas) if (!p.presa) p.casa = -1;
  }

  /** Só girando as peças que já estão na placa, dá para resolver? (Girar não gasta bateria.) */
  bastaGirar(): boolean {
    const vai = (casa: number, vem: number, volts: number, visto: number[]): boolean => {
      const p = casa < 0 || visto.includes(casa) ? undefined : this.pecas[this.em(casa)];
      if (!p || volts + p.volts > this.teto) return false;
      const saidas = p.presa ? (bocas(p).includes(vem as Lado) ? bocas(p).filter((b) => b !== vem) : []) : p.curva ? [(vem + 1) % 4, (vem + 3) % 4] : [(vem + 2) % 4];
      return saidas.some((s) => (casa === this.saida && s === 0 ? volts + p.volts === this.alvo : vai(this.vizinha(casa, s as Lado), (s + 2) % 4, volts + p.volts, [...visto, casa])));
    };
    return vai(this.entrada, 3, 0, []);
  }

  get perdeu(): boolean {
    return !this.limite.resta(this.movimentos) && !this.resolvida && !this.bastaGirar();
  }

  /** Põe uma peça do caminho certo no lugar e devolve qual foi. */
  dica(): number {
    const c = this.certo.find((q) => this.pecas[q.peca].casa !== q.casa || bocas(this.pecas[q.peca]).join() !== bocas({ curva: this.pecas[q.peca].curva, giro: q.giro }).join());
    if (!c) return -1;
    const la = this.em(c.casa);
    if (la >= 0) this.pecas[la].casa = -1;
    Object.assign(this.pecas[c.peca], { casa: c.casa, giro: c.giro });
    this.movimentos += CUSTO_DA_DICA;
    return c.peca;
  }

  estrelas(): number {
    return this.limite.estrelas(this.movimentos);
  }
}
