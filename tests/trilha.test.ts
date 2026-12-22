import { describe, expect, it } from 'vitest';
import { bocas, Trilha } from '../src/core/trilha';
import { faseDaTrilha } from '../src/data/trilha';

const fase = (n: number) => new Trilha(faseDaTrilha(n), n);

describe('Trilha de voltagem', () => {
  it('toda fase começa aberta, cabe na bandeja e as dicas levam até o fim', () => {
    for (let n = 1; n <= 60; n++) {
      const t = fase(n);
      expect(t.resolvida, `fase ${n}`).toBe(false);
      expect(t.alvo).toBeGreaterThanOrEqual(3);
      expect(t.pecas.filter((p) => !p.presa).length).toBeLessThanOrEqual(12);
      for (let k = 0; k < t.ideal; k++) expect(t.dica(), `fase ${n}`).toBeGreaterThanOrEqual(0);
      expect(t.dica()).toBe(-1);
      expect(t.corrente()).toMatchObject({ chegou: true, volts: t.alvo });
    }
  });

  it('a mesma fase é sempre igual', () => {
    expect(fase(7).pecas).toEqual(fase(7).pecas);
  });

  it('peça solta já cai ligada no fio, e quem estava na casa volta para a bandeja', () => {
    const t = fase(1);
    const [a, b] = t.pecas.map((_, i) => i).filter((i) => !t.pecas[i].presa);
    expect(t.por(a, t.entrada)).toBe(true);
    expect(bocas(t.pecas[a])).toContain(3);
    expect(t.corrente().casas[0]).toBe(t.entrada);
    expect(t.por(b, t.entrada)).toBe(true);
    expect(t.pecas[a].casa).toBe(-1);
    expect(t.movimentos).toBe(2);
    expect(t.por(b, -1)).toBe(true);
    expect(t.movimentos).toBe(2);
  });

  it('não põe em cima de parede nem de peça presa, e peça presa não sai do lugar', () => {
    const t = fase(4);
    const solta = t.pecas.findIndex((p) => !p.presa);
    const presa = t.pecas.findIndex((p) => p.presa);
    expect(t.por(solta, [...t.paredes][0])).toBe(false);
    expect(t.por(solta, t.pecas[presa].casa)).toBe(false);
    expect(t.por(presa, -1)).toBe(false);
    expect(t.girar(presa)).toBe(false);
  });

  it('chegar com o valor errado não resolve', () => {
    let vistos = 0;
    for (let n = 1; n <= 30; n++) {
      const t = fase(n);
      while (t.dica() >= 0);
      const usada = t.pecas.find((p) => !p.presa && p.casa >= 0 && t.pecas.some((o) => o.casa < 0 && o.curva === p.curva && o.volts !== p.volts))!;
      if (!usada) continue;
      vistos++;
      const troca = t.pecas.findIndex((o) => o.casa < 0 && o.curva === usada.curva && o.volts !== usada.volts);
      t.por(troca, usada.casa);
      if (t.corrente().chegou) expect(t.resolvida).toBe(false);
    }
    expect(vistos).toBeGreaterThan(20);
  });

  it('poucos movimentos valem três estrelas; as dicas tiram', () => {
    const t = fase(6);
    t.movimentos = t.ideal + 3;
    expect(t.estrelas()).toBe(3);
    t.movimentos = t.ideal * 2 + 5;
    expect(t.estrelas()).toBe(2);
    t.movimentos++;
    expect(t.estrelas()).toBe(1);
  });
});
