// Regras da Onda certa (sem Phaser): mexer nos controles até a onda do aparelho encaixar na do paciente.
import { ONDA, type CfgOnda, type Controle } from '../data/onda';
import { seeded } from './rng';

export type Onda = Record<Controle, number>; // cada controle vai de 0 a 1

export class OndaCerta {
  readonly alvos: Onda[] = [];
  readonly atual: Onda = { altura: 0.5, largura: 0.5, posicao: 0 };
  area = 0;
  tempo = 0;
  /** Há quanto tempo a onda está encaixada. */
  presa = 0;
  /** Segundos até acabar o tempo. */
  limite: number;

  constructor(readonly cfg: CfgOnda, semente: number) {
    const rng = seeded(semente * 2657 + 83);
    const { balanco, balancoLargura, controles } = cfg;
    this.limite = Math.round(this.metas().tres * cfg.folga);
    const sorteia = (longeDe: number, margem: number) => {
      for (;;) {
        const v = margem + rng() * (1 - margem * 2);
        if (Math.abs(v - longeDe) >= ONDA.longe) return v;
      }
    };
    for (const c of controles) this.atual[c] = 0.2 + rng() * 0.6;
    let de: Onda = { ...this.atual };
    for (let k = 0; k < cfg.areas; k++) {
      const alvo: Onda = { altura: sorteia(de.altura, 0.05 + balanco), largura: sorteia(de.largura, 0.05 + balancoLargura), posicao: controles.includes('posicao') ? sorteia(de.posicao, 0.05) : 0 };
      this.alvos.push(alvo);
      de = alvo;
    }
  }

  /** A onda do paciente agora, já com o balanço da respiração. */
  get alvo(): Onda {
    const a = this.alvos[Math.min(this.area, this.alvos.length - 1)];
    return { ...a, altura: a.altura + Math.sin(this.tempo * 1.1) * this.cfg.balanco, largura: a.largura + Math.sin(this.tempo * 0.8 + 1) * this.cfg.balancoLargura };
  }

  /** O controle mais longe do certo, e quanto falta. */
  private erro(): number {
    const a = this.alvo;
    return Math.max(...this.cfg.controles.map((c) => Math.abs(a[c] - this.atual[c])));
  }

  get encaixada(): boolean {
    return this.erro() <= this.cfg.tolerancia;
  }

  /** De 0 (longe) a 1 (encaixada). */
  encaixe(): number {
    const { tolerancia } = this.cfg;
    return Math.max(0, Math.min(1, 1 - (this.erro() - tolerancia) / 0.5));
  }

  get acabou(): boolean {
    return this.area >= this.alvos.length;
  }

  get perdeu(): boolean {
    return !this.acabou && this.tempo >= this.limite;
  }

  mexer(c: Controle, v: number) {
    if (this.cfg.controles.includes(c)) this.atual[c] = Math.max(0, Math.min(1, v));
  }

  /** Anda no tempo. Devolve true quando uma área fica pronta. */
  passar(s: number): boolean {
    if (this.acabou || this.perdeu) return false;
    this.tempo += s;
    this.presa = this.encaixada ? this.presa + s : 0;
    if (this.presa < this.cfg.segura) return false;
    this.presa = 0;
    this.area++;
    return true;
  }

  /** Tempo total para três e para duas estrelas. */
  metas(): { tres: number; duas: number } {
    const { base, posicao, balanco } = ONDA.tempo;
    const tres = this.cfg.areas * (base + (this.cfg.controles.includes('posicao') ? posicao : 0) + (this.cfg.balanco || this.cfg.balancoLargura ? balanco : 0));
    return { tres, duas: Math.round((tres * (1 + this.cfg.folga)) / 2) };
  }

  estrelas(): number {
    const m = this.metas();
    return this.tempo <= m.tres ? 3 : this.tempo <= m.duas ? 2 : 1;
  }
}
