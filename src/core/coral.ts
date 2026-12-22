// Regras do Coral dos bichos (sem Phaser): repetir a sequência de vozes, que ganha uma nota a cada rodada.
import { CANTORES, CORAL, paciencia } from '../data/coral';

export type Resposta = 'certo' | 'rodada' | 'errou' | 'fim';

export class Coral {
  readonly sequencia: number[] = []; // índices em CANTORES
  rodada = 1;
  pos = 0; // próxima nota que o jogador precisa repetir
  vidas = CORAL.vidas;
  completas = 0;
  /** Segundos que restam para a próxima nota. */
  resta = paciencia(1);

  constructor(private rng: () => number = Math.random) {
    for (let k = 0; k < CORAL.comeca; k++) this.sortear();
  }

  /** Quem já está no palco nesta rodada. */
  get cantores(): number[] {
    return CANTORES.map((_, i) => i).filter((i) => CANTORES[i].desde <= this.rodada);
  }

  private sortear() {
    const n = this.sequencia.length;
    // a mesma voz no máximo duas vezes seguidas; quem acabou de entrar canta logo
    const novo = this.cantores.find((i) => CANTORES[i].desde > 1 && CANTORES[i].desde === this.rodada);
    const lista = this.cantores.filter((i) => !(n > 1 && this.sequencia[n - 1] === i && this.sequencia[n - 2] === i));
    this.sequencia.push(novo ?? lista[Math.floor(this.rng() * lista.length)]);
  }

  /** Nesta rodada a música é repetida de trás para a frente. */
  get contrario(): boolean {
    const { desde, cada } = CORAL.contrario;
    return this.rodada >= desde && (this.rodada - desde) % cada === 0;
  }

  /** A próxima nota certa. */
  get esperada(): number {
    return this.sequencia[this.contrario ? this.sequencia.length - 1 - this.pos : this.pos];
  }

  private errar(): Resposta {
    this.vidas--;
    this.pos = 0;
    this.resta = paciencia(this.rodada);
    return this.vidas > 0 ? 'errou' : 'fim';
  }

  /** O tempo só anda na vez do jogador. Devolve a resposta quando ele demora demais. */
  esperar(s: number): Resposta | null {
    if (this.vidas <= 0) return null;
    this.resta -= s;
    return this.resta <= 0 ? this.errar() : null;
  }

  /** Segunda chance: volta com uma vida, na mesma rodada. */
  voltar() {
    this.vidas = 1;
  }

  cantar(i: number): Resposta {
    if (this.vidas <= 0) return 'fim';
    if (this.esperada !== i) return this.errar();
    this.pos++;
    this.resta = paciencia(this.rodada);
    if (this.pos < this.sequencia.length) return 'certo';
    this.completas++;
    this.rodada++;
    this.pos = 0;
    this.resta = paciencia(this.rodada);
    this.sortear();
    return 'rodada';
  }

  estrelas(): number {
    return CORAL.metas.filter((m) => this.completas >= m).length;
  }
}
