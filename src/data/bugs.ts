// Conteúdo do Caça-bugs: os bichinhos que invadem o código do Ramiro e o quanto cada fase aperta.

export type TipoBug = 'comum' | 'casca' | 'ligeiro' | 'duplo' | 'borboleta';

export interface BugDef {
  /** Toques para tirar do código. */
  vida: number;
  /** Velocidade, comparada com a do comum. */
  ritmo: number;
  /** A partir de que dureza aparece, e o peso no sorteio. */
  desde: number;
  peso: number;
}

export const BUGS: Record<TipoBug, BugDef> = {
  comum: { vida: 1, ritmo: 1, desde: 1, peso: 6 },
  borboleta: { vida: 1, ritmo: 0.85, desde: 2, peso: 2 }, // é funcionalidade, não é bug: não se toca
  casca: { vida: 2, ritmo: 0.7, desde: 3, peso: 2.5 },
  ligeiro: { vida: 1, ritmo: 1.7, desde: 5, peso: 2 },
  duplo: { vida: 1, ritmo: 0.8, desde: 8, peso: 1.8 }, // tocado, vira dois
};

export const CACA = {
  /** Linhas de código na tela. */
  linhas: 7,
  /** Linhas estragadas que terminam a partida. */
  vidas: 3,
  /** Bugs tirados para encher a caneca de café, e quantos segundos ela congela todo mundo. */
  cafe: 9,
  pausa: 3.2,
};

export interface CfgBugs {
  /** Quantos aparecem na fase. */
  total: number;
  /** Segundos que o comum leva para comer uma linha inteira. */
  travessia: number;
  /** Segundos entre um e outro, no começo e no fim da fase. */
  intervalo: [number, number];
  tipos: TipoBug[];
}

export function faseDosBugs(n: number): CfgBugs {
  return {
    total: Math.min(60, 16 + Math.round(n * 1.5)),
    travessia: Math.max(3.4, 7.2 - n * 0.13),
    intervalo: [Math.max(0.62, 1.35 - n * 0.025), Math.max(0.36, 0.85 - n * 0.018)],
    tipos: (Object.keys(BUGS) as TipoBug[]).filter((t) => n >= BUGS[t].desde),
  };
}

/** Recados do Ramiro quando a borboleta leva um toque. */
export const NAO_E_BUG = ['Não é bug, é funcionalidade!', 'Essa é do bem!', 'Era um recurso novo!'];
