import { describe, expect, it } from 'vitest';
import { Bandagem } from '../src/core/bandagem';
import { dureza } from '../src/data/desafio';
import { faseDaBandagem } from '../src/data/bandagem';

const fase = (n: number) => new Bandagem(faseDaBandagem(dureza(n)), n);

describe('Bandagem colorida', () => {
  it('toda fase tem solução que cobre a pata inteira sem cruzar', () => {
    for (let n = 1; n <= 60; n++) {
      const b = fase(n);
      expect(new Set(b.pontas.flat()).size).toBe(b.pontas.length * 2);
      expect(b.pronta).toBe(false);
      for (let f = 0; f < b.pontas.length; f++) expect(b.dica()).toBe(f);
      expect(b.pronta, `fase ${n}`).toBe(true);
      expect(b.dica()).toBe(-1);
      // e o dedo consegue fazer o mesmo caminho
      const jeito = b.caminhos.map((c) => [...c]);
      const j = fase(n);
      for (const c of jeito) {
        j.pegar(c[0]);
        for (const casa of c.slice(1)) expect(j.levar(casa)).toBe(true);
        j.soltar();
      }
      expect(j.pronta).toBe(true);
      expect(j.estrelas()).toBe(3);
    }
  });

  it('a mesma fase é sempre igual', () => {
    expect(fase(9).pontas).toEqual(fase(9).pontas);
  });

  it('não pula casa, não passa por ponta de outra cor e desenrola quando volta', () => {
    const b = fase(4);
    const [a] = b.pontas[0];
    expect(b.pegar(b.casas.find((c) => b.pontaEm(c) < 0)!)).toBe(-1);
    expect(b.pegar(a)).toBe(0);
    const longe = b.casas.find((c) => c !== a && !b.vizinhas(a).includes(c))!;
    expect(b.levar(longe)).toBe(false);
    for (const v of b.vizinhas(a)) if (b.pontaEm(v) > 0) expect(b.levar(v)).toBe(false);
    const v = b.vizinhas(a).find((c) => b.pontaEm(c) < 0)!;
    expect(b.levar(v)).toBe(true);
    expect(b.levar(a)).toBe(true);
    expect(b.caminhos[0]).toEqual([a]);
    b.soltar();
    expect(b.caminhos[0]).toEqual([]);
    expect(b.gestos, 'encostar e soltar não gasta').toBe(0);
  });

  it('passar por cima de outra faixa corta a outra', () => {
    let cortes = 0;
    for (let n = 1; n <= 30; n++) {
      const b = fase(n);
      b.dica();
      const alvo = b.caminhos[0].slice(1, -1);
      for (let f = 1; f < b.pontas.length; f++) for (const p of b.pontas[f]) {
        const casa = b.vizinhas(p).find((v) => alvo.includes(v) && b.caminhos[0].includes(v));
        if (casa === undefined || cortes >= n) continue;
        b.pegar(p);
        expect(b.levar(casa)).toBe(true);
        expect(b.caminhos[0]).not.toContain(casa);
        expect(b.ligada(0)).toBe(false);
        b.soltar();
        cortes++;
      }
    }
    expect(cortes).toBeGreaterThan(5);
  });

  it('gestos a mais tiram estrela', () => {
    const b = fase(1);
    b.gestos = b.limite.ate(3) + 1;
    expect(b.estrelas()).toBe(2);
    b.gestos = b.limite.total;
    expect(b.estrelas()).toBe(1);
    expect(b.perdeu).toBe(true);
    b.limite.ajudar();
    b.dica();
    b.limpar();
    expect(b.cobertas).toBe(0);
    expect(b.perdeu).toBe(false);
  });
});
