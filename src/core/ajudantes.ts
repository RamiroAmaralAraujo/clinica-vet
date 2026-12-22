// Regras dos ajudantes (sem Phaser): quem já chegou, quanto custa o próximo nível e quanto cada um ajuda.
import { AJUDANTES, PRECO_AJUDANTE, type AjudaId, type AjudanteDef } from '../data/ajudantes';
import type { Game } from './Game';

export class Ajudantes {
  constructor(private game: Game) {}

  /** Abrem com a clínica pronta, no capítulo 4 (antes disso as patinhas são da reforma). */
  abertos(): boolean {
    return this.game.chapter() >= AJUDANTES[0].desdeCapitulo;
  }

  nivel(a: AjudanteDef): number {
    return this.game.state.ajudantes[a.ajuda] ?? 0;
  }

  /** O tamanho da ajuda agora (em energia, %, segundos ou minutos). */
  bonus(id: AjudaId): number {
    const a = AJUDANTES.find((x) => x.ajuda === id)!;
    return this.nivel(a) * a.porNivel;
  }

  /** Patinhas do próximo nível, ou null se já está no máximo. */
  preco(a: AjudanteDef): number | null {
    return PRECO_AJUDANTE[this.nivel(a)] ?? null;
  }

  pode(a: AjudanteDef): boolean {
    const p = this.preco(a);
    return p !== null && this.game.chapter() >= a.desdeCapitulo && this.game.state.patinhas >= p;
  }

  algumPode(): boolean {
    return this.abertos() && AJUDANTES.some((a) => this.pode(a));
  }

  melhorar(a: AjudanteDef, now = Date.now()): boolean {
    if (!this.pode(a)) return false;
    this.game.tickEnergy(now); // a energia que já voltou conta pelo ritmo de antes
    this.game.state.patinhas -= this.preco(a)!;
    this.game.state.ajudantes[a.ajuda] = this.nivel(a) + 1;
    return true;
  }
}
