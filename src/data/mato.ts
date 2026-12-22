// O mato alto do terreno abandonado, antes da primeira tarefa da reforma. Posições em casas da grade (com fração).
export interface Touceira {
  x: number;
  y: number;
  tipo: 1 | 2 | 3 | 4;
  espelho?: boolean;
}

export const MATO: Touceira[] = [
  // na frente, dos dois lados da clínica
  { x: 0.6, y: 0.5, tipo: 1 }, { x: 1.5, y: 0.7, tipo: 3, espelho: true }, { x: 3.4, y: 2.5, tipo: 2 },
  { x: 0.5, y: 4.4, tipo: 4 }, { x: 2.6, y: 5.5, tipo: 3 },
  { x: 15.5, y: 0.6, tipo: 3 }, { x: 17.4, y: 1.5, tipo: 2, espelho: true }, { x: 16.5, y: 4.4, tipo: 1 }, { x: 17.4, y: 4.6, tipo: 3 },
  // no fundo do terreno
  { x: 1.5, y: 8.4, tipo: 2 }, { x: 2.4, y: 8.6, tipo: 3, espelho: true }, { x: 1.6, y: 9.4, tipo: 4 },
  { x: 5.5, y: 9.5, tipo: 1, espelho: true }, { x: 8.4, y: 8.5, tipo: 3 }, { x: 9.5, y: 8.4, tipo: 2 },
  { x: 12.6, y: 9.5, tipo: 4, espelho: true }, { x: 13.4, y: 9.4, tipo: 1 }, { x: 16.5, y: 8.5, tipo: 2 },
  { x: 0.6, y: 13.5, tipo: 1 }, { x: 3.5, y: 12.6, tipo: 2, espelho: true }, { x: 4.4, y: 12.4, tipo: 3 }, { x: 3.6, y: 14.5, tipo: 4 },
  { x: 7.5, y: 13.4, tipo: 1 }, { x: 10.4, y: 12.5, tipo: 4, espelho: true }, { x: 11.4, y: 14.6, tipo: 2 }, { x: 14.5, y: 13.4, tipo: 3 },
  { x: 15.5, y: 13.6, tipo: 2, espelho: true }, { x: 17.4, y: 11.5, tipo: 1 }, { x: 17.4, y: 15.3, tipo: 4 },
];
