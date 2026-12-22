import { describe, expect, it } from 'vitest';
import { atende, Sala, vizinhos } from '../src/core/sala';
import { faseDaSala } from '../src/data/sala';

/** Senta um por um, voltando atrás quando um pedido quebra. */
function resolver(s: Sala, i = 0, lugar = s.pacientes.map(() => -1)): number[] | null {
  if (i === s.pacientes.length) return lugar;
  const { linhas, colunas } = s.cfg;
  for (let p = 0; p < linhas * colunas; p++) {
    if (s.vasos.includes(p) || lugar.includes(p)) continue;
    const l = [...lugar];
    l[i] = p;
    if (s.pedidos.some((q) => atende(q, l, colunas) === 'errado')) continue;
    const r = resolver(s, i + 1, l);
    if (r) return r;
  }
  return null;
}

describe('Sala de espera', () => {
  it('toda fase tem solução, com poucos jeitos certos', () => {
    for (let n = 1; n <= 40; n++) {
      const s = new Sala(faseDaSala(n), n);
      const r = resolver(s);
      expect(r, `fase ${n}`).not.toBeNull();
      expect(s.pedidos.length).toBeGreaterThanOrEqual(2);
      expect(s.solucoes).toBeGreaterThan(0);
      if (n > 5) expect(s.solucoes, `fase ${n}`).toBeLessThanOrEqual(40);
      r!.forEach((p, i) => s.sentar(i, p));
      expect(s.pronta).toBe(true);
      expect(s.estrelas()).toBe(3);
    }
  });

  it('a mesma fase é sempre igual', () => {
    const [a, b] = [new Sala(faseDaSala(8), 8), new Sala(faseDaSala(8), 8)];
    expect(a.pedidos).toEqual(b.pedidos);
    expect(a.pacientes).toEqual(b.pacientes);
  });

  it('vizinho é do lado, na frente ou atrás, nunca na diagonal nem na outra ponta', () => {
    expect([vizinhos(0, 1, 3), vizinhos(0, 3, 3), vizinhos(0, 4, 3), vizinhos(2, 3, 3), vizinhos(0, 2, 3)]).toEqual([true, true, false, false, false]);
  });

  it('sentar em poltrona ocupada troca os dois; no vaso não dá', () => {
    const s = new Sala(faseDaSala(3), 3);
    const [p, q] = Array.from({ length: 6 }, (_, i) => i).filter((i) => !s.vasos.includes(i));
    s.sentar(0, p);
    s.sentar(1, q);
    s.sentar(0, q);
    expect(s.lugar.slice(0, 2)).toEqual([q, p]);
    expect(s.sentar(0, s.vasos[0])).toBe(false);
    expect(s.movimentos).toBe(3);
  });
});
