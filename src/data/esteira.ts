// Conteúdo da Esteira aquática: o programa de caminhada de cada fase e como a velocidade responde ao dedo.
export interface CfgEsteira {
  segundos: number;
  /** Meia altura da faixa boa, na escala de velocidade (0 a 1). */
  faixa: number;
  /** Quanto o programa pode mudar por segundo. */
  muda: number;
  /** Patinhos espalhados pelo caminho. */
  patinhos: number;
  /** Quantas vezes a água pede ajuste. */
  torneiras: number;
  /** Quantas vezes a correnteza empurra, e com que força. */
  correntezas: number;
  forca: number;
  /** Segundos seguidos fora da faixa até ele cansar. */
  folego: number;
}

export function faseDaEsteira(n: number): CfgEsteira {
  const k = Math.min(1, (n - 1) / 16);
  return {
    segundos: Math.min(40, 24 + n),
    faixa: 0.17 - 0.07 * k,
    muda: 0.13 + 0.17 * k,
    patinhos: Math.min(9, 4 + Math.floor(n / 3)),
    torneiras: n < 3 ? 0 : Math.min(4, 1 + Math.floor((n - 3) / 4)),
    correntezas: n < 4 ? 0 : Math.min(5, 1 + Math.floor((n - 4) / 4)),
    forca: 0.3 + 0.2 * k,
    folego: 5 - 2 * k,
  };
}

export const ESTEIRA = {
  sobe: 1.5, // aceleração com o dedo na tela
  desce: 1.25, // e sem ele
  freio: 1.9,
  comeca: 0.3,
  janela: 3.2, // segundos do programa que aparecem à frente
  tempoDaTorneira: 3, // segundos para acertar a água
  erroDaTorneira: 2.5, // segundos fora da faixa que uma torneira esquecida custa
  correnteza: { avisa: 1, dura: 1.8 }, // segundos de aviso e de empurrão
  descansa: 0.35, // na faixa, o fôlego volta nesta parte da velocidade em que se perde
  metas: [0.45, 0.65, 0.82], // parte da sessão na faixa para cada estrela
  patinho: 0.02, // cada patinho melhora a nota
};
