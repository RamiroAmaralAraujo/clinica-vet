// Regras da Hora da ração (sem Phaser): segurar o dedo despeja, soltar para, e ainda cai um restinho.
import { FOME, RACAO, type Jorro, type Truque } from '../data/racao';

export type Medida = 'perfeito' | 'bom' | 'completou' | 'falta' | 'passou';

export interface Pedido {
  bicho: string;
  alvo: number;
  jorro: Jorro;
  truque: Truque;
}

export class Racao {
  readonly fila: Pedido[];
  vez = 0;
  nivel = 0;
  servindo = false;
  pontos = 0;
  perfeitos = 0;
  erros = 0;
  private relogio = 0; // da faixa que balança
  private espera = 0; // segundos até medir o pote furado
  private caindo = 0; // segundos de restinho
  private tempo = 0; // segundos despejando neste pote
  private tentativas = 0;

  constructor(readonly cfg: { pacientes: number; faixa: number; vazao: number; jorros: Jorro[]; truques: Truque[]; enrolados: number }, rng: () => number = Math.random) {
    const nomes: string[] = [];
    this.fila = Array.from({ length: cfg.pacientes }, () => {
      if (!nomes.length) nomes.push(...Object.keys(FOME));
      const bicho = nomes.splice(Math.floor(rng() * nomes.length), 1)[0];
      const [min, max] = FOME[bicho];
      const truque = cfg.truques.length && rng() < cfg.enrolados ? cfg.truques[Math.floor(rng() * cfg.truques.length)] : 'nenhum';
      return { bicho, alvo: min + rng() * (max - min), jorro: cfg.jorros[Math.floor(rng() * cfg.jorros.length)], truque };
    });
  }

  get pedido(): Pedido {
    return this.fila[Math.min(this.vez, this.fila.length - 1)];
  }

  /** Meio da faixa certa neste instante, ou daqui a `s` segundos. */
  alvo(s = 0): number {
    const { alvo, truque } = this.pedido;
    return truque === 'balanca' ? alvo + RACAO.balanco.quanto * Math.sin((this.relogio + s) * RACAO.balanco.ritmo) : alvo;
  }

  get perdeu(): boolean {
    return this.erros >= RACAO.erros;
  }

  /** Segunda chance: perdoa um pote. */
  perdoar() {
    this.erros = RACAO.erros - 1;
  }

  get acabou(): boolean {
    return this.vez >= this.fila.length;
  }

  /** Potes por segundo neste instante. */
  get vazao(): number {
    const v = this.cfg.vazao;
    if (this.pedido.jorro === 'acelera') return v * Math.min(1.7, 0.6 + this.tempo * 0.75);
    if (this.pedido.jorro === 'trancos') return v * (1 + 0.65 * Math.sin(this.tempo * 9));
    return v;
  }

  get caiu(): boolean {
    return this.servindo || this.caindo > 0;
  }

  /** Parou de cair, mas o pote furado ainda está vazando. */
  get vazando(): boolean {
    return this.espera > 0;
  }

  segurar() {
    if (this.acabou || this.perdeu || this.caiu || this.vazando) return;
    this.servindo = true;
    this.tentativas++;
  }

  soltar() {
    if (!this.servindo) return;
    this.servindo = false;
    this.caindo = RACAO.resto;
  }

  /** Avança o tempo; devolve a medida quando a ração para de cair. */
  passar(s: number): Medida | null {
    this.relogio += s;
    if (this.vazando) {
      this.nivel = Math.max(0, this.nivel - RACAO.furo.vaza * Math.min(s, this.espera));
      this.espera = Math.max(0, this.espera - s);
      return this.espera > 0 ? null : this.medir();
    }
    if (!this.caiu) return null;
    const v = this.vazao;
    if (this.servindo) {
      this.tempo += s;
      this.nivel += v * s;
      if (this.nivel >= 1) {
        this.nivel = 1;
        this.servindo = false;
        return 'passou';
      }
      return null;
    }
    const antes = this.caindo;
    this.caindo = Math.max(0, antes - s);
    // o restinho vai rareando até parar
    this.nivel = Math.min(1, this.nivel + v * (antes - this.caindo) * (antes / RACAO.resto));
    if (this.caindo > 0) return null;
    if (this.pedido.truque !== 'furado') return this.medir();
    this.espera = RACAO.furo.espera;
    return null;
  }

  private medir(): Medida {
    const erro = this.nivel - this.alvo();
    if (erro > this.cfg.faixa) return 'passou';
    if (erro < -this.cfg.faixa) return 'falta';
    if (this.tentativas > 1) return 'completou';
    return Math.abs(erro) <= this.cfg.faixa * RACAO.perfeito ? 'perfeito' : 'bom';
  }

  /** Entrega o pote e chama o próximo. */
  entregar(m: Medida) {
    if (m === 'falta') return;
    if (m === 'passou') this.erros++;
    else this.pontos += RACAO.pontos[m];
    if (m === 'perfeito') this.perfeitos++;
    this.vez++;
    Object.assign(this, { nivel: 0, servindo: false, caindo: 0, tempo: 0, tentativas: 0 });
  }

  estrelas(): number {
    const parte = this.pontos / (this.fila.length * RACAO.pontos.bom);
    return this.acabou && !this.perdeu ? Math.max(1, RACAO.metas.filter((m) => parte >= m).length) : 0;
  }
}
