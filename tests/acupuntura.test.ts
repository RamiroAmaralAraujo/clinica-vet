import { describe, expect, it } from 'vitest';
import { Acupuntura } from '../src/core/acupuntura';
import { dureza } from '../src/data/desafio';
import { faseDaAcupuntura } from '../src/data/acupuntura';

const fase = (n: number) => new Acupuntura(faseDaAcupuntura(dureza(n)), n);

describe('Pontos de acupuntura', () => {
  it('toda fase fecha num traço só seguindo as dicas, e usa todos os pontos', () => {
    for (let n = 1; n <= 50; n++) {
      const a = fase(n);
      const cfg = faseDaAcupuntura(dureza(n));
      expect(a.pontos).toHaveLength(cfg.pontos);
      expect(a.caminhos.filter((c) => c.vezes === 2)).toHaveLength(cfg.duplos);
      expect(a.caminhos.filter((c) => c.seta)).toHaveLength(cfg.setas);
      while (!a.pronto) expect(a.tocar(a.dica()), `fase ${n}`).toBe(true);
      expect(new Set(a.traco).size).toBe(cfg.pontos);
      expect(a.dica()).toBe(-1);
    }
  });

  it('a mesma fase é sempre igual', () => {
    expect(fase(11).caminhos).toEqual(fase(11).caminhos);
  });

  it('só segue por caminho que existe e que ainda falta, e respeita a mão única', () => {
    const a = fase(1);
    const [p, q] = [a.dica(), 0];
    a.tocar(p);
    const seguinte = a.dica();
    expect(a.tocar(p)).toBe(false);
    expect(a.tocar(seguinte)).toBe(true);
    expect(a.tocar(p), 'não volta por um caminho já usado').toBe(false);
    expect(q).toBe(0);
    const b = fase(15);
    const seta = b.caminhos.find((c) => c.seta)!;
    b.tocar(seta.b);
    expect(b.tocar(seta.a)).toBe(false);
  });

  it('avisa quando não há saída, e voltar um passo desfaz', () => {
    let presos = 0;
    for (let n = 3; n <= 30; n++) {
      const a = fase(n);
      // anda sempre pelo primeiro caminho livre até acabar ou prender
      a.tocar(n % a.pontos.length);
      while (!a.pronto && !a.preso) a.pontos.some((_, i) => a.tocar(i));
      if (!a.preso) continue;
      presos++;
      const antes = a.traco.length;
      a.voltarUm();
      expect(a.traco).toHaveLength(antes - 1);
      expect(a.preso).toBe(false);
      a.recomecar();
      expect(a.traco).toHaveLength(0);
      expect(a.gastos).toBe(1 + Math.min(antes - 2, 3));
    }
    expect(presos).toBeGreaterThan(5);
  });

  it('voltar pouco vale três estrelas', () => {
    const a = fase(2);
    expect(a.estrelas()).toBe(3);
    a.gastos = a.ate(3) + 1;
    expect(a.estrelas()).toBe(2);
    a.gastos = a.ate(2) + 1;
    expect(a.estrelas()).toBe(1);
  });

  it('com ponto final marcado, só vale terminar nele', () => {
    let errados = 0;
    for (let n = 4; n <= 40; n++) {
      const a = fase(n);
      expect(a.final).toBeGreaterThanOrEqual(0);
      while (!a.pronto) a.tocar(a.dica());
      expect(a.traco[a.traco.length - 1]).toBe(a.final);
      // o mesmo traço ao contrário, quando dá, termina no lugar errado
      const volta = [...a.traco].reverse();
      const b = fase(n);
      if (!volta.every((p) => b.tocar(p)) || volta[volta.length - 1] === b.final) continue;
      errados++;
      expect(b.completo).toBe(true);
      expect(b.pronto).toBe(false);
    }
    expect(errados).toBeGreaterThan(1);
  });

  it('sem agulhas, perde só quem não tem mais saída', () => {
    const a = fase(5);
    a.tocar(a.dica());
    a.gastos = a.agulhas;
    expect(a.perdeu).toBe(false);
    while (!a.preso && !a.completo) a.pontos.some((_, i) => a.tocar(a.pontos.length - 1 - i));
    if (!a.pronto) expect(a.perdeu).toBe(true);
    a.agulhas += 5;
    expect(a.perdeu).toBe(false);
  });
});
