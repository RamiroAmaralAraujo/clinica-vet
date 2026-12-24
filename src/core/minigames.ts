// Progresso e prêmios dos minigames da cidade. Todos usam as mesmas moedas; cada um guarda as fases e o recorde dele.
import { BAU_DE_ESTRELAS, faseDificil, PARTIDA, SEGUIDAS, SEGUNDA_CHANCE } from '../data/desafio';
import { BONUS_DO_DIA, minigame, MINIGAMES, minigamesDoCapitulo, PAGA, type MinigameDef, type MinigameId } from '../data/minigames';
import type { Premio } from '../data/premios';
import { diaDe } from './dia';
import type { Game } from './Game';
import { pick, type Rng } from './rng';

export interface ProgressoMinigame {
  nivel: number; // maior fase liberada (começa em 1)
  estrelas: number[]; // melhor resultado de cada fase (índice 0 = fase 1)
  recorde: number;
  partidas: number;
  dia: string; // último dia em que pegou o extra da primeira vitória
}
export type SaveMinigames = Partial<Record<MinigameId, ProgressoMinigame>>;

export interface SaveDesafio {
  seguidas: number; // vitórias seguidas, somando todos os minigames
  baus: number; // baús de estrelas já abertos
  compras: number; // lanches comprados em `diaDaCompra`
  diaDaCompra: string;
}
export const desafioNovo = (): SaveDesafio => ({ seguidas: 0, baus: 0, compras: 0, diaDaCompra: '' });

export interface Resultado {
  premio: Premio;
  bonus: number; // parte a mais de moedas pela sequência de vitórias
  dificil: boolean; // era fase difícil: moedas em dobro
  quebrou: number; // a sequência que acabou nesta derrota (0 se não havia)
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

/** Marca guardada no save de que os jogos do capítulo já foram anunciados. */
const anuncio = (cap: number) => `jogos_${cap}`;

export class Minigames {
  /** A partida de agora gastou energia: três estrelas devolvem uma parte. */
  private pagou = false;

  constructor(private game: Game) {}

  /** Energia para entrar. A primeira partida de cada jogo é grátis. */
  custo(id: MinigameId): number {
    return this.progresso(id).partidas ? PARTIDA.custo : 0;
  }

  /** Paga a entrada. Sem energia, devolve false e não gasta nada. */
  entrar(id: MinigameId, now = Date.now()): boolean {
    const custo = this.custo(id);
    if (!this.game.gastarEnergia(custo, now)) return false;
    this.pagou = custo > 0;
    return true;
  }

  get seguidas(): number {
    return this.game.state.desafio.seguidas;
  }

  /** Parte a mais de moedas que uma sequência de `n` vitórias rende. */
  bonus(n = this.seguidas): number {
    return SEGUIDAS.filter((s) => n >= s.de).pop()?.bonus ?? 0;
  }

  /** Saiu no meio da partida: conta como derrota para a sequência. */
  desistir() {
    this.game.state.desafio.seguidas = 0;
  }

  /** Paga para continuar uma partida perdida. */
  segundaChance(): boolean {
    if (this.game.state.coins < SEGUNDA_CHANCE) return false;
    this.game.state.coins -= SEGUNDA_CHANCE;
    return true;
  }

  /** Estrelas somadas em todos os minigames. */
  estrelas(): number {
    return Object.values(this.game.state.minigames).reduce((n, p) => n + p.estrelas.reduce((a, b) => a + b, 0), 0);
  }

  /** Estrelas que já contam para o próximo baú, e quantos baús esperam para abrir. */
  bau(): { tem: number; de: number; prontos: number } {
    const de = BAU_DE_ESTRELAS.cada;
    const total = this.estrelas();
    return { tem: total % de, de, prontos: Math.max(0, Math.floor(total / de) - this.game.state.desafio.baus) };
  }

  abrirBau(rng: Rng = Math.random): Premio | null {
    if (!this.bau().prontos) return null;
    this.game.state.desafio.baus++;
    const premio = pick(BAU_DE_ESTRELAS.premios, rng);
    this.game.darPremio(premio);
    return premio;
  }

  progresso(id: MinigameId): Readonly<ProgressoMinigame> {
    return this.game.state.minigames[id] ?? NOVO;
  }

  aberto(m: MinigameDef): boolean {
    return this.game.chapter() >= m.desdeCapitulo;
  }

  /** Os que este capítulo acabou de abrir e a jogadora ainda não viu anunciados. */
  novos(): MinigameDef[] {
    const cap = this.game.chapter();
    return this.game.state.seenChapters.includes(anuncio(cap)) ? [] : minigamesDoCapitulo(cap);
  }

  verNovos() {
    if (this.novos().length) this.game.state.seenChapters.push(anuncio(this.game.chapter()));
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
    const d = this.game.state.desafio;
    if (estrelas <= 0) {
      const quebrou = d.seguidas;
      d.seguidas = 0;
      this.pagou = false;
      return { premio: {}, recorde, primeira: false, extra: false, bonus: 0, dificil: false, quebrou };
    }
    d.seguidas++;
    this.game.apagao.ajudar();
    const antes = p.estrelas[fase - 1] ?? 0;
    const primeira = antes === 0;
    while (p.estrelas.length < fase) p.estrelas.push(0);
    p.estrelas[fase - 1] = Math.max(antes, estrelas);
    if (fase >= p.nivel) p.nivel = fase + 1;
    const paga = primeira ? PAGA.primeira : minigame(id).recorde ? PAGA.recorde : PAGA.repetir;
    const dificil = !minigame(id).recorde && faseDificil(fase);
    const bonus = this.bonus();
    const premio: Premio = { moedas: Math.round((paga.base + paga.estrela * estrelas) * (dificil ? 2 : 1) * (1 + bonus)) };
    if (this.pagou && estrelas >= 3) premio.energia = PARTIDA.devolve;
    this.pagou = false;
    const extra = this.temExtra(id, now);
    if (extra) {
      p.dia = diaDe(now);
      Object.assign(premio, BONUS_DO_DIA);
    }
    this.game.darPremio(premio);
    return { premio, recorde, primeira, extra, bonus, dificil, quebrou: 0 };
  }
}
