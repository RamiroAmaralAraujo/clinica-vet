// Correio do bairro (sem Phaser): quais cartas já chegaram, quais foram lidas e o presente de cada uma.
import { CARTAS, type CartaDef } from '../data/cartas';
import type { Premio } from '../data/premios';
import type { Game } from './Game';

export class Cartas {
  constructor(private game: Game) {}

  private get lidas(): string[] {
    return this.game.state.diversao.cartas;
  }

  /** As que já chegaram, na ordem da história. */
  chegaram(): CartaDef[] {
    const cap = this.game.chapter();
    const { atendidos } = this.game.state.historia;
    return CARTAS.filter((c) => cap > c.quando.capitulo || (cap === c.quando.capitulo && atendidos >= c.quando.atendidos));
  }

  foiLida(id: string): boolean {
    return this.lidas.includes(id);
  }

  /** A mais antiga que ainda está fechada. */
  proxima(): CartaDef | null {
    return this.chegaram().find((c) => !this.foiLida(c.id)) ?? null;
  }

  fechadas(): number {
    return this.chegaram().filter((c) => !this.foiLida(c.id)).length;
  }

  /** Abre a carta e entrega o presente que veio junto. Só uma vez. */
  abrir(id: string): Premio | null {
    const c = this.chegaram().find((x) => x.id === id);
    if (!c || this.foiLida(id)) return null;
    this.lidas.push(id);
    this.game.darPremio(c.premio);
    return c.premio;
  }
}
