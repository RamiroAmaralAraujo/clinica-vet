import { folga } from './desafio';
// Conteúdo do Raio-X misterioso: chapas, objetos engolidos e o quebra-cabeça de cada fase.

/** Meio da barriga em cada chapa de 600x800 (medidas impressas por arte/scripts/radiografias.py). */
export const BARRIGA: Record<string, { x: number; y: number }> = {
  cachorro: { x: 333, y: 554 },
  coelho: { x: 340, y: 615 },
  gato: { x: 362, y: 583 },
  hamster: { x: 305, y: 593 },
  salsicha: { x: 305, y: 568 },
  yorkshire: { x: 307, y: 573 },
};
export const CHAPA = { w: 600, h: 800 };

export const ENGOLIDOS: Record<string, string> = {
  chave: 'a chave da clínica', patinho: 'o patinho de borracha', colher: 'uma colher de chá', anel: 'o anel da dona', dado: 'um dado do jogo',
  sino: 'o sininho da porta', botao: 'um botão de casaco', carrinho: 'um carrinho de brinquedo',
};

export interface CfgRaioX {
  colunas: number;
  linhas: number; // peças sempre quadradas
  gira: boolean;
  queimadas: number; // só mostram a imagem depois de mexidas
  opcoes: number; // objetos para escolher no fim
  folga: number;
}

export function faseDoRaioX(n: number): CfgRaioX {
  const comum = { queimadas: n < 3 ? 0 : Math.min(8, Math.floor(n / 2)), opcoes: n < 3 ? 3 : 5, folga: folga(n) };
  if (n <= 2) return { colunas: 3, linhas: 4, gira: false, ...comum };
  if (n <= 5) return { colunas: 4, linhas: 5, gira: false, ...comum };
  if (n <= 9) return { colunas: 3, linhas: 4, gira: true, ...comum };
  if (n <= 15 || n % 2) return { colunas: 4, linhas: 5, gira: true, ...comum };
  return { colunas: 5, linhas: 6, gira: n > 24, ...comum };
}
