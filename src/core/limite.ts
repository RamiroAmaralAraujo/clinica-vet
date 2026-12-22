// Limite de movimentos, igual em todos os minigames que se perdem por gastar demais.

export class Limite {
  total: number;
  private readonly inicial: number;

  /** `ideal`: o menor número de movimentos que resolve; `folga`: quantas vezes isso a fase deixa gastar. */
  constructor(readonly ideal: number, folga: number, extra = 2) {
    this.total = this.inicial = Math.ceil(ideal * folga) + extra;
  }

  resta(usados: number): number {
    return Math.max(0, this.total - usados);
  }

  /** O que a segunda chance dá. */
  get ajuda(): number {
    return Math.max(4, Math.ceil(this.inicial * 0.25));
  }

  /** `usados`: uma dica pode ter passado do limite, e a ajuda conta a partir daí. */
  ajudar(usados = 0) {
    this.total = Math.max(this.total, usados) + this.ajuda;
  }

  /** Até quantos movimentos dá para fazer com este número de estrelas. */
  ate(estrelas: 2 | 3): number {
    return this.ideal + Math.ceil((this.inicial - this.ideal) * (estrelas === 3 ? 0.35 : 0.7));
  }

  /** Três perto do menor caminho, duas até perto do limite, uma por conseguir. */
  estrelas(usados: number): number {
    return usados <= this.ate(3) ? 3 : usados <= this.ate(2) ? 2 : 1;
  }
}
