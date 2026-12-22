// Ruas e calçadas da cidade (sem Phaser), lidas do mapa de ladrilhos src/data/cidadeMapa.json: o mesmo mapa desenha o
// chão (arte/blender/cidade.py), então carro e pedestre andam exatamente onde a rua e a calçada aparecem.
import mapa from '../data/cidadeMapa.json';
import { PROJECAO } from '../data/construcaoArte';

export interface PontoMundo {
  x: number;
  y: number;
}
export type Rota = { ini: PontoMundo; fim: PontoMundo };

/** Tamanho dos carros no chão, em unidades do mundo (medido nas folhas do jogo). */
export const CARRO_NO_CHAO = { comprimento: 3.6, largura: 1.7 };

/** Do chão do mundo para px lógicos do mapa. */
export function mundoNaTela(p: PontoMundo): PontoMundo {
  const { origem, ux, uy } = PROJECAO;
  return { x: origem.x + p.x * ux.x + p.y * uy.x, y: origem.y + p.x * ux.y + p.y * uy.y };
}

/** Letra do ladrilho embaixo de um ponto do mundo (ver a legenda no mapa); '' fora dele. */
export function ladrilhoEm(x: number, y: number): string {
  const c = mapa.colunas.findIndex((v, i) => x >= v && x < (mapa.colunas[i + 1] ?? -Infinity));
  const l = mapa.linhas.findIndex((v, i) => y <= v && y > (mapa.linhas[i + 1] ?? Infinity));
  return mapa.ladrilhos[l]?.[c] ?? '';
}

/** Faixa de ladrilhos (de cima a baixo) que contém este tipo na primeira coluna. */
function linhasDe(tipo: string): { y0: number; y1: number }[] {
  return mapa.ladrilhos.flatMap((l, i) => (l[0] === tipo ? [{ y0: mapa.linhas[i + 1], y1: mapa.linhas[i] }] : []));
}

const ALEM = 40; // carros e pedestres entram e saem bem fora da câmera

/** As duas mãos da rua principal, no meio de cada faixa. */
export const FAIXAS: { nome: 'a' | 'b'; rota: Rota }[] = (['a', 'b'] as const).map((nome) => {
  const { y0, y1 } = linhasDe(nome)[0];
  const y = (y0 + y1) / 2;
  return { nome, rota: nome === 'a' ? { ini: { x: ALEM, y }, fim: { x: -ALEM, y } } : { ini: { x: -ALEM, y }, fim: { x: ALEM, y } } };
});

/**
 * As duas calçadas da rua principal, cada uma com um lado para quem vai e outro para quem vem: ninguém se atropela.
 * As que atravessam as ruas laterais passam pelas faixas de pedestres.
 */
export const CALCADAS: { vai: Rota; vem: Rota }[] = (() => {
  const rua = { y0: linhasDe('b')[0].y0, y1: linhasDe('V')[0]?.y1 ?? -3.2 };
  return linhasDe('C')
    .filter((c) => Math.abs(c.y0 - rua.y1) < 0.01 || Math.abs(c.y1 - rua.y0) < 0.01)
    .map((c) => {
      const larg = c.y1 - c.y0;
      const [dentro, fora] = [c.y1 - larg * 0.31, c.y1 - larg * 0.62];
      return { vai: { ini: { x: -ALEM, y: dentro }, fim: { x: ALEM, y: dentro } }, vem: { ini: { x: ALEM, y: fora }, fim: { x: -ALEM, y: fora } } };
    });
})();

/** Meio das vagas da rua principal entre as esquinas da clínica, da esquerda para a direita (mesma conta de cidade.py). */
export const VAGAS: PontoMundo[] = (() => {
  const l = mapa.ladrilhos.findIndex((q) => q[0] === 'V');
  const y = (mapa.linhas[l] + mapa.linhas[l + 1]) / 2;
  return [...mapa.ladrilhos[l]].flatMap((t, c) => {
    const [a, b] = [mapa.colunas[c], mapa.colunas[c + 1]];
    if (t !== 'V' || a < -20 || b > 20) return [];
    const n = Math.max(1, Math.floor((b - a) / 4.6));
    return Array.from({ length: n }, (_, k) => ({ x: a + ((b - a) / n) * (k + 0.5), y }));
  });
})();

/**
 * Quanto somar à profundidade de quem está na rua. Um carro é comprido: só pela altura na tela, a frente dele passaria
 * na frente de quem está numa faixa mais perto da câmera. Cada faixa (y menor = mais perto) ganha um pouco da de trás.
 */
export function ajusteDaFaixa(y: number): number {
  const rua = linhasDe('V')[0];
  const [a, b] = [linhasDe('a')[0], linhasDe('b')[0]];
  if (y > rua.y1) return 0; // calçada da clínica
  if (y > a.y1) return 2; // vagas
  if (y > b.y1) return 9;
  if (y > b.y0) return 16;
  return y > b.y0 - 0.8 ? 14 : 7; // calçada da praça: os dois lados dela
}
