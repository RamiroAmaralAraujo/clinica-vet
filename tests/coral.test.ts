import { describe, expect, it } from 'vitest';
import { Coral } from '../src/core/coral';
import { seeded } from '../src/core/rng';
import { CANTORES, CORAL, paciencia, ritmo } from '../src/data/coral';

const rodada = (c: Coral) => (c.contrario ? [...c.sequencia].reverse() : [...c.sequencia]).map((i) => c.cantar(i)).pop();

describe('Coral dos bichos', () => {
  it('cada rodada certa guarda a música e põe mais uma nota no fim', () => {
    const c = new Coral(seeded(1));
    for (let r = 1; r <= 20; r++) {
      const antes = [...c.sequencia];
      expect(antes.length).toBe(CORAL.comeca + r - 1);
      expect(rodada(c)).toBe('rodada');
      expect(c.sequencia.slice(0, -1)).toEqual(antes);
    }
    expect(c.completas).toBe(20);
    expect(c.estrelas()).toBe(3);
  });

  it('só canta quem já está no palco, e o novato canta assim que entra', () => {
    for (let s = 1; s < 20; s++) {
      const c = new Coral(seeded(s));
      for (let r = 1; r <= 14; r++) {
        for (const i of c.sequencia) expect(CANTORES[i].desde).toBeLessThanOrEqual(c.rodada);
        const novato = CANTORES.findIndex((q) => q.desde === c.rodada && q.desde > 1);
        if (novato >= 0) expect(c.sequencia[c.sequencia.length - 1]).toBe(novato);
        rodada(c);
      }
    }
  });

  it('o primeiro erro recomeça a rodada e o segundo encerra', () => {
    const c = new Coral(seeded(5));
    rodada(c);
    const errada = () => (c.sequencia[c.pos] + 1) % 4;
    expect(c.cantar(c.sequencia[0])).toBe('certo');
    expect(c.cantar(errada())).toBe('errou');
    expect(c.pos).toBe(0);
    expect(c.cantar(errada())).toBe('fim');
    expect(c.cantar(c.sequencia[0])).toBe('fim');
    expect(c.completas).toBe(1);
    expect(c.estrelas()).toBe(0);
  });

  it('demorar conta como erro, e a segunda chance continua na mesma rodada', () => {
    const c = new Coral(seeded(2));
    expect(c.esperar(paciencia(1) - 0.1)).toBeNull();
    c.cantar(c.esperada); // tocou: o tempo recomeça
    expect(c.esperar(paciencia(1) - 0.1)).toBeNull();
    expect(c.esperar(0.2)).toBe('errou');
    expect(c.esperar(99)).toBe('fim');
    c.voltar();
    expect([c.vidas, c.rodada]).toEqual([1, 1]);
    expect(rodada(c)).toBe('rodada');
  });

  it('de tempos em tempos a rodada é de trás para a frente', () => {
    const c = new Coral(seeded(3));
    const viradas: number[] = [];
    for (let r = 1; r <= 12; r++) {
      if (c.contrario) viradas.push(r);
      expect(c.esperada).toBe(c.contrario ? c.sequencia[c.sequencia.length - 1] : c.sequencia[0]);
      rodada(c);
    }
    expect(viradas).toEqual([5, 8, 11]);
  });

  it('acelera aos poucos, sem ficar rápido demais', () => {
    expect(ritmo(5)).toBeLessThan(ritmo(1));
    expect(ritmo(99)).toBe(0.34);
  });
});
