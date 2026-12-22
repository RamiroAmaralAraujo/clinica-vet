import { describe, expect, it } from 'vitest';
import { TEMAS, comporCompasso, temaDaTela, type Tema } from '../src/core/musica';

const temas = Object.keys(TEMAS) as Tema[];

describe('música de fundo', () => {
  it('o mesmo compasso soa sempre igual e a volta fecha em 32', () => {
    for (const t of temas) {
      expect(comporCompasso(t, 5)).toEqual(comporCompasso(t, 5));
      expect(comporCompasso(t, 37)).toEqual(comporCompasso(t, 5));
    }
  });
  it('todas as notas cabem no compasso, na escala do tema e numa altura agradável', () => {
    for (const t of temas)
      for (let c = 0; c < 32; c++)
        for (const n of comporCompasso(t, c)) {
          expect(n.em).toBeGreaterThanOrEqual(0);
          expect(n.em).toBeLessThan(4);
          expect(n.midi).toBeGreaterThanOrEqual(30);
          expect(n.midi).toBeLessThanOrEqual(88);
          expect([0, 2, 4, 5, 7, 9, 11]).toContain((n.midi - TEMAS[t].tom + 120) % 12);
        }
  });
  it('tem melodia, e também tem respiro', () => {
    for (const t of temas) {
      const comMelodia = Array.from({ length: 32 }, (_, c) => comporCompasso(t, c).some((n) => n.voz === 'melodia'));
      expect(comMelodia.filter(Boolean).length).toBeGreaterThan(12);
      expect(comMelodia[6]).toBe(false);
    }
  });
  it('cada tela tem a sua música, e a cidade muda à noite', () => {
    expect(temaDaTela('domicilio', false)).toBe('estrada');
    expect(temaDaTela('combina', true)).toBe('minigame');
    expect(temaDaTela('mundo', false)).toBe('cidade');
    expect(temaDaTela('mundo', true)).toBe('noite');
  });
});
