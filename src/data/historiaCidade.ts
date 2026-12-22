// GERADO por arte/scripts/historia_cidade.py. Não editar à mão.
// Canto e tamanho (px do mapa) de cada peça da história, e a altura do chão dela, que decide a ordem do desenho.
export const PECAS_DA_HISTORIA = {
  'rede-aberta': { x: 1329.0, y: 252.8, w: 453.0, h: 396.5, base: 528 },
  'rede-fechada': { x: 1329.0, y: 252.8, w: 453.0, h: 396.5, base: 528 },
  'rede-duque': { x: 1329.0, y: 252.8, w: 453.0, h: 396.5, base: 528 },
  'toldo': { x: 837.5, y: 788.2, w: 166.0, h: 151.5, base: 896 },
  'reboque': { x: 712.8, y: 843.5, w: 172.0, h: 165.5, base: 962 },
} as const;
export type PecaDaHistoria = keyof typeof PECAS_DA_HISTORIA;
