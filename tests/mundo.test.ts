import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { camadasVisiveis, caminho, figurantes, limitarCamera, mudancaDaTarefa, pontosDeInteresse, sentido } from '../src/core/mundo';
import { migrate } from '../src/core/save';
import { BALANCE } from '../src/data/balance';
import { AREA_CAMERA, CAMADAS, PONTOS, TAMANHO_MAPA } from '../src/data/mundoCamadas';
import { CAMINHOS, FOCO_DA_TAREFA, REGRAS_CAMADAS } from '../src/data/mundo';
import { TAREFAS_REFORMA } from '../src/data/reforma';

const fixo = () => 0;
const N = TAREFAS_REFORMA.length;

describe('Mini mundo', () => {
  it('começa largado e termina com a clínica nova, a van e tudo verde', () => {
    const inicio = camadasVisiveis(0);
    expect(inicio).toContain('clinica-velha');
    expect(inicio).toContain('chao-seco');
    expect(inicio).toContain('entulho');
    expect(inicio).not.toContain('parquinho');
    const fim = camadasVisiveis(N);
    expect(fim).toContain('clinica-nova');
    expect(fim).toContain('van');
    expect(fim).toContain('chao-verde');
    expect(fim).not.toContain('clinica-velha');
    expect(fim).not.toContain('entulho');
  });

  it('cada tarefa de reforma muda alguma coisa no mapa e tem para onde a câmera olhar', () => {
    for (let k = 1; k <= N; k++) {
      const m = mudancaDaTarefa(k);
      expect(m.entram.length + m.saem.length).toBeGreaterThan(0);
      expect(CAMADAS[m.foco]).toBeDefined();
    }
    expect(mudancaDaTarefa(4).entram).toEqual(['parquinho']);
    expect(mudancaDaTarefa(N).saem).toContain('clinica-velha');
    for (const t of TAREFAS_REFORMA) expect(FOCO_DA_TAREFA[t.id]).toBeDefined();
  });

  it('toda camada das regras foi renderizada e todo ponto do caminho existe', () => {
    for (const r of REGRAS_CAMADAS) expect(CAMADAS[r.camada], r.camada).toBeDefined();
    for (const [a, b] of CAMINHOS) {
      expect(PONTOS[a], a).toBeDefined();
      expect(PONTOS[b], b).toBeDefined();
    }
  });

  it('a Fabrine acha o caminho pelas calçadas e trilhas', () => {
    expect(caminho('porta', 'parquinho')).toEqual(['porta', 'calcada-meio', 'calcada-esq', 'trilha-esq-1', 'trilha-esq-2', 'parquinho']);
    expect(caminho('banco', 'piscina')).toEqual(['banco', 'calcada-esq', 'calcada-meio', 'calcada-dir', 'trilha-dir-1', 'trilha-dir-2', 'piscina']);
    expect(caminho('porta', 'porta')).toEqual(['porta']);
    expect(caminho('porta', 'lugar-nenhum')).toEqual([]);
  });

  it('os ícones seguem a história: maleta no banco, chave para comprar, martelo da reforma, maca na clínica', () => {
    const cap1 = pontosDeInteresse({ capitulo: 1, feitas: 0, podeComprar: false, podeReformar: false });
    expect(cap1.find((p) => p.acao === 'atendimentos')?.icone).toBe('hud-maleta');
    expect(cap1.some((p) => p.acao === 'reforma' || p.acao === 'comprar')).toBe(false);
    const cap2 = pontosDeInteresse({ capitulo: 2, feitas: 0, podeComprar: true, podeReformar: false });
    expect(cap2.some((p) => p.acao === 'comprar')).toBe(true);
    const cap3 = pontosDeInteresse({ capitulo: 3, feitas: 3, podeComprar: false, podeReformar: true });
    const martelo = cap3.find((p) => p.acao === 'reforma')!;
    expect(martelo.rotulo).toBe(TAREFAS_REFORMA[3].nome);
    expect(martelo.alerta).toBe(true);
    expect(cap3.find((p) => p.acao === 'atendimentos')?.ancora).toBe('icone-clinica');
    expect(cap3.some((p) => p.id === 'piscina')).toBe(false);
    const cap4 = pontosDeInteresse({ capitulo: 4, feitas: N, podeComprar: false, podeReformar: false });
    expect(cap4.find((p) => p.id === 'piscina')?.trancado).toBe(true);
    expect(cap4.find((p) => p.acao === 'combina')?.ancora).toBe('icone-parquinho');
    expect(cap4.some((p) => p.acao === 'reforma')).toBe(false);
    for (const lista of [cap1, cap2, cap3, cap4]) for (const p of lista) expect(PONTOS[p.ancora], p.ancora).toBeDefined();
  });

  it('a reforma feita no tabuleiro fica esperando para aparecer no mapa', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.clinicaComprada = true;
    g.state.patinhas = 100;
    expect(g.revelacaoPendente()).toBeNull();
    g.renovate();
    g.renovate();
    expect(g.revelacaoPendente()).toBe(1);
    g.marcarRevelado();
    expect(g.revelacaoPendente()).toBe(2);
    g.marcarRevelado();
    g.marcarRevelado();
    expect(g.revelacaoPendente()).toBeNull();
    expect(g.state.mundoVisto).toBe(2);
    expect(g.estadoMundo()).toEqual({ capitulo: 3, feitas: 2, podeComprar: false, podeReformar: true });
  });

  it('save v6 troca as tarefas antigas da fachada pelas novas e não repete a revelação', () => {
    const v6: any = { ...Game.newState(0), version: 6, clinicaComprada: true, reforma: ['lixo', 'janelas', 'porta'] };
    delete v6.mundoVisto;
    const s = migrate(v6)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.reforma).toEqual(TAREFAS_REFORMA.slice(0, 3).map((t) => t.id));
    expect(s.mundoVisto).toBe(3);
    const g = new Game(s, fixo, 0);
    expect(g.nextRenovation()?.id).toBe('parquinho');
    expect(g.revelacaoPendente()).toBeNull();
    expect(Game.newState(0).mundoVisto).toBe(0);
    expect(BALANCE.clinicPrice).toBeGreaterThan(0);
  });
});

describe('câmera do mini mundo', () => {
  const area = { x: 100, y: -50, w: 1500, h: 1600 };
  it('não deixa a tela passar da área da cidade', () => {
    expect(limitarCamera(-500, -500, area, 720, 1280)).toEqual({ x: 100, y: -50 });
    expect(limitarCamera(5000, 5000, area, 720, 1280)).toEqual({ x: 880, y: 270 });
    expect(limitarCamera(400, 100, area, 720, 1280)).toEqual({ x: 400, y: 100 });
  });
  it('centraliza quando a área é menor que a tela', () => {
    expect(limitarCamera(0, 999, { x: 0, y: 0, w: 2000, h: 1000 }, 720, 1280)).toEqual({ x: 0, y: -140 });
  });
  it('a área da câmera cabe dentro do mapa renderizado', () => {
    expect(AREA_CAMERA.x).toBeGreaterThanOrEqual(0);
    expect(AREA_CAMERA.x + AREA_CAMERA.w).toBeLessThanOrEqual(TAMANHO_MAPA.w);
  });
});

describe('trânsito do mini mundo', () => {
  it('sabe o sentido pela altura na tela', () => {
    expect(sentido({ y: 100 }, { y: 400 })).toBe('desce');
    expect(sentido({ y: 400 }, { y: 100 })).toBe('sobe');
  });
  it('só usa figurantes com os dois sentidos renderizados', () => {
    const tem = new Set(['carro-1-desce', 'carro-1-sobe', 'carro-2-desce']);
    expect(figurantes(['carro-1', 'carro-2', 'carro-3'], (n) => tem.has(n))).toEqual(['carro-1']);
  });
});
