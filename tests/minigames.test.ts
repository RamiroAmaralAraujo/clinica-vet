import { describe, expect, it } from 'vitest';
import { diaDe } from '../src/core/dia';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { afastarIcones, pontosDosMinigames } from '../src/core/mundo';
import { temaDaTela } from '../src/core/musica';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { BONUS_DO_DIA, cenaDoMinigame, MINIGAMES, minigamesDoCapitulo, PAGA } from '../src/data/minigames';
import { AREA_CAMERA } from '../src/data/mundoCamadas';

const agora = new Date(2026, 11, 22, 12).getTime();
const novo = () => new Game(undefined, () => 0.5, agora);

describe('Minigames da cidade', () => {
  it('a primeira vitória paga bem, repetir paga pouco e a próxima fase abre', () => {
    const g = novo();
    const m = g.state.coins;
    const a = g.minigames.terminar('banho', 1, 2, 0, agora);
    expect(a.premio.moedas).toBe(PAGA.primeira.base + 2 * PAGA.primeira.estrela);
    expect(a.premio.patinhas).toBe(BONUS_DO_DIA.patinhas);
    expect(g.state.coins).toBe(m + a.premio.moedas!);
    expect(g.minigames.progresso('banho').nivel).toBe(2);
    const b = g.minigames.terminar('banho', 1, 3, 0, agora);
    expect(b.premio).toEqual({ moedas: PAGA.repetir.base + 3 * PAGA.repetir.estrela });
    expect(g.minigames.progresso('banho')).toMatchObject({ nivel: 2, estrelas: [3], partidas: 2, dia: diaDe(agora) });
    expect(g.minigames.temExtra('banho', agora)).toBe(false);
    expect(g.minigames.temExtra('banho', agora + 86_400_000)).toBe(true);
  });

  it('sem estrela não paga nem abre fase, mas o recorde conta', () => {
    const g = novo();
    const m = g.state.coins;
    expect(g.minigames.terminar('banho', 1, 0, 40, agora)).toMatchObject({ premio: {}, recorde: false });
    expect(g.state.coins).toBe(m);
    expect(g.minigames.progresso('banho')).toMatchObject({ nivel: 1, recorde: 40 });
    expect(g.minigames.terminar('banho', 1, 0, 50, agora).recorde).toBe(true);
  });

  it('save antigo ganha os minigames vazios e progresso estragado é consertado', () => {
    const velho = JSON.parse(JSON.stringify(novo().state));
    velho.version = 17;
    delete velho.minigames;
    expect(migrate(velho)).toMatchObject({ version: SAVE_VERSION, minigames: {} });
    velho.minigames = { banho: { nivel: 'x' }, outro: 3 };
    expect(migrate(velho)!.minigames).toEqual({ banho: { nivel: 1, estrelas: [], recorde: 0, partidas: 0, dia: '' } });
  });

  it('os ícones cabem na cidade, não se encostam e só os do próximo capítulo aparecem trancados', () => {
    for (let cap = 2; cap <= 10; cap++) {
      const ps = pontosDosMinigames(cap);
      expect(ps.filter((p) => p.trancado).length).toBe(minigamesDoCapitulo(cap + 1).length);
      expect(ps.filter((p) => !p.trancado).length).toBe(MINIGAMES.filter((m) => m.desdeCapitulo <= cap).length);
    }
    const lugares = MINIGAMES.map((m) => m.lugar);
    expect(afastarIcones(lugares)).toEqual(lugares);
    for (const l of lugares) {
      expect(l.x).toBeGreaterThan(AREA_CAMERA.x + 60);
      expect(l.x).toBeLessThan(AREA_CAMERA.x + AREA_CAMERA.w - 60);
      expect(l.y).toBeGreaterThanOrEqual(AREA_CAMERA.y + 330);
      expect(l.y).toBeLessThan(AREA_CAMERA.y + AREA_CAMERA.h);
    }
  });

  it('cada capítulo a partir do 2 abre jogos novos, em partes iguais e sempre com um de fisioterapia', () => {
    expect(minigamesDoCapitulo(1)).toEqual([]); // a cidade ainda não abriu
    let total = 0;
    for (let cap = 2; cap <= 10; cap++) {
      const abre = minigamesDoCapitulo(cap);
      total += abre.length;
      expect(abre.length, `capítulo ${cap}`).toBe(cap <= 3 ? 3 : 2);
      expect(abre.some((m) => m.fisio) && abre.some((m) => !m.fisio), `capítulo ${cap}`).toBe(true);
    }
    expect(total).toBe(MINIGAMES.length);
    const caps = MINIGAMES.map((m) => m.desdeCapitulo);
    expect(caps).toEqual([...caps].sort((a, b) => a - b));
  });

  it('os jogos do capítulo são anunciados uma vez só, e o capítulo seguinte anuncia os dele', () => {
    const g = novo();
    expect(g.minigames.novos()).toEqual([]);
    pularParaCapitulo(g, 4);
    expect(g.minigames.novos()).toEqual(minigamesDoCapitulo(4));
    g.minigames.verNovos();
    expect(g.minigames.novos()).toEqual([]);
    pularParaCapitulo(g, 5);
    expect(g.minigames.novos()).toEqual(minigamesDoCapitulo(5));
    expect(MINIGAMES.filter((m) => g.minigames.aberto(m)).every((m) => m.desdeCapitulo <= 5)).toBe(true);
  });

  it('todo minigame toca a música de minigame, menos o coral, que canta sozinho', () => {
    for (const m of MINIGAMES) expect(temaDaTela(cenaDoMinigame(m.id))).toBe(m.id === 'coral' ? 'silencio' : 'minigame');
  });
});
