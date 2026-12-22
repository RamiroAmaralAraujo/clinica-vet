// Gerado por arte/scripts/mundo_jogo.py a partir dos renders do Blender (arte/blender/mundo_camadas.py). Não edite à mão.

/** Px de textura por px lógico do mapa: as imagens do mundo vêm em 2x (nítidas em tela retina). */
export const ESCALA_ARTE = 2;

export interface Camada {
  x: number; // canto de cima à esquerda no mapa (px lógicos)
  y: number;
  w: number; // tamanho na tela (px lógicos); a imagem tem w * ESCALA_ARTE px
  h: number;
  base?: number; // altura na tela do pé do objeto: quem tem base maior fica na frente
}

export const TAMANHO_MAPA = { w: 1840, h: 1540 };

/** Região do mapa que a câmera pode mostrar (px lógicos); a cidade continua além dela por todos os lados. */
export const AREA_CAMERA = { x: 120, y: 0, w: 1712, h: 1420 };

export const CAMADAS: Record<string, Camada> = {
  'cidade-casa-1': { x: 0, y: 731, w: 726, h: 509, base: 1000.9 },
  'cidade-casa-2': { x: 0, y: 706, w: 542, h: 635, base: 1075.4 },
  'cidade-casa-3': { x: 0, y: 904, w: 250, h: 448, base: 1155.8 },
  'cidade-casa-4': { x: 1172, y: 305, w: 668, h: 471, base: 557.1 },
  'cidade-casa-5': { x: 1347, y: 193, w: 493, h: 532, base: 481.7 },
  'cidade-casa-6': { x: 1574, y: 134, w: 266, h: 509, base: 404.2 },
  'cidade-chao': { x: 0, y: 0, w: 1840, h: 1540 },
  'cidade-fonte': { x: 993, y: 849, w: 655, h: 390, base: 1056.3 },
  'cidade-frente': { x: 0, y: 305, w: 1840, h: 1235, base: 2032.6 },
  'cidade-fundo': { x: 0, y: 0, w: 1840, h: 1540, base: 1.0 },
  'cidade-lado-dir': { x: 737, y: 0, w: 1103, h: 796, base: 74.7 },
  'cidade-lado-esq': { x: 0, y: 535, w: 855, h: 1005, base: 775.1 },
  'cidade-loja-1': { x: 210, y: 966, w: 868, h: 531, base: 1254.1 },
  'cidade-loja-2': { x: 14, y: 1080, w: 817, h: 460, base: 1331.6 },
  'cidade-loja-3': { x: 0, y: 1142, w: 634, h: 398, base: 1412.0 },
  'cidade-loja-4': { x: 1515, y: 554, w: 325, h: 480, base: 806.1 },
  'cidade-loja-5': { x: 1668, y: 366, w: 172, h: 636, base: 735.8 },
  'cidade-praca-arv-1': { x: 859, y: 972, w: 563, h: 383, base: 1195.0 },
  'cidade-praca-arv-2': { x: 1421, y: 799, w: 419, h: 348, base: 1019.2 },
  'cidade-praca-arv-3': { x: 770, y: 878, w: 436, h: 340, base: 1092.5 },
  'cidade-praca-arv-4': { x: 1231, y: 698, w: 543, h: 368, base: 912.4 },
  'cidade-praca-banco-1': { x: 978, y: 951, w: 268, h: 126, base: 1043.4 },
  'cidade-praca-banco-2': { x: 1229, y: 863, w: 207, h: 137, base: 955.5 },
  'cidade-praca-flor-1': { x: 1216, y: 1088, w: 119, h: 106, base: 1147.2 },
  'cidade-praca-flor-2': { x: 1425, y: 989, w: 179, h: 117, base: 1055.1 },
  'cidade-praca-poste-1': { x: 728, y: 948, w: 291, h: 243, base: 1106.0 },
  'cidade-praca-poste-2': { x: 1421, y: 705, w: 291, h: 243, base: 863.1 },
  'poste-0': { x: 575, y: 805, w: 304, h: 254, base: 969.9 },
  'poste-1': { x: 701, y: 761, w: 301, h: 253, base: 925.9 },
  'poste-2': { x: 1084, y: 627, w: 303, h: 253, base: 792.0 },
  'poste-3': { x: 1209, y: 583, w: 304, h: 253, base: 748.0 },
  'van': { x: 1083, y: 614, w: 510, h: 307, base: 781.7 },
};

/** Pontos do mapa em px lógicos: caminho da Fabrine e pontas dos ícones (ruas e calçadas estão em src/core/cidade.ts). */
export const PONTOS: Record<string, { x: number; y: number }> = {
  'calcada-esq': { x: 762.8, y: 940.9 },
  'calcada-meio': { x: 1028.9, y: 847.7 },
  'calcada-dir': { x: 1295.0, y: 754.6 },
  'porta': { x: 1007.9, y: 832.8 },
  'banco': { x: 809.1, y: 913.5 },
  'trilha-esq-1': { x: 653.9, y: 863.2 },
  'trilha-esq-2': { x: 536.7, y: 779.4 },
  'parquinho': { x: 609.0, y: 745.2 },
  'trilha-dir-1': { x: 1186.1, y: 676.8 },
  'trilha-dir-2': { x: 1068.9, y: 593.1 },
  'piscina': { x: 987.5, y: 608.2 },
  'icone-clinica': { x: 957.7, y: 493.5 },
  'icone-parquinho': { x: 553.4, y: 585.2 },
  'icone-piscina': { x: 780.9, y: 486.6 },
  'icone-banco': { x: 774.4, y: 832.0 },
  'icone-lote': { x: 553.4, y: 648.4 },
  'icone-casinha': { x: 417.0, y: 602.5 },
  'icone-jardim': { x: 1177.7, y: 449.3 },
  'icone-terreno': { x: 802.1, y: 578.0 },
  'mascote-porta': { x: 1089.9, y: 808.6 },
  'mascote-casinha': { x: 500.8, y: 725.2 },
};

/** Folhas de animação (quadros lado a lado), em px de textura: na tela, divida por ESCALA_ARTE. */
export const FOLHAS: Record<string, { w: number; h: number; quadros: number }> = {
  'pedestre-1-desce': { w: 85, h: 151, quadros: 8 },
  'pedestre-1-sobe': { w: 85, h: 151, quadros: 8 },
  'pedestre-2-desce': { w: 86, h: 164, quadros: 8 },
  'pedestre-2-sobe': { w: 86, h: 164, quadros: 8 },
  'pedestre-3-desce': { w: 61, h: 130, quadros: 8 },
  'pedestre-3-sobe': { w: 61, h: 130, quadros: 8 },
  'pedestre-4-desce': { w: 82, h: 162, quadros: 8 },
  'pedestre-4-sobe': { w: 82, h: 162, quadros: 8 },
  'passeio-1-pessoa-desce': { w: 116, h: 164, quadros: 8 },
  'passeio-1-pessoa-sobe': { w: 116, h: 164, quadros: 8 },
  'passeio-1-cao-desce': { w: 116, h: 96, quadros: 8 },
  'passeio-1-cao-sobe': { w: 116, h: 96, quadros: 8 },
  'passeio-2-pessoa-desce': { w: 89, h: 158, quadros: 8 },
  'passeio-2-pessoa-sobe': { w: 89, h: 158, quadros: 8 },
  'passeio-2-cao-desce': { w: 126, h: 104, quadros: 8 },
  'passeio-2-cao-sobe': { w: 126, h: 104, quadros: 8 },
  'carro-1-desce': { w: 282, h: 214, quadros: 1 },
  'carro-1-sobe': { w: 282, h: 214, quadros: 1 },
  'carro-2-desce': { w: 293, h: 270, quadros: 1 },
  'carro-2-sobe': { w: 293, h: 270, quadros: 1 },
  'carro-3-desce': { w: 269, h: 200, quadros: 1 },
  'carro-3-sobe': { w: 269, h: 200, quadros: 1 },
};

/** Pedestres, cães e carros: onde fica no quadro o ponto do chão sob eles (fração da largura e da altura; use em setOrigin). */
export const ORIGEM: Record<string, { x: number; y: number }> = {
  'pedestre-1-desce': { x: 0.5, y: 0.919 },
  'pedestre-1-sobe': { x: 0.5, y: 0.919 },
  'pedestre-2-desce': { x: 0.5, y: 0.922 },
  'pedestre-2-sobe': { x: 0.5, y: 0.922 },
  'pedestre-3-desce': { x: 0.505, y: 0.919 },
  'pedestre-3-sobe': { x: 0.505, y: 0.919 },
  'pedestre-4-desce': { x: 0.5, y: 0.924 },
  'pedestre-4-sobe': { x: 0.5, y: 0.924 },
  'passeio-1-pessoa-desce': { x: 0.5, y: 0.929 },
  'passeio-1-pessoa-sobe': { x: 0.5, y: 0.929 },
  'passeio-1-cao-desce': { x: 0.5, y: 0.817 },
  'passeio-1-cao-sobe': { x: 0.5, y: 0.817 },
  'passeio-2-pessoa-desce': { x: 0.5, y: 0.915 },
  'passeio-2-pessoa-sobe': { x: 0.5, y: 0.915 },
  'passeio-2-cao-desce': { x: 0.5, y: 0.82 },
  'passeio-2-cao-sobe': { x: 0.5, y: 0.82 },
  'carro-1-desce': { x: 0.5, y: 0.751 },
  'carro-1-sobe': { x: 0.5, y: 0.751 },
  'carro-2-desce': { x: 0.5, y: 0.81 },
  'carro-2-sobe': { x: 0.5, y: 0.81 },
  'carro-3-desce': { x: 0.5, y: 0.76 },
  'carro-3-sobe': { x: 0.5, y: 0.76 },
};

/** Onde prender a guia dos passeios: mão da pessoa e coleira do cão, em px de textura a partir do ponto de ORIGEM (y negativo = para cima). */
export const GUIA: Record<string, { x: number; y: number }> = {
  'passeio-1-pessoa-desce': { x: 4.8, y: -49.4 },
  'passeio-1-pessoa-sobe': { x: 12.3, y: -48.0 },
  'passeio-1-cao-desce': { x: -30.3, y: -23.2 },
  'passeio-1-cao-sobe': { x: 30.3, y: -41.1 },
  'passeio-2-pessoa-desce': { x: 7.5, y: -41.6 },
  'passeio-2-pessoa-sobe': { x: 14.6, y: -40.1 },
  'passeio-2-cao-desce': { x: -33.2, y: -25.5 },
  'passeio-2-cao-sobe': { x: 33.2, y: -45.0 },
};
