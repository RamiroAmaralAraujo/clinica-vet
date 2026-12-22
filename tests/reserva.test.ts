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

  it('reiniciar apaga a reserva também', async () => {
    caixa.set(KEY, comMoedas(10));
    const { loadSave, clearSave } = await abrirJogo();
    loadSave();
    clearSave();
    expect((await abrirJogo()).loadSave()).toEqual({});
  });

  it('a cópia em arquivo leva o dia no nome', async () => {
    expect((await abrirJogo()).nomeDaCopia(new Date(2026, 0, 5))).toBe('clinica-vet-2026-01-05.txt');
  });
});
