// Regras do Toninho no código (sem Phaser): montar a lista de comandos que leva o corgi a todos os ossos.
import type { CfgCodigo, Comando } from '../data/codigo';
import { pick, randInt, seeded, type Rng } from './rng';

export interface Casa { x: number; y: number }
/** 0 = para cima, 1 = direita, 2 = para baixo, 3 = esquerda. */
export type Lado = 0 | 1 | 2 | 3;
export type Chao = 'grama' | 'arbusto' | 'poca';

const VAI: Casa[] = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

export interface Passo {
  comando: Comando;
  /** De que lista veio e em que posição, para a tela acender o comando certo. */
  lista: 'principal' | 'truque';
  indice: number;
  /** A chamada do truque de onde este passo veio. */
  chamada: number;
  casa: Casa;
  lado: Lado;
  resultado: 'andou' | 'virou' | 'pulou' | 'bateu' | 'molhou';
  /** Índice do osso que ele pegou neste passo. */
  osso: number;
}

export interface Corrida {
  passos: Passo[];
  fim: 'pegou' | 'faltou' | 'molhou';
  pegos: number;
}

const igual = (a: Casa, b: Casa) => a.x === b.x && a.y === b.y;

export class CodigoDoToninho {
  readonly chao: Chao[][] = [];
  readonly ossos: Casa[] = [];
  inicio: Casa = { x: 0, y: 0 };
  lado: Lado = 1;
  /** Espaços de cada lista. */
  vagas = 0;
  vagasTruque = 0;
  readonly principal: Comando[] = [];
  readonly truque: Comando[] = [];
  /** A resposta que criou a fase. */
  readonly resposta: { principal: Comando[]; truque: Comando[] } = { principal: [], truque: [] };
  usadas = 0;
  total: number;
  dicas = 1;
  venceu = false;

  constructor(readonly cfg: CfgCodigo, semente: number) {
    this.total = cfg.tentativas;
    const rng = seeded(semente * 5279 + 61);
    while (!this.sortear(rng));
  }

  /** Comandos que a fase usa. */
  get comandos(): Comando[] {
    return ['frente', 'esquerda', 'direita', ...(this.cfg.pular ? ['pular' as const] : []), ...(this.cfg.truque ? ['truque' as const] : [])];
  }

  // ---------------------------------------------------------------- criar a fase

  /** Sorteia uma lista de comandos, vê por onde ela passa e monta o quintal em volta do caminho. */
  private sortear(rng: Rng): boolean {
    const { cfg } = this;
    const L = cfg.lado;
    const solto = (antes?: Comando): Comando => {
      const r = rng();
      const virou = antes === 'esquerda' || antes === 'direita';
      if (cfg.pular && r < 0.2) return 'pular';
      return virou || r < 0.6 ? 'frente' : r < 0.8 ? 'esquerda' : 'direita';
    };
    const lista = (n: number) => {
      const l: Comando[] = [];
      while (l.length < n) l.push(solto(l[l.length - 1]));
      return l;
    };
    const truque = lista(cfg.truque);
    if (cfg.truque && (!truque.some((c) => c === 'esquerda' || c === 'direita') || !truque.some((c) => c === 'frente' || c === 'pular'))) return false;
    const principal = lista(randInt(cfg.passos[0], cfg.passos[1], rng));
    for (let k = 0, ocupadas = new Set<number>(); k < cfg.vezes; k++) {
      let i = Math.floor(rng() * principal.length);
      while (ocupadas.has(i)) i = (i + 1) % principal.length;
      ocupadas.add(i);
      principal[i] = 'truque';
    }
    // terminar virando não serve para nada
    const ultimo = principal[principal.length - 1];
    if (ultimo === 'esquerda' || ultimo === 'direita') return false;
    if (cfg.pular && ![...principal, ...truque].includes('pular')) return false;

    this.inicio = { x: Math.floor(rng() * L), y: Math.floor(rng() * L) };
    this.lado = Math.floor(rng() * 4) as Lado;
    this.chao.splice(0, this.chao.length, ...Array.from({ length: L }, () => Array<Chao>(L).fill('grama')));
    this.ossos.length = 0;
    this.resposta.principal = principal;
    this.resposta.truque = truque;
    const ida = this.simular(principal, truque);
    if (ida.passos.some((p) => p.resultado === 'bateu')) return false;
    const pisadas: Casa[] = [this.inicio];
    const puladas: Casa[] = [];
    let de = this.inicio;
    for (const p of ida.passos) {
      if (p.resultado === 'pulou') puladas.push({ x: (de.x + p.casa.x) / 2, y: (de.y + p.casa.y) / 2 });
      if (!igual(p.casa, de)) pisadas.push(p.casa);
      de = p.casa;
    }
    // caminho que dá voltas no mesmo lugar é confuso e curto demais
    const unicas = new Set(pisadas.map((c) => c.y * L + c.x));
    if (unicas.size < pisadas.length - 1 || unicas.size < cfg.ossos + 2) return false;
    if (puladas.some((c) => unicas.has(c.y * L + c.x))) return false;
    for (const c of puladas) this.chao[c.y][c.x] = 'poca';
    // um osso no fim e os outros espalhados pelo caminho
    const fim = pisadas[pisadas.length - 1];
    if (igual(fim, this.inicio)) return false;
    const meio = pisadas.slice(1, -1).filter((c) => !igual(c, fim) && !igual(c, this.inicio));
    this.ossos.push(fim);
    while (this.ossos.length < cfg.ossos) {
      const livres = meio.filter((c) => !this.ossos.some((o) => igual(o, c)));
      if (!livres.length) return false;
      this.ossos.push(pick(livres, rng));
    }
    // arbustos fecham parte do que sobrou, sem encostar no caminho certo
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (unicas.has(y * L + x) || this.chao[y][x] === 'poca') continue;
      const r = rng();
      if (r < 0.42) this.chao[y][x] = 'arbusto';
      else if (cfg.pular && r < 0.52) this.chao[y][x] = 'poca';
    }
    this.vagas = principal.length + cfg.sobra;
    this.vagasTruque = truque.length;
    return this.simular(principal, truque).fim === 'pegou';
  }

  // ---------------------------------------------------------------- montar a lista

  /** Põe um comando no fim da lista. O truque não chama a si mesmo. */
  por(c: Comando, lista: 'principal' | 'truque'): boolean {
    const l = this[lista];
    if (l.length >= (lista === 'principal' ? this.vagas : this.vagasTruque)) return false;
    if (c === 'truque' && lista === 'truque') return false;
    l.push(c);
    return true;
  }

  tirar(lista: 'principal' | 'truque', i: number) {
    this[lista].splice(i, 1);
  }

  limpar() {
    this.principal.length = this.truque.length = 0;
  }

  // ---------------------------------------------------------------- rodar

  private simular(principal: Comando[], truque: Comando[]): Corrida {
    const passos: Passo[] = [];
    const pegos = new Set<number>();
    const L = this.cfg.lado;
    let casa = this.inicio;
    let lado = this.lado;
    const tudo = principal.flatMap((c, i): { c: Comando; lista: 'principal' | 'truque'; indice: number; chamada: number }[] =>
      c === 'truque' ? truque.map((t, k) => ({ c: t, lista: 'truque', indice: k, chamada: i })) : [{ c, lista: 'principal', indice: i, chamada: i }]);
    for (const { c, lista, indice, chamada } of tudo) {
      let resultado: Passo['resultado'] = 'virou';
      if (c === 'esquerda') lado = ((lado + 3) % 4) as Lado;
      else if (c === 'direita') lado = ((lado + 1) % 4) as Lado;
      else {
        const n = c === 'pular' ? 2 : 1;
        const para = { x: casa.x + VAI[lado].x * n, y: casa.y + VAI[lado].y * n };
        const meio = { x: casa.x + VAI[lado].x, y: casa.y + VAI[lado].y };
        const ch = this.chao[para.y]?.[para.x];
        if (para.x < 0 || para.y < 0 || para.x >= L || para.y >= L || ch === 'arbusto' || this.chao[meio.y][meio.x] === 'arbusto') resultado = 'bateu';
        else {
          casa = para;
          resultado = ch === 'poca' ? 'molhou' : c === 'pular' ? 'pulou' : 'andou';
        }
      }
      const o = resultado === 'andou' || resultado === 'pulou' ? this.ossos.findIndex((q, i) => igual(q, casa) && !pegos.has(i)) : -1;
      if (o >= 0) pegos.add(o);
      passos.push({ comando: c, lista, indice, chamada, casa, lado, resultado, osso: o });
      if (resultado === 'molhou') return { passos, fim: 'molhou', pegos: pegos.size };
      if (this.ossos.length && pegos.size === this.ossos.length) return { passos, fim: 'pegou', pegos: pegos.size };
    }
    return { passos, fim: 'faltou', pegos: pegos.size };
  }

  get resta(): number {
    return Math.max(0, this.total - this.usadas);
  }

  /** Aperta Rodar: gasta uma tentativa. */
  rodar(): Corrida | null {
    if (!this.principal.length || !this.resta || this.venceu) return null;
    this.usadas++;
    const c = this.simular(this.principal, this.truque);
    this.venceu = c.fim === 'pegou';
    return c;
  }

  get perdeu(): boolean {
    return !this.venceu && !this.resta;
  }

  /** Escreve o começo da resposta (e o truque inteiro). Uma vez por partida. */
  dica(quantos: number): boolean {
    if (!this.dicas || this.venceu) return false;
    this.dicas--;
    this.limpar();
    this.principal.push(...this.resposta.principal.slice(0, quantos));
    this.truque.push(...this.resposta.truque);
    return true;
  }

  socorrer(n = 2) {
    this.total = this.usadas + n;
  }

  /** De primeira, três; na segunda, duas. Com dica, no máximo duas. */
  estrelas(): number {
    if (!this.venceu) return 0;
    return Math.min(this.dicas ? 3 : 2, Math.max(1, 4 - this.usadas));
  }
}
