import { describe, expect, it } from 'vitest';
import { ajusteDaFaixa, AVENIDAS, CALCADAS, CARRO_NO_CHAO, FAIXAS, ladrilhoEm, mundoNaTela, naCamera, QUADRAS, VAGAS, VAGAS_DOS_VIZINHOS, VOLTAS, type Rota } from '../src/core/cidade';
import { Percurso } from '../src/core/percurso';
import { sentido } from '../src/core/mundo';
import mapa from '../src/data/cidadeMapa.json';
import { CAMADAS, FOLHAS, ORIGEM } from '../src/data/mundoCamadas';

/** Todos os ladrilhos embaixo de um retângulo centrado em (x, y). */
const embaixo = (x: number, y: number, c: number, l: number) =>
  new Set([-0.5, -0.25, 0, 0.25, 0.5].flatMap((i) => [-0.5, 0, 0.5].map((j) => ladrilhoEm(x + c * i, y + l * j))));
/** Pontos de uma rua reta, de `passo` em `passo`. */
const aoLongo = ({ ini, fim }: Rota, passo = 0.25) => {
  const [a, b] = [Math.min(ini.x, fim.x), Math.max(ini.x, fim.x)];
  return Array.from({ length: Math.floor((b - a) / passo) }, (_, i) => a + i * passo);
};

describe('mapa de ladrilhos da cidade', () => {
  it('é uma grade completa e só usa letras da legenda', () => {
    expect(mapa.ladrilhos).toHaveLength(mapa.linhas.length - 1);
    for (const l of mapa.ladrilhos) {
      expect(l).toHaveLength(mapa.colunas.length - 1);
      for (const t of l) expect(mapa.legenda).toHaveProperty([t]);
    }
  });

  it('o carro inteiro cabe na faixa dele, do começo ao fim de cada avenida', () => {
    expect(AVENIDAS).toHaveLength(3);
    expect(FAIXAS).toHaveLength(6);
    for (const { nome, rota } of FAIXAS) {
      expect(rota.ini.y).toBe(rota.fim.y);
      for (const x of aoLongo(rota)) for (const t of embaixo(x, rota.ini.y, CARRO_NO_CHAO.comprimento, CARRO_NO_CHAO.largura)) expect(`${nome}XZ`, `${nome} em x ${x}`).toContain(t);
    }
  });

  it('cada mão da rua vai para um lado', () => {
    for (const { nome, rota } of FAIXAS) expect(sentido(mundoNaTela(rota.ini), mundoNaTela(rota.fim))).toBe(nome === 'a' ? 'desce' : 'sobe');
  });

  it('carro e pedestre entram e saem fora da câmera', () => {
    for (const r of [...FAIXAS.map((f) => f.rota), ...CALCADAS.flatMap((c) => [c.vai, c.vem])]) for (const p of [r.ini, r.fim]) expect(naCamera(p, 90), JSON.stringify(p)).toBe(false);
  });

  it('pedestre só pisa na calçada e na faixa de pedestres, e os dois sentidos não se trombam', () => {
    expect(CALCADAS).toHaveLength(2);
    for (const { vai, vem } of CALCADAS) {
      expect(vai.ini.y - vem.ini.y).toBeGreaterThan(0.4);
      for (const r of [vai, vem]) for (const x of aoLongo(r)) for (const t of embaixo(x, r.ini.y, 0.4, 0.4)) expect('CF', `x ${x} y ${r.ini.y}`).toContain(t);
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
    for (const r of AVENIDAS) {
      const ys = [r.vagas, r.a, r.b].flatMap((f) => (f ? [(f.y0 + f.y1) / 2] : []));
      for (let i = 0; i + 1 < ys.length; i++) for (let dx = -3.4; dx <= 3.4; dx += 0.2) expect(prof(dx, ys[i + 1]), `faixa ${i + 1}, ${dx}`).toBeGreaterThan(prof(0, ys[i]));
    }
  });

  it('quem passeia em volta dos quarteirões e na praça nunca pisa na rua nem no jardim de alguém', () => {
    expect(VOLTAS.length).toBeGreaterThan(12);
    for (const v of VOLTAS) {
      const caminho = new Percurso([...v, v[0]]);
      const [a] = v;
      const chao = ladrilhoEm(a.x, a.y) === 'P' ? 'P' : 'C';
      for (let d = 0; d < caminho.total; d += 0.5) {
        const p = caminho.em(d);
        for (const t of embaixo(p.x, p.y, 0.3, 0.3)) expect(chao, `x ${p.x} y ${p.y}`).toContain(t);
      }
    }
  });

  it('os vizinhos param em vagas de verdade, longe das da clínica', () => {
    expect(VAGAS_DOS_VIZINHOS.length).toBeGreaterThan(8);
    for (const v of VAGAS_DOS_VIZINHOS) {
      expect([...embaixo(v.x, v.y, 4, CARRO_NO_CHAO.largura)]).toEqual(['V']);
      expect(VAGAS).not.toContainEqual(v);
    }
  });

  it('tem uma clínica e uma praça na frente dela', () => {
    const [clinica] = QUADRAS.filter((q) => q.tipo === 'L');
    const pracas = QUADRAS.filter((q) => q.tipo === 'P');
    expect(pracas).toHaveLength(1);
    expect(pracas[0].dentro.x0).toBeCloseTo(clinica.dentro.x0, 0);
    expect(pracas[0].fora.y1).toBeLessThan(clinica.fora.y0);
  });
});

describe('percurso de quem anda', () => {
  const p = new Percurso([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }]);
  it('soma os trechos e vira na esquina', () => {
    expect(p.total).toBe(15);
    expect(p.em(4)).toEqual({ x: 4, y: 0, dx: 1, dy: 0, trecho: 0 });
    expect(p.em(12)).toEqual({ x: 10, y: 2, dx: 0, dy: 1, trecho: 1 });
  });
  it('não passa das pontas', () => {
    expect(p.em(-3)).toMatchObject({ x: 0, y: 0 });
    expect(p.em(99)).toMatchObject({ x: 10, y: 5 });
  });
});
