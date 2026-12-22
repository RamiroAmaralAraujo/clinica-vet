// Progresso e prêmios dos minigames da cidade. Todos usam as mesmas moedas; cada um guarda as fases e o recorde dele.
import { BONUS_DO_DIA, minigame, MINIGAMES, PAGA, type MinigameDef, type MinigameId } from '../data/minigames';
import type { Premio } from '../data/premios';
import { diaDe } from './dia';
import type { Game } from './Game';

export interface ProgressoMinigame {
  nivel: number; // maior fase liberada (começa em 1)
  estrelas: number[]; // melhor resultado de cada fase (índice 0 = fase 1)
  recorde: number;
  partidas: number;
  dia: string; // último dia em que pegou o extra da primeira vitória
}
export type SaveMinigames = Partial<Record<MinigameId, ProgressoMinigame>>;

export interface Resultado {
  premio: Premio;
  recorde: boolean; // passou o recorde que já existia
  primeira: boolean; // primeira vitória nesta fase
  extra: boolean; // levou o extra do dia
}

const NOVO: ProgressoMinigame = { nivel: 1, estrelas: [], recorde: 0, partidas: 0, dia: '' };

/** Conserta o que faltar num progresso guardado. */
export function arrumarMinigames(s: unknown): SaveMinigames {
  const out: SaveMinigames = {};
  if (!s || typeof s !== 'object') return out;
  for (const m of MINIGAMES) {
    const p = (s as Record<string, Partial<ProgressoMinigame>>)[m.id];
    if (!p || typeof p !== 'object') continue;
    out[m.id] = { ...NOVO, ...p, nivel: Math.max(1, Number(p.nivel) || 1), estrelas: Array.isArray(p.estrelas) ? p.estrelas : [] };
  }
  return out;
}

export class Minigames {
  constructor(private game: Game) {}

  progresso(id: MinigameId): Readonly<ProgressoMinigame> {
    return this.game.state.minigames[id] ?? NOVO;
  }

  aberto(m: MinigameDef): boolean {
    return this.game.chapter() >= m.desdeCapitulo;
  }

  /** Tem o extra da primeira vitória do dia esperando. */
  temExtra(id: MinigameId, now = Date.now()): boolean {
    return this.progresso(id).dia !== diaDe(now);
  }

  /** Fim de partida: guarda estrelas e recorde, libera a próxima fase e entrega o prêmio. Sem estrela, só o recorde conta. */
  terminar(id: MinigameId, fase: number, estrelas: number, pontos = 0, now = Date.now()): Resultado {
    const p = (this.game.state.minigames[id] ??= { ...NOVO, estrelas: [] });
    p.partidas++;
    const recorde = pontos > p.recorde && p.recorde > 0;
    p.recorde = Math.max(p.recorde, pontos);
    if (estrelas <= 0) return { premio: {}, recorde, primeira: false, extra: false };
    const antes = p.estrelas[fase - 1] ?? 0;
    const primeira = antes === 0;
    while (p.estrelas.length < fase) p.estrelas.push(0);
    p.estrelas[fase - 1] = Math.max(antes, estrelas);
    if (fase >= p.nivel) p.nivel = fase + 1;
    const paga = primeira ? PAGA.primeira : minigame(id).recorde ? PAGA.recorde : PAGA.repetir;
    const premio: Premio = { moedas: paga.base + paga.estrela * estrelas };
    const extra = this.temExtra(id, now);
    if (extra) {
      p.dia = diaDe(now);
      Object.assign(premio, BONUS_DO_DIA);
    }
    this.game.darPremio(premio);
    return { premio, recorde, primeira, extra };
  }
}
