import { describe, expect, it } from 'vitest';
import { LADO_DA_RUA, lerFase, resolver, Transito } from '../src/core/ambulancia';
import { DESFAZER, faseDaAmbulancia, FASES_AMBULANCIA } from '../src/data/ambulancia';

describe('Ambulância no trânsito', () => {
  it('toda fase tem saída, no número de movimentos anotado, e cada vez mais longa', () => {
    let antes = 0;
    FASES_AMBULANCIA.forEach(([ideal, texto], k) => {
      const caminho = resolver(texto);
      expect(caminho?.length, `fase ${k + 1}`).toBe(ideal);
      const t = new Transito(ideal, texto);
      for (const [i, casa] of caminho!) expect(t.mover(i, casa)).toBe(true);
      expect(t.livre).toBe(true);
      expect(t.estrelas()).toBe(3);
      expect(ideal).toBeGreaterThanOrEqual(antes);
      antes = ideal;
    });
    expect(new Set(FASES_AMBULANCIA.map((f) => f[1])).size).toBe(FASES_AMBULANCIA.length);
  }, 60000);

  it('nenhum carro nasce em cima de outro nem fora da rua', () => {
    for (const [, texto] of FASES_AMBULANCIA) {
      const casas = lerFase(texto).flatMap((c) => Array.from({ length: c.tamanho }, (_, k) => (c.deitado ? [c.rua, c.casa + k] : [c.casa + k, c.rua])));
      expect(casas.every(([l, c]) => l < LADO_DA_RUA && c < LADO_DA_RUA)).toBe(true);
      expect(new Set(casas.map(String)).size).toBe(casas.length);
    }
  });

  it('carro não atravessa outro, e desfazer devolve o movimento', () => {
    const t = new Transito(2, 'h202 v302 h302');
    expect(t.limites(0)).toEqual([0, 4]);
    const u = new Transito(2, 'h202 v312');
    expect(u.limites(0)).toEqual([0, 1]);
    expect(u.mover(0, 3)).toBe(false);
    expect(u.mover(1, 4)).toBe(true);
    expect(u.desfazer()).toBe(1);
    expect([u.movimentos, u.carros[1].casa, u.desfazer()]).toEqual([0, 1, -1]);
    for (let k = 1; k < DESFAZER; k++) {
      u.mover(1, 4);
      expect(u.desfazer()).toBe(1);
    }
    u.mover(1, 4);
    expect(u.desfazer()).toBe(-1); // acabaram
    u.movimentos = u.limite.total;
    expect(u.perdeu).toBe(true);
  });

  it('depois da última fase continua com as mais difíceis', () => {
    expect(faseDaAmbulancia(FASES_AMBULANCIA.length + 1)).toBe(FASES_AMBULANCIA[Math.floor(FASES_AMBULANCIA.length / 2)]);
    expect(faseDaAmbulancia(500)).toBeTruthy();
  });
});
