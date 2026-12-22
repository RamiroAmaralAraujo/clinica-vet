// Regras da Hora da ração (sem Phaser): segurar o dedo despeja, soltar para, e ainda cai um restinho.
import { FOME, RACAO, type Jorro } from '../data/racao';

export type Medida = 'perfeito' | 'bom' | 'completou' | 'falta' | 'passou';

export interface Pedido {
  bicho: string;
  alvo: number;
  jorro: Jorro;
}

export class Racao {
  readonly fila: Pedido[];
  vez = 0;
  nivel = 0;
  servindo = false;
  pontos = 0;
  perfeitos = 0;
  private caindo = 0; // segundos de restinho
  private tempo = 0; // segundos despejando neste pote
  private tentativas = 0;

  constructor(readonly cfg: { pacientes: number; faixa: number; vazao: number; jorros: Jorro[] }, rng: () => number = Math.random) {
    const nomes: string[] = [];
    this.fila = Array.from({ length: cfg.pacientes }, () => {
      if (!nomes.length) nomes.push(...Object.keys(FOME));
      const bicho = nomes.splice(Math.floor(rng() * nomes.length), 1)[0];
      const [min, max] = FOME[bicho];
      return { bicho, alvo: min + rng() * (max - min), jorro: cfg.jorros[Math.floor(rng() * cfg.jorros.length)] };
    });
  }

  get pedido(): Pedido {
    return this.fila[Math.min(this.vez, this.fila.length - 1)];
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

  segurar() {
    if (this.acabou || this.caiu) return;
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
    return this.caindo > 0 ? null : this.medir();
  }

  private medir(): Medida {
    const erro = this.nivel - this.pedido.alvo;
    if (erro > this.cfg.faixa) return 'passou';
    if (erro < -this.cfg.faixa) return 'falta';
    if (this.tentativas > 1) return 'completou';
    return Math.abs(erro) <= this.cfg.faixa * RACAO.perfeito ? 'perfeito' : 'bom';
  }

  /** Entrega o pote e chama o próximo. */
  entregar(m: Medida) {
    if (m === 'falta') return;
    if (m !== 'passou') this.pontos += RACAO.pontos[m];
    if (m === 'perfeito') this.perfeitos++;
    this.vez++;
    Object.assign(this, { nivel: 0, servindo: false, caindo: 0, tempo: 0, tentativas: 0 });
  }

  estrelas(): number {
    const parte = this.pontos / (this.fila.length * RACAO.pontos.bom);
    return this.acabou ? RACAO.metas.filter((m) => parte >= m).length : 0;
  }
}
