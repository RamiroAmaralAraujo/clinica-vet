import { describe, expect, it } from 'vitest';
import { seeded } from '../src/core/rng';
import { PATIENTS, sortearPaciente } from '../src/data/patients';
import { RACAS } from '../src/data/racas';

const IMAGENS = import.meta.glob('../public/assets/pets/*.webp');
const GRANDES = import.meta.glob('../public/assets/minigames/paciente-*.webp', { query: '?raw', import: 'default' });

describe('Portfólio de raças', () => {
  it('tem pelo menos 30 raças, sem repetir, cada uma com a sua imagem', () => {
    expect(RACAS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(PATIENTS.map((p) => p.id)).size).toBe(PATIENTS.length);
    expect(new Set(PATIENTS.map((p) => p.species)).size).toBe(PATIENTS.length);
    for (const r of RACAS) expect(IMAGENS, r.id).toHaveProperty([`../public/assets/pets/pet-${r.id}.webp`]);
  });

  it('todo paciente tem a imagem grande dos minigames, e nenhuma está vazia', async () => {
    const tamanhos = await Promise.all(PATIENTS.map(async (p) => ((await GRANDES[`../public/assets/minigames/paciente-${p.sprite.slice(4)}.webp`]()) as string).length));
    PATIENTS.forEach((p, k) => expect(tamanhos[k], p.id).toBeGreaterThan(5000));
  }, 30_000); // lê todas as imagens do disco: com o computador ocupado passa dos 5 s

  it('as linhas da ficha cabem no caderno', () => {
    for (const r of RACAS) for (const l of r.ficha) expect(l.length, l).toBeLessThanOrEqual(80);
  });

  it('todo mundo aparece nos pedidos, e gato, coelho e hamster não somem no meio dos cachorros', () => {
    const rng = seeded(7);
    const vezes: Record<string, number> = {};
    for (let k = 0; k < 6000; k++) {
      const p = sortearPaciente(rng);
      vezes[p.id] = (vezes[p.id] ?? 0) + 1;
    }
    for (const p of PATIENTS) expect(vezes[p.id] ?? 0, p.id).toBeGreaterThan(60);
    expect((vezes.gato + vezes.coelho + vezes.hamster) / 6000).toBeGreaterThan(0.15);
    expect(sortearPaciente(() => 0.999999)).toBe(PATIENTS[PATIENTS.length - 1]);
  });
});
