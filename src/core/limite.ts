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

  ajudar() {
    this.total += this.ajuda;
  }

  /** Três perto do menor caminho, duas até perto do limite, uma por conseguir. */
  estrelas(usados: number): number {
    const sobra = this.inicial - this.ideal;
    return usados <= this.ideal + Math.ceil(sobra * 0.35) ? 3 : usados <= this.ideal + Math.ceil(sobra * 0.7) ? 2 : 1;
  }
}
