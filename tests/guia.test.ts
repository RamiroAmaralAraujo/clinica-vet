import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/Game';
import { etapaAberta, etapaAtual, guiaPronto, passoFeito, pegarEtapaDoGuia, pegarPasso } from '../src/core/guia';
import { GUIA_DA_CLINICA } from '../src/data/guia';

const noCapitulo = (cap: number) => {
  const g = new Game();
  g.chapter = () => cap;
  return g;
};

describe('guia da clínica', () => {
  it('no começo nada está feito', () => {
    const g = new Game();
    for (const e of GUIA_DA_CLINICA) for (const p of e.passos) expect([p.id, passoFeito(g, p.id)]).toEqual([p.id, false]);
    expect(guiaPronto(g)).toBe(false);
  });

  it('experimentar rende o presente uma vez só', () => {
    const g = noCapitulo(2);
    expect(pegarPasso(g, 'carta')).toBeNull();
    g.state.diversao.cartas.push('x');
    expect(guiaPronto(g)).toBe(true);
    const antes = g.state.coins;
    expect(pegarPasso(g, 'carta')).toEqual({ moedas: 40 });
    expect(g.state.coins).toBe(antes + 40);
    expect(pegarPasso(g, 'carta')).toBeNull();
    expect(guiaPronto(g)).toBe(false);
  });

  it('a etapa só fecha com os quatro presentes, e a próxima espera o capítulo', () => {
    const g = noCapitulo(2);
    g.state.diversao.cartas.push('x');
    g.state.premios.roleta.dia = '2026-01-01';
    g.state.diversao.memoria = '2026-01-01';
    expect(pegarEtapaDoGuia(g, 0)).toBeNull();
    g.state.premios.album.tem.a = 1;
    for (const p of GUIA_DA_CLINICA[0].passos) expect(pegarPasso(g, p.id)).not.toBeNull();
    expect(guiaPronto(g)).toBe(true);
    expect(pegarEtapaDoGuia(g, 0)).toEqual(GUIA_DA_CLINICA[0].premio);
    expect(pegarEtapaDoGuia(g, 0)).toBeNull();
    expect(etapaAtual(g)).toBe(1);
    g.state.diversao.cavar.nivel = 1;
    expect(etapaAberta(g, 1)).toBe(false);
    expect(pegarPasso(g, 'canteiro')).toBeNull();
    g.chapter = () => 3;
    expect(pegarPasso(g, 'canteiro')).not.toBeNull();
  });

  it('a van parada na porta ainda não conta: precisa sair cheia', () => {
    const g = noCapitulo(4);
    const v = g.diversao.van()!;
    expect(passoFeito(g, 'van')).toBe(false);
    v.itens.forEach((it, i) => {
      g.state.board[0] = { kind: 'item', ...it } as never;
      g.diversao.entregarNaVan(i);
    });
    expect(passoFeito(g, 'van')).toBe(true);
  });
});
