import { describe, expect, it } from 'vitest';
import { ajusteDaFaixa, CALCADAS, CARRO_NO_CHAO, FAIXAS, ladrilhoEm, mundoNaTela, VAGAS } from '../src/core/cidade';
import { sentido } from '../src/core/mundo';
import mapa from '../src/data/cidadeMapa.json';
import { CAMADAS, FOLHAS, ORIGEM } from '../src/data/mundoCamadas';

/** Todos os ladrilhos embaixo de um retângulo centrado em (x, y). */
const embaixo = (x: number, y: number, c: number, l: number) =>
  new Set([-0.5, -0.25, 0, 0.25, 0.5].flatMap((i) => [-0.5, 0, 0.5].map((j) => ladrilhoEm(x + c * i, y + l * j))));
const xs = Array.from({ length: 400 }, (_, i) => -39.9 + i * 0.2);

describe('mapa de ladrilhos da cidade', () => {
  it('é uma grade completa e só usa letras da legenda', () => {
    expect(mapa.ladrilhos).toHaveLength(mapa.linhas.length - 1);
    for (const l of mapa.ladrilhos) {
      expect(l).toHaveLength(mapa.colunas.length - 1);
      for (const t of l) expect(mapa.legenda).toHaveProperty([t]);
    }
  });

  it('o carro inteiro cabe na faixa dele, do começo ao fim da rua', () => {
    for (const { nome, rota } of FAIXAS) {
      expect(rota.ini.y).toBe(rota.fim.y);
      for (const x of xs) for (const t of embaixo(x, rota.ini.y, CARRO_NO_CHAO.comprimento, CARRO_NO_CHAO.largura)) expect(`${nome}XZ`, `${nome} em x ${x}`).toContain(t);
    }
  });

  it('cada mão da rua vai para um lado', () => {
    const [a, b] = FAIXAS.map(({ rota }) => sentido(mundoNaTela(rota.ini), mundoNaTela(rota.fim)));
    expect([a, b]).toEqual(['desce', 'sobe']);
  });

  it('pedestre só pisa na calçada e na faixa de pedestres, e os dois sentidos não se trombam', () => {
    expect(CALCADAS).toHaveLength(2);
    for (const { vai, vem } of CALCADAS) {
      expect(vai.ini.y - vem.ini.y).toBeGreaterThan(0.4);
      for (const r of [vai, vem]) for (const x of xs) for (const t of embaixo(x, r.ini.y, 0.4, 0.4)) expect('CF', `x ${x} y ${r.ini.y}`).toContain(t);
    }
  });

  it('carro parado fica inteiro na vaga, inclusive a van da clínica', () => {
    expect(VAGAS.length).toBeGreaterThanOrEqual(4);
    for (const v of VAGAS) expect([...embaixo(v.x, v.y, 4, CARRO_NO_CHAO.largura)]).toEqual(['V']);
    const vaga = mundoNaTela(VAGAS.at(-1)!);
    expect(Math.abs(CAMADAS.van.base! - vaga.y)).toBeLessThan(2);
  });

  it('o ponto do chão de cada figurante fica no pé da figura, e não no meio do corpo', () => {
    for (const n of Object.keys(FOLHAS)) expect(ORIGEM[n].y, n).toBeGreaterThan(n.startsWith('carro') ? 0.55 : 0.75);
  });

  it('quem está numa faixa mais perto da câmera nunca é desenhado atrás do carro de trás', () => {
    // profundidade como no jogo: altura na tela mais o ajuste da faixa
    const prof = (x: number, y: number) => mundoNaTela({ x, y }).y + ajusteDaFaixa(y);
    const ys = [VAGAS[0].y, FAIXAS[0].rota.ini.y, FAIXAS[1].rota.ini.y];
    for (let i = 0; i + 1 < ys.length; i++) for (let dx = -3.4; dx <= 3.4; dx += 0.2) expect(prof(dx, ys[i + 1]), `faixa ${i + 1}, ${dx}`).toBeGreaterThan(prof(0, ys[i]));
  });
});
