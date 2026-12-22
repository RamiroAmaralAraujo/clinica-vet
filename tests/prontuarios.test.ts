import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { guardarProntuario, prontuarioParaGuardar, prontuarios } from '../src/core/prontuarios';
import { CASOS } from '../src/data/casos';
import { NOTAS, PATINHAS_DO_PRONTUARIO } from '../src/data/prontuarios';
import { ASSUNTOS, frasesDaRua } from '../src/data/vizinhanca';

const novo = () => new Game();

describe('prontuários', () => {
  it('todo caso especial tem a sua anotação, e nenhuma sobra', () => {
    expect(Object.keys(NOTAS).sort()).toEqual(CASOS.map((c) => c.id).sort());
    for (const t of Object.values(NOTAS)) expect(t.length).toBeLessThanOrEqual(90);
  });

  it('o paciente é sempre da mesma espécie e do mesmo tutor', () => {
    for (const c of CASOS) for (const o of CASOS.filter((x) => x.pet === c.pet)) expect([o.pet, o.patientId]).toEqual([c.pet, c.patientId]);
  });

  it('só aparece quem já teve um caso resolvido', () => {
    const g = novo();
    expect(prontuarios(g)).toEqual([]);
    g.state.historia.casos.push('c1_pingo');
    expect(prontuarios(g).map((p) => p.pet)).toEqual(['Pingo']);
    expect(prontuarios(g)[0].completo).toBe(false);
  });

  it('completo rende patinhas uma vez só', () => {
    const g = novo();
    g.state.historia.casos.push('c1_pingo');
    expect(guardarProntuario(g, 'Pingo')).toBe(0);
    g.state.historia.casos = CASOS.filter((c) => c.pet === 'Pingo').map((c) => c.id);
    const antes = g.state.patinhas;
    expect(prontuarioParaGuardar(g)).toBe(true);
    expect(guardarProntuario(g, 'Pingo')).toBe(PATINHAS_DO_PRONTUARIO);
    expect(guardarProntuario(g, 'Pingo')).toBe(0);
    expect(g.state.patinhas).toBe(antes + PATINHAS_DO_PRONTUARIO);
    expect(prontuarioParaGuardar(g)).toBe(false);
  });
});

describe('conversa na calçada', () => {
  it('a rua tem assunto em todo capítulo com cidade', () => {
    for (let cap = 2; cap <= 10; cap++) {
      expect(ASSUNTOS[cap].length).toBeGreaterThanOrEqual(3);
      expect(frasesDaRua(cap, false)).toContain(ASSUNTOS[cap][0]);
    }
    expect(frasesDaRua(10, true, true)).not.toContain(ASSUNTOS[10][0]);
  });
});
