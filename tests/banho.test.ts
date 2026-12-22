import { describe, expect, it } from 'vitest';
import { Banho } from '../src/core/banho';
import { BANHO, faseDoBanho, LACOS } from '../src/data/banho';

const malha = Array.from({ length: 40 }, (_, i) => ({ x: (i % 8) * 60, y: Math.floor(i / 8) * 60 }));
const cfg = { manchas: 6, pulgas: 0, sacode: false, tempo: 50, limite: 70 };
const lavar = (b: Banho, forca: number) => malha.forEach((p) => b.usar(p.x, p.y, forca));

describe('Banho e tosa', () => {
  it('esfregar pouco não basta, e a mancha pede mais que o pelo limpo', () => {
    const b = new Banho([{ x: 0, y: 0 }], { ...cfg, manchas: 0 });
    expect(b.usar(0, 0, BANHO.esfregar - 1)).toEqual([]);
    expect(b.usar(0, 0, 1)).toEqual([0]);
    const s = new Banho([{ x: 0, y: 0 }], { ...cfg, manchas: 1 });
    expect(s.usar(0, 0, BANHO.esfregar)).toEqual([]);
    expect(s.usar(500, 0, 9999)).toEqual([]);
  });

  it('passa por espuma, água, secador e laço, e dá três estrelas', () => {
    const b = new Banho(malha, cfg, () => 0);
    for (const e of ['ensaboar', 'enxaguar', 'secar'] as const) {
      expect(b.etapa).toBe(e);
      expect(b.terminou()).toBe(false);
      lavar(b, 999);
      expect(b.terminou()).toBe(true);
      b.avancar();
      expect(b.parte()).toBe(0);
    }
    expect(b.etapa).toBe('laco');
    expect(b.estrelas()).toBe(0);
    expect(b.escolherLaco(b.pedido)).toBe(true);
    expect(b.estrelas()).toBe(3);
  });

  it('laço errado e demora custam uma estrela cada', () => {
    const b = new Banho(malha, cfg, () => 0);
    b.passarTempo(51);
    for (let k = 0; k < 3; k++) b.avancar();
    expect(b.escolherLaco(LACOS.find((l) => l !== b.pedido)!)).toBe(false);
    expect(b.estrelas()).toBe(1);
  });

  it('com pulga solta a espuma não termina', () => {
    const b = new Banho(malha, { ...cfg, pulgas: 1 });
    lavar(b, 999);
    expect(b.terminou()).toBe(false);
    expect(b.pegarPulga()).toBe(true);
    expect(b.pegarPulga()).toBe(false);
    expect(b.terminou()).toBe(true);
  });

  it('ele se sacode uma vez só e perde parte da espuma, nunca a lama de volta', () => {
    const b = new Banho(malha, { ...cfg, sacode: true }, () => 0.1);
    expect(b.sacudir()).toEqual([]);
    lavar(b, 999);
    const caem = b.sacudir();
    expect(caem.length).toBeGreaterThan(0);
    for (const i of caem) expect(b.pontos[i].sujo).toBe(false);
    expect(b.sacudir()).toEqual([]);
  });

  it('a pulga solta suja de novo o que já estava limpo', () => {
    const b = new Banho(malha, { ...cfg, manchas: 0, pulgas: 1 }, () => 0);
    expect(b.passarTempo(BANHO.suja)).toBe(-1); // nada limpo ainda
    lavar(b, 999);
    const i = b.passarTempo(BANHO.suja);
    expect(b.pontos[i]).toMatchObject({ sujo: true, pronto: false });
    b.pegarPulga();
    expect(b.passarTempo(BANHO.suja * 3)).toBe(-1);
  });

  it('a água acaba, e a segunda chance dá mais um pouco', () => {
    const b = new Banho(malha, cfg, () => 0);
    b.passarTempo(cfg.limite);
    expect(b.perdeu).toBe(true);
    b.maisTempo(15);
    expect([b.perdeu, b.resta]).toEqual([false, 15]);
  });

  it('as fases ficam mais difíceis sem passar do limite', () => {
    expect(faseDoBanho(1).pulgas).toBe(0);
    for (let n = 2; n < 60; n++) {
      expect(faseDoBanho(n).manchas).toBeGreaterThanOrEqual(faseDoBanho(n - 1).manchas);
      expect(faseDoBanho(n).tempo).toBeGreaterThanOrEqual(26);
      expect(faseDoBanho(n).limite).toBeGreaterThan(faseDoBanho(n).tempo + 5);
    }
  });
});
