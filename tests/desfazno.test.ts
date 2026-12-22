import { describe, expect, it } from 'vitest';
import { DesfazNo } from '../src/core/desfazno';
import { dureza } from '../src/data/desafio';
import { faseDoNo, NO } from '../src/data/desfazno';

const fase = (n: number) => new DesfazNo(faseDoNo(dureza(n)), n);

describe('Desfaz-nó', () => {
  it('toda fase começa com nó e as dicas desfazem tudo', () => {
    for (let n = 1; n <= 40; n++) {
      const d = fase(n);
      const cfg = faseDoNo(dureza(n));
      expect(d.pontos).toHaveLength(cfg.pontos);
      expect(d.fios).toHaveLength(cfg.fios);
      expect(d.pontos.filter((p) => p.preso)).toHaveLength(cfg.presos);
      expect(d.cruzamentos()).toBeGreaterThanOrEqual(cfg.cruzamentos);
      expect(d.desfeito).toBe(false);
      while (d.dica() >= 0);
      expect(d.desfeito, `fase ${n}`).toBe(true);
      expect(d.cruzamentos()).toBe(0);
    }
  });

  it('a mesma fase é sempre igual', () => {
    expect(fase(12).pontos).toEqual(fase(12).pontos);
  });

  it('o ponto não sai da área, e o preso não anda', () => {
    const d = fase(15);
    const livre = d.pontos.findIndex((p) => !p.preso);
    d.levar(livre, -500, 9999);
    expect(d.pontos[livre]).toMatchObject({ x: 0, y: NO.area.h });
    const preso = d.pontos.findIndex((p) => p.preso);
    const antes = { ...d.pontos[preso] };
    d.levar(preso, 1, 1);
    expect(d.pontos[preso]).toEqual(antes);
  });

  it('esconder um ponto em cima de um fio não vale', () => {
    const d = fase(1);
    while (d.dica() >= 0);
    const [a, b] = d.fios[0];
    const o = d.pontos.findIndex((_, i) => i !== a && i !== b);
    d.pontos[o].preso = false;
    d.levar(o, (d.pontos[a].x + d.pontos[b].x) / 2, (d.pontos[a].y + d.pontos[b].y) / 2);
    expect(d.tensos()[0]).toBe(true);
    expect(d.desfeito).toBe(false);
  });

  it('poucos movimentos valem três estrelas', () => {
    const d = fase(4);
    d.movimentos = d.limite.ate(3);
    expect(d.estrelas()).toBe(3);
    d.movimentos++;
    expect(d.estrelas()).toBe(2);
    d.movimentos = d.limite.total;
    expect(d.estrelas()).toBe(1);
    expect(d.perdeu).toBe(true);
  });

  it('fio esticado demais ainda conta como nó', () => {
    for (let n = 4; n <= 40; n++) {
      const d = fase(n);
      while (d.dica() >= 0);
      expect(d.esticados().some(Boolean), `fase ${n}`).toBe(false);
      const i = d.pontos.findIndex((p) => p.x < 200 || p.x > 380);
      d.pontos[i].preso = false;
      d.levar(i, d.pontos[i].x < 200 ? NO.area.w : 0, d.pontos[i].y < NO.area.h / 2 ? NO.area.h : 0);
      expect(d.esticados().some(Boolean), `fase ${n}`).toBe(true);
      expect(d.desfeito).toBe(false);
    }
  });
});
