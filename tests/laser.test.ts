import { describe, expect, it } from 'vitest';
import { Laser, rebater } from '../src/core/laser';
import { dureza } from '../src/data/desafio';
import { CUSTO_DA_DICA_DO_LASER, faseDoLaser } from '../src/data/laser';

const fase = (n: number) => new Laser(faseDoLaser(dureza(n)), n);

describe('Laser que alivia', () => {
  it('toda fase começa sem solução pronta e as dicas resolvem no mínimo de toques', () => {
    for (let n = 1; n <= 40; n++) {
      const l = fase(n);
      const cfg = faseDoLaser(dureza(n));
      expect(l.resolvido, `fase ${n}`).toBe(false);
      expect(l.dores).toHaveLength(cfg.dores);
      expect(l.espelhos).toHaveLength(cfg.espelhos + cfg.falsos);
      expect(new Set([...l.dores, ...l.espelhos.map((e) => e.casa)]).size).toBe(cfg.dores + cfg.espelhos + cfg.falsos);
      expect(l.ideal).toBeGreaterThanOrEqual(cfg.minimo);
      for (let k = 0; k < l.ideal; k++) expect(l.dica(), `fase ${n}`).toBeGreaterThanOrEqual(0);
      expect(l.resolvido, `fase ${n}`).toBe(true);
      expect(l.dica()).toBe(-1);
      expect(l.toques).toBe(l.ideal * CUSTO_DA_DICA_DO_LASER);
    }
  });

  it('a mesma fase é sempre igual', () => {
    expect(fase(12).espelhos).toEqual(fase(12).espelhos);
  });

  it('a luz rebate para o lado certo e volta pelo mesmo caminho', () => {
    expect(rebater(1, false)).toBe(0); // indo para a direita, "/" manda para cima
    expect(rebater(1, true)).toBe(2); // e "\" manda para baixo
    for (const v of [false, true]) for (let l = 0; l < 4; l++) expect(rebater((rebater(l, v) + 2) % 4, v)).toBe((l + 2) % 4);
  });

  it('o cristal divide a luz em duas', () => {
    const l = fase(7);
    const i = l.espelhos.findIndex((e) => e.cristal);
    expect(i).toBeGreaterThanOrEqual(0);
    while (l.dica() >= 0);
    const saindo = l.luz().trechos.filter((t) => t.y1 * l.cfg.colunas + t.x1 === l.espelhos[i].casa && t.x1 >= 0);
    expect(saindo.length).toBeGreaterThanOrEqual(2);
  });

  it('poucos toques valem três estrelas', () => {
    const l = fase(6);
    l.toques = l.limite.ate(3);
    expect(l.estrelas()).toBe(3);
    l.toques++;
    expect(l.estrelas()).toBe(2);
    l.toques = l.limite.total;
    expect(l.estrelas()).toBe(1);
    expect(l.perdeu).toBe(true);
    l.limite.ajudar();
    expect(l.perdeu).toBe(false);
  });

  it('a luz não pode encostar na área sensível', () => {
    let feridas = 0;
    for (let n = 3; n <= 40; n++) {
      const l = fase(n);
      expect(new Set(l.sensiveis).size).toBe(l.cfg.sensiveis);
      for (const s of l.sensiveis) {
        expect(l.dores).not.toContain(s);
        expect(l.espelhoEm(s)).toBe(-1);
      }
      for (let m = 0; m < 40; m++) {
        l.virar((m * 7 + n) % l.espelhos.length);
        if (!l.luz().feridas.length) continue;
        feridas++;
        expect(l.resolvido).toBe(false);
      }
      while (l.dica() >= 0);
      expect(l.luz().feridas, `fase ${n}`).toEqual([]);
    }
    expect(feridas).toBeGreaterThan(50);
  });
});
