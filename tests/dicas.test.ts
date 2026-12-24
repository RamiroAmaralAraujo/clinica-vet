import { describe, expect, it } from 'vitest';
import { BAU_DE_ESTRELAS, PARTIDA, SEGUIDAS } from '../src/data/desafio';
import { DICAS, dicasDoCapitulo } from '../src/data/dicas';

describe('Dicas da tela de carregamento', () => {
  it('cabem no cartão, não se repetem e sempre há alguma para mostrar', () => {
    for (const d of DICAS) expect(d.texto.length, d.texto).toBeLessThanOrEqual(64);
    expect(new Set(DICAS.map((d) => d.texto)).size).toBe(DICAS.length);
    for (let cap = 1; cap <= 10; cap++) expect(dicasDoCapitulo(cap).length).toBeGreaterThan(2);
  });

  it('não falam de minigame antes de a cidade abrir', () => {
    expect(dicasDoCapitulo(1).some((d) => /minigame|estrela|cidade/.test(d.texto))).toBe(false);
  });

  it('dizem a verdade sobre as regras', () => {
    expect(SEGUIDAS[0].de).toBe(3);
    expect(PARTIDA.devolve).toBeGreaterThan(0);
    expect(PARTIDA.devolve).toBeLessThan(PARTIDA.custo);
    expect(BAU_DE_ESTRELAS.cada).toBe(15);
  });
});
