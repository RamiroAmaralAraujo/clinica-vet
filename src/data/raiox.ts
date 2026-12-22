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

/** Colunas e linhas (peças sempre quadradas) e se elas também vêm giradas. */
export function faseDoRaioX(n: number): { colunas: number; linhas: number; gira: boolean } {
  if (n <= 3) return { colunas: 3, linhas: 4, gira: false };
  if (n <= 6) return { colunas: 4, linhas: 5, gira: false };
  if (n <= 9) return { colunas: 3, linhas: 4, gira: true };
  if (n <= 15 || n % 2) return { colunas: 4, linhas: 5, gira: true };
  return { colunas: 5, linhas: 6, gira: n > 20 };
}

export const OPCOES_DO_RAIOX = 3; // objetos para escolher no fim
