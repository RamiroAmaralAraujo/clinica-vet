import { describe, expect, it } from 'vitest';
import { Cadeirinha } from '../src/core/cadeirinha';
import { dureza } from '../src/data/desafio';
import { CADEIRINHA, faseDaCadeirinha } from '../src/data/cadeirinha';

const fase = (n: number) => new Cadeirinha(faseDaCadeirinha(dureza(n)), n);

describe('Cadeirinha sob medida', () => {
  it('toda fase tem parafusos na conta certa das caixas e as dicas levam ao fim', () => {
    for (let n = 1; n <= 20; n++) {
      const c = fase(n);
      expect(c.chapas).toHaveLength(faseDaCadeirinha(dureza(n)).chapas);
      expect(c.caixas.length * CADEIRINHA.caixa).toBe(c.parafusos.length);
      for (let k = 0; k < c.cfg.cores; k++) {
        expect(c.parafusos.filter((p) => p.cor === k)).toHaveLength(c.caixas.filter((q) => q === k).length * CADEIRINHA.caixa);
      }
      while (!c.pronta) {
        c.dicas = 0;
        const i = c.dica();
        expect(i, `fase ${n}`).toBeGreaterThanOrEqual(0);
        expect(c.tirar(i)).not.toBeNull();
      }
      expect(c.guardados).toBe(0);
      c.dicas = 0;
      expect(c.estrelas(), `fase ${n}: dá para fazer três estrelas`).toBe(3);
    }
  }, 30000);

  it('parafuso coberto não sai até a chapa de cima cair', () => {
    const c = fase(7);
    const i = c.parafusos.findIndex((_, k) => c.coberto(k) >= 0);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(c.tirar(i)).toBeNull();
    let caiu = false;
    while (c.coberto(i) >= 0) {
      const cima = c.coberto(i);
      c.dicas = 0;
      const ev = c.tirar(c.dica())!;
      if (ev.some((e) => e.tipo === 'chapa' && e.chapa === cima)) caiu = true;
    }
    expect(caiu).toBe(true);
  });

  it('sem caixa da cor, vai para um furo; com os furos cheios, não sai mais nada', () => {
    let travadas = 0;
    for (let n = 6; n <= 30; n++) {
      const c = fase(n);
      // joga mal de propósito: sempre um parafuso sem caixa, quando dá
      for (let k = 0; k < 60 && !c.pronta && !c.travou; k++) {
        const js = c.parafusos.map((_, i) => i).filter((i) => c.estado.presos[i] && c.coberto(i) < 0);
        const abertas = c.estado.postos.filter((p) => p.caixa >= 0).map((p) => c.caixas[p.caixa]);
        const ruim = js.find((i) => !abertas.includes(c.parafusos[i].cor));
        if (ruim === undefined || !c.tirar(ruim)) c.tirar(js.find((i) => abertas.includes(c.parafusos[i].cor))!);
        expect(c.guardados).toBeLessThanOrEqual(c.cfg.vagas);
      }
      if (!c.travou) continue;
      travadas++;
      expect(c.guardados).toBe(c.cfg.vagas);
      expect(c.estrelas()).toBe(0);
      expect(c.dica()).toBe(-1);
      c.maisUmFuro();
      expect(c.travou).toBe(false);
    }
    expect(travadas, 'jogar sem pensar trava').toBeGreaterThan(2);
  }, 30000);

  it('a mesma fase é sempre igual, e furos demais tiram estrela', () => {
    expect(fase(11).parafusos).toEqual(fase(11).parafusos);
    const c = fase(1);
    while (!c.pronta) {
      c.dicas = 0;
      c.tirar(c.dica());
    }
    c.dicas = 0;
    c.pico = CADEIRINHA.metas.tres + 1;
    expect(c.estrelas()).toBe(2);
    c.dicas = 2;
    expect(c.estrelas()).toBe(1);
    const d = fase(8);
    d.dicas = CADEIRINHA.dicas;
    expect(d.dica(), 'acabaram as dicas').toBe(-1);
  });
});
