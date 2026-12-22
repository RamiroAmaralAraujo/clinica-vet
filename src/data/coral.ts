// Conteúdo do Coral dos bichos: quem canta, em que rodada entra e o ritmo da música.
export type Bicho = 'cachorro' | 'gato' | 'coelho' | 'hamster' | 'salsicha' | 'yorkshire';
export interface Cantor {
  bicho: Bicho;
  /** O que ele canta, escrito no balão. */
  fala: string;
  cor: number;
  /** Rodada em que ele entra no coral. */
  desde: number;
}
export const CANTORES: Cantor[] = [
  { bicho: 'cachorro', fala: 'Au!', cor: 0xff9a3c, desde: 1 },
  { bicho: 'gato', fala: 'Miau!', cor: 0x42c9e0, desde: 1 },
  { bicho: 'yorkshire', fala: 'Au au!', cor: 0xff6fa5, desde: 1 },
  { bicho: 'hamster', fala: 'Iiic!', cor: 0xffd23f, desde: 1 },
  { bicho: 'salsicha', fala: 'Uau!', cor: 0x8f5ed0, desde: 6 },
  { bicho: 'coelho', fala: 'Nhec!', cor: 0x4fcf6a, desde: 10 },
];

export const CORAL = {
  vidas: 2, // no primeiro erro a música toca de novo; no segundo, acaba
  comeca: 2, // notas da primeira rodada
  metas: [3, 6, 10], // rodadas completas para cada estrela
};

/** Segundos entre uma nota e outra na rodada `r`. */
export const ritmo = (r: number) => Math.max(0.34, 0.68 - r * 0.025);
