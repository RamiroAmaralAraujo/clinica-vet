import { describe, expect, it } from 'vitest';
import { carteirinha, tituloDoNivel } from '../src/core/carreira';
import { Game } from '../src/core/Game';
import { TITULOS } from '../src/data/carreira';

describe('carteirinha da doutora', () => {
  it('o título sobe com o nível e o último não tem próximo', () => {
    expect(tituloDoNivel(1).titulo).toBe(TITULOS[0].nome);
    expect(tituloDoNivel(2).proximo).toBe(TITULOS[1]);
    expect(tituloDoNivel(7).titulo).toBe('Fisio de mão cheia');
    expect(tituloDoNivel(99)).toEqual({ titulo: TITULOS.at(-1)!.nome, proximo: null });
  });
  it('mostra os números do jogo e o paciente mais atendido', () => {
    const g = new Game();
    expect(carteirinha(g).preferido).toBeNull();
    g.state.ordersCompleted = 12;
    g.state.premios.amizade = { gato: 3, coelho: 8 };
    g.state.combina.estrelas = [3, 0, 2];
    const c = carteirinha(g);
    expect(c.preferido).toMatchObject({ vezes: 8, paciente: { id: 'coelho' } });
    const v = (n: string) => c.numeros.find((x) => x.nome === n)!.valor;
    expect(v('Pacientes')).toBe('12');
    expect(v('Fases vencidas')).toMatch(/^2 de /);
    expect(v('Estrelas')).toMatch(/^5 de /);
  });
});
