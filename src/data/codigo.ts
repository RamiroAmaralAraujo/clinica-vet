// Conteúdo do Toninho no código: os comandos, o tamanho do quintal e o que cada fase traz.

export type Comando = 'frente' | 'esquerda' | 'direita' | 'pular' | 'truque';

export const COMANDOS: Record<Comando, { nome: string; cor: number; borda: number }> = {
  frente: { nome: 'Andar', cor: 0x2fbf5b, borda: 0x1b7f3a },
  esquerda: { nome: 'Virar para a esquerda', cor: 0x2f8bff, borda: 0x1a57a8 },
  direita: { nome: 'Virar para a direita', cor: 0x2f8bff, borda: 0x1a57a8 },
  pular: { nome: 'Pular a poça', cor: 0xff8420, borda: 0xb4540a },
  truque: { nome: 'Truque', cor: 0x9a5cf0, borda: 0x5f2fae },
};

export interface CfgCodigo {
  /** Casas de lado do quintal. */
  lado: number;
  /** Comandos da resposta sorteada, na lista principal. */
  passos: [number, number];
  /** Comandos dentro do truque (0 = a fase não tem truque) e quantas vezes ele aparece. */
  truque: number;
  vezes: number;
  pular: boolean;
  /** Ossos para buscar. */
  ossos: number;
  /** Vezes que dá para apertar Rodar. */
  tentativas: number;
  /** Espaços a mais na lista, além da resposta. */
  sobra: number;
}

export function faseDoCodigo(n: number): CfgCodigo {
  const truque = n < 5 ? 0 : n < 12 ? 3 : 4;
  return {
    lado: n < 3 ? 4 : n < 12 ? 5 : 6,
    passos: truque ? [4, n < 14 ? 5 : 6] : n < 2 ? [4, 5] : [6, 7],
    truque,
    vezes: truque ? (n < 9 ? 2 : 3) : 0,
    pular: n >= 3 && n % 3 !== 2,
    ossos: n < 2 ? 1 : n < 8 ? 2 : 3,
    tentativas: n < 8 ? 4 : 3,
    sobra: n < 4 ? 1 : 0,
  };
}

export const RODAR = {
  /** Uma ajuda por partida mostra os primeiros comandos da resposta. */
  dica: 2,
};
