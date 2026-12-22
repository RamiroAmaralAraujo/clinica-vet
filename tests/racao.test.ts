import { describe, expect, it } from 'vitest';
import { Racao, type Medida } from '../src/core/racao';
import { seeded } from '../src/core/rng';
import { faseDaRacao, FOME, RACAO } from '../src/data/racao';

const Q = 1 / 120;
/** Segura até faltar só o restinho para o ponto pedido. */
function servir(r: Racao, desvio = 0): Medida {
  r.segurar();
  for (let k = 0; k < 5000; k++) {
    const { truque } = r.pedido;
    const espera = RACAO.resto + (truque === 'furado' ? RACAO.furo.espera : 0);
    const vaza = truque === 'furado' ? RACAO.furo.vaza * RACAO.furo.espera : 0;
    if (r.servindo && r.nivel + r.vazao * RACAO.resto * 0.5 - vaza >= r.alvo(espera) + desvio) r.soltar();
    const m = r.passar(Q);
    if (m) return m;
  }
  throw new Error('não parou');
}

describe('Hora da ração', () => {
  it('soltar na hora certa serve todo mundo na faixa, em qualquer fase', () => {
    const truques = new Set<string>();
    for (let n = 1; n <= 30; n++) {
      const r = new Racao(faseDaRacao(n), seeded(n));
      while (!r.acabou) {
        truques.add(r.pedido.truque);
        const m = servir(r);
        expect(['perfeito', 'bom'], `fase ${n}, ${r.pedido.jorro}, ${r.pedido.truque}`).toContain(m);
        r.entregar(m);
      }
      expect(r.estrelas()).toBe(3);
    }
    expect(truques.size).toBe(4);
  });

  it('faltou, dá para completar valendo menos; passou, não vale nada', () => {
    const r = new Racao({ pacientes: 2, faixa: 0.05, vazao: 0.3, jorros: ['calmo'], truques: [], enrolados: 0 }, seeded(4));
    expect(servir(r, -0.12)).toBe('falta');
    r.entregar('falta');
    expect(r.vez).toBe(0);
    expect(servir(r)).toBe('completou');
    r.entregar('completou');
    expect([r.vez, r.pontos, r.nivel]).toEqual([1, RACAO.pontos.completou, 0]);
    expect(servir(r, 0.12)).toBe('passou');
    r.entregar('passou');
    expect(r.acabou).toBe(true);
    expect(r.estrelas()).toBe(1); // um erro só: terminou
  });

  it('três potes errados encerram, e a segunda chance perdoa um', () => {
    const r = new Racao(faseDaRacao(9), seeded(2));
    for (let k = 0; k < RACAO.erros; k++) r.entregar('passou');
    expect(r.perdeu).toBe(true);
    r.segurar();
    expect([r.servindo, r.estrelas()]).toEqual([false, 0]);
    r.perdoar();
    expect(r.perdeu).toBe(false);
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
      expect(min - faseDaRacao(n).faixa - RACAO.balanco.quanto).toBeGreaterThan(0.05);
      expect(max + faseDaRacao(n).faixa + RACAO.balanco.quanto).toBeLessThan(0.95);
    }
    expect(FOME.hamster[1]).toBeLessThan(FOME.cachorro[0]);
  });
});
