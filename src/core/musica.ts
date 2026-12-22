// A música de fundo, composta na hora: acordes em arpejo, um baixo e uma melodia que passeia pela escala.
// Aqui só saem as notas; quem toca é src/ui/musica.ts.

export type Tema = 'estrada' | 'cidade' | 'noite' | 'clinica' | 'minigame';
export interface NotaMusica {
  /** Tempo dentro do compasso (0 a 4). */
  em: number;
  /** Duração em tempos. */
  dur: number;
  /** Nota MIDI (60 = dó central). */
  midi: number;
  voz: 'baixo' | 'arpejo' | 'melodia';
}
interface Receita {
  bpm: number;
  tom: number; // MIDI da tônica
  acordes: number[][]; // graus da escala maior (0 = tônica)
  /** Chance de a melodia tocar em cada meio tempo. */
  melodia: number;
  arpejo: number[]; // em que tempos o arpejo toca
}
const MAIOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];

export const TEMAS: Record<Tema, Receita> = {
  estrada: { bpm: 84, tom: 55, acordes: [[0, 2, 4], [3, 5, 7], [0, 2, 4], [4, 6, 8]], melodia: 0.34, arpejo: [0, 1, 2, 3] },
  cidade: { bpm: 96, tom: 60, acordes: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], melodia: 0.42, arpejo: [0, 0.5, 1.5, 2, 2.5, 3.5] },
  noite: { bpm: 66, tom: 57, acordes: [[0, 2, 4], [2, 4, 6], [5, 7, 9], [3, 5, 7]], melodia: 0.22, arpejo: [0, 1, 2, 3] },
  clinica: { bpm: 88, tom: 62, acordes: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]], melodia: 0.36, arpejo: [0, 1, 1.5, 2, 3, 3.5] },
  minigame: { bpm: 112, tom: 65, acordes: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]], melodia: 0.46, arpejo: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5] },
};

const grau = (tom: number, g: number) => tom + MAIOR[g % 7] + 12 * Math.floor(g / 7);

/** As notas de um compasso. O mesmo tema e compasso soam sempre iguais, e a volta só se repete a cada 32 compassos. */
export function comporCompasso(tema: Tema, compasso: number): NotaMusica[] {
  const r = TEMAS[tema];
  const c = compasso % 32;
  const acorde = r.acordes[c % r.acordes.length];
  const notas: NotaMusica[] = [
    { em: 0, dur: 2, midi: grau(r.tom, acorde[0]) - 24, voz: 'baixo' },
    { em: 2, dur: 2, midi: grau(r.tom, acorde[c % 2 ? 2 : 0]) - 24, voz: 'baixo' },
  ];
  r.arpejo.forEach((em, k) => notas.push({ em, dur: 0.9, midi: grau(r.tom, acorde[[0, 1, 2, 1][k % 4]]) - 12, voz: 'arpejo' }));
  // a cada 8 compassos, 2 ficam sem melodia, para respirar
  if (c % 8 >= 6) return notas;
  let a = (compasso % 32) * 7919 + tema.length * 104729 + r.tom;
  const sorte = () => {
    a = (Math.imul(a ^ (a >>> 15), 2246822507) + 0x6d2b79f5) | 0;
    return ((a ^ (a >>> 13)) >>> 0) / 4294967296;
  };
  let p = 2 + Math.floor(sorte() * 4);
  for (let em = 0; em < 4; em += 0.5) {
    const forte = em % 2 === 0;
    if (sorte() > r.melodia + (forte ? 0.25 : 0)) continue;
    p = Math.max(0, Math.min(8, p + Math.floor(sorte() * 5) - 2));
    notas.push({ em, dur: forte ? 1.4 : 0.8, midi: r.tom + PENTA[p % 5] + 12 * Math.floor(p / 5), voz: 'melodia' });
  }
  return notas;
}

/** Que música combina com a tela aberta. */
export function temaDaTela(cena: string, noite: boolean): Tema {
  if (cena === 'domicilio') return 'estrada';
  if (cena === 'combina') return 'minigame';
  if (cena === 'board') return 'clinica';
  return noite ? 'noite' : 'cidade';
}
