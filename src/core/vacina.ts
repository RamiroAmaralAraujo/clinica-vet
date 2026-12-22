// Regras da Vacina na hora certa (sem Phaser): o ponteiro vai e volta, e o paciente nervoso o deixa rápido e a área verde, pequena.
import { MIMOS, VACINA } from '../data/vacina';

export type Aplicacao = 'perfeito' | 'bom' | 'susto';

export class Vacina {
  calma = 1;
  fase = 0; // onde o ponteiro está no vai e vem, em voltas
  alvo = 0; // meio da área verde, de -1 a 1
  desejo = 0; // índice do mimo que ele quer agora
  atendidos = 0;
  sustos = 0;
  perfeitos = 0;
  private troca = 0;

  constructor(readonly cfg: { pacientes: number; velocidade: number; area: number; inquieto: number }, private rng: () => number = Math.random) {
    this.proximo();
  }

  /** Posição do ponteiro, de -1 (esquerda) a 1 (direita), sempre no mesmo passo. */
  get ponteiro(): number {
    const f = this.fase % 1;
    return f < 0.5 ? f * 4 - 1 : 3 - f * 4;
  }

  /** Largura da área verde agora: encolhe até a metade quando ele fica nervoso. */
  get area(): number {
    return this.cfg.area * (0.5 + 0.5 * this.calma);
  }

  get venceu(): boolean {
    return this.atendidos >= this.cfg.pacientes;
  }

  get perdeu(): boolean {
    return this.sustos >= VACINA.sustos;
  }

  private proximo() {
    this.calma = 1;
    this.alvo = (this.rng() * 2 - 1) * 0.6;
    this.novoDesejo();
  }

  private novoDesejo() {
    const outros = MIMOS.map((_, i) => i).filter((i) => i !== this.desejo);
    this.desejo = outros[Math.floor(this.rng() * outros.length)];
    this.troca = VACINA.novoDesejo[0] + this.rng() * (VACINA.novoDesejo[1] - VACINA.novoDesejo[0]);
  }

  passar(s: number) {
    if (this.venceu || this.perdeu) return;
    this.calma = Math.max(0, this.calma - this.cfg.inquieto * s);
    this.fase += (this.cfg.velocidade * (1 + 0.8 * (1 - this.calma)) * s) / 2;
    this.troca -= s;
    if (this.troca <= 0) this.novoDesejo();
  }

  /** Oferece um mimo: o que ele quer acalma, os outros irritam. */
  distrair(mimo: number): boolean {
    const certo = mimo === this.desejo;
    this.calma = Math.min(1, Math.max(0, this.calma + (certo ? VACINA.acalma : -VACINA.irrita)));
    if (certo) this.novoDesejo();
    return certo;
  }

  aplicar(): Aplicacao {
    const longe = Math.abs(this.ponteiro - this.alvo);
    if (longe > this.area) {
      this.sustos++;
      this.calma = Math.max(0, this.calma - 0.3);
      return 'susto';
    }
    const perfeito = longe <= this.area * VACINA.perfeito;
    if (perfeito) this.perfeitos++;
    this.atendidos++;
    if (!this.venceu) this.proximo();
    return perfeito ? 'perfeito' : 'bom';
  }

  /** Três sem nenhum susto, duas com um, uma por atender a fila. */
  estrelas(): number {
    return this.venceu ? Math.max(1, 3 - this.sustos) : 0;
  }
}
