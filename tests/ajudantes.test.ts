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
    expect(g.ajudantes.pode(de('energiaMax'))).toBe(true);
    expect(g.ajudantes.pode(de('oficina'))).toBe(false);
    expect(g.ajudantes.pode({ ...de('oficina'), desdeCapitulo: 4 })).toBe(true);
  });

  it('cada nível cobra patinhas, até o máximo', () => {
    const g = jogo(4);
    for (const preco of PRECO_AJUDANTE) {
      const antes = g.state.patinhas;
      expect(g.ajudantes.melhorar(de('energiaMax'), T0)).toBe(true);
      expect(g.state.patinhas).toBe(antes - preco);
    }
    expect(g.ajudantes.melhorar(de('energiaMax'), T0)).toBe(false);
    expect(g.energiaMax()).toBe(BALANCE.energyMax + 5 * de('energiaMax').porNivel);
    g.state.patinhas = 0;
    expect(g.ajudantes.pode(de('moedas'))).toBe(false);
  });

  it('a energia volta até o novo máximo e mais rápido', () => {
    const g = jogo(5);
    g.state.energy = BALANCE.energyMax;
    g.state.energyUpdatedAt = T0;
    g.ajudantes.melhorar(de('energiaMax'), T0);
    g.ajudantes.melhorar(de('recarga'), T0);
    const passo = (BALANCE.energyRegenSeconds - de('recarga').porNivel) * 1000;
    g.tickEnergy(T0 + passo * 4 + 10);
    expect(g.state.energy).toBe(BALANCE.energyMax + 4);
    g.tickEnergy(T0 + passo * 400);
    expect(g.state.energy).toBe(BALANCE.energyMax + de('energiaMax').porNivel);
    // nem no nível máximo a recarga some
    expect(BALANCE.energyRegenSeconds - PRECO_AJUDANTE.length * de('recarga').porNivel).toBeGreaterThan(30);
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
