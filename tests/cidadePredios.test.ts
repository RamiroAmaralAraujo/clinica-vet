import { describe, expect, it } from 'vitest';
import { ladrilhoEm, mundoNaTela, naCamera, QUADRAS } from '../src/core/cidade';
import { PREDIOS } from '../src/core/cidadePredios';
import { ARTE_CIDADE, SOLO } from '../src/data/cidadeArte';
import { CHAFARIZ, CORDOES, ESCONDERIJOS, MARCOS, NATAL_NA_PRACA, PALCO_DA_FESTA, POSTES, PRACA } from '../src/data/cidadeLugares';
import { ARTE_OBJETOS } from '../src/data/construcaoArte';
import { MINIGAMES } from '../src/data/minigames';
import { AREA_CAMERA, MAPA } from '../src/data/mundoCamadas';

const IMAGENS = import.meta.glob(['../public/assets/mundo/cidade-*.webp', '../public/assets/mundo/solo-*.webp']);
const temArte = (arte: string) => (arte.startsWith('cidade-') ? !!ARTE_CIDADE[arte.slice(7)] : !!ARTE_OBJETOS[arte.slice(4)]);
const construcoes = PREDIOS.filter((p) => p.arte.startsWith('cidade-'));

describe('prédios da cidade', () => {
  it('a câmera passeia por uma área 4 vezes a da cidade antiga', () => {
    expect(AREA_CAMERA.w * AREA_CAMERA.h).toBeGreaterThanOrEqual(4 * 1712 * 1420);
  });

  it('cada minigame tem o seu prédio, casa ou praça, só um e à vista da câmera', () => {
    for (const m of MINIGAMES) {
      expect(PREDIOS.filter((p) => p.id === `marco-${m.id}`), m.id).toHaveLength(1);
      expect(ARTE_CIDADE[`marco-${m.id}`], m.id).toBeDefined();
      expect(naCamera(MARCOS[m.id]), m.id).toBe(true);
    }
    expect(new Set(Object.values(MARCOS).map((p) => `${p.x},${p.y}`)).size).toBe(MINIGAMES.length);
  });

  it('nada fica no meio da rua: casas no terreno, postes na calçada', () => {
    for (const p of PREDIOS) expect(p.id === 'poste' ? 'C' : '.', `${p.arte} em ${p.x},${p.y}`).toBe(ladrilhoEm(p.x, p.y));
    for (const p of Object.values(POSTES)) expect('CP').toContain(ladrilhoEm(p.x, p.y));
  });

  it('uma construção não entra na outra', () => {
    construcoes.forEach((a, i) => construcoes.slice(i + 1).forEach((b) => {
      const perto = Math.abs(a.x - b.x) < 6.2 && Math.abs(a.y - b.y) < 6.2;
      expect(perto, `${a.arte} ${a.x},${a.y} e ${b.arte} ${b.x},${b.y}`).toBe(false);
    }));
  });

  it('toda imagem usada existe no jogo', () => {
    for (const a of [...PREDIOS.map((p) => p.arte), ...PRACA.map((p) => `obj-${p.obj}`), ...NATAL_NA_PRACA.map((p) => `cidade-${p.peca}`), 'cidade-fonte', 'obj-poste-0']) expect(temArte(a), a).toBe(true);
    for (const n of Object.keys(ARTE_CIDADE)) expect(IMAGENS[`../public/assets/mundo/cidade-${n}.webp`], n).toBeDefined();
    for (const n of Object.keys(SOLO)) expect(IMAGENS[`../public/assets/mundo/${n}.webp`], n).toBeDefined();
  });

  it('os pedaços do chão cobrem o mapa inteiro', () => {
    const s = Object.values(SOLO);
    expect(Math.min(...s.map((c) => c.x))).toBeLessThanOrEqual(MAPA.x);
    expect(Math.min(...s.map((c) => c.y))).toBeLessThanOrEqual(MAPA.y);
    expect(Math.max(...s.map((c) => c.x + c.w))).toBeGreaterThanOrEqual(MAPA.x + MAPA.w);
    expect(Math.max(...s.map((c) => c.y + c.h))).toBeGreaterThanOrEqual(MAPA.y + MAPA.h);
    expect(s.reduce((t, c) => t + c.w * c.h, 0)).toBeGreaterThanOrEqual(MAPA.w * MAPA.h);
  });
});

describe('praça da cidade', () => {
  const praca = QUADRAS.find((q) => q.tipo === 'P')!.dentro;
  it('o chafariz, a árvore de Natal e os enfeites ficam nela', () => {
    for (const p of [CHAFARIZ, PALCO_DA_FESTA, ...PRACA, ...NATAL_NA_PRACA]) {
      expect(p.x > praca.x0 && p.x < praca.x1 && p.y > praca.y0 && p.y < praca.y1, JSON.stringify(p)).toBe(true);
    }
    expect(Math.hypot(CHAFARIZ.x - PALCO_DA_FESTA.x, CHAFARIZ.y - PALCO_DA_FESTA.y)).toBeGreaterThan(8);
  });
  it('os cordões ligam postes que existem', () => {
    for (const par of CORDOES) for (const n of par) expect(POSTES[n], n).toBeDefined();
  });
  it('os esconderijos ficam à vista e longe uns dos outros', () => {
    for (const e of ESCONDERIJOS) expect(naCamera(e, -60), JSON.stringify(e)).toBe(true);
    ESCONDERIJOS.forEach((a, i) => ESCONDERIJOS.slice(i + 1).forEach((b) => {
      const [p, q] = [mundoNaTela(a), mundoNaTela(b)];
      expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(80);
    }));
  });
});
