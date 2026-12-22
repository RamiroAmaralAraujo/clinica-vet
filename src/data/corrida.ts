// Conteúdo da Corrida do mascote: o que aparece na calçada, a física do pulo e as metas das estrelas.

export type TipoDeObstaculo = 'poca' | 'cone' | 'hidrante' | 'lixeira' | 'caixas' | 'arbusto';
export interface Obstaculo {
  tipo: TipoDeObstaculo;
  /** Tamanho do que machuca, em px (um pouco menor que o desenho). */
  larg: number;
  alto: number;
  /** A partir de quantos metros aparece. */
  desde: number;
}
export const OBSTACULOS: Obstaculo[] = [
  { tipo: 'poca', larg: 96, alto: 8, desde: 0 },
  { tipo: 'cone', larg: 46, alto: 62, desde: 0 },
  { tipo: 'arbusto', larg: 92, alto: 58, desde: 80 },
  { tipo: 'hidrante', larg: 48, alto: 84, desde: 160 },
  { tipo: 'lixeira', larg: 58, alto: 100, desde: 280 },
  { tipo: 'caixas', larg: 104, alto: 112, desde: 420 },
];

export const CORRIDA = {
  px: 60, // px por metro do placar
  velocidade: 340, // px por segundo no começo
  acelera: 5.5, // px por segundo, a cada segundo
  maxima: 640,
  gravidade: 2900,
  pulo: 1010,
  puloNoAr: 860, // segundo pulo, no meio do primeiro
  vidas: 3,
  protegido: 1.4, // segundos piscando depois de tropeçar
  corpo: { larg: 92, alto: 62 }, // o que esbarra do cachorro
  osso: 3, // pontos de cada ossinho
  metas: [120, 300, 600], // pontos de cada estrela
};
