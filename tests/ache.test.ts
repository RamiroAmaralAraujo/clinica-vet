import { describe, expect, it } from 'vitest';
import { Ache } from '../src/core/ache';
import { ACHE, CENA, faseDoAche } from '../src/data/ache';

describe('Ache o bichinho', () => {
  it('em toda fase os bichos estão escondidos, mas sempre dá para ver um bom pedaço', () => {
    for (let n = 1; n <= 40; n++) {
      const a = new Ache(faseDoAche(n), n);
      expect(a.bichos.length, `fase ${n}`).toBe(faseDoAche(n).bichos);
      for (const b of a.bichos) {
        expect(b.mostra, `fase ${n}, ${b.bicho}`).toBeGreaterThanOrEqual(ACHE.mostra[0]);
        expect(b.x).toBeGreaterThan(0);
        expect(b.x).toBeLessThan(CENA.largura);
      }
      expect(a.bichos.filter((b) => b.mostra <= ACHE.mostra[1]).length / a.bichos.length).toBeGreaterThan(0.7);
    }
  });

  it('achar todos vence; toque errado e dica custam tempo', () => {
    const a = new Ache(faseDoAche(2), 2);
    const antes = a.resta;
    expect(a.tocar(-500, -500)).toBeNull();
    expect(a.resta).toBe(antes - ACHE.erro);
    expect(a.dica()).toBe(a.bichos[0]);
    expect(a.resta).toBe(antes - ACHE.erro - ACHE.dica);
    for (const b of a.bichos) expect(a.tocar(b.x, b.y - b.alto / 2)).toBe(b);
    expect(a.faltam).toBe(0);
    expect(a.estrelas()).toBe(3);
    a.resta = 1;
    expect(a.estrelas()).toBe(1);
  });

  it('sem tempo não há estrela, e a mesma fase é sempre igual', () => {
    const a = new Ache(faseDoAche(5), 5);
    a.passar(999);
    expect([a.resta, a.estrelas()]).toEqual([0, 0]);
    expect(new Ache(faseDoAche(5), 5).coisas).toEqual(a.coisas);
  });
});
