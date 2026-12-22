import { describe, expect, it } from 'vitest';
import { Corrida } from '../src/core/corrida';
import { seeded } from '../src/core/rng';
import { CORRIDA } from '../src/data/corrida';

const Q = 1 / 60;

/** Joga sozinho: pula quando o obstáculo chega perto. `erra` = nunca pula. */
function jogar(seed: number, metros: number, erra = false) {
  const c = new Corrida(seeded(seed));
  while (!c.acabou && c.metros < metros) {
    const o = c.pista.find((p) => p.tipo !== 'osso' && p.tipo !== 'coracao' && p.x + p.larg / 2 > c.x - 46);
    if (!erra && o && c.pulos === 0) {
      // o meio do pulo cai em cima do obstáculo
      const meio = c.velocidade * (CORRIDA.pulo / CORRIDA.gravidade);
      if (o.x - c.x <= meio) c.pular();
    }
    c.passar(Q);
  }
  return c;
}

describe('Corrida do mascote', () => {
  it('todo obstáculo dá para pular: quem pula na hora certa passa de mil metros sem tropeçar', () => {
    for (let s = 1; s <= 25; s++) {
      const c = jogar(s, 1200);
      expect(c.vidas, `semente ${s}`).toBe(CORRIDA.vidas);
      expect(c.ossos).toBeGreaterThan(20);
      expect(c.estrelas()).toBe(3);
    }
  });

  it('quem não pula perde as três vidas', () => {
    const c = jogar(3, 2000, true);
    expect(c.acabou).toBe(true);
    expect(c.vidas).toBe(0);
    expect(c.passar(1)).toEqual([]);
    expect(c.pular()).toBe(false);
  });

  it('só dá para pular de novo uma vez no ar, e soltar cedo deixa o pulo baixo', () => {
    const c = new Corrida(() => 0.5);
    expect(c.pular()).toBe(true);
    c.passar(0.1);
    expect(c.pular()).toBe(true);
    expect(c.pular()).toBe(false);
    const topo = (solta: boolean) => {
      const d = new Corrida(() => 0.5);
      d.pular();
      let alto = 0;
      for (let k = 0; k < 60; k++) {
        d.passar(Q);
        if (solta && k === 3) d.soltar();
        alto = Math.max(alto, d.y);
      }
      return alto;
    };
    expect(topo(true)).toBeLessThan(topo(false) * 0.6);
  });

  it('acelera até um limite', () => {
    const c = new Corrida(() => 0.5);
    const v = c.velocidade;
    c.tempo = 10;
    expect(c.velocidade).toBeGreaterThan(v);
    c.tempo = 9999;
    expect(c.velocidade).toBe(CORRIDA.maxima);
  });
});
