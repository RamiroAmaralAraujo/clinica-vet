import { describe, expect, it } from 'vitest';
import { Cavaletes } from '../src/core/cavaletes';
import { dureza } from '../src/data/desafio';
import { CAVALETES, faseDosCavaletes } from '../src/data/cavaletes';

const fase = (n: number) => new Cavaletes(faseDosCavaletes(dureza(n)), n);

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

  it('a pista acelera no meio, e os tropeços cansam', () => {
    const c = fase(9);
    expect(c.cfg.acelera).toBeGreaterThan(1);
    const passo = (t: number) => c.onde(t + 0.1) - c.onde(t);
    expect(passo(c.muda + 1)).toBeCloseTo(passo(1) * c.cfg.acelera);
    // a vara está mesmo debaixo de cada pata na hora da batida
    for (const b of c.batidas) expect(c.onde(b.em) - c.onde(c.barras[b.barra])).toBeCloseTo(b.pata === 'frente' ? 0 : CAVALETES.corpo);
    while (!c.cansou) c.passar(1 / 60);
    expect(c.conta('tropeco')).toBeGreaterThanOrEqual(c.cfg.folego);
    expect(c.estrelas()).toBe(0);
    c.respirar();
    expect(c.cansou).toBe(false);
  });

  it('dez acertos seguidos devolvem fôlego', () => {
    const c = fase(4);
    c.folego = 1;
    for (const b of c.batidas.slice(0, CAVALETES.recupera)) {
      while (c.tempo < b.em) c.passar(1 / 60);
      c.tocar(b.pata);
    }
    expect(c.folego).toBe(2);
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
