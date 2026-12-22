import { describe, expect, it } from 'vitest';
import { Ache } from '../src/core/ache';
import { dureza } from '../src/data/desafio';
import { ACHE, CENA, faseDoAche } from '../src/data/ache';

describe('Ache o bichinho', () => {
  it('em toda fase os bichos estão escondidos, mas sempre dá para ver um bom pedaço', () => {
    for (let n = 1; n <= 40; n++) {
      const f = faseDoAche(dureza(n));
      const a = new Ache(f, n);
      expect(a.bichos.length, `fase ${n}`).toBe(f.bichos);
      expect(a.intrusos.length).toBe(f.intrusos);
      expect(a.bichos.filter((b) => b.outro).length).toBe(f.fujoes);
      expect(a.intrusos.some((i) => a.bichos.some((b) => b.bicho === i.bicho))).toBe(false);
      for (const b of a.bichos) {
        if (b.outro) expect(b.outro.mostra).toBeGreaterThanOrEqual(ACHE.mostra[0]);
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

  it('o fujão troca de esconderijo e volta; tocar num intruso custa mais', () => {
    const a = new Ache(faseDoAche(8), 8);
    const b = a.bichos[0];
    const antes = [b.x, b.y];
    expect(a.fugir(ACHE.muda - 0.1)).toEqual([]);
    expect(a.fugir(0.2)).toEqual([b]);
    expect([b.x, b.y]).not.toEqual(antes);
    expect(a.tocar(b.x, b.y - b.alto / 2)).toBe(b);
    expect(a.fugir(ACHE.muda)).toEqual([]);
    const i = a.intrusos[0];
    const r = a.resta;
    expect(a.tocar(i.x, i.y - i.alto / 2)).toBeNull();
    expect(a.tocouIntruso).toBe(i);
    expect(a.resta).toBe(r - ACHE.intruso);
  });

  it('sem tempo não há estrela, e a mesma fase é sempre igual', () => {
    const a = new Ache(faseDoAche(5), 5);
    a.passar(999);
    expect([a.resta, a.estrelas()]).toEqual([0, 0]);
    expect(new Ache(faseDoAche(5), 5).coisas).toEqual(a.coisas);
  });
});
