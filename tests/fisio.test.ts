import { describe, expect, it } from 'vitest';
import { Equilibrio } from '../src/core/fisio';
import { seeded } from '../src/core/rng';
import { faseDaFisio, FISIO } from '../src/data/fisio';

/** Quem joga com calma: puxa contra a queda e vai atrás do petisco e volta ao meio quando o vento avisa; reage com atraso. */
function sessao(fase: number, seed: number, joga = true) {
  const e = new Equilibrio(faseDaFisio(fase), seeded(seed));
  const visto: { a: number; g: number; alvo: number }[] = [];
  for (let k = 0; k < 60 * 120 && !e.acabou; k++) {
    visto.push({ a: e.angulo, g: e.giro, alvo: e.esbarrao.em < 0.7 ? -e.esbarrao.lado * 0.1 : (e.petisco?.angulo ?? 0) });
    const v = visto[Math.max(0, visto.length - 10)]; // 160 ms
    e.passar(1 / 60, joga ? -((v.a - v.alvo) * 3.2 + v.g * 0.9) : 0);
  }
  return e;
}

describe('Fisioterapia na bola', () => {
  it('com calma dá para terminar qualquer fase sem cair e com as três estrelas', () => {
    for (const fase of [1, 4, 8, 15, 30]) for (let s = 1; s <= 6; s++) {
      const e = sessao(fase, s);
      expect(e.quedas, `fase ${fase}, semente ${s}`).toBe(0);
      expect(e.estrelas(), `fase ${fase}, semente ${s}: ${e.pegos}`).toBe(3);
    }
  });

  it('largar o dedo derruba o mascote, e três quedas encerram sem estrela', () => {
    const e = sessao(3, 2, false);
    expect(e.quedas).toBe(FISIO.quedas);
    expect(e.estrelas()).toBe(0);
    expect(e.passar(1, 0)).toEqual([]);
  });

  it('avisa antes de cada esbarrão', () => {
    const e = new Equilibrio(faseDaFisio(1), seeded(4));
    const ordem: string[] = [];
    for (let k = 0; k < 600 && ordem.length < 2; k++) ordem.push(...e.passar(1 / 60, -(e.angulo * 3 + e.giro)).filter((x) => x === 'aviso' || x === 'esbarrao'));
    expect(ordem).toEqual(['aviso', 'esbarrao']);
  });
});
