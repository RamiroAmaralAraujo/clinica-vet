// Regras dos Pontos de acupuntura (sem Phaser): passar por todos os caminhos num traço só, sem levantar o dedo.
import { CUSTO, GASTOS, MALHA, type CfgAcupuntura } from '../data/acupuntura';
import { seeded } from './rng';

export interface Caminho {
  a: number;
  b: number;
  vezes: number; // 1 ou 2 passadas
  /** Só vale de `a` para `b`. */
  seta: boolean;
}

export class Acupuntura {
  readonly pontos: { x: number; y: number }[] = []; // casas da malha
  readonly caminhos: Caminho[] = [];
  /** Pontos já percorridos, na ordem. */
  traco: number[] = [];
  private feitos: number[] = []; // caminhos usados, na ordem
  /** Passos desfeitos, recomeços e dicas: cada um gasta agulha. */
  gastos = 0;
  /** Agulhas que há para gastar. */
  agulhas: number;
  /** Onde o traço tem de terminar, ou -1. */
  final = -1;

  constructor(readonly cfg: CfgAcupuntura, semente: number) {
    const rng = seeded(semente * 6863 + 41);
    while (!this.montar(cfg, rng));
    this.agulhas = cfg.agulhas;
  }

  private montar(cfg: CfgAcupuntura, rng: () => number): boolean {
    this.pontos.length = 0;
    this.caminhos.length = 0;
    this.final = -1;
    const casas = Array.from({ length: MALHA.colunas * MALHA.linhas }, (_, i) => i);
    for (let k = 0; k < cfg.pontos; k++) {
      const c = casas.splice(Math.floor(rng() * casas.length), 1)[0];
      this.pontos.push({ x: c % MALHA.colunas, y: Math.floor(c / MALHA.colunas) });
    }
    // passeio sorteado: primeiro visita todo mundo, depois dá as voltas a mais
    const total = cfg.pontos - 1 + cfg.voltas;
    const rota = [0];
    const visto = new Set([0]);
    while (rota.length <= total) {
      const aqui = rota[rota.length - 1];
      const faltaVer = cfg.pontos - visto.size;
      const restam = total + 1 - rota.length;
      const bons = this.pontos.map((_, i) => i).filter((i) => i !== aqui && !this.entre(aqui, i) && this.limpo(aqui, i) && this.aberto(aqui, i) && this.aberto(i, aqui) && (restam > faltaVer || !visto.has(i)));
      if (!bons.length) return false;
      // prefere o que está perto, para o desenho não virar um emaranhado
      bons.sort((p, q) => this.dist(aqui, p) - this.dist(aqui, q));
      const b = bons[Math.floor(rng() * rng() * bons.length)];
      this.caminhos.push({ a: aqui, b, vezes: 1, seta: false });
      rota.push(b);
      visto.add(b);
    }
    if (visto.size < cfg.pontos) return false;
    // caminhos duplos e de mão única; no fim, só vale o desenho que ainda dá para fazer num traço só
    for (let k = 0; k < cfg.duplos; k++) {
      const livres = this.caminhos.filter((c) => c.vezes === 1);
      livres[Math.floor(rng() * livres.length)].vezes = 2;
    }
    const quem = this.caminhos.filter((c) => c.vezes === 1);
    for (let k = 0; k < cfg.setas && quem.length; k++) {
      const c = quem.splice(Math.floor(rng() * quem.length), 1)[0];
      const i = rota.findIndex((p, j) => j && ((rota[j - 1] === c.a && p === c.b) || (rota[j - 1] === c.b && p === c.a)));
      [c.a, c.b, c.seta] = [rota[i - 1], rota[i], true];
    }
    const jeito = this.resolver();
    if (!jeito) return false;
    if (cfg.final) this.final = jeito[jeito.length - 1];
    // desenho sem cruzamento demais
    return this.cruzamentos() <= 1 + Math.floor(cfg.voltas / 2);
  }

  private dist(a: number, b: number) {
    return Math.hypot(this.pontos[a].x - this.pontos[b].x, this.pontos[a].y - this.pontos[b].y);
  }

  /** O caminho entre dois pontos, se existir. */
  entre(a: number, b: number): Caminho | undefined {
    return this.caminhos.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
  }

  /** Nenhum outro ponto fica em cima (ou colado) da linha de a até b. */
  private limpo(a: number, b: number): boolean {
    const [p, q] = [this.pontos[a], this.pontos[b]];
    const d = this.dist(a, b);
    return this.pontos.every((o, i) => {
      if (i === a || i === b) return true;
      const t = ((o.x - p.x) * (q.x - p.x) + (o.y - p.y) * (q.y - p.y)) / (d * d);
      if (t <= 0 || t >= 1) return true;
      return Math.hypot(p.x + (q.x - p.x) * t - o.x, p.y + (q.y - p.y) * t - o.y) > 0.42;
    });
  }

  /** O caminho novo não sai de `a` quase colado em outro que já está lá. */
  private aberto(a: number, b: number): boolean {
    const rumo = (p: number) => Math.atan2(this.pontos[p].y - this.pontos[a].y, this.pontos[p].x - this.pontos[a].x);
    return this.caminhos.every((c) => {
      if (c.a !== a && c.b !== a) return true;
      const d = Math.abs(rumo(b) - rumo(c.a === a ? c.b : c.a));
      return Math.min(d, 2 * Math.PI - d) > 0.38;
    });
  }

  cruzamentos(): number {
    const lado = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    let n = 0;
    this.caminhos.forEach((c, i) => this.caminhos.slice(i + 1).forEach((d) => {
      if ([d.a, d.b].includes(c.a) || [d.a, d.b].includes(c.b)) return;
      const [p, q, r, s] = [c.a, c.b, d.a, d.b].map((k) => this.pontos[k]);
      if (lado(p, q, r) * lado(p, q, s) < 0 && lado(r, s, p) * lado(r, s, q) < 0) n++;
    }));
    return n;
  }

  private usos(c: number, feitos = this.feitos) {
    return feitos.filter((f) => f === c).length;
  }

  /** Um traço que completa o desenho a partir de onde o jogador está (ou nenhum). */
  private resolver(traco = this.traco, feitos = this.feitos): number[] | null {
    const total = this.caminhos.reduce((n, c) => n + c.vezes, 0);
    const usado = this.caminhos.map((_, i) => this.usos(i, feitos));
    const busca = (aqui: number, n: number, rota: number[]): number[] | null => {
      if (n === total) return this.final < 0 || aqui === this.final ? rota : null;
      for (let i = 0; i < this.caminhos.length; i++) {
        const c = this.caminhos[i];
        if (usado[i] >= c.vezes || (c.a !== aqui && (c.b !== aqui || c.seta))) continue;
        const vai = c.a === aqui ? c.b : c.a;
        usado[i]++;
        const r = busca(vai, n + 1, [...rota, vai]);
        usado[i]--;
        if (r) return r;
      }
      return null;
    };
    if (traco.length) return busca(traco[traco.length - 1], feitos.length, [...traco]);
    for (let p = 0; p < this.pontos.length; p++) {
      const r = busca(p, 0, [p]);
      if (r) return r;
    }
    return null;
  }

  /** Quantas passadas ainda faltam num caminho. */
  faltam(i: number): number {
    return this.caminhos[i].vezes - this.usos(i);
  }

  get pronto(): boolean {
    return this.completo && (this.final < 0 || this.traco[this.traco.length - 1] === this.final);
  }

  /** Todos os caminhos feitos, mesmo que tenha terminado no ponto errado. */
  get completo(): boolean {
    return this.caminhos.every((_, i) => this.faltam(i) === 0);
  }

  get restam(): number {
    return Math.max(0, this.agulhas - this.gastos);
  }

  /** Sem agulhas e sem saída: não dá para voltar. */
  get perdeu(): boolean {
    return !this.restam && !this.pronto && !this.resolver();
  }

  /** O dedo chegou num ponto: começa ali ou segue por um caminho livre. */
  tocar(p: number): boolean {
    if (!this.traco.length) {
      this.traco.push(p);
      return true;
    }
    const aqui = this.traco[this.traco.length - 1];
    const i = this.caminhos.findIndex((c, k) => this.faltam(k) > 0 && ((c.a === aqui && c.b === p) || (c.b === aqui && c.a === p && !c.seta)));
    if (p === aqui || i < 0) return false;
    this.feitos.push(i);
    this.traco.push(p);
    return true;
  }

  /** Não sobrou caminho para seguir, e o desenho não está completo. */
  get preso(): boolean {
    if (!this.traco.length || this.pronto) return false;
    const aqui = this.traco[this.traco.length - 1];
    return !this.caminhos.some((c, k) => this.faltam(k) > 0 && (c.a === aqui || (c.b === aqui && !c.seta)));
  }

  voltarUm() {
    if (this.traco.length <= 1) this.traco = [];
    else {
      this.traco.pop();
      this.feitos.pop();
      this.gastos++;
    }
  }

  recomecar() {
    this.gastos += Math.min(this.feitos.length, CUSTO.recomeco);
    this.traco = [];
    this.feitos = [];
  }

  /** Próximo ponto de um traço que dá certo. Se daqui não dá mais, devolve -1. */
  dica(): number {
    this.gastos += CUSTO.dica;
    return this.resolver()?.[this.traco.length] ?? -1;
  }

  estrelas(): number {
    return this.gastos <= this.ate(3) ? 3 : this.gastos <= this.ate(2) ? 2 : 1;
  }

  /** Até quantas agulhas gastas dá este número de estrelas. */
  ate(estrelas: 2 | 3): number {
    return Math.floor(this.cfg.agulhas * (estrelas === 3 ? GASTOS.tres : GASTOS.duas));
  }
}
