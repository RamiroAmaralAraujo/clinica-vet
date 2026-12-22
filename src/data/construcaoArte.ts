// Gerado por arte/scripts/construcao_jogo.py a partir de arte/blender/construcao_sprites.py. Não edite à mão.
import { ARTE_HISTORIA } from './construcaoArteHistoria';

/** Projeção do chão: onde cai o ponto (0, 0) do mundo no mapa e quanto cada unidade anda na tela (px lógicos). */
export const PROJECAO = { origem: { x: 982.8066, y: 814.8487 }, ux: { x: 29.899, y: -10.4678 }, uy: { x: -20.9355, y: -14.9495 } };

export interface ArteObjeto {
  dx: number; // do meio da pegada até o canto de cima à esquerda da imagem (px lógicos)
  dy: number;
  w: number;
  h: number;
  alto: number; // altura do objeto na tela, para o balão ficar em cima dele
}

/** Imagens dos objetos: "<objeto>-<giro>". */
export const ARTE_OBJETOS: Record<string, ArteObjeto> = {
  'arbusto-0': { dx: -39.0, dy: -40.0, w: 78, h: 58, alto: 35.7 },
  'arco-0': { dx: -38.0, dy: -63.0, w: 90, h: 92, alto: 61.0 },
  'arco-1': { dx: -34.0, dy: -67.0, w: 69, h: 84, alto: 61.0 },
  'arvore-0': { dx: -100.0, dy: -150.0, w: 214, h: 206, alto: 145.4 },
  'arvore-alta-0': { dx: -59.0, dy: -171.0, w: 134, h: 207, alto: 164.4 },
  'banco-0': { dx: -55.0, dy: -65.0, w: 121, h: 99, alto: 45.5 },
  'banco-1': { dx: -49.0, dy: -59.0, w: 109, h: 87, alto: 45.5 },
  'banco-2': { dx: -53.0, dy: -52.0, w: 119, h: 86, alto: 45.5 },
  'banco-3': { dx: -46.0, dy: -68.0, w: 106, h: 95, alto: 45.5 },
  'casinha-0': { dx: -90.0, dy: -100.0, w: 151, h: 134, alto: 75.5 },
  'casinha-1': { dx: -75.0, dy: -77.0, w: 148, h: 115, alto: 75.5 },
  'casinha-2': { dx: -60.0, dy: -87.0, w: 149, h: 120, alto: 75.5 },
  'casinha-3': { dx: -72.0, dy: -99.0, w: 178, h: 128, alto: 75.5 },
  'cerca-0': { dx: -21.0, dy: -40.0, w: 56, h: 45, alto: 35.1 },
  'cerca-1': { dx: -17.0, dy: -42.0, w: 48, h: 60, alto: 35.1 },
  'clinica-nova-0': { dx: -228.0, dy: -309.0, w: 484, h: 391, alto: 279.7 },
  'clinica-nova-3': { dx: -179.0, dy: -401.0, w: 413, h: 497, alto: 279.7 },
  'clinica-velha-0': { dx: -215.0, dy: -257.0, w: 434, h: 356, alto: 174.5 },
  'clinica-velha-3': { dx: -203.0, dy: -264.0, w: 445, h: 368, alto: 174.5 },
  'correio-0': { dx: -17.0, dy: -57.0, w: 52, h: 62, alto: 55.3 },
  'correio-3': { dx: -18.0, dy: -62.0, w: 55, h: 78, alto: 55.3 },
  'deque-0': { dx: -32.0, dy: -21.0, w: 64, h: 35, alto: 4.4 },
  'deque-1': { dx: -32.0, dy: -21.0, w: 64, h: 35, alto: 4.4 },
  'estatua-0': { dx: -54.0, dy: -100.0, w: 125, h: 125, alto: 102.7 },
  'estatua-3': { dx: -55.0, dy: -141.0, w: 123, h: 166, alto: 102.7 },
  'flores-0': { dx: -32.0, dy: -29.0, w: 76, h: 57, alto: 25.0 },
  'fonte-0': { dx: -77.0, dy: -147.0, w: 193, h: 179, alto: 86.3 },
  'hidrante-0': { dx: -21.0, dy: -45.0, w: 54, h: 53, alto: 43.6 },
  'hidrante-3': { dx: -21.0, dy: -45.0, w: 54, h: 51, alto: 43.6 },
  'laje-0': { dx: -25.0, dy: -17.0, w: 50, h: 27, alto: 3.8 },
  'laje-1': { dx: -25.0, dy: -17.0, w: 49, h: 27, alto: 3.8 },
  'mesa-0': { dx: -55.0, dy: -92.0, w: 132, h: 120, alto: 91.0 },
  'parquinho-0': { dx: -177.0, dy: -111.0, w: 347, h: 195, alto: 66.7 },
  'parquinho-1': { dx: -175.0, dy: -175.0, w: 382, h: 262, alto: 66.7 },
  'parquinho-2': { dx: -170.0, dy: -97.0, w: 347, h: 183, alto: 66.7 },
  'parquinho-3': { dx: -172.0, dy: -175.0, w: 379, h: 257, alto: 66.7 },
  'piscina-0': { dx: -167.0, dy: -218.0, w: 357, h: 292, alto: 126.1 },
  'piscina-1': { dx: -165.0, dy: -222.0, w: 347, h: 304, alto: 126.1 },
  'piscina-2': { dx: -171.0, dy: -218.0, w: 361, h: 299, alto: 126.1 },
  'piscina-3': { dx: -149.0, dy: -222.0, w: 331, h: 307, alto: 126.1 },
  'placa-0': { dx: -18.0, dy: -50.0, w: 43, h: 55, alto: 44.6 },
  'placa-3': { dx: -14.0, dy: -52.0, w: 44, h: 59, alto: 44.6 },
  'poste-0': { dx: -18.0, dy: -128.0, w: 51, h: 138, alto: 126.4 },
  'potes-0': { dx: -21.0, dy: -18.0, w: 42, h: 25, alto: 12.3 },
  'potes-1': { dx: -18.0, dy: -19.0, w: 37, h: 27, alto: 12.3 },
  'tijolo-0': { dx: -32.0, dy: -20.0, w: 64, h: 35, alto: 4.1 },
  ...ARTE_HISTORIA,
};

/** O terreno vazio, antes e depois do jardim. */
export const CHAO: Record<string, { x: number; y: number; w: number; h: number }> = {
  'chao-seco': { x: 250, y: 415, w: 1110, h: 545 },
  'chao-verde': { x: 250, y: 415, w: 1110, h: 545 },
};
