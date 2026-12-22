import { describe, expect, it } from 'vitest';
import { Racao, type Medida } from '../src/core/racao';
import { seeded } from '../src/core/rng';
import { faseDaRacao, FOME, RACAO } from '../src/data/racao';

const Q = 1 / 120;
/** Segura até faltar só o restinho para o ponto pedido. */
function servir(r: Racao, desvio = 0): Medida {
  r.segurar();
  for (let k = 0; k < 5000; k++) {
    if (r.servindo && r.nivel + r.vazao * RACAO.resto * 0.5 >= r.pedido.alvo + desvio) r.soltar();
    const m = r.passar(Q);
    if (m) return m;
  }
  throw new Error('não parou');
}

describe('Hora da ração', () => {
  it('soltar na hora certa serve todo mundo na faixa, em qualquer fase', () => {
    for (let n = 1; n <= 30; n++) {
      const r = new Racao(faseDaRacao(n), seeded(n));
      while (!r.acabou) {
        const m = servir(r);
        expect(['perfeito', 'bom'], `fase ${n}, ${r.pedido.jorro}`).toContain(m);
        r.entregar(m);
      }
      expect(r.estrelas()).toBe(3);
    }
  });

  it('faltou, dá para completar valendo menos; passou, não vale nada', () => {
    const r = new Racao({ pacientes: 2, faixa: 0.05, vazao: 0.3, jorros: ['calmo'] }, seeded(4));
    expect(servir(r, -0.12)).toBe('falta');
    r.entregar('falta');
    expect(r.vez).toBe(0);
    expect(servir(r)).toBe('completou');
    r.entregar('completou');
    expect([r.vez, r.pontos, r.nivel]).toEqual([1, RACAO.pontos.completou, 0]);
    expect(servir(r, 0.12)).toBe('passou');
    r.entregar('passou');
    expect(r.acabou).toBe(true);
    expect(r.estrelas()).toBe(0);
  });

  it('segurar demais enche o pote e conta como passou', () => {
    const r = new Racao(faseDaRacao(1), seeded(1));
    r.segurar();
    let m: Medida | null = null;
    for (let k = 0; k < 2000 && !m; k++) m = r.passar(Q);
    expect(m).toBe('passou');
    expect(r.nivel).toBe(1);
  });

  it('a faixa certa sempre cabe no pote, e bicho maior come mais', () => {
    for (let n = 1; n < 60; n++) for (const [min, max] of Object.values(FOME)) {
      expect(min - faseDaRacao(n).faixa).toBeGreaterThan(0.05);
      expect(max + faseDaRacao(n).faixa).toBeLessThan(0.95);
    }
    expect(FOME.hamster[1]).toBeLessThan(FOME.cachorro[0]);
  });
});
