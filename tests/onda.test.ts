import { describe, expect, it } from 'vitest';
import { OndaCerta } from '../src/core/onda';
import { dureza } from '../src/data/desafio';
import { faseDaOnda, ONDA, type Controle } from '../src/data/onda';

const fase = (n: number) => new OndaCerta(faseDaOnda(dureza(n)), n);

/** Leva um controle por vez até o alvo, na velocidade de um dedo calmo. */
function jogar(n: number, porSegundo: number) {
  const o = fase(n);
  while (!o.acabou && !o.perdeu) {
    const alvo = o.alvo;
    const c = o.cfg.controles.find((k: Controle) => Math.abs(alvo[k] - o.atual[k]) > o.cfg.tolerancia * 0.5);
    if (c) o.mexer(c, o.atual[c] + Math.sign(alvo[c] - o.atual[c]) * Math.min(porSegundo / 60, Math.abs(alvo[c] - o.atual[c])));
    o.passar(1 / 60);
  }
  return o;
}

describe('Onda certa', () => {
  it('nenhuma área começa encaixada, e todas dão para encaixar', () => {
    for (let n = 1; n <= 40; n++) {
      const o = fase(n);
      expect(o.alvos).toHaveLength(o.cfg.areas);
      let de = { ...o.atual };
      for (const a of o.alvos) {
        for (const c of o.cfg.controles) {
          expect(a[c]).toBeGreaterThanOrEqual(0.05);
          expect(a[c]).toBeLessThanOrEqual(0.95);
          expect(Math.abs(a[c] - de[c]), `fase ${n}`).toBeGreaterThanOrEqual(ONDA.longe);
        }
        de = a;
      }
      const j = jogar(n, 0.5);
      expect(j.acabou, `fase ${n}`).toBe(true);
      expect(j.estrelas(), `fase ${n}`).toBe(3);
    }
  });

  it('quem demora ganha menos estrelas, mas termina', () => {
    const o = jogar(2, 0.085);
    expect(o.acabou).toBe(true);
    expect(o.estrelas()).toBeLessThan(3);
  });

  it('o relógio acaba, e mais tempo deixa continuar', () => {
    const o = fase(4);
    while (!o.perdeu) o.passar(0.1);
    expect(o.tempo).toBeGreaterThanOrEqual(o.limite);
    expect(o.passar(1)).toBe(false);
    o.limite += 15;
    expect(o.perdeu).toBe(false);
  });

  it('precisa ficar encaixada um tempinho', () => {
    const o = fase(1);
    for (const c of o.cfg.controles) o.mexer(c, o.alvo[c]);
    expect(o.encaixada).toBe(true);
    expect(o.encaixe()).toBe(1);
    expect(o.passar(o.cfg.segura / 2)).toBe(false);
    o.mexer('altura', o.atual.altura > 0.5 ? 0 : 1);
    expect(o.passar(o.cfg.segura / 2 + 0.1)).toBe(false);
    expect(o.presa).toBe(0);
    o.mexer('altura', o.alvo.altura);
    expect(o.passar(o.cfg.segura)).toBe(true);
    expect(o.area).toBe(1);
  });

  it('a mesma fase é sempre igual, e o controle não passa do fim', () => {
    expect(fase(11).alvos).toEqual(fase(11).alvos);
    const o = fase(1);
    o.mexer('altura', 7);
    expect(o.atual.altura).toBe(1);
    o.mexer('posicao', 0.5);
    expect(o.atual.posicao, 'controle que a fase não tem').toBe(0);
  });
});
