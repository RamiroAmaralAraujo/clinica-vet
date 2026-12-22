import { describe, expect, it } from 'vitest';
import { bocas, Trilha } from '../src/core/trilha';
import { dureza } from '../src/data/desafio';
import { faseDaTrilha } from '../src/data/trilha';

const fase = (n: number) => new Trilha(faseDaTrilha(dureza(n)), n);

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
    t.movimentos = t.limite.ate(3);
    expect(t.estrelas()).toBe(3);
    t.movimentos++;
    expect(t.estrelas()).toBe(2);
    t.movimentos = t.limite.total;
    expect(t.estrelas()).toBe(1);
  });

  it('passar do teto dá choque, e o caminho certo nunca passa', () => {
    let choques = 0;
    for (let n = 3; n <= 40; n++) {
      const t = fase(n);
      expect(t.teto).toBeLessThan(Infinity);
      while (t.dica() >= 0);
      expect(t.corrente(), `fase ${n}`).toMatchObject({ choque: false, chegou: true });
      // troca uma peça do começo por uma mais forte
      const forte = t.pecas.findIndex((p) => p.casa < 0 && p.volts > 0);
      const usada = t.pecas.find((p) => !p.presa && p.casa >= 0 && forte >= 0 && p.curva === t.pecas[forte].curva && p.volts < t.pecas[forte].volts);
      if (!usada) continue;
      t.por(forte, usada.casa);
      if (!t.corrente().choque) continue;
      choques++;
      expect(t.resolvida).toBe(false);
    }
    expect(choques).toBeGreaterThan(5);
  });

  it('sem bateria perde, a não ser que baste girar uma peça', () => {
    const t = fase(8);
    t.movimentos = t.limite.total;
    expect(t.perdeu).toBe(true);
    while (t.dica() >= 0);
    expect(t.perdeu).toBe(false);
    const curva = t.pecas.findIndex((p) => p.curva && !p.presa && p.casa >= 0);
    t.girar(curva);
    expect(t.resolvida).toBe(false);
    expect(t.bastaGirar()).toBe(true);
    expect(t.perdeu).toBe(false);
    t.recolher();
    expect(t.pecas.every((p) => p.presa || p.casa < 0)).toBe(true);
    expect(t.perdeu).toBe(true);
    t.limite.ajudar(t.movimentos);
    expect(t.perdeu).toBe(false);
  });
});
