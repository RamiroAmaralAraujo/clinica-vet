import { describe, expect, it } from 'vitest';
import { TOM, comporCompasso, temaDaTela } from '../src/core/musica';

const compassos = Array.from({ length: 32 }, (_, c) => comporCompasso(c));

describe('música de fundo', () => {
  it('a principal toca no jogo todo e o Combina Pet tem a dele', () => {
    for (const t of ['domicilio', 'mundo', 'board']) expect(temaDaTela(t)).toBe('principal');
    expect(temaDaTela('combina')).toBe('minigame');
  });
  it('o mesmo compasso soa sempre igual e a volta fecha em 32', () => {
    expect(comporCompasso(5)).toEqual(comporCompasso(5));
    expect(comporCompasso(37)).toEqual(comporCompasso(5));
  });
  it('todas as notas cabem no compasso, na escala e numa altura agradável', () => {
    for (const n of compassos.flat()) {
      expect(n.em).toBeGreaterThanOrEqual(0);
      expect(n.em).toBeLessThan(4);
      expect(n.midi).toBeGreaterThanOrEqual(30);
      expect(n.midi).toBeLessThanOrEqual(88);
      expect([0, 2, 4, 5, 7, 9, 11]).toContain((n.midi - TOM + 120) % 12);
    }
  });
  it('tem melodia, e também tem respiro', () => {
    const comMelodia = compassos.map((c) => c.some((n) => n.voz === 'melodia'));
    expect(comMelodia.filter(Boolean).length).toBeGreaterThan(12);
    expect(comMelodia[6]).toBe(false);
  });
});
