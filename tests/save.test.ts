import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { PATIENTS } from '../src/data/patients';

describe('migração do save', () => {
  it('troca pacientes que saíram do jogo (papagaio, tartaruga) por salsicha e yorkshire', () => {
    const antigo: any = { ...Game.newState(), version: 2 };
    antigo.orders = [
      { ...antigo.orders[0], patientId: 'papagaio' },
      { ...antigo.orders[0], patientId: 'tartaruga' },
      { ...antigo.orders[0], patientId: 'gato' },
    ];
    const s = migrate(antigo)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.orders.map((o) => o.patientId)).toEqual(['salsicha', 'yorkshire', 'gato']);
    const ids = PATIENTS.map((p) => p.id);
    for (const o of s.orders) expect(ids).toContain(o.patientId);
  });

  it('save antigo ganha o progresso do Combina Pet começando na fase 1', () => {
    const antigo: any = { ...Game.newState(), version: 3 };
    delete antigo.combina;
    const s = migrate(antigo)!;
    expect(s.combina).toEqual({ nivel: 1, estrelas: [] });
  });

  it('save da versão 4 ganha patinhas, reforma e fila de presentes vazias', () => {
    const antigo: any = { ...Game.newState(), version: 4 };
    delete antigo.patinhas;
    delete antigo.reforma;
    delete antigo.pendingCells;
    const s = migrate(antigo)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.patinhas).toBe(0);
    expect(s.reforma).toEqual([]);
    expect(s.pendingCells).toEqual([]);
  });

  it('recusa save de versão mais nova que o jogo', () => {
    expect(migrate({ ...Game.newState(), version: SAVE_VERSION + 1 })).toBeUndefined();
  });
});
