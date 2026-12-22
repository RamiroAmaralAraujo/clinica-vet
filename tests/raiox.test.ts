import { describe, expect, it } from 'vitest';
import { opcoes, RaioX } from '../src/core/raiox';
import { seeded } from '../src/core/rng';
import { BARRIGA, CHAPA, ENGOLIDOS, faseDoRaioX, OPCOES_DO_RAIOX } from '../src/data/raiox';

/** Resolve direto: põe cada peça na casa dela e gira até ficar em pé. */
function montar(r: RaioX) {
  for (let i = 0; i < r.casas.length; i++) {
    r.trocar(i, r.casas.findIndex((p) => p.certa === i));
    while (!r.presa(i)) r.girar(i);
  }
}

describe('Raio-X misterioso', () => {
  it('toda fase começa toda fora do lugar e se resolve no número ideal de movimentos', () => {
    for (let n = 1; n <= 30; n++) {
      const f = faseDoRaioX(n);
      const r = new RaioX(f.colunas, f.linhas, f.gira, seeded(n));
      expect(r.casas.every((p, i) => p.certa !== i)).toBe(true);
      montar(r);
      expect(r.pronto).toBe(true);
      expect(r.movimentos).toBe(r.ideal);
      expect(r.estrelas()).toBe(3);
    }
  });

  it('peça certa fica presa; mexer demais ou errar o palpite custa estrela', () => {
    const r = new RaioX(3, 4, false, seeded(7));
    expect(r.girar(0)).toBe(false);
    r.trocar(0, r.casas.findIndex((p) => p.certa === 0));
    expect(r.presa(0)).toBe(true);
    expect(r.trocar(0, 5)).toBe(false);
    montar(r);
    r.palpitesErrados = 1;
    expect(r.estrelas()).toBe(2);
    r.movimentos = 99;
    expect(r.estrelas()).toBe(1);
  });

  it('as peças são quadradas e cabem na chapa, com a barriga dentro do quadro', () => {
    for (let n = 1; n <= 30; n++) {
      const { colunas, linhas } = faseDoRaioX(n);
      const lado = CHAPA.w / colunas;
      expect(lado * linhas).toBeLessThanOrEqual(CHAPA.h);
      const corte = (CHAPA.h - lado * linhas) / 2;
      for (const b of Object.values(BARRIGA)) expect(b.y + 80).toBeLessThan(CHAPA.h - corte);
    }
  });

  it('o palpite sempre tem o objeto certo, sem repetir', () => {
    const o = opcoes('chave', Object.keys(ENGOLIDOS), OPCOES_DO_RAIOX, seeded(3));
    expect(o).toContain('chave');
    expect(new Set(o).size).toBe(OPCOES_DO_RAIOX);
  });
});
