import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { AJUDANTES, PRECO_AJUDANTE } from '../src/data/ajudantes';
import { BALANCE } from '../src/data/balance';

const T0 = 1_800_000_000_000;
const jogo = (cap: number) => {
  const g = new Game(undefined, () => 0.5, T0);
  pularParaCapitulo(g, cap);
  g.state.patinhas = 1000;
  return g;
};
const de = (id: string) => AJUDANTES.find((a) => a.ajuda === id)!;

describe('Ajudantes', () => {
  it('só chegam depois da reforma, cada um no seu capítulo', () => {
    const cedo = new Game();
    cedo.state.patinhas = 1000;
    expect(cedo.ajudantes.algumPode()).toBe(false);
    expect(cedo.ajudantes.melhorar(AJUDANTES[0])).toBe(false);
    const g = jogo(4);
    expect(g.ajudantes.pode(de('cafe'))).toBe(true);
    expect(g.ajudantes.pode(de('oficina'))).toBe(false);
    expect(g.ajudantes.pode({ ...de('oficina'), desdeCapitulo: 4 })).toBe(true);
  });

  it('cada nível cobra patinhas, até o máximo', () => {
    const g = jogo(4);
    for (const preco of PRECO_AJUDANTE) {
      const antes = g.state.patinhas;
      expect(g.ajudantes.melhorar(de('cafe'), T0)).toBe(true);
      expect(g.state.patinhas).toBe(antes - preco);
    }
    expect(g.ajudantes.melhorar(de('cafe'), T0)).toBe(false);
    expect(g.ajudantes.bonus('cafe')).toBe(5 * de('cafe').porNivel);
    expect(g.energiaMax()).toBe(BALANCE.energyMax); // ninguém aumenta o limite
    g.state.patinhas = 0;
    expect(g.ajudantes.pode(de('moedas'))).toBe(false);
  });

  it('o café chega sozinho quando a energia acaba, uma vez por dia', () => {
    const g = jogo(4);
    g.ajudantes.melhorar(de('cafe'), T0);
    g.ajudantes.melhorar(de('cafe'), T0);
    g.state.energy = 3;
    g.state.energyUpdatedAt = T0;
    expect(g.gastarEnergia(10, T0)).toBe(true);
    expect(g.state.energy).toBe(3 + 8 - 10);
    expect(g.gastarEnergia(10, T0)).toBe(false);
    g.state.energy = 3;
    g.state.energyUpdatedAt = T0 + 86_400_000;
    expect(g.gastarEnergia(10, T0 + 86_400_000)).toBe(true);
  });

  it('com a fornada a energia volta mais rápido, até o limite', () => {
    const g = jogo(5);
    g.state.energy = 50;
    g.state.energyUpdatedAt = T0;
    g.ajudantes.melhorar(de('recarga'), T0);
    const passo = (BALANCE.energyRegenSeconds - de('recarga').porNivel) * 1000;
    g.tickEnergy(T0 + passo * 4 + 10);
    expect(g.state.energy).toBe(54);
    g.tickEnergy(T0 + passo * 400);
    expect(g.state.energy).toBe(BALANCE.energyMax);
    // nem no nível máximo a recarga some
    expect(BALANCE.energyRegenSeconds - PRECO_AJUDANTE.length * de('recarga').porNivel).toBe(90);
  });

  it('moedas, experiência e preço da oficina mudam na medida certa', () => {
    const g = jogo(7);
    const o = { id: 1, patientId: 'cao', petName: 'Sol', items: [{ chain: 'curativos' as const, level: 8 }] };
    const antes = g.orderReward(o, T0);
    const armario = g.state.board.findIndex((c) => c?.kind === 'generator');
    const preco = g.nextGeneratorUpgrade(armario)!.preco;
    g.state.ajudantes = { moedas: 5, xp: 5, oficina: 5 };
    const depois = g.orderReward(o, T0);
    expect(depois.coins).toBe(Math.round(antes.coins * 1.2));
    expect(depois.xp / antes.xp).toBeCloseTo(1.2, 1);
    expect(g.nextGeneratorUpgrade(armario)!.preco).toBe(Math.round(preco * 0.75));
  });

  it('save antigo começa sem ajudantes', () => {
    const antigo: any = { ...new Game().state, version: 15 };
    delete antigo.ajudantes;
    expect(migrate(antigo)!.ajudantes).toEqual({});
  });
});
