import { describe, expect, it } from 'vitest';
import { Vacina } from '../src/core/vacina';
import { faseDaVacina, VACINA } from '../src/data/vacina';

const cfg = { pacientes: 3, velocidade: 0.5, area: 0.3, inquieto: 0.1, perigo: 0 };
/** Deixa o ponteiro andar até ficar em cima do alvo (ou longe dele). */
function esperar(v: Vacina, dentro: boolean) {
  for (let k = 0; k < 5000; k++) {
    const longe = Math.abs(v.ponteiro - v.alvo);
    if (dentro ? longe < 0.02 : longe > v.area + 0.05) return;
    v.passar(0.005);
  }
  throw new Error('o ponteiro não chegou');
}

describe('Vacina na hora certa', () => {
  it('na área verde atende o paciente; no meio dela é perfeito', () => {
    const v = new Vacina(cfg, () => 0.5);
    for (let k = 0; k < 3; k++) {
      esperar(v, true);
      expect(v.aplicar()).toBe('perfeito');
    }
    expect(v.venceu).toBe(true);
    expect(v.estrelas()).toBe(3);
  });

  it('fora dela ele se assusta: cada susto custa uma estrela e o terceiro encerra', () => {
    const v = new Vacina(cfg, () => 0.5);
    for (let k = 1; k <= VACINA.sustos; k++) {
      esperar(v, false);
      expect(v.aplicar()).toBe('susto');
      expect(v.sustos).toBe(k);
    }
    expect(v.perdeu).toBe(true);
    expect(v.estrelas()).toBe(0);
    const w = new Vacina({ ...cfg, pacientes: 2 }, () => 0.5);
    esperar(w, false);
    w.aplicar();
    for (let k = 0; k < 2; k++) {
      esperar(w, true);
      w.aplicar();
    }
    expect(w.estrelas()).toBe(2);
  });

  it('a zona vermelha colada no verde vale dois sustos, só do lado dela', () => {
    for (const lado of [-1, 1]) {
      const v = new Vacina({ ...cfg, perigo: 0.2 }, () => 0.5);
      v.lado = lado;
      while (Math.abs(v.ponteiro - (v.alvo + lado * (v.area + 0.05))) > 0.02) v.passar(0.002);
      expect(v.aplicar()).toBe('dor');
      expect(v.sustos).toBe(2);
    }
    const v = new Vacina({ ...cfg, perigo: 0.2 }, () => 0.5);
    v.lado = -1;
    while (Math.abs(v.ponteiro - (v.alvo + v.area + 0.05)) > 0.02) v.passar(0.002);
    expect(v.aplicar()).toBe('susto');
  });

  it('três perfeitas seguidas devolvem um coração, e a segunda chance deixa um', () => {
    const v = new Vacina({ ...cfg, pacientes: 5 }, () => 0.5);
    esperar(v, false);
    v.aplicar();
    for (let k = 0; k < VACINA.devolve; k++) {
      expect(v.sustos).toBe(1);
      esperar(v, true);
      v.aplicar();
    }
    expect(v.sustos).toBe(0);
    v.sustos = VACINA.sustos;
    v.voltar();
    expect([v.perdeu, v.sustos]).toEqual([false, VACINA.sustos - 1]);
  });

  it('o mimo certo acalma e o errado irrita; nervoso, a área verde encolhe', () => {
    const v = new Vacina(cfg, () => 0.3);
    const larga = v.area;
    v.passar(6);
    expect(v.area).toBeLessThan(larga);
    const c = v.calma;
    expect(v.distrair((v.desejo + 1) % 3)).toBe(false);
    expect(v.calma).toBeLessThan(c);
    const d = v.desejo;
    expect(v.distrair(d)).toBe(true);
    expect(v.calma).toBeGreaterThan(c);
    expect(v.desejo).not.toBe(d);
  });

  it('mesmo na última fase a área verde fica dentro do mostrador e dura tempo de reagir', () => {
    for (let n = 1; n < 80; n++) {
      const f = faseDaVacina(n);
      expect(0.6 + f.area).toBeLessThan(1);
      // segundos com o ponteiro sobre a área, com o paciente calmo
      expect((f.area * 2) / (f.velocidade * 2)).toBeGreaterThan(0.15);
    }
  });
});
