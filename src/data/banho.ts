// Conteúdo do Banho e tosa: os bichinhos, onde fica o rosto e o laço de cada um, e a dificuldade de cada fase.

export type CorDoLaco = 'roxo' | 'ciano' | 'rosa' | 'amarelo';
export const LACOS: CorDoLaco[] = ['roxo', 'ciano', 'rosa', 'amarelo'];

export interface FreguesDoBanho {
  sprite: string; // public/assets/minigames/paciente-<sprite>.webp
  nome: string;
  /** Rosto, em partes da altura do desenho a partir do canto de cima: ali não vai espuma. */
  rosto: { x: number; y: number; rx: number; ry: number };
  /** Onde o laço é preso, do mesmo jeito. */
  laco: { x: number; y: number };
}

/** x e y são medidos em partes da altura do desenho (x a partir do meio). */
export const FREGUESES: FreguesDoBanho[] = [
  { sprite: 'cachorro', nome: 'Thor', rosto: { x: 0.02, y: 0.27, rx: 0.205, ry: 0.165 }, laco: { x: 0.13, y: 0.09 } },
  { sprite: 'gato', nome: 'Amora', rosto: { x: 0.05, y: 0.4, rx: 0.235, ry: 0.165 }, laco: { x: 0.2, y: 0.19 } },
  { sprite: 'hamster', nome: 'Sorriso', rosto: { x: 0, y: 0.36, rx: 0.225, ry: 0.175 }, laco: { x: 0.12, y: 0.13 } },
  { sprite: 'salsicha', nome: 'Kadu', rosto: { x: 0, y: 0.23, rx: 0.185, ry: 0.185 }, laco: { x: 0.08, y: 0.06 } },
  { sprite: 'coelho', nome: 'Sol', rosto: { x: 0.05, y: 0.53, rx: 0.235, ry: 0.155 }, laco: { x: -0.1, y: 0.37 } },
  { sprite: 'yorkshire', nome: 'Olga Teresa', rosto: { x: 0.02, y: 0.34, rx: 0.195, ry: 0.155 }, laco: { x: 0.08, y: 0.15 } },
];

export const BANHO = {
  raio: 66, // alcance da ferramenta, em px da tela
  passo: 46, // distância entre os pontos do pelo
  completo: 0.97, // parte do pelo que basta para passar de etapa
  esfregar: 150, // px de esfregada que um ponto pede
  sujeira: 2.2, // mancha pede tantas vezes mais
  agua: 0.2, // segundos de água num ponto
  vento: 0.2, // segundos de secador num ponto
  suja: 5.5, // segundos que cada pulga leva para sujar um pedaço limpo
};

/** Manchas, pulgas, sacudidas e o tempo da estrela em cada fase. */
export function faseDoBanho(n: number) {
  const pulgas = n < 2 ? 0 : Math.min(7, 1 + Math.floor(n / 2));
  const tempo = Math.max(26, 42 - n) + pulgas * 2;
  return {
    fregues: FREGUESES[(n - 1) % FREGUESES.length],
    manchas: Math.min(34, 6 + n * 2),
    pulgas,
    sacode: n >= 4, // no meio da espuma ele se sacode e perde um pouco dela
    tempo, // para a estrela da rapidez
    limite: Math.round(tempo * Math.max(1.2, 1.5 - n * 0.012)), // a água acaba
    mostra: Math.max(1.4, 3.2 - n * 0.12), // segundos com o laço pedido à vista
  };
}
