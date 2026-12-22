// Um caminho de vários trechos retos (sem Phaser): diz onde está quem já andou `d`.
import type { PontoMundo } from './cidade';

export class Percurso {
  /** Quanto já se andou no começo de cada trecho. */
  private inicio: number[] = [];
  readonly total: number;

  constructor(private pontos: PontoMundo[]) {
    let soma = 0;
    for (let k = 0; k + 1 < pontos.length; k++) {
      this.inicio.push(soma);
      soma += Math.hypot(pontos[k + 1].x - pontos[k].x, pontos[k + 1].y - pontos[k].y);
    }
    this.total = soma;
  }

  /** Lugar, direção e trecho de quem andou `d` (preso entre o começo e o fim). */
  em(d: number): { x: number; y: number; dx: number; dy: number; trecho: number } {
    const andou = Math.min(Math.max(d, 0), this.total);
    let k = this.inicio.length - 1;
    while (k > 0 && this.inicio[k] > andou) k--;
    const [a, b] = [this.pontos[k], this.pontos[k + 1]];
    const comp = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const t = (andou - this.inicio[k]) / comp;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / comp, dy: (b.y - a.y) / comp, trecho: k };
  }
}
