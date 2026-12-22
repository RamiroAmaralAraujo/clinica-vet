// Que música toca em cada tela, e a do Combina Pet, composta na hora: acordes em arpejo, um baixo e uma melodia que
// passeia pela escala. Aqui só saem as notas; quem toca (e a música principal, que é um arquivo) é src/ui/musica.ts.

export type Tema = 'principal' | 'minigame' | 'silencio';
export interface NotaMusica {
  /** Tempo dentro do compasso (0 a 4). */
  em: number;
  /** Duração em tempos. */
  dur: number;
  /** Nota MIDI (60 = dó central). */
  midi: number;
  voz: 'baixo' | 'arpejo' | 'melodia';
}
const MAIOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];

export const BPM = 112;
export const TOM = 65; // MIDI da tônica
const ACORDES = [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]]; // graus da escala maior (0 = tônica)
const CHANCE_MELODIA = 0.46; // de a melodia tocar em cada meio tempo
const ARPEJO = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]; // em que tempos o arpejo toca

const grau = (g: number) => TOM + MAIOR[g % 7] + 12 * Math.floor(g / 7);

/** As notas de um compasso. O mesmo compasso soa sempre igual, e a volta só se repete a cada 32 compassos. */
export function comporCompasso(compasso: number): NotaMusica[] {
  const c = compasso % 32;
  const acorde = ACORDES[c % ACORDES.length];
  const notas: NotaMusica[] = [
    { em: 0, dur: 2, midi: grau(acorde[0]) - 24, voz: 'baixo' },
    { em: 2, dur: 2, midi: grau(acorde[c % 2 ? 2 : 0]) - 24, voz: 'baixo' },
  ];
  ARPEJO.forEach((em, k) => notas.push({ em, dur: 0.9, midi: grau(acorde[[0, 1, 2, 1][k % 4]]) - 12, voz: 'arpejo' }));
  // a cada 8 compassos, 2 ficam sem melodia, para respirar
  if (c % 8 >= 6) return notas;
  let a = (compasso % 32) * 7919 + 8 * 104729 + TOM;
  const sorte = () => {
    a = (Math.imul(a ^ (a >>> 15), 2246822507) + 0x6d2b79f5) | 0;
    return ((a ^ (a >>> 13)) >>> 0) / 4294967296;
  };
  let p = 2 + Math.floor(sorte() * 4);
  for (let em = 0; em < 4; em += 0.5) {
    const forte = em % 2 === 0;
    if (sorte() > CHANCE_MELODIA + (forte ? 0.25 : 0)) continue;
    p = Math.max(0, Math.min(8, p + Math.floor(sorte() * 5) - 2));
    notas.push({ em, dur: forte ? 1.4 : 0.8, midi: TOM + PENTA[p % 5] + 12 * Math.floor(p / 5), voz: 'melodia' });
  }
  return notas;
}

/** Que música combina com a tela aberta: a principal em todo o jogo; os minigames têm a deles. */
/** No coral, a música é a voz dos bichos: o fundo se cala. */
export const temaDaTela = (cena: string): Tema => (cena === 'mg-coral' ? 'silencio' : cena === 'combina' || cena.startsWith('mg-') ? 'minigame' : 'principal');
