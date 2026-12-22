import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { acharMedalha, medalhaEscondida, medalhasAchadas, medalhasDoBairro } from '../src/core/medalhas';
import { casosDoCapitulo } from '../src/data/casos';
import { MEDALHAS, PREMIO_DA_MEDALHA, PREMIO_TODAS_AS_MEDALHAS } from '../src/data/medalhas';

const noCapitulo = (cap: number, atendidos = 0) => {
  const g = new Game();
  g.chapter = () => cap;
  g.state.historia.atendidos = atendidos;
  return g;
};

describe('medalhas azuis', () => {
  it('os números são únicos, em ordem e fora dos que a história usa', () => {
    const n = MEDALHAS.map((m) => m.numero);
    expect(n).toEqual([...new Set(n)].sort((a, b) => a - b));
    for (const da of [1, 30, 31, 212, 412]) expect(n).not.toContain(da);
  });

  it('a conta do bairro só sobe e bate com as cenas', () => {
    expect(medalhasDoBairro(noCapitulo(8))).toBe(0);
    let antes = 0;
    for (let a = 0; a <= 34; a++) {
      const n = medalhasDoBairro(noCapitulo(9, a));
      expect(n).toBeGreaterThan(antes);
      expect(n).toBeLessThan(997);
      antes = n;
    }
    const g = noCapitulo(9, 34);
    g.state.historia.casos = casosDoCapitulo(9).slice(0, 3).map((c) => c.id);
    expect(medalhasDoBairro(g)).toBe(997);
    const f = noCapitulo(10);
    expect(medalhasDoBairro(f)).toBe(997);
    f.state.historia.casos = casosDoCapitulo(10).slice(0, 5).map((c) => c.id);
    expect(medalhasDoBairro(f)).toBe(998);
    f.state.historia.casos = casosDoCapitulo(10).map((c) => c.id);
    expect(medalhasDoBairro(f)).toBe(999);
  });

  it('aparece uma no começo do capítulo 9 e outra a cada três atendimentos', () => {
    expect(medalhaEscondida(noCapitulo(8))).toBeNull();
    const g = noCapitulo(9);
    expect(acharMedalha(g)).toEqual({ medalha: MEDALHAS[0], premio: PREMIO_DA_MEDALHA, todas: null });
    expect(acharMedalha(g)).toBeNull();
    g.state.historia.atendidos = 3;
    expect(acharMedalha(g)?.medalha).toBe(MEDALHAS[1]);
    expect(medalhasAchadas(g).map((m) => m.numero)).toEqual([143, 87]);
  });

  it('a última rende o prêmio da coleção', () => {
    const g = noCapitulo(10);
    let r = acharMedalha(g);
    for (let k = 1; k < MEDALHAS.length; k++) {
      expect(r?.todas).toBeNull();
      r = acharMedalha(g);
    }
    expect(r?.todas).toEqual(PREMIO_TODAS_AS_MEDALHAS);
    expect(medalhaEscondida(g)).toBeNull();
  });
});
