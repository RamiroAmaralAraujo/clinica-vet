import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';

const KEY = 'clinica-vet-save';
let caixa: Map<string, string>;

/** O módulo guarda a trava de salvamento: cada teste abre o jogo de novo. */
const abrirJogo = async () => {
  vi.resetModules();
  return import('../src/core/save');
};

beforeEach(() => {
  caixa = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => caixa.get(k) ?? null,
    setItem: (k: string, v: string) => void caixa.set(k, v),
    removeItem: (k: string) => void caixa.delete(k),
  });
});

const comMoedas = (coins: number) => JSON.stringify({ ...Game.newState(), coins });

describe('reserva do progresso', () => {
  it('sem save nenhum, começa do zero e sem aviso', async () => {
    expect((await abrirJogo()).loadSave()).toEqual({});
  });

  it('save estragado volta para a última cópia que abriu', async () => {
    caixa.set(KEY, comMoedas(777));
    expect((await abrirJogo()).loadSave().data?.coins).toBe(777);
    caixa.set(KEY, '{"version": 17, "coins": 9');
    const r = (await abrirJogo()).loadSave();
    expect(r.aviso).toBe('recuperado');
    expect(r.data?.coins).toBe(777);
    expect(caixa.get(`${KEY}-quebrado`)).toContain('"coins": 9');
  });

  it('save de uma versão mais nova não é apagado pela versão antiga', async () => {
    const futuro = JSON.stringify({ version: SAVE_VERSION + 1, coins: 5000 });
    caixa.set(KEY, futuro);
    const { loadSave, writeSave } = await abrirJogo();
    expect(loadSave()).toEqual({ aviso: 'futuro' });
    writeSave(Game.newState());
    expect(caixa.get(KEY)).toBe(futuro);
  });

  it('guarda uma cópia do progresso por versão do save, que as versões seguintes não apagam', async () => {
    const velho = JSON.stringify({ ...Game.newState(), version: SAVE_VERSION - 1, coins: 321 });
    caixa.set(KEY, velho);
    const { loadSave, writeSave } = await abrirJogo();
    writeSave(loadSave().data!);
    (await abrirJogo()).loadSave(); // abre de novo, já convertido
    expect(caixa.get(`${KEY}-v${SAVE_VERSION - 1}`)).toBe(velho);
    expect(JSON.parse(caixa.get(`${KEY}-v${SAVE_VERSION}`)!).coins).toBe(321);
  });

  it('aba antiga aberta não salva por cima do progresso que uma versão mais nova já converteu', async () => {
    caixa.set(KEY, comMoedas(10));
    const { loadSave, writeSave } = await abrirJogo();
    const { data } = loadSave();
    const futuro = JSON.stringify({ version: SAVE_VERSION + 1, coins: 9000 });
    caixa.set(KEY, futuro);
    writeSave(data!);
    expect(caixa.get(KEY)).toBe(futuro);
  });

  it('sem espaço para a cópia, o progresso abre do mesmo jeito', async () => {
    caixa.set(KEY, comMoedas(55));
    vi.stubGlobal('localStorage', { getItem: (k: string) => caixa.get(k) ?? null, setItem: () => { throw new Error('cheio'); }, removeItem: () => {} });
    expect((await abrirJogo()).loadSave().data?.coins).toBe(55);
  });

  it('reiniciar apaga a reserva também', async () => {
    caixa.set(KEY, comMoedas(10));
    const { loadSave, clearSave } = await abrirJogo();
    loadSave();
    clearSave();
    expect(caixa.size).toBe(0);
    expect((await abrirJogo()).loadSave()).toEqual({});
  });

  it('a cópia em arquivo leva o dia no nome', async () => {
    expect((await abrirJogo()).nomeDaCopia(new Date(2026, 0, 5))).toBe('clinica-vet-2026-01-05.txt');
  });
});
