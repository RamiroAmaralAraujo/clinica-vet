// Gerado por arte/scripts/mundo_jogo.py a partir dos renders do Blender (arte/blender/mundo_camadas.py). Não edite à mão.

export interface Camada {
  x: number; // canto de cima à esquerda no mapa (px)
  y: number;
  w: number;
  h: number;
  base?: number; // altura na tela do pé do objeto: quem tem base maior fica na frente
}

export const TAMANHO_MAPA = { w: 1260, h: 980 };

export const CAMADAS: Record<string, Camada> = {
  'arb-0-flor': { x: 304, y: 499, w: 213, h: 103, base: 571.6 },
  'arb-0-seco': { x: 323, y: 510, w: 172, h: 110, base: 571.6 },
  'arb-1-flor': { x: 373, y: 453, w: 165, h: 108, base: 528.3 },
  'arb-1-seco': { x: 393, y: 466, w: 132, h: 87, base: 528.3 },
  'arb-2-flor': { x: 598, y: 398, w: 172, h: 95, base: 462.1 },
  'arb-2-seco': { x: 614, y: 407, w: 136, h: 78, base: 462.1 },
  'arb-3-flor': { x: 698, y: 375, w: 176, h: 95, base: 439.7 },
  'arb-3-seco': { x: 714, y: 385, w: 144, h: 95, base: 439.7 },
  'arb-4-flor': { x: 358, y: 668, w: 204, h: 131, base: 741.2 },
  'arb-4-seco': { x: 377, y: 681, w: 146, h: 106, base: 741.2 },
  'arb-5-flor': { x: 994, y: 457, w: 176, h: 116, base: 523.4 },
  'arb-5-seco': { x: 1010, y: 468, w: 144, h: 95, base: 523.4 },
  'arb-6-flor': { x: 590, y: 646, w: 139, h: 89, base: 682.0 },
  'arb-6-seco': { x: 601, y: 628, w: 112, h: 68, base: 682.0 },
  'arb-7-flor': { x: 816, y: 513, w: 199, h: 119, base: 583.6 },
  'arb-7-seco': { x: 878, y: 554, w: 79, h: 49, base: 583.6 },
  'arv-0-seca': { x: 0, y: 220, w: 402, h: 427, base: 467.0 },
  'arv-0-verde': { x: 0, y: 220, w: 402, h: 427, base: 467.0 },
  'arv-1-seca': { x: 0, y: 178, w: 425, h: 379, base: 418.2 },
  'arv-1-verde': { x: 0, y: 178, w: 425, h: 379, base: 418.2 },
  'arv-2-seca': { x: 147, y: 164, w: 429, h: 368, base: 385.3 },
  'arv-2-verde': { x: 147, y: 164, w: 429, h: 368, base: 385.3 },
  'arv-3-seca': { x: 215, y: 105, w: 344, h: 353, base: 332.3 },
  'arv-3-verde': { x: 215, y: 105, w: 344, h: 353, base: 332.3 },
  'arv-4-seca': { x: 257, y: 58, w: 614, h: 416, base: 299.4 },
  'arv-4-verde': { x: 257, y: 58, w: 615, h: 416, base: 299.4 },
  'arv-5-seca': { x: 453, y: 13, w: 446, h: 373, base: 253.5 },
  'arv-5-verde': { x: 453, y: 13, w: 446, h: 373, base: 253.5 },
  'arv-6-seca': { x: 114, y: 461, w: 472, h: 333, base: 659.4 },
  'arv-6-verde': { x: 114, y: 461, w: 472, h: 333, base: 659.4 },
  'arv-7-seca': { x: 671, y: 217, w: 532, h: 373, base: 431.8 },
  'arv-7-verde': { x: 671, y: 217, w: 532, h: 373, base: 431.8 },
  'arv-8-seca': { x: 12, y: 362, w: 468, h: 363, base: 588.7 },
  'arv-8-verde': { x: 12, y: 362, w: 468, h: 363, base: 588.7 },
  'arv-9-seca': { x: 638, y: 146, w: 348, h: 347, base: 364.9 },
  'arv-9-verde': { x: 638, y: 146, w: 349, h: 347, base: 364.9 },
  'banco': { x: 408, y: 622, w: 276, h: 160, base: 713.4 },
  'casinha-nova': { x: 24, y: 402, w: 328, h: 194, base: 515.4 },
  'casinha-velha': { x: 24, y: 402, w: 328, h: 194, base: 515.4 },
  'cerca-nova': { x: 1, y: 171, w: 700, h: 286, base: 343.7 },
  'cerca-velha': { x: 1, y: 170, w: 846, h: 313, base: 343.7 },
  'chao-seco': { x: 14, y: 214, w: 1236, h: 716 },
  'chao-verde': { x: 14, y: 214, w: 1236, h: 716 },
  'clinica-nova': { x: 153, y: 200, w: 1028, h: 699, base: 602.4 },
  'clinica-velha': { x: 189, y: 283, w: 1002, h: 577, base: 602.4 },
  'entulho': { x: 0, y: 225, w: 1260, h: 725, base: 485.8 },
  'parquinho': { x: 0, y: 306, w: 511, h: 391, base: 512.4 },
  'piscina': { x: 276, y: 142, w: 747, h: 394, base: 389.2 },
  'poste-0': { x: 337, y: 604, w: 302, h: 252, base: 767.3 },
  'poste-1': { x: 461, y: 559, w: 304, h: 253, base: 723.3 },
  'poste-2': { x: 844, y: 425, w: 304, h: 252, base: 589.2 },
  'poste-3': { x: 970, y: 383, w: 289, h: 251, base: 545.3 },
  'van': { x: 819, y: 448, w: 439, h: 317, base: 620.6 },
};

/** Pontos do mapa em px (caminho da Fabrine e pontas dos ícones). */
export const PONTOS: Record<string, { x: number; y: number }> = {
  'calcada-esq': { x: 534.7, y: 746.5 },
  'calcada-meio': { x: 800.9, y: 653.3 },
  'calcada-dir': { x: 1067.1, y: 560.1 },
  'porta': { x: 780.0, y: 638.3 },
  'banco': { x: 581.1, y: 719.1 },
  'trilha-esq-1': { x: 425.8, y: 668.7 },
  'trilha-esq-2': { x: 308.5, y: 585.0 },
  'parquinho': { x: 380.9, y: 550.7 },
  'trilha-dir-1': { x: 958.2, y: 482.3 },
  'trilha-dir-2': { x: 840.9, y: 398.6 },
  'piscina': { x: 759.6, y: 413.7 },
  'icone-clinica': { x: 729.7, y: 298.9 },
  'icone-parquinho': { x: 325.2, y: 390.6 },
  'icone-piscina': { x: 552.8, y: 292.0 },
  'icone-banco': { x: 546.4, y: 637.5 },
  'icone-lote': { x: 325.2, y: 453.9 },
  'icone-casinha': { x: 188.9, y: 407.9 },
  'icone-jardim': { x: 949.8, y: 254.7 },
  'icone-terreno': { x: 574.1, y: 383.4 },
  'mascote-porta': { x: 861.9, y: 614.1 },
  'mascote-casinha': { x: 272.6, y: 530.7 },
};

/** Folhas de animação (quadros lado a lado). */
export const FOLHAS: Record<string, { w: number; h: number; quadros: number }> = {
  'fabrine-parada': { w: 95, h: 150, quadros: 1 },
  'fabrine-andando': { w: 95, h: 150, quadros: 8 },
  'fabrine-acenando': { w: 95, h: 150, quadros: 8 },
  'mascote-bola': { w: 105, h: 110, quadros: 1 },
  'mascote-abanando': { w: 105, h: 110, quadros: 8 },
  'mascote-andando': { w: 105, h: 110, quadros: 8 },
};
