// Festas do bairro (sem Phaser): qual está valendo hoje, enfeites juntados e prêmios. Conteúdo em src/data/festas.ts.
import { FESTA, FESTAS, type FestaDef } from '../data/festas';
import type { Premio } from '../data/premios';
import type { Game } from './Game';
import type { Order } from './types';

export interface FestaAtiva {
  def: FestaDef;
  chave: string; // festa + ano em que começou: no ano seguinte recomeça do zero
  fim: number; // epoch ms da meia-noite depois do último dia
}

/** A festa de hoje, ou null fora de época. */
export function festaDe(now: number): FestaAtiva | null {
  const ano = new Date(now).getFullYear();
  for (const def of FESTAS) {
    const vira = def.ate[0] < def.de[0];
    // a que passa da virada pode ter começado no ano anterior
    for (const comeco of vira ? [ano - 1, ano] : [ano]) {
      const inicio = new Date(comeco, def.de[0] - 1, def.de[1]).getTime();
      const fim = new Date(comeco + (vira ? 1 : 0), def.ate[0] - 1, def.ate[1] + 1).getTime();
      if (now >= inicio && now < fim) return { def, chave: `${def.id}-${comeco}`, fim };
    }
  }
  return null;
}

export class Festas {
  constructor(private game: Game) {}

  /** A festa valendo agora; as festas chegam junto com a cidade, no capítulo 2. */
  atual(now = Date.now()): FestaAtiva | null {
    return this.game.chapter() >= 2 ? festaDe(now) : null;
  }

  /** O progresso na festa atual (zera quando a festa muda). */
  private progresso(f: FestaAtiva) {
    const d = this.game.state.diversao;
    if (d.festa.chave !== f.chave) d.festa = { chave: f.chave, enfeites: 0, pegos: [] };
    return d.festa;
  }

  placar(now = Date.now()) {
    const f = this.atual(now);
    if (!f) return null;
    const { enfeites, pegos } = this.progresso(f);
    return { ...f, enfeites, pegos, total: FESTA.marcos.at(-1)!.em };
  }

  private juntar(n: number, now: number) {
    const f = this.atual(now);
    if (f) this.progresso(f).enfeites += n;
  }

  aoAtender(order: Order, now: number) {
    this.juntar(order.caso ? FESTA.porCaso : FESTA.porPedido, now);
  }

  aoVencerFase(now: number) {
    this.juntar(FESTA.porFase, now);
  }

  pronto(i: number, now = Date.now()): boolean {
    const p = this.placar(now);
    return !!p && !!FESTA.marcos[i] && p.enfeites >= FESTA.marcos[i].em && !p.pegos.includes(i);
  }

  temPremio(now = Date.now()): boolean {
    return FESTA.marcos.some((_, i) => this.pronto(i, now));
  }

  pegar(i: number, now = Date.now()): Premio | null {
    if (!this.pronto(i, now)) return null;
    this.game.state.diversao.festa.pegos.push(i);
    this.game.darPremio(FESTA.marcos[i].premio);
    return FESTA.marcos[i].premio;
  }
}
