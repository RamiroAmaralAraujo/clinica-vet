import { describe, expect, it } from 'vitest';
import { QuenteFrio, resolver } from '../src/core/gel';
import { dureza } from '../src/data/desafio';
import { faseDoGel, GEIS, GEL } from '../src/data/gel';

const fase = (n: number) => new QuenteFrio(faseDoGel(dureza(n)), n);

describe('Quente e frio', () => {
  it('toda fase tem solução e as dicas chegam lá', () => {
    for (let n = 1; n <= 40; n++) {
      const g = fase(n);
      const cfg = faseDoGel(dureza(n));
      expect(cfg.geis).toBeLessThanOrEqual(GEIS.length);
      expect(g.potes).toHaveLength(cfg.geis + cfg.vazios);
      for (let c = 0; c < cfg.geis; c++) expect(g.potes.flat().filter((k) => k === c)).toHaveLength(GEL.cabe);
      expect(g.resolvido).toBe(false);
      for (let k = 0; k < 90 && !g.resolvido; k++) {
        const d = g.dica();
        expect(d, `fase ${n}`).not.toBeNull();
        expect(g.virar(...d!)).toBeGreaterThan(0);
      }
      expect(g.resolvido, `fase ${n}`).toBe(true);
    }
  });

  it('seguir a solução direto vale três estrelas', () => {
    for (const n of [1, 4, 7, 12, 16]) {
      const g = fase(n);
      for (const v of resolver(g.potes)!) g.virar(...v);
      expect(g.resolvido).toBe(true);
      expect(g.viradas).toBe(g.ideal);
      expect(g.estrelas()).toBe(3);
      g.viradas = g.limite.ate(3) + 1;
      expect(g.estrelas()).toBe(2);
      g.viradas = g.limite.ate(2) + 1;
      expect(g.estrelas()).toBe(1);
    }
  });

  it('só vira em pote vazio ou da mesma cor, e desfazer volta como estava', () => {
    const g = fase(3);
    const antes = JSON.stringify(g.potes);
    const vazio = g.potes.findIndex((p) => !p.length);
    expect(g.virar(vazio, 0)).toBe(0);
    expect(g.virar(0, 1), 'pote cheio não recebe').toBe(0);
    const cor = g.potes[0][GEL.cabe - 1];
    expect(g.virar(0, vazio)).toBeGreaterThan(0);
    expect(g.potes[vazio].every((c) => c === cor)).toBe(true);
    expect(g.pode(0, vazio)).toBe(g.potes[0][g.potes[0].length - 1] === cor);
    expect(g.desfazer()).toBe(true);
    expect(JSON.stringify(g.potes)).toBe(antes);
    expect(g.desfazer()).toBe(false);
    expect(g.viradas).toBe(1);
  });

  it('voltar ao começo não devolve viradas, e sem viradas perde', () => {
    const g = fase(3);
    const antes = JSON.stringify(g.potes);
    expect(g.doInicio()).toBe(false);
    for (let k = 0; k < 3; k++) g.virar(...g.dica()!);
    const usadas = g.viradas;
    expect(g.doInicio()).toBe(true);
    expect(JSON.stringify(g.potes)).toBe(antes);
    expect(g.viradas).toBe(usadas);
    g.viradas = g.limite.total;
    expect(g.perdeu).toBe(true);
    g.limite.ajudar();
    expect(g.perdeu).toBe(false);
  });

  it('no pote misterioso, a camada aparece quando fica em cima', () => {
    const g = fase(8);
    expect(g.cfg.misterio).toBe(true);
    expect(g.ocultas[0]).toBe(GEL.cabe - 1);
    const vazio = g.potes.findIndex((p) => !p.length);
    expect(g.virar(0, vazio), 'só sai o que dá para ver').toBe(1);
    expect(g.ocultas[0]).toBe(GEL.cabe - 2);
    g.desfazer();
    expect(g.ocultas[0], 'o que já foi visto continua à vista').toBe(GEL.cabe - 2);
  });

  it('a mesma fase é sempre igual', () => {
    expect(fase(13).potes).toEqual(fase(13).potes);
  });
});
