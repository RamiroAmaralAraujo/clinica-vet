// A fuga surpresa (sem Phaser): de vez em quando o mascote ou o Toninho escapa do quarteirão da clínica,
// e o jogador procura por ele na cidade. Só um foge por vez.
import { DISTANCIA_DA_FUGA, ESCONDERIJOS_DA_FUGA, FUGA, FUJOES, PISTAS, type Fujao } from '../data/fuga';
import type { Premio } from '../data/premios';
import type { Game } from './Game';
import { randInt, type Rng } from './rng';

export interface SaveFuga {
  /** Quem está solto pela cidade agora ('' = os dois em casa). */
  quem: Fujao | '';
  /** Onde está escondido (índice em ESCONDERIJOS_DA_FUGA). */
  lugar: number;
  /** Vezes que ainda corre para outro canto antes de deixar pegar. */
  saltos: number;
  /** Epoch ms a partir de quando a próxima fuga pode acontecer (0 = ainda não marcou). */
  proxima: number;
  /** Quantas vezes o jogador já trouxe um deles de volta. */
  achados: number;
}

export const fugaNova = (): SaveFuga => ({ quem: '', lugar: 0, saltos: 0, proxima: 0, achados: 0 });

/** Conserta o que faltar num save guardado. */
export function arrumarFuga(s: Partial<SaveFuga> | undefined): SaveFuga {
  const f = { ...fugaNova(), ...s };
  if (f.quem && (!(f.quem in FUJOES) || !ESCONDERIJOS_DA_FUGA[f.lugar])) f.quem = '';
  return f;
}

/** Cena da história em que o Ramiro e o Toninho chegam. */
export const CENA_DO_RAMIRO = 'cena_ramiro';

const longe = (a: number, b: number) => Math.hypot(ESCONDERIJOS_DA_FUGA[a].x - ESCONDERIJOS_DA_FUGA[b].x, ESCONDERIJOS_DA_FUGA[a].y - ESCONDERIJOS_DA_FUGA[b].y);

export class Fugas {
  constructor(private game: Game) {}

  get s(): SaveFuga {
    return this.game.state.fuga;
  }

  /** O Ramiro já apareceu na história: o Toninho mora no terreno junto com o mascote. */
  temToninho(): boolean {
    return this.game.state.seenChapters.includes(CENA_DO_RAMIRO);
  }

  /** Quem está fora de casa. */
  get fujao(): Fujao | null {
    return this.s.quem || null;
  }

  /** Chegou a hora de alguém fugir? Marca quem e para onde. `ocupados`: esconderijos que já têm outra coisa. */
  tentar(now: number, rng: Rng = Math.random, ocupados: number[] = []): Fujao | null {
    const s = this.s;
    if (s.quem || this.game.chapter() < 2) return null;
    if (!s.proxima) {
      s.proxima = now + FUGA.primeira;
      return null;
    }
    // relógio do aparelho voltou para trás: não deixa a fuga para daqui a muitos dias
    if (s.proxima > now + FUGA.espera[1]) s.proxima = now + FUGA.espera[1];
    if (now < s.proxima) return null;
    return this.fugir(rng, ocupados);
  }

  fugir(rng: Rng = Math.random, ocupados: number[] = []): Fujao {
    const s = this.s;
    s.quem = this.temToninho() && rng() < 0.5 ? 'toninho' : 'mascote';
    const longes = ESCONDERIJOS_DA_FUGA.map((_, i) => i).filter((i) => !ocupados.includes(i) && this.daClinica(i) >= DISTANCIA_DA_FUGA);
    s.lugar = longes[Math.floor(rng() * longes.length)];
    s.saltos = randInt(FUGA.saltos[0], FUGA.saltos[1], rng);
    return s.quem;
  }

  private daClinica(i: number) {
    const e = ESCONDERIJOS_DA_FUGA[i];
    return Math.hypot(e.x, e.y - 3);
  }

  /** O jogador tocou nele: corre para outro canto perto dali, ou se deixa pegar e rende o prêmio. */
  tocar(now: number, rng: Rng = Math.random, ocupados: number[] = []): { correu: number } | { premio: Premio; quem: Fujao } | null {
    const s = this.s;
    if (!s.quem) return null;
    if (s.saltos > 0) {
      s.saltos--;
      const perto = ESCONDERIJOS_DA_FUGA.map((_, i) => i).filter((i) => i !== s.lugar && !ocupados.includes(i)).sort((a, b) => longe(a, s.lugar) - longe(b, s.lugar)).slice(0, 3);
      s.lugar = perto[Math.floor(rng() * perto.length)];
      return { correu: s.lugar };
    }
    const quem = s.quem;
    s.quem = '';
    s.achados++;
    s.proxima = now + randInt(FUGA.espera[0], FUGA.espera[1], rng);
    const premio = { ...FUJOES[quem].premio, ...(s.achados % FUGA.especial.cada === 0 ? FUGA.especial.premio : {}) };
    this.game.darPremio(premio);
    return { premio, quem };
  }
}

/** Quente ou frio, pela distância (px do mapa) do meio da tela até ele. */
export function pista(px: number): { nome: string; cor: number; nivel: number } {
  const nivel = PISTAS.findIndex((p) => px <= p.ate);
  return { nome: PISTAS[nivel].nome, cor: PISTAS[nivel].cor, nivel };
}
