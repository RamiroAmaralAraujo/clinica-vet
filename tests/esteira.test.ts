import { describe, expect, it } from 'vitest';
import { Esteira } from '../src/core/esteira';
import { dureza } from '../src/data/desafio';
import { ESTEIRA, faseDaEsteira } from '../src/data/esteira';

/** Joga a fase olhando um pouco à frente, com reação de gente (decide 8 vezes por segundo). */
function jogar(n: number, dedo: (e: Esteira) => boolean, agua = true) {
  const e = new Esteira(faseDaEsteira(dureza(n)), n);
  let segura = false;
  for (let q = 0; !e.acabou; q++) {
    if (q % 7 === 0) segura = dedo(e);
    e.passar(1 / 60, segura);
    if (agua && e.torneira && e.torneira.resta < 2) e.mexerNaAgua(e.torneira.pede);
  }
  return e;
}
const atento = () => {
  let antes = ESTEIRA.comeca;
  return (e: Esteira) => {
    const vel = (e.v - antes) * (60 / 7);
    antes = e.v;
    return e.v + vel * 0.3 < e.alvo(e.tempo + 0.3);
  };
};

describe('Esteira aquática', () => {
  it('quem acompanha o programa consegue três estrelas em todas as fases', () => {
    for (let n = 1; n <= 40; n++) expect(jogar(n, atento()).estrelas(), `fase ${n}`).toBe(3);
  });

  it('segurar sempre ou nunca segurar não passa', () => {
    for (let n = 1; n <= 20; n++) {
      expect(jogar(n, () => true).estrelas(), `segurando na ${n}`).toBe(0);
      expect(jogar(n, () => false).estrelas(), `solto na ${n}`).toBe(0);
    }
  });

  it('fora da faixa ele perde o fôlego e para; a segunda chance continua a sessão', () => {
    const e = jogar(5, () => false);
    expect(e.cansou).toBe(true);
    expect(e.tempo).toBeLessThan(e.cfg.segundos);
    e.respirar();
    expect(e.acabou).toBe(false);
    e.passar(1 / 60, true);
    expect(e.folego).toBeGreaterThan(0.6);
  });

  it('a correnteza avisa antes e muda a velocidade', () => {
    const e = new Esteira(faseDaEsteira(dureza(9)), 9);
    expect(e.correntezas).toHaveLength(e.cfg.correntezas);
    expect(e.cfg.correntezas).toBeGreaterThan(1);
    let avisos = 0;
    let antes = 0;
    while (!e.acabou) {
      e.folego = 1;
      avisos += e.passar(1 / 60, false).filter((a) => a === 'correnteza').length;
      if (e.correnteza && !e.correnteza.empurra) antes++;
    }
    expect(avisos).toBe(e.cfg.correntezas);
    expect(antes / avisos).toBeGreaterThan(50);
  });

  it('o programa fica dentro da escala e é sempre o mesmo na fase', () => {
    const [a, b] = [new Esteira(faseDaEsteira(dureza(9)), 9), new Esteira(faseDaEsteira(dureza(9)), 9)];
    for (let t = 0; t < 45; t += 0.1) {
      expect(a.alvo(t)).toBe(b.alvo(t));
      expect(a.alvo(t)).toBeGreaterThanOrEqual(0.18);
      expect(a.alvo(t)).toBeLessThanOrEqual(0.84);
    }
  });

  it('a água pede o registro certo, e esquecer custa na nota', () => {
    const cuidou = jogar(12, atento());
    const esqueceu = jogar(12, atento(), false);
    expect(cuidou.multa).toBe(0);
    expect(esqueceu.multa).toBe(faseDaEsteira(dureza(12)).torneiras * ESTEIRA.erroDaTorneira);
    expect(esqueceu.nota()).toBeLessThan(cuidou.nota());
    const e = new Esteira(faseDaEsteira(dureza(12)), 12);
    while (!e.torneira) {
      e.folego = 1;
      e.passar(1 / 60, false);
    }
    const { pede } = e.torneira;
    expect(e.nivel).toBe(pede === 'mais' ? 0 : 2);
    expect(e.mexerNaAgua(pede === 'mais' ? 'menos' : 'mais')).toBe(false);
    expect(e.mexerNaAgua(pede)).toBe(true);
    expect(e.nivel).toBe(1);
  });
});
