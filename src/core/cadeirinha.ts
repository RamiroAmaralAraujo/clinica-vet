// Regras da Cadeirinha sob medida (sem Phaser): soltar os parafusos na ordem certa para encher as caixas de cada cor.
import { CADEIRINHA, type CfgCadeirinha } from '../data/cadeirinha';
import { pick, seeded } from './rng';

/** Chapa retangular; as que vêm depois ficam por cima. */
export interface Chapa {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Em graus. */
  giro: number;
}
export interface Parafuso {
  x: number;
  y: number;
  chapa: number;
  cor: number;
}
export type Evento =
  | { tipo: 'caixa'; parafuso: number; posto: number; furo: number }
  | { tipo: 'vaga'; parafuso: number; vaga: number }
  | { tipo: 'chapa'; chapa: number }
  /** A caixa encheu; `nova` é a cor da que entra no lugar, ou -1. */
  | { tipo: 'cheia'; posto: number; nova: number };

interface Estado {
  presos: boolean[];
  /** Quantos parafusos ainda seguram cada chapa. */
  seguram: number[];
  /** Caixa aberta em cada posto (-1: nenhuma) e quantos parafusos já tem. */
  postos: { caixa: number; tem: number }[];
  proxima: number;
  vagas: number[]; // parafuso guardado em cada furo, ou -1
}

/** Distância até a borda da chapa: negativa dentro dela. */
function borda(c: Chapa, x: number, y: number): number {
  const a = (-c.giro * Math.PI) / 180;
  const [dx, dy] = [x - c.x, y - c.y];
  return Math.max(Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) - c.w / 2, Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) - c.h / 2);
}

export class Cadeirinha {
  readonly chapas: Chapa[] = [];
  readonly parafusos: Parafuso[] = [];
  /** Cores das caixas, na ordem em que chegam. */
  readonly caixas: number[] = [];
  estado!: Estado;
  /** Mais furos ocupados ao mesmo tempo até agora. */
  pico = 0;
  dicas = 0;
  prontas = 0;
  /** Que chapas ficam por cima de cada parafuso. */
  private readonly tampas: number[][] = [];

  constructor(readonly cfg: CfgCadeirinha, semente: number) {
    const rng = seeded(semente * 6007 + 71);
    // sorteia algumas bancadas e fica com a que mais castiga quem solta parafuso sem pensar
    let melhor = { dureza: -1, tudo: [] as unknown[][] };
    const partes: unknown[][] = [this.chapas, this.parafusos, this.caixas, this.tampas];
    for (let k = 0; k < cfg.sorteios; k++) {
      while (!this.montar(rng));
      const dureza = this.dureza(rng);
      if (dureza > melhor.dureza) melhor = { dureza, tudo: partes.map((p) => [...p]) };
    }
    partes.forEach((p, i) => p.splice(0, p.length, ...melhor.tudo[i]));
    this.zerar();
  }

  /** Média de furos usados por quem solta qualquer parafuso que tenha caixa. */
  private dureza(rng: () => number): number {
    let soma = 0;
    for (let t = 0; t < 20; t++) soma += this.partida(this.copia(this.estado), 1, rng).pico;
    return soma / 20;
  }

  /** Joga daqui até o fim (ou até travar), quase sempre preferindo quem tem caixa aberta. */
  private partida(e: Estado, capricho: number, rng: () => number): { primeiro: number; pico: number; fim: boolean } {
    let primeiro = -1;
    let pico = 0;
    for (;;) {
      const js = this.jogadas(e);
      if (!js.length) return { primeiro, pico, fim: !e.presos.includes(true) };
      const bons = js.filter((i) => this.postoDe(e, this.parafusos[i].cor) >= 0);
      const i = pick(bons.length && rng() < capricho ? bons : js, rng);
      if (primeiro < 0) primeiro = i;
      this.tirarDe(e, i);
      pico = Math.max(pico, e.vagas.filter((v) => v >= 0).length);
    }
  }

  private montar(rng: () => number): boolean {
    const { w, h } = CADEIRINHA.area;
    this.chapas.length = this.parafusos.length = this.caixas.length = this.tampas.length = 0;
    for (let t = 0; t < 1500 && this.chapas.length < this.cfg.chapas; t++) this.porChapa(rng, w, h);
    if (this.chapas.length < this.cfg.chapas || this.parafusos.length % CADEIRINHA.caixa) return false;
    this.parafusos.forEach((p) => this.tampas.push(this.chapas.map((_, i) => i).filter((i) => i > p.chapa && borda(this.chapas[i], p.x, p.y) < CADEIRINHA.raio)));
    // uma parte começa coberta, senão a ordem não importa
    if (this.tampas.filter((q) => q.length).length < this.parafusos.length * this.cfg.cobertos) return false;
    for (let t = 0; t < 30; t++) if (this.pintar(rng)) return true;
    return false;
  }

  private porChapa(rng: () => number, w: number, h: number) {
    // a última chapa fecha a conta: os parafusos têm de encher caixas inteiras
    const sobra = this.chapas.length === this.cfg.chapas - 1 ? this.parafusos.length % CADEIRINHA.caixa : -1;
    const quadrada = sobra < 0 ? rng() < 0.25 : sobra === 2;
    const comprida = !quadrada && (sobra < 0 ? rng() < 0.45 : sobra === 0);
    const c: Chapa = {
      w: quadrada ? 190 : comprida ? 290 + Math.round(rng() * 60) : 170 + Math.round(rng() * 60), h: quadrada ? 176 : 104,
      giro: quadrada ? pick([0, 0, 15, -15], rng) : pick([0, 90, 35, -35, 60, -60], rng), x: 0, y: 0,
    };
    const a = (c.giro * Math.PI) / 180;
    const [mx, my] = [(Math.abs(Math.cos(a)) * c.w + Math.abs(Math.sin(a)) * c.h) / 2, (Math.abs(Math.sin(a)) * c.w + Math.abs(Math.cos(a)) * c.h) / 2];
    const alvo = this.parafusos.length && rng() < 0.92 ? pick(this.parafusos, rng) : null;
    if (alvo) {
      // cai de propósito em cima de um parafuso, entre os furos dela
      const lx = (rng() < 0.5 ? -1 : 1) * (c.w / 2 - 40) * (comprida ? 0.5 : rng() * 0.4);
      const ly = (rng() - 0.5) * (quadrada ? 60 : 40);
      c.x = Math.round(alvo.x - (lx * Math.cos(a) - ly * Math.sin(a)));
      c.y = Math.round(alvo.y - (lx * Math.sin(a) + ly * Math.cos(a)));
      if (c.x < mx || c.y < my || c.x > w - mx || c.y > h - my) return;
    } else {
      c.x = Math.round(mx + rng() * (w - mx * 2));
      c.y = Math.round(my + rng() * (h - my * 2));
    }
    const [px, py] = [c.w / 2 - 40, c.h / 2 - 40];
    const furos = quadrada ? [[-px, -py], [px, -py], [-px, py], [px, py]] : comprida ? [[-px, 0], [0, 0], [px, 0]] : [[-px, 0], [px, 0]];
    const novos = furos.map(([x, y]) => ({ x: c.x + x * Math.cos(a) - y * Math.sin(a), y: c.y + x * Math.sin(a) + y * Math.cos(a), chapa: this.chapas.length, cor: 0 }));
    // ou a chapa cobre bem o parafuso, ou nem encosta nele; e os que aparecem não ficam colados
    for (const p of this.parafusos) {
      const b = borda(c, p.x, p.y);
      if (Math.abs(b - CADEIRINHA.raio) < 6) return;
      if (b < -CADEIRINHA.raio) continue;
      if (novos.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < CADEIRINHA.raio * 2 + 8)) return;
    }
    // não esconde uma chapa inteira de quem está jogando
    if (this.chapas.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < 60)) return;
    this.chapas.push(c);
    this.parafusos.push(...novos);
  }

  /** Escolhe as cores andando por uma ordem que funciona, e confere jogando. */
  private pintar(rng: () => number): boolean {
    const n = this.parafusos.length / CADEIRINHA.caixa;
    this.caixas.length = 0;
    for (let k = 0; k < n; k++) {
      const recentes = this.caixas.slice(-Math.min(3, this.cfg.cores - 1));
      this.caixas.push(pick(Array.from({ length: this.cfg.cores }, (_, i) => i).filter((i) => !recentes.includes(i)), rng));
    }
    this.zerar();
    const { presos, seguram } = this.copia(this.estado);
    const ordem: number[] = [];
    const falta = this.caixas.map(() => CADEIRINHA.caixa);
    while (ordem.length < presos.length) {
      const i = pick(presos.map((_, k) => k).filter((k) => presos[k] && this.descoberto(k, { seguram })), rng);
      presos[i] = false;
      seguram[this.parafusos[i].chapa]--;
      ordem.push(i);
      const abertas = falta.map((_, k) => k).filter((k) => falta[k] > 0);
      // às vezes o parafuso é de uma caixa que ainda vai chegar
      const k = abertas.length > 2 && rng() < 0.4 ? pick(abertas.slice(2, 6), rng) : pick(abertas.slice(0, 2), rng);
      falta[k]--;
      this.parafusos[i].cor = this.caixas[k];
    }
    let pico = 0;
    const e = this.copia(this.estado);
    for (const i of ordem) {
      if (!this.tirarDe(e, i)) return false;
      pico = Math.max(pico, e.vagas.filter((v) => v >= 0).length);
    }
    return pico <= CADEIRINHA.metas.tres && pico > 0;
  }

  private zerar() {
    this.estado = {
      presos: this.parafusos.map(() => true),
      seguram: this.chapas.map((_, c) => this.parafusos.filter((p) => p.chapa === c).length),
      postos: Array.from({ length: CADEIRINHA.abertas }, (_, i) => ({ caixa: i < this.caixas.length ? i : -1, tem: 0 })),
      proxima: Math.min(CADEIRINHA.abertas, this.caixas.length),
      vagas: Array(this.cfg.vagas).fill(-1),
    };
  }

  private copia(e: Estado): Estado {
    return { presos: [...e.presos], seguram: [...e.seguram], postos: e.postos.map((p) => ({ ...p })), proxima: e.proxima, vagas: [...e.vagas] };
  }

  private descoberto(i: number, e: Pick<Estado, 'seguram'>): boolean {
    return this.tampas[i].every((c) => !e.seguram[c]);
  }

  /** A chapa que cobre o parafuso, ou -1 se ele está à vista. */
  coberto(i: number): number {
    return this.tampas[i].filter((c) => this.estado.seguram[c]).pop() ?? -1;
  }

  private postoDe(e: Estado, cor: number): number {
    return e.postos.findIndex((p) => p.caixa >= 0 && this.caixas[p.caixa] === cor);
  }

  private tirarDe(e: Estado, i: number): Evento[] | null {
    if (!e.presos[i] || !this.descoberto(i, e)) return null;
    const ev: Evento[] = [];
    let posto = this.postoDe(e, this.parafusos[i].cor);
    if (posto < 0) {
      const vaga = e.vagas.indexOf(-1);
      if (vaga < 0) return null;
      e.vagas[vaga] = i;
      ev.push({ tipo: 'vaga', parafuso: i, vaga });
    }
    e.presos[i] = false;
    e.seguram[this.parafusos[i].chapa]--;
    let entra = posto >= 0 ? i : -1;
    while (entra >= 0) {
      const p = e.postos[posto];
      ev.push({ tipo: 'caixa', parafuso: entra, posto, furo: p.tem++ });
      if (p.tem === CADEIRINHA.caixa) {
        const tem = e.proxima < this.caixas.length;
        e.postos[posto] = { caixa: tem ? e.proxima++ : -1, tem: 0 };
        ev.push({ tipo: 'cheia', posto, nova: tem ? this.caixas[e.postos[posto].caixa] : -1 });
      }
      // quem estava guardado vai para a caixa que chegou
      const v = e.vagas.findIndex((q) => q >= 0 && this.postoDe(e, this.parafusos[q].cor) >= 0);
      entra = v < 0 ? -1 : e.vagas[v];
      if (entra >= 0) {
        posto = this.postoDe(e, this.parafusos[entra].cor);
        e.vagas[v] = -1;
      }
    }
    const c = this.parafusos[i].chapa;
    if (!e.seguram[c]) ev.push({ tipo: 'chapa', chapa: c });
    return ev;
  }

  /** Solta um parafuso à vista. null: está coberto ou não há onde pôr. */
  tirar(i: number): Evento[] | null {
    const ev = this.tirarDe(this.estado, i);
    if (!ev) return null;
    this.pico = Math.max(this.pico, this.guardados);
    this.prontas += ev.filter((q) => q.tipo === 'cheia').length;
    return ev;
  }

  get guardados(): number {
    return this.estado.vagas.filter((v) => v >= 0).length;
  }

  get pronta(): boolean {
    return this.prontas === this.caixas.length;
  }

  private jogadas(e: Estado): number[] {
    const cheio = !e.vagas.includes(-1);
    return this.parafusos.map((_, i) => i).filter((i) => e.presos[i] && this.descoberto(i, e) && (!cheio || this.postoDe(e, this.parafusos[i].cor) >= 0));
  }

  /** Segunda chance: mais um furo. */
  maisUmFuro() {
    this.estado.vagas.push(-1);
  }

  get travou(): boolean {
    return !this.pronta && !this.jogadas(this.estado).length;
  }

  /** Um parafuso que ainda leva ao fim, ou -1 se não achou. Testa muitas partidas curtas daqui para a frente. */
  dica(): number {
    if (this.dicas >= CADEIRINHA.dicas) return -1;
    const rng = seeded(this.prontas * 97 + this.estado.presos.filter(Boolean).length);
    let melhor = { i: -1, pico: 99 };
    for (let t = 0; t < 160 && melhor.pico > this.guardados; t++) {
      const p = this.partida(this.copia(this.estado), 0.9, rng);
      if (p.fim && p.pico < melhor.pico) melhor = { i: p.primeiro, pico: p.pico };
    }
    if (melhor.i >= 0) this.dicas++;
    return melhor.i;
  }

  estrelas(): number {
    if (!this.pronta) return 0;
    const n = this.pico + this.dicas;
    return n <= CADEIRINHA.metas.tres ? 3 : n <= CADEIRINHA.metas.duas ? 2 : 1;
  }
}
