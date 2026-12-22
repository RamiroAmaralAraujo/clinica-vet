import { describe, expect, it } from 'vitest';
import { Cavaletes } from '../src/core/cavaletes';
import { CAVALETES, faseDosCavaletes } from '../src/data/cavaletes';

const fase = (n: number) => new Cavaletes(faseDosCavaletes(n), n);

/** Joga a fase inteira com um atraso fixo no dedo. */
function jogar(n: number, atraso: number) {
  const c = fase(n);
  const fila = c.batidas.map((b) => ({ em: b.em + atraso, pata: b.pata }));
  while (!c.acabou) {
    c.passar(1 / 60);
    while (fila.length && c.tempo >= fila[0].em) c.tocar(fila.shift()!.pata);
  }
  return c;
}

describe('Pista de cavaletes', () => {
  it('cada barra pede as duas patas, e as batidas dão tempo ao dedo', () => {
    for (let n = 1; n <= 40; n++) {
      const c = fase(n);
      expect(c.batidas).toHaveLength(c.cfg.barras * 2);
      for (let k = 1; k < c.batidas.length; k++) expect(c.batidas[k].em - c.batidas[k - 1].em, `fase ${n}`).toBeGreaterThanOrEqual(CAVALETES.respiro - 1e-9);
      expect(c.batidas[c.batidas.length - 1].em, `fase ${n} não passa de um minuto`).toBeLessThan(60);
    }
  });

  it('no tempo certo dá três estrelas em qualquer fase; atrasado dá menos; parado, nenhuma', () => {
    for (let n = 1; n <= 40; n++) {
      expect(jogar(n, 0).estrelas(), `fase ${n}`).toBe(3);
      const lento = jogar(n, 0.11);
      expect(lento.conta('bom')).toBe(lento.batidas.length);
      expect(lento.estrelas()).toBe(2);
      expect(jogar(n, 9).estrelas()).toBe(0);
    }
  });

  it('bater sem parar nas duas patas não vale estrela', () => {
    const c = fase(8);
    let k = 0;
    while (!c.acabou) {
      c.passar(1 / 60);
      if (k++ % 6 === 0) {
        c.tocar('frente');
        c.tocar('tras');
      }
    }
    expect(c.estrelas()).toBe(0);
  });

  it('tropeço zera a sequência, e a mesma fase é sempre igual', () => {
    const c = fase(3);
    while (c.tempo < c.batidas[0].em) c.passar(1 / 60);
    expect(c.tocar('tras'), 'pata errada').toBeNull();
    expect(c.tocar('frente')?.foi).toBe('perfeito');
    expect(c.seguidos).toBe(1);
    while (!c.passar(1 / 60).length);
    expect(c.seguidos).toBe(0);
    expect(c.maior).toBe(1);
    expect(fase(3).barras).toEqual(fase(3).barras);
  });
});
