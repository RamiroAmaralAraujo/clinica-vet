import { describe, expect, it } from 'vitest';
import { aproximar, forcaDoCombo } from '../src/core/camera';

const celular = { zoom: 1.5, largura: 720, altura: 1540, folga: 130 };

describe('tranco da câmera nos combos', () => {
  it('sem força, é a câmera normal do aparelho', () => {
    const c = aproximar(celular, 0);
    expect(c.zoom).toBe(1.5);
    expect(c.x).toBeCloseTo(0);
    expect(c.y).toBeCloseTo(-130);
  });

  it('nunca encolhe a tela, em nenhum aparelho e em nenhuma cascata', () => {
    for (const zoom of [1, 1.25, 1.5, 2, 2.5]) {
      for (let k = 1; k <= 20; k++) {
        const c = aproximar({ ...celular, zoom }, forcaDoCombo(k));
        expect(c.zoom).toBeGreaterThanOrEqual(zoom);
        expect(c.zoom).toBeLessThanOrEqual(zoom * 1.05 + 1e-9);
      }
    }
  });

  it('o centro da tela fica parado', () => {
    const c = aproximar(celular, 0.05);
    expect(c.x + celular.largura / (2 * 1.05)).toBeCloseTo(360);
    expect(c.y + celular.altura / (2 * 1.05)).toBeCloseTo(-130 + 770);
  });

  it('só src/ui/tela.ts mexe no zoom da câmera (zoom fixo em 1 encolhe a tela do celular)', () => {
    const codigo = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(codigo).length).toBeGreaterThan(50);
    const fora = Object.keys(codigo).filter((a) => !a.endsWith('/ui/tela.ts') && /\.setZoom\(|\.zoomTo\(|\bzoom:\s*1\b/.test(codigo[a]));
    expect(fora).toEqual([]);
  });
});
