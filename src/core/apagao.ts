// Regras do Grande Apagão (sem Phaser): quando a rede cai, o que é pago pela energia guardada e o conserto dos postes.
import { APAGAO_NO_CAPITULO, BATERIA, CONSERTOS, EMPURRAO, MOEDAS_POR_ENERGIA, PREMIO_DO_CONSERTO, type PosteDef } from '../data/apagao';
import { BALANCE } from '../data/balance';
import type { Premio } from '../data/premios';
import type { Game } from './Game';

export interface SaveApagao {
  /** antes: ainda não aconteceu. queda: a energia já zerou, falta mostrar. conserto: faltam postes. volta: falta a cena do fim. */
  fase: 'antes' | 'queda' | 'conserto' | 'volta' | 'fim';
  postes: number; // quantos já acenderam
  pontos: number; // atendimentos e vitórias que já contaram para o próximo
  energia: number; // o que estava guardado quando a rede caiu
  moedas: number; // o que foi pago por ela (e pelos prêmios que encolheram)
  cafe: string; // último dia em que a Dona Lurdes trouxe café
}

export const apagaoNovo = (): SaveApagao => ({ fase: 'antes', postes: 0, pontos: 0, energia: 0, moedas: 0, cafe: '' });

export class Apagao {
  constructor(private game: Game) {}

  get s(): SaveApagao {
    return this.game.state.apagao;
  }

  /** A cidade está sem luz (ou só com uma parte dela). */
  get escuro(): boolean {
    return this.s.fase === 'queda' || this.s.fase === 'conserto';
  }

  /** Quanto a bateria guarda agora. */
  limite(): number {
    return this.escuro ? BATERIA[this.s.postes] : BALANCE.energyMax;
  }

  deveComecar(): boolean {
    return this.s.fase === 'antes' && this.game.chapter() >= APAGAO_NO_CAPITULO;
  }

  /** A rede cai: a energia vai a zero e o que estava guardado vira moedas, na mesma hora e uma vez só. */
  comecar(now = Date.now(), aMais = 0) {
    if (this.s.fase !== 'antes') return;
    this.game.tickEnergy(now);
    const g = this.game.state;
    const energia = Math.max(0, Math.floor(g.energy));
    const moedas = (energia + aMais) * MOEDAS_POR_ENERGIA;
    g.apagao = { ...this.s, fase: 'queda', postes: 0, pontos: 0, energia, moedas };
    g.coins += moedas;
    g.energy = 0;
    g.energyUpdatedAt = now;
  }

  verQueda() {
    if (this.s.fase === 'queda') this.s.fase = 'conserto';
  }

  /** O próximo poste da fila, ou null fora do conserto. */
  proximo(): PosteDef | null {
    return this.s.fase === 'conserto' ? (CONSERTOS[this.s.postes] ?? null) : null;
  }

  pronto(): boolean {
    const p = this.proximo();
    return !!p && this.s.pontos >= p.meta;
  }

  /** Um paciente atendido ou um minigame vencido ajuda no conserto. */
  ajudar() {
    const p = this.proximo();
    if (p) this.s.pontos = Math.min(p.meta, this.s.pontos + 1);
  }

  /** Acende o poste da vez. O último já entrega o prêmio. */
  acender(now = Date.now()): { poste: PosteDef; premio: Premio | null } | null {
    const poste = this.proximo();
    if (!poste || !this.pronto()) return null;
    const s = this.s;
    this.game.tickEnergy(now);
    s.postes++;
    s.pontos = 0;
    if (s.postes === 1) this.game.ganharEnergia(EMPURRAO);
    if (s.postes < CONSERTOS.length) return { poste, premio: null };
    s.fase = 'volta';
    this.game.darPremio(PREMIO_DO_CONSERTO);
    return { poste, premio: PREMIO_DO_CONSERTO };
  }

  verVolta() {
    if (this.s.fase === 'volta') this.s.fase = 'fim';
  }
}
