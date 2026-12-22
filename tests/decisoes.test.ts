import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { decisaoNaRua, escolher, ouvirVolta, podePagar } from '../src/core/decisoes';
import { ANTES_DA_PRIMEIRA, ATE_A_PROXIMA, ATE_A_VOLTA, DECISOES } from '../src/data/decisoes';

const jogo = (cap = 10, atendimentos = ANTES_DA_PRIMEIRA) => {
  const g = new Game();
  g.chapter = () => cap;
  g.state.ordersCompleted = atendimentos;
  g.state.coins = 5000;
  g.state.energy = 500;
  g.state.patinhas = 100;
  return g;
};

describe('decisões do bairro', () => {
  it('têm nomes únicos, capítulos em ordem e sempre um caminho de graça', () => {
    expect(new Set(DECISOES.map((d) => d.id)).size).toBe(DECISOES.length);
    const caps = DECISOES.map((d) => d.desdeCapitulo);
    expect(caps).toEqual([...caps].sort((a, b) => a - b));
    for (const d of DECISOES) {
      expect(d.caminhos.some((c) => !c.custo)).toBe(true);
      expect(d.id).not.toContain('_');
      // quem paga em moedas recebe mais moedas de volta
      for (const c of d.caminhos) if (c.custo?.moedas) expect(c.premio.moedas).toBeGreaterThan(c.custo.moedas);
    }
  });

  it('espera os primeiros atendimentos e o capítulo certo', () => {
    expect(decisaoNaRua(jogo(10, ANTES_DA_PRIMEIRA - 1))).toBeNull();
    expect(decisaoNaRua(jogo(1))).toBeNull();
    expect(decisaoNaRua(jogo(2))).toEqual({ decisao: DECISOES[0], tipo: 'pedido' });
  });

  it('cobra o caminho escolhido e não deixa escolher de novo', () => {
    const g = jogo(2);
    expect(ouvirVolta(g)).toBeNull();
    escolher(g, 1);
    expect(escolher(g, 0)).toBeNull();
    g.state.ordersCompleted += ATE_A_VOLTA;
    ouvirVolta(g);
    g.state.ordersCompleted += ATE_A_PROXIMA;
    g.state.energy = 14;
    expect(podePagar(g, DECISOES[1].caminhos[0])).toBe(false);
    expect(escolher(g, 0)).toBeNull();
    g.state.energy = 20;
    expect(escolher(g, 0)).toBe(DECISOES[1].caminhos[0]);
    expect(g.state.energy).toBe(5);
  });

  it('a volta lembra o caminho e entrega o prêmio dele', () => {
    const g = jogo(2);
    escolher(g, 1);
    g.state.ordersCompleted += ATE_A_VOLTA - 1;
    expect(decisaoNaRua(g)).toBeNull();
    g.state.ordersCompleted++;
    expect(decisaoNaRua(g)).toMatchObject({ tipo: 'volta', caminho: DECISOES[0].caminhos[1] });
    const antes = g.state.energy;
    expect(ouvirVolta(g)).toEqual(DECISOES[0].caminhos[1].premio);
    expect(g.state.energy).toBe(antes + DECISOES[0].caminhos[1].premio.energia!);
    expect(decisaoNaRua(g)).toBeNull();
    g.state.ordersCompleted += ATE_A_PROXIMA;
    expect(decisaoNaRua(g)).toMatchObject({ decisao: DECISOES[1], tipo: 'pedido' });
  });

  it('todas cabem na história e a última rende o prêmio da coleção', () => {
    const g = jogo();
    for (const d of DECISOES) {
      g.state.ordersCompleted += ATE_A_PROXIMA;
      expect(decisaoNaRua(g)?.decisao).toBe(d);
      const k = d.caminhos[0].custo ? 1 : 0;
      expect(escolher(g, k)).toBe(d.caminhos[k]);
      g.state.ordersCompleted += ATE_A_VOLTA;
      const premio = ouvirVolta(g)!;
      if (d === DECISOES[DECISOES.length - 1]) expect(premio.coringa).toBe(1);
    }
    expect(decisaoNaRua(g)).toBeNull();
    expect(g.state.ordersCompleted).toBeLessThan(480); // a história tem perto de 480 atendimentos
  });
});
