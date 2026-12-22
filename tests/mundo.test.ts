import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { afastarIcones, camadasVisiveis, caminhoDoCarro, choveAgora, figurantes, limitarCamera, luzDaHora, mudancaDaTarefa, paradaAtual, pontosDeInteresse, sentido, sortearElenco, TAMANHO_DO_ELENCO, telaInicial, cidadeDaHistoria } from '../src/core/mundo';
import { migrate } from '../src/core/save';
import { BALANCE } from '../src/data/balance';
import { casosDoCapitulo } from '../src/data/casos';
import { ESQUINAS, PARADAS } from '../src/data/domicilio';
import { CHAO } from '../src/data/construcaoArte';
import { OBRA_DA_TAREFA } from '../src/data/construcao';
import { ENFEITES } from '../src/data/enfeitesArte';
import { MATO } from '../src/data/mato';
import { AREA_CAMERA, CAMADAS, FOLHAS, MAPA, PONTOS } from '../src/data/mundoCamadas';
import { FOCO_DA_TAREFA, REGRAS_CAMADAS } from '../src/data/mundo';
import { TAREFAS_REFORMA } from '../src/data/reforma';

const fixo = () => 0;
const N = TAREFAS_REFORMA.length;

describe('Mini mundo', () => {
  it('começa seco e com mato alto e termina verde, com a van na rua', () => {
    const inicio = camadasVisiveis(0);
    expect(inicio).toContain('chao-seco');
    expect(inicio).toContain('mato');
    expect(inicio).not.toContain('van');
    const fim = camadasVisiveis(N);
    expect(fim).toContain('van');
    expect(fim).toContain('chao-verde');
    expect(fim).not.toContain('chao-seco');
    expect(fim).not.toContain('mato');
    expect(mudancaDaTarefa(N).entram).toContain('van');
  });

  it('cada tarefa de reforma tem para onde a câmera olhar: um objeto novo, um ponto do mapa ou a clínica', () => {
    for (const t of TAREFAS_REFORMA) expect(OBRA_DA_TAREFA[t.id] || PONTOS[FOCO_DA_TAREFA[t.id]] || t.id === 'fachada', t.id).toBeTruthy();
  });

  it('toda camada das regras foi renderizada', () => {
    for (const r of REGRAS_CAMADAS) if (r.camada !== 'mato') expect(CAMADAS[r.camada] ?? CHAO[r.camada], r.camada).toBeDefined();
    for (const m of MATO) expect(ENFEITES[`mato-${m.tipo}`]).toBeDefined();
  });

  it('todo ícone, em qualquer momento da história, tem ponta e destino no mapa', () => {
    for (const capitulo of [1, 2, 3, 4]) for (let feitas = 0; feitas <= N; feitas++) for (const sim of [false, true]) {
      for (const p of pontosDeInteresse({ capitulo, feitas, podeComprar: sim, podeReformar: sim })) {
        expect(PONTOS[p.ancora], `${p.id}: ancora ${p.ancora}`).toBeDefined();
        expect(PONTOS[p.destino], `${p.id}: destino ${p.destino}`).toBeDefined();
      }
    }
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
    expect(cap3.find((p) => p.acao === 'atendimentos')?.objeto).toBe('clinica');
    expect(cap3.some((p) => p.id === 'piscina')).toBe(false);
    const cap4 = pontosDeInteresse({ capitulo: 4, feitas: N, podeComprar: false, podeReformar: false });
    expect(cap4.find((p) => p.id === 'piscina')?.acao).toBe('pescaria');
    expect(cap4.find((p) => p.acao === 'combina')?.objeto).toBe('parquinho');
    expect(cap4.some((p) => p.acao === 'reforma')).toBe(false);
    for (const lista of [cap1, cap2, cap3, cap4]) for (const p of lista) expect(PONTOS[p.ancora], p.ancora).toBeDefined();
  });

  it('a reforma feita no tabuleiro fica esperando para aparecer no mapa', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.clinicaComprada = true;
    g.state.patinhas = 100;
    g.state.coins = 9999;
    expect(g.revelacaoPendente()).toBeNull();
    g.renovate();
    g.state.historia.casos.push('c3_prego'); // sem caso difícil esperando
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

describe('balões do mapa', () => {
  it('afasta os que caem no mesmo lugar e deixa os outros em paz', () => {
    const r = afastarIcones([{ x: 100, y: 100 }, { x: 100, y: 120 }, { x: 900, y: 100 }]);
    expect(Math.abs(r[0].x - r[1].x)).toBeGreaterThanOrEqual(169);
    expect(r[2]).toEqual({ x: 900, y: 100 });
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
    expect(AREA_CAMERA.x).toBeGreaterThanOrEqual(MAPA.x);
    expect(AREA_CAMERA.y).toBeGreaterThanOrEqual(MAPA.y);
    expect(AREA_CAMERA.y + AREA_CAMERA.h).toBeLessThanOrEqual(MAPA.y + MAPA.h);
    expect(AREA_CAMERA.x + AREA_CAMERA.w).toBeLessThanOrEqual(MAPA.x + MAPA.w);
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

  it('o elenco da cidade é variado, muda a cada sorteio e só usa gorro no Natal', () => {
    const folhas = Object.keys(FOLHAS);
    for (const natal of [false, true]) {
      const e = sortearElenco(folhas, natal);
      for (const k of Object.keys(TAMANHO_DO_ELENCO) as (keyof typeof e)[]) {
        expect(e[k], k).toHaveLength(TAMANHO_DO_ELENCO[k]);
        expect(new Set(e[k]).size).toBe(e[k].length);
        for (const n of e[k]) for (const s of ['desce', 'sobe']) expect(folhas).toContain(`${n}-${s}`);
      }
      expect(e.gente.some((n) => n.includes('-natal'))).toBe(natal);
    }
    const sorteios = new Set(Array.from({ length: 5 }, () => sortearElenco(folhas, false).carros.join()));
    expect(sorteios.size).toBeGreaterThan(1);
  });
});

describe('Capítulo 1: visitas de carro', () => {
  it('o jogo abre nas visitas e só passa para a cidade no capítulo 2', () => {
    expect(telaInicial(1)).toBe('domicilio');
    for (let c = 2; c <= 10; c++) expect(telaInicial(c)).toBe('mundo');
  });

  it('tem uma parada para cada caso do capítulo, e a última não sai do lugar', () => {
    const casas = casosDoCapitulo(1).length;
    expect(Object.keys(PARADAS)).toHaveLength(casas);
    expect([0, 3, 6].map((n) => paradaAtual(n, casas))).toEqual([0, 3, casas - 1]);
  });

  it('o carro segue a estrada: um trecho emenda no outro e termina na porta da parada', () => {
    const paradas = Object.values(PARADAS).map((p) => p.carro);
    expect(caminhoDoCarro(null, paradas[0])[0].de).toEqual(ESQUINAS[0]);
    paradas.slice(1).forEach((para, k) => {
      const t = caminhoDoCarro(paradas[k], para);
      expect(t[0].de).toEqual(paradas[k]);
      expect(t.at(-1)!.para).toEqual(para);
      for (let i = 1; i < t.length; i++) expect(t[i].de).toEqual(t[i - 1].para);
    });
  });
});

describe('hora e tempo na cidade', () => {
  it('de dia não tinge; à noite tinge e acende os postes', () => {
    expect(luzDaHora(12)).toBeNull();
    expect(luzDaHora(18)?.postes).toBe(true);
    expect(luzDaHora(6)?.postes).toBe(false);
    for (const h of [19, 23, 0, 4]) expect(luzDaHora(h)?.postes).toBe(true);
  });

  it('a chuva dura o período todo e cai mais no capítulo do apagão', () => {
    const quantas = (cap: number) => {
      let n = 0;
      for (let d = 1; d <= 28; d++) for (let h = 0; h < 24; h += 3) if (choveAgora(new Date(2026, 5, d, h, 10).getTime(), cap)) n++;
      return n / (28 * 8);
    };
    const inicio = new Date(2026, 5, 3, 9, 1).getTime();
    expect(choveAgora(inicio, 4)).toBe(choveAgora(inicio + 2.9 * 3_600_000, 4));
    expect(quantas(4)).toBeGreaterThan(0.04);
    expect(quantas(4)).toBeLessThan(0.25);
    expect(quantas(7)).toBeGreaterThan(0.35);
  });
});

describe('a cidade acompanha a história', () => {
  const em = (capitulo: number, atendidos = 0, completa = false) => cidadeDaHistoria({ capitulo, atendidos, completa });
  it('a Rede abre no 5, fecha na tosse, volta e muda de nome depois do final', () => {
    expect([4, 5, 6, 7, 10].map((c) => em(c).rede)).toEqual([null, 'rede-aberta', 'rede-fechada', 'rede-aberta', 'rede-aberta']);
    expect(em(10, 60, true).rede).toBe('rede-duque');
  });
  it('tenda, reboque, apagão e medalhas têm a sua hora', () => {
    expect([5, 6, 7].map((c) => em(c).toldo)).toEqual([false, true, false]);
    expect([7, 8, 9].map((c) => em(c).reboque)).toEqual([false, true, false]);
    expect([em(7, 5), em(7, 25), em(7, 40), em(8, 25)].map((x) => x.apagao)).toEqual([false, true, false, false]);
    expect([8, 9, 10].map((c) => em(c).medalhas)).toEqual([false, true, true]);
  });
});
