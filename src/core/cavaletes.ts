// Regras da Pista de cavaletes (sem Phaser): cada barra pede um toque para as patas da frente e outro para as de trás.
import { CAVALETES, type CfgCavaletes } from '../data/cavaletes';
import { seeded } from './rng';

export type Pata = 'frente' | 'tras';
export type Resultado = 'perfeito' | 'bom' | 'tropeco';

export interface Batida {
  barra: number;
  pata: Pata;
  em: number;
  /** null: ainda não chegou. */
  foi: Resultado | null;
}

export class Cavaletes {
  /** Quando cada barra chega às patas da frente. */
  readonly barras: number[] = [];
  readonly batidas: Batida[] = [];
  tempo = 0;
  seguidos = 0;
  maior = 0;
  /** Toques sem barra por perto. */
  vazios = 0;
  folego: number;
  /** Quando a pista acelera. */
  muda = Infinity;

  constructor(readonly cfg: CfgCavaletes, semente: number) {
    const rng = seeded(semente * 3571 + 23);
    this.folego = cfg.folego;
    const tras = (t: number) => this.quando(this.onde(t) + CAVALETES.corpo);
    const cabe = (t: number) => [t, tras(t)].every((q) => this.batidas.every((b) => Math.abs(b.em - q) >= CAVALETES.respiro));
    let t = CAVALETES.entrada;
    while (this.barras.length < cfg.barras) {
      if (cfg.acelera > 1 && this.barras.length === Math.floor(cfg.barras / 2)) {
        this.muda = this.batidas[this.batidas.length - 1].em + 0.3;
        t = Math.max(t, this.muda + 0.9);
      }
      while (!cabe(t)) t += 0.03;
      const barra = this.barras.push(t) - 1;
      this.batidas.push({ barra, pata: 'frente', em: t, foi: null }, { barra, pata: 'tras', em: tras(t), foi: null });
      const [a, b] = cfg.intervalo;
      t += rng() < cfg.dupla ? CAVALETES.respiro + 0.08 : a + rng() * (b - a);
    }
    this.batidas.sort((p, q) => p.em - q.em);
  }

  /** Quanto a pista já andou num instante, em pixels. */
  onde(t: number): number {
    const { velocidade, acelera } = this.cfg;
    return t <= this.muda ? t * velocidade : (this.muda + (t - this.muda) * acelera) * velocidade;
  }

  /** O instante em que a pista chega a uma distância. */
  private quando(d: number): number {
    const { velocidade, acelera } = this.cfg;
    const t = d / velocidade;
    return t <= this.muda ? t : this.muda + (t - this.muda) / acelera;
  }

  get rapida(): boolean {
    return this.tempo >= this.muda;
  }

  get cansou(): boolean {
    return this.folego <= 0;
  }

  /** Segunda chance: mais fôlego. */
  respirar() {
    this.folego = 2;
  }

  get acabou(): boolean {
    return this.batidas.every((b) => b.foi);
  }

  /** Anda no tempo e devolve as batidas que passaram sem toque. */
  passar(s: number): Batida[] {
    this.tempo += s;
    const perdidas = this.batidas.filter((b) => !b.foi && this.tempo > b.em + CAVALETES.bom);
    for (const b of perdidas) b.foi = 'tropeco';
    if (perdidas.length) this.seguidos = 0;
    this.folego = Math.max(0, this.folego - perdidas.length);
    return perdidas;
  }

  /** Toque: levanta as patas. Longe de qualquer barra não acontece nada além do pulinho. */
  tocar(pata: Pata): Batida | null {
    const b = this.batidas.find((q) => !q.foi && q.pata === pata);
    const erro = b ? Math.abs(b.em - this.tempo) : Infinity;
    if (!b || erro > CAVALETES.bom) {
      this.seguidos = 0;
      this.vazios++;
      return null;
    }
    b.foi = erro <= CAVALETES.perfeito ? 'perfeito' : 'bom';
    this.maior = Math.max(this.maior, ++this.seguidos);
    if (this.seguidos % CAVALETES.recupera === 0) this.folego = Math.min(this.cfg.folego, this.folego + 1);
    return b;
  }

  conta(r: Resultado): number {
    return this.batidas.filter((b) => b.foi === r).length;
  }

  nota(): number {
    const { valor, vazio } = CAVALETES;
    const pontos = this.conta('perfeito') * valor.perfeito + this.conta('bom') * valor.bom - Math.max(0, this.vazios - vazio.livres) * vazio.desconto;
    return Math.max(0, pontos / this.batidas.length);
  }

  estrelas(): number {
    return this.cansou ? 0 : CAVALETES.metas.filter((m) => this.nota() >= m).length;
  }
}
