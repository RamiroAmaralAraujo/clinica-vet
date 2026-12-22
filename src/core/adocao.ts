// Regras do cantinho da adoção (sem Phaser): um bichinho por vez, três cuidados e a escolha da família.
import { ADOCOES, PREMIO_ADOCAO, PREMIO_DE_PRIMEIRA, PREMIO_TODOS_ADOTADOS, type AdocaoDef } from '../data/adocao';
import type { Premio } from '../data/premios';
import type { Game } from './Game';
import type { SaveAdocao } from './types';

/** O terceiro cuidado é o enxoval, pago em moedas; os dois primeiros são itens do tabuleiro. */
export const ENXOVAL = 2;

export const adocaoNova = (): SaveAdocao => ({ feitas: [], cuidados: [], erradas: [] });

/** A família certa é a única sem motivo para recusar. */
export const familiaCerta = (a: AdocaoDef): number => a.familias.findIndex((f) => !f.porqueNao);

export class Adocao {
  constructor(private game: Game) {}

  private get s(): SaveAdocao {
    return this.game.state.adocao;
  }

  aberta(): boolean {
    return this.game.chapter() >= ADOCOES[0].desdeCapitulo;
  }

  /** Quem ainda procura família, já chegado ou não. */
  proximo(): AdocaoDef | null {
    return ADOCOES.find((a) => !this.s.feitas.includes(a.id)) ?? null;
  }

  /** O bichinho que está na clínica agora. */
  atual(): AdocaoDef | null {
    const a = this.proximo();
    return a && this.game.chapter() >= a.desdeCapitulo ? a : null;
  }

  adotados(): AdocaoDef[] {
    return ADOCOES.filter((a) => this.s.feitas.includes(a.id));
  }

  cuidou(i: number): boolean {
    return this.s.cuidados.includes(i);
  }

  podeCuidar(i: number): boolean {
    const a = this.atual();
    if (!a || this.cuidou(i)) return false;
    return i === ENXOVAL ? this.game.state.coins >= a.enxoval : this.game.diversao.temNoTabuleiro(a.itens[i]);
  }

  cuidar(i: number): boolean {
    const a = this.atual();
    if (!a || !this.podeCuidar(i)) return false;
    if (i === ENXOVAL) this.game.state.coins -= a.enxoval;
    else if (this.game.diversao.entregarItem(a.itens[i], 0) === null) return false;
    this.s.cuidados.push(i);
    return true;
  }

  /** Banho tomado, saúde em dia e enxoval pronto: falta a família. */
  pronto(): boolean {
    return !!this.atual() && this.s.cuidados.length > ENXOVAL;
  }

  recusou(i: number): boolean {
    return this.s.erradas.includes(i);
  }

  /** Entrega o bichinho à família `i`. Errar não custa nada, só o bônus de quem acerta de primeira. */
  escolher(i: number): { certo: true; premio: Premio; todos: Premio | null } | { certo: false; motivo: string } | null {
    const a = this.atual();
    if (!a || !this.pronto() || !a.familias[i] || this.recusou(i)) return null;
    const motivo = a.familias[i].porqueNao;
    if (motivo) {
      this.s.erradas.push(i);
      return { certo: false, motivo };
    }
    const premio = this.s.erradas.length ? PREMIO_ADOCAO : PREMIO_DE_PRIMEIRA;
    this.game.state.adocao = { feitas: [...this.s.feitas, a.id], cuidados: [], erradas: [] };
    this.game.darPremio(premio);
    const todos = this.proximo() ? null : PREMIO_TODOS_ADOTADOS;
    if (todos) this.game.darPremio(todos);
    return { certo: true, premio, todos };
  }

  /** Tem cuidado para dar ou família para escolher? */
  pendente(): boolean {
    return this.aberta() && (this.pronto() || [0, 1, ENXOVAL].some((i) => this.podeCuidar(i)));
  }
}
