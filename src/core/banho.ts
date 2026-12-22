// Regras do Banho e tosa (sem Phaser): o pelo é uma nuvem de pontos que passa por espuma, água e secador.
import { BANHO, LACOS, type CorDoLaco } from '../data/banho';

export type EtapaDoBanho = 'ensaboar' | 'enxaguar' | 'secar' | 'laco' | 'fim';
const ORDEM: EtapaDoBanho[] = ['ensaboar', 'enxaguar', 'secar', 'laco', 'fim'];

export interface PontoDoPelo {
  x: number;
  y: number;
  sujo: boolean;
  carga: number; // quanto a etapa atual já andou neste ponto
  pronto: boolean; // terminou a etapa atual
}

export class Banho {
  etapa: EtapaDoBanho = 'ensaboar';
  readonly pontos: PontoDoPelo[];
  /** O laço que o bichinho pediu. */
  readonly pedido: CorDoLaco;
  pulgas: number;
  segundos = 0;
  acertouLaco = false;
  private sacudiu = false;
  private extra = 0;
  private sujeira = 0;

  constructor(lugares: { x: number; y: number }[], private cfg: { manchas: number; pulgas: number; sacode: boolean; tempo: number; limite: number }, private rng: () => number = Math.random) {
    this.pontos = lugares.map((p) => ({ ...p, sujo: false, carga: 0, pronto: false }));
    const livres = [...this.pontos];
    for (let k = 0; k < cfg.manchas && livres.length; k++) livres.splice(Math.floor(rng() * livres.length), 1)[0].sujo = true;
    this.pulgas = cfg.pulgas;
    this.pedido = LACOS[Math.floor(rng() * LACOS.length)];
  }

  /** Avança o relógio. Devolve o ponto que uma pulga acabou de sujar, ou -1. */
  passarTempo(s: number): number {
    if (this.etapa === 'fim') return -1;
    this.segundos += s;
    if (this.etapa !== 'ensaboar' || !this.pulgas) return -1;
    this.sujeira += s * this.pulgas;
    if (this.sujeira < BANHO.suja) return -1;
    this.sujeira = 0;
    const limpos = this.pontos.map((_, i) => i).filter((i) => this.pontos[i].pronto);
    if (!limpos.length) return -1;
    const i = limpos[Math.floor(this.rng() * limpos.length)];
    Object.assign(this.pontos[i], { pronto: false, sujo: true, carga: 0 });
    return i;
  }

  /** Segundos de água que restam. */
  get resta(): number {
    return Math.max(0, this.cfg.limite + this.extra - this.segundos);
  }

  get perdeu(): boolean {
    return this.etapa !== 'fim' && this.resta <= 0;
  }

  maisTempo(s: number) {
    this.extra += s;
  }

  /** Parte do pelo pronta na etapa atual (0 a 1). */
  parte(): number {
    return this.pontos.length ? this.pontos.filter((p) => p.pronto).length / this.pontos.length : 1;
  }

  private precisa(p: PontoDoPelo): number {
    if (this.etapa === 'ensaboar') return BANHO.esfregar * (p.sujo ? BANHO.sujeira : 1);
    return this.etapa === 'enxaguar' ? BANHO.agua : BANHO.vento;
  }

  /** Passa a ferramenta em (x, y). `forca`: px esfregados na espuma, segundos na água e no secador. Devolve os pontos que ficaram prontos. */
  usar(x: number, y: number, forca: number): number[] {
    if (this.etapa === 'laco' || this.etapa === 'fim') return [];
    const novos: number[] = [];
    this.pontos.forEach((p, i) => {
      if (p.pronto || Math.hypot(p.x - x, p.y - y) > BANHO.raio) return;
      p.carga += forca;
      if (p.carga < this.precisa(p)) return;
      p.pronto = true;
      novos.push(i);
    });
    return novos;
  }

  /** Hora de se sacudir (uma vez, com metade da espuma feita): devolve os pontos que perderam a espuma. */
  sacudir(): number[] {
    if (!this.cfg.sacode || this.sacudiu || this.etapa !== 'ensaboar' || this.parte() < 0.55) return [];
    this.sacudiu = true;
    const prontos = this.pontos.map((_, i) => i).filter((i) => this.pontos[i].pronto && !this.pontos[i].sujo);
    const caem = prontos.filter(() => this.rng() < 0.35);
    for (const i of caem) Object.assign(this.pontos[i], { pronto: false, carga: 0 });
    return caem;
  }

  pegarPulga(): boolean {
    if (this.pulgas <= 0) return false;
    this.pulgas--;
    return true;
  }

  /** Etapa terminada (na espuma, sem pulga nenhuma)? */
  terminou(): boolean {
    return this.etapa !== 'laco' && this.etapa !== 'fim' && this.parte() >= BANHO.completo && (this.etapa !== 'ensaboar' || this.pulgas === 0);
  }

  avancar() {
    this.etapa = ORDEM[Math.min(ORDEM.length - 1, ORDEM.indexOf(this.etapa) + 1)];
    for (const p of this.pontos) Object.assign(p, { carga: 0, pronto: false });
  }

  escolherLaco(cor: CorDoLaco): boolean {
    if (this.etapa !== 'laco') return false;
    this.acertouLaco = cor === this.pedido;
    this.etapa = 'fim';
    return this.acertouLaco;
  }

  /** Uma pelo banho, uma pelo laço pedido e uma pela rapidez. */
  estrelas(): number {
    return this.etapa !== 'fim' ? 0 : 1 + (this.acertouLaco ? 1 : 0) + (this.segundos <= this.cfg.tempo ? 1 : 0);
  }
}
