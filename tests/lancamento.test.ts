import { describe, expect, it } from 'vitest';
import pagina from '../index.html?raw';
import principal from '../src/main.ts?raw';
import { DINHEIRO_DE_TESTE } from '../src/core/teste';

describe('versão publicada', () => {
  it('a página não traz ferramentas de teste no menu', () => {
    for (const id of ['btn-energy', 'sel-capitulo', 'btn-capitulo', 'btn-fuga', 'Para testar']) expect(pagina).not.toContain(id);
  });

  it('as ferramentas só são carregadas em desenvolvimento', () => {
    const linhas = principal.split('\n').filter((l) => l.includes('ferramentasDeTeste') || l.includes('pularParaCapitulo'));
    expect(linhas.length).toBe(1);
    expect(linhas[0]).toMatch(/^if \(import\.meta\.env\.DEV\) /);
  });

  it('ninguém ganha dinheiro de teste', () => {
    expect(DINHEIRO_DE_TESTE.ligado).toBe(false);
  });
});
