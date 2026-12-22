// Conteúdo do Ache o bichinho: o que enche a cena do bairro, onde ficam as fileiras e a dificuldade de cada fase.
import { RACAS } from './racas';

export interface Coisa {
  tex: string;
  /** Altura em px na fileira da frente e largura em relação à altura. */
  alto: number;
  razao: number;
  peso: number; // chance de aparecer
  fundo?: boolean; // casas: só nas fileiras de trás
}
export const COISAS: Coisa[] = [
  { tex: 'mg-rua-predio', alto: 430, razao: 0.65, peso: 2, fundo: true },
  { tex: 'mg-rua-lojinha', alto: 300, razao: 1.28, peso: 2, fundo: true },
  { tex: 'mg-rua-padaria', alto: 310, razao: 1.06, peso: 2, fundo: true },
  { tex: 'mg-rua-casa-amarela', alto: 300, razao: 1.15, peso: 2, fundo: true },
  { tex: 'mg-rua-casa-azul', alto: 300, razao: 1.17, peso: 2, fundo: true },
  { tex: 'mg-rua-arvore', alto: 270, razao: 0.72, peso: 3 },
  { tex: 'mg-rua-arvore-alta', alto: 260, razao: 0.34, peso: 2 },
  { tex: 'mg-rua-poste', alto: 230, razao: 0.22, peso: 1 },
  { tex: 'mg-rua-arbusto', alto: 110, razao: 1.2, peso: 4 },
  { tex: 'mg-rua-banco', alto: 96, razao: 1.54, peso: 2 },
  { tex: 'mg-rua-carro-vermelho', alto: 120, razao: 1.7, peso: 2 },
  { tex: 'mg-rua-carro-turquesa', alto: 120, razao: 1.71, peso: 2 },
  { tex: 'mg-hidrante', alto: 92, razao: 0.66, peso: 1 },
  { tex: 'mg-lixeira', alto: 104, razao: 0.71, peso: 2 },
  { tex: 'mg-caixas', alto: 112, razao: 1.13, peso: 3 },
  { tex: 'mg-vaso-alto', alto: 110, razao: 0.69, peso: 2 },
];

export const CENA = {
  largura: 1400, // a cena é mais larga que a tela: dá para arrastar
  fileiras: [430, 520, 610, 702, 796, 890, 984], // pé de cada fileira
  escala: [0.58, 0.65, 0.72, 0.79, 0.86, 0.93, 1],
  casasAte: 3, // casas só nas primeiras fileiras
};

export const BICHOS_DO_ACHE = ['cachorro', 'gato', 'coelho', 'hamster', 'salsicha', 'yorkshire', ...RACAS.map((r) => r.id)];
export const ACHE = {
  alto: 112, // bichinho na fileira da frente
  mostra: [0.3, 0.58], // parte dele que precisa aparecer
  erro: 3, // segundos perdidos por toque errado
  dica: 8, // segundos que a dica custa
  intruso: 6, // segundos perdidos por tocar num bichinho que não está na lista
  muda: 7, // de quantos em quantos segundos o fujão troca de esconderijo
};

export function faseDoAche(n: number) {
  const bichos = Math.min(9, 4 + Math.floor(n / 2));
  return {
    bichos,
    segundos: Math.round(bichos * Math.max(4.6, 9 - n * 0.25) + 7),
    fujoes: n < 3 ? 0 : n < 12 ? 1 : 2,
    intrusos: n < 4 ? 0 : Math.min(4, 1 + Math.floor(n / 6)),
  };
}
