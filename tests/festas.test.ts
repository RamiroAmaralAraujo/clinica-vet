import { describe, expect, it } from 'vitest';
import { festaDe } from '../src/core/Festas';
import { Game } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { FESTA, FESTAS } from '../src/data/festas';

const dia = (a: number, m: number, d: number, h = 12) => new Date(a, m - 1, d, h).getTime();
const jogo = (cap = 2) => {
  const g = new Game();
  if (cap > 1) pularParaCapitulo(g, cap);
  return g;
};

describe('festas do bairro', () => {
  it('cada época tem a sua, e o Natal atravessa a virada do ano', () => {
    expect(festaDe(dia(2026, 12, 1, 0))?.chave).toBe('natal-2026');
    expect(festaDe(dia(2027, 1, 6, 23))?.chave).toBe('natal-2026');
    expect(festaDe(dia(2027, 1, 7, 0))).toBeNull();
    expect(festaDe(dia(2027, 6, 24))?.def.id).toBe('junina');
    expect(festaDe(dia(2027, 9, 9))?.def.id).toBe('veterinaria');
    expect(festaDe(dia(2027, 8, 10))).toBeNull();
  });

  it('nenhum dia do ano tem duas festas', () => {
    const chaves = new Set<string>();
    for (let d = 0; d < 365; d++) {
      const now = dia(2027, 1, 1 + d);
      const f = festaDe(now);
      if (!f) continue;
      chaves.add(f.def.id);
      const outras = FESTAS.filter((x) => {
        const [m, k] = [new Date(now).getMonth() + 1, new Date(now).getDate()];
        const n = (p: [number, number]) => p[0] * 100 + p[1];
        const hoje = n([m, k]);
        return n(x.ate) < n(x.de) ? hoje >= n(x.de) || hoje <= n(x.ate) : hoje >= n(x.de) && hoje <= n(x.ate);
      });
      expect(outras).toHaveLength(1);
    }
    expect(chaves.size).toBe(FESTAS.length);
  });

  it('só aparece com a cidade e junta enfeites por paciente e por fase', () => {
    const now = dia(2026, 12, 22);
    expect(jogo(1).festas.atual(now)).toBeNull();
    const g = jogo();
    g.diversao.aoAtender(g.state.orders[0], now);
    g.diversao.aoJogarFase(true, 1, now);
    g.diversao.aoJogarFase(false, 1, now);
    expect(g.festas.placar(now)?.enfeites).toBe(FESTA.porPedido + FESTA.porFase);
  });

  it('cada prêmio sai uma vez, e a festa seguinte começa do zero', () => {
    const g = jogo();
    const now = dia(2026, 12, 22);
    g.festas.placar(now);
    g.state.diversao.festa.enfeites = FESTA.marcos[0].em;
    const antes = g.state.coins;
    expect(g.festas.temPremio(now)).toBe(true);
    expect(g.festas.pegar(1, now)).toBeNull();
    expect(g.festas.pegar(0, now)).toEqual(FESTA.marcos[0].premio);
    expect(g.festas.pegar(0, now)).toBeNull();
    expect(g.state.coins).toBe(antes + FESTA.marcos[0].premio.moedas!);
    expect(g.festas.placar(dia(2027, 2, 5))).toMatchObject({ enfeites: 0, pegos: [] });
  });

  it('save da versão 11 ganha a festa sem perder o resto', () => {
    const s = JSON.parse(JSON.stringify(new Game().state));
    s.version = 11;
    delete s.diversao.festa;
    s.diversao.ingressos = 9;
    const novo = migrate(s)!;
    expect(novo.diversao.festa).toEqual({ chave: '', enfeites: 0, pegos: [] });
    expect(novo.diversao.ingressos).toBe(9);
  });
});
