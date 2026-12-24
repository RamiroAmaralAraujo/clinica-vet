import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { BALANCE } from '../src/data/balance';
import { BAU_DE_ESTRELAS, dureza, faseDificil, LANCHES_POR_DIA, PARTIDA, SEGUNDA_CHANCE } from '../src/data/desafio';
import { PAGA } from '../src/data/minigames';

const agora = new Date(2026, 11, 22, 12).getTime();
const novo = () => new Game(undefined, () => 0.5, agora);

describe('Energia por partida', () => {
  it('a primeira partida de cada jogo é grátis; depois custa, e sem energia não entra', () => {
    const g = novo();
    g.state.energy = 0;
    expect(g.minigames.entrar('banho', agora)).toBe(true);
    g.minigames.terminar('banho', 1, 3, 0, agora);
    expect(g.state.energy).toBe(0); // de graça, não devolve nada
    expect(g.minigames.entrar('banho', agora)).toBe(false);
    expect(g.minigames.entrar('vacina', agora)).toBe(true);
    g.state.energy = PARTIDA.custo;
    g.state.energyUpdatedAt = agora;
    expect(g.minigames.entrar('banho', agora)).toBe(true);
    expect(g.state.energy).toBe(0);
  });

  it('três estrelas devolvem uma parte; menos que isso, não', () => {
    const g = novo();
    g.minigames.terminar('laser', 1, 1, 0, agora);
    g.state.energy = 50;
    g.state.energyUpdatedAt = agora;
    g.minigames.entrar('laser', agora);
    expect(g.minigames.terminar('laser', 2, 2, 0, agora).premio.energia).toBeUndefined();
    g.minigames.entrar('laser', agora);
    expect(g.minigames.terminar('laser', 2, 3, 0, agora).premio.energia).toBe(PARTIDA.devolve);
    expect(g.state.energy).toBe(50 - PARTIDA.custo * 2 + PARTIDA.devolve);
  });

  it('esperar enche: o tempo que falta bate com a recarga', () => {
    const g = novo();
    g.state.energy = 3;
    g.state.energyUpdatedAt = agora - 20_000;
    const s = g.segundosParaEnergia(PARTIDA.custo, agora);
    expect(s).toBe(BALANCE.energyRegenSeconds - 20 + 6 * BALANCE.energyRegenSeconds);
    expect(g.gastarEnergia(PARTIDA.custo, agora + (s - 1) * 1000)).toBe(false);
    expect(g.gastarEnergia(PARTIDA.custo, agora + s * 1000)).toBe(true);
    expect(g.segundosParaEnergia(g.energiaMax() + 1, agora)).toBe(Infinity);
  });

  it('o lanche dobra de preço a cada compra, acaba no terceiro e volta no dia seguinte', () => {
    const g = novo();
    g.state.energy = 0;
    g.state.energyUpdatedAt = agora;
    g.state.coins = BALANCE.energyPackPrice * 7;
    for (let k = 0; k < LANCHES_POR_DIA; k++) {
      expect(g.precoDaEnergia(agora)).toBe(BALANCE.energyPackPrice * 2 ** k);
      expect(g.lanchesHoje(agora)).toBe(LANCHES_POR_DIA - k);
      expect(g.buyEnergy(agora)).toBe(true);
    }
    expect(g.state.coins).toBe(0);
    expect(g.state.energy).toBe(BALANCE.energyPack * 3);
    g.state.coins = 99999;
    expect(g.buyEnergy(agora)).toBe(false);
    expect(g.lanchesHoje(agora + 86_400_000)).toBe(LANCHES_POR_DIA);
    // com a bateria cheia não cobra por nada
    g.state.energy = BALANCE.energyMax;
    expect(g.buyEnergy(agora + 86_400_000)).toBe(false);
    expect(g.precoDaEnergia(agora + 86_400_000)).toBe(BALANCE.energyPackPrice);
  });
});

describe('Desafio comum aos minigames', () => {
  it('a dificuldade sobe de cinco em cinco, com salto na difícil e alívio depois', () => {
    expect(dureza(1)).toBe(1);
    for (let n = 2; n < 40; n++) {
      expect(dureza(n)).toBeGreaterThan(n - 1);
      if (faseDificil(n)) {
        expect(dureza(n)).toBeGreaterThan(dureza(n - 1) + 2);
        expect(dureza(n + 1)).toBeLessThan(dureza(n));
      }
      expect(dureza(n + 5)).toBeGreaterThan(dureza(n));
    }
  });

  it('vitórias seguidas aumentam as moedas, e perder ou desistir zera', () => {
    const g = novo();
    const base = PAGA.primeira.base + PAGA.primeira.estrela;
    const ganho = (n: number) => g.minigames.terminar('gel', n, 1, 0, agora);
    expect([1, 2, 3, 4].map((n) => ganho(n).premio.moedas)).toEqual([base, base, Math.round(base * 1.25), Math.round(base * 1.25)]);
    expect(ganho(5)).toMatchObject({ dificil: true, bonus: 0.5, premio: { moedas: Math.round(base * 2 * 1.5) } });
    expect(g.minigames.terminar('onda', 1, 0, 0, agora).quebrou).toBe(5);
    expect(g.minigames.seguidas).toBe(0);
    ganho(6);
    g.minigames.desistir();
    expect(g.minigames.seguidas).toBe(0);
  });

  it('a cada tantas estrelas abre um baú, uma vez só', () => {
    const g = novo();
    expect(g.minigames.abrirBau()).toBeNull();
    for (let n = 1; n <= 5; n++) g.minigames.terminar('sala', n, 3, 0, agora);
    expect(g.minigames.bau()).toEqual({ tem: 0, de: BAU_DE_ESTRELAS.cada, prontos: 1 });
    expect(g.minigames.abrirBau(() => 0)).toEqual(BAU_DE_ESTRELAS.premios[0]);
    expect(g.minigames.abrirBau()).toBeNull();
  });

  it('a segunda chance custa moedas', () => {
    const g = novo();
    g.state.coins = SEGUNDA_CHANCE;
    expect(g.minigames.segundaChance()).toBe(true);
    expect(g.minigames.segundaChance()).toBe(false);
    expect(g.state.coins).toBe(0);
  });

  it('save antigo entra sem sequência, e as estrelas que já tinha valem baú', () => {
    const velho = JSON.parse(JSON.stringify(novo().state));
    velho.version = 18;
    delete velho.desafio;
    velho.minigames = { banho: { nivel: 6, estrelas: [3, 3, 3, 3, 3], recorde: 0, partidas: 5, dia: '' } };
    const s = migrate(velho)!;
    expect(s).toMatchObject({ version: SAVE_VERSION, desafio: { seguidas: 0, baus: 0 } });
    expect(new Game(s, () => 0.5, agora).minigames.bau().prontos).toBe(1);
  });
});
