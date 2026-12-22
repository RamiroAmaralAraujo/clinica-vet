import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { caminhoDoMascote, casaLivrePerto, casasLivres, destinoDoPasseio, estaLivre, ladoDaBola, proximaAtividade, rolarBola, sentidoDoPasso, type Atividade } from '../src/core/mascote';
import { COLUNAS, LINHAS, objeto } from '../src/data/construcao';
import { MATO } from '../src/data/mato';

const g = new Game(undefined, () => 0, 0);
const sortes = Array.from({ length: 40 }, (_, i) => i / 40);

describe('por onde o mascote anda', () => {
  const livre = casasLivres(g.construcao, MATO);

  it('as casas com construção, objeto ou mato alto ficam de fora', () => {
    for (const i of g.construcao.s.itens) {
      if (objeto(i.tipo)!.piso) continue;
      const p = g.construcao.pegadaDe(i);
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) expect(livre[y][x]).toBe(false);
    }
    for (const m of MATO) expect(estaLivre(livre, { x: Math.floor(m.x), y: Math.floor(m.y) })).toBe(false);
    expect(livre.flat().filter(Boolean).length).toBeGreaterThan(80);
  });

  it('o mato nasce dentro do terreno e fora da clínica', () => {
    const semMato = casasLivres(g.construcao);
    for (const m of MATO) expect(estaLivre(semMato, { x: Math.floor(m.x), y: Math.floor(m.y) }), `${m.x},${m.y}`).toBe(true);
  });

  it('todo passeio fica no quarteirão, só por casas livres e sem diagonal', () => {
    const de = casaLivrePerto(livre, { x: 4, y: 4 })!;
    for (const r of sortes) {
      const rota = caminhoDoMascote(livre, de, destinoDoPasseio(livre, de, r));
      expect(rota.length).toBeGreaterThan(1);
      expect(rota[0]).toEqual(de);
      rota.forEach((p, k) => {
        expect(estaLivre(livre, p)).toBe(true);
        expect(p.x >= 0 && p.x < COLUNAS && p.y >= 0 && p.y < LINHAS).toBe(true);
        if (k) expect(Math.abs(p.x - rota[k - 1].x) + Math.abs(p.y - rota[k - 1].y)).toBe(1);
      });
    }
  });

  it('cercado, ele fica onde está', () => {
    const preso = livre.map((l) => l.map(() => false));
    preso[3][3] = true;
    expect(destinoDoPasseio(preso, { x: 3, y: 3 }, 0.5)).toEqual({ x: 3, y: 3 });
    expect(caminhoDoMascote(preso, { x: 3, y: 3 }, { x: 5, y: 5 })).toEqual([]);
    expect(rolarBola(preso, { x: 3, y: 3 }, { x: 2, y: 3 }, 0)).toBeNull();
    expect(ladoDaBola(preso, { x: 3, y: 3 }, { x: 8, y: 8 })).toBeNull();
    expect(casaLivrePerto(preso, { x: 9, y: 9 })).toEqual({ x: 3, y: 3 });
  });
});

describe('a rotina do mascote', () => {
  it('faz de tudo, só dorme depois de deitar e nunca repete deitar ou brincar', () => {
    const depois = (a: Atividade | null) => new Set(sortes.map((r) => proximaAtividade(a, r)));
    expect(depois(null)).toEqual(new Set(['passear', 'deitar', 'brincar']));
    expect(depois('passear')).toEqual(new Set(['passear', 'deitar', 'brincar']));
    expect(depois('deitar')).toEqual(new Set(['dormir', 'passear', 'brincar']));
    expect(depois('dormir')).toEqual(new Set(['passear', 'brincar']));
    expect(depois('brincar')).toEqual(new Set(['passear', 'deitar']));
  });

  it('a bola rola em linha reta por casas livres e nunca por cima dele', () => {
    const l = casasLivres(g.construcao);
    const [bola, cao] = [{ x: 2, y: 4 }, { x: 1, y: 4 }];
    for (const r of sortes) {
      const b = rolarBola(l, bola, cao, r)!;
      expect(b.casas).toBeGreaterThanOrEqual(2);
      expect(estaLivre(l, b.fim)).toBe(true);
      expect(b.sentido).not.toBe('xm');
      expect(sentidoDoPasso(bola, b.fim)).toBe(b.sentido);
    }
  });

  it('para alcançar a bola, ele para na casa do lado dela', () => {
    const l = casasLivres(g.construcao);
    const rota = ladoDaBola(l, { x: 0, y: 0 }, { x: 3, y: 3 })!;
    const fim = rota.at(-1)!;
    expect(Math.abs(fim.x - 3) + Math.abs(fim.y - 3)).toBe(1);
    expect(rota).not.toContainEqual({ x: 3, y: 3 });
  });
});
