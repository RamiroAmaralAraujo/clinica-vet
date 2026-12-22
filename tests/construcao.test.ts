import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import {
  centroNaTela, encaixar, gradeDaTela, naFrente, pegada, profundidadeDeQuemAnda, profundidades, sobrepoe, telaDaGrade, type Pegada,
} from '../src/core/construcao';
import { migrate } from '../src/core/save';
import { BRINDE_DA_TAREFA, COLUNAS, LINHAS, OBJETOS, OBRA_DA_TAREFA, objeto, type Giro } from '../src/data/construcao';
import { ARTE_OBJETOS } from '../src/data/construcaoArte';
import { TAREFAS_REFORMA } from '../src/data/reforma';

const fixo = () => 0;
const IMAGENS = import.meta.glob('../public/assets/mundo/obj-*.webp');
const N = TAREFAS_REFORMA.length;
const preco = (id: string) => objeto(id)!.preco;

/** Jogo no capítulo 3 (ou 4), com `feitas` tarefas já mostradas no mapa. */
function jogo(feitas = 1, moedas = 1000) {
  const g = new Game(undefined, fixo, 0);
  g.state.clinicaComprada = true;
  for (let k = 0; k < feitas; k++) {
    g.state.reforma.push(TAREFAS_REFORMA[k].id);
    g.marcarRevelado();
  }
  g.state.coins = moedas;
  return g;
}

/** Nenhum par de objetos da mesma camada divide casa e ninguém sai do terreno. */
function terrenoValido(g: Game) {
  const its = g.construcao.s.itens;
  its.forEach((a, i) => {
    const p = g.construcao.pegadaDe(a);
    expect(p.x >= 0 && p.y >= 0 && p.x + p.w <= COLUNAS && p.y + p.h <= LINHAS, a.tipo).toBe(true);
    for (const b of its.slice(i + 1)) {
      if (!!objeto(a.tipo)!.piso === !!objeto(b.tipo)!.piso) expect(sobrepoe(p, g.construcao.pegadaDe(b)), `${a.tipo} x ${b.tipo}`).toBe(false);
    }
  });
}

describe('grade e pegada', () => {
  it('um quarto de volta troca largura por fundo', () => {
    const banco = objeto('banco')!;
    expect(pegada(banco, { x: 3, y: 4, giro: 0 })).toEqual({ x: 3, y: 4, w: 2, h: 1 });
    expect(pegada(banco, { x: 3, y: 4, giro: 1 })).toEqual({ x: 3, y: 4, w: 1, h: 2 });
  });

  it('converte grade em tela e volta', () => {
    for (const [x, y] of [[0, 0], [18, 16], [7.3, 2.9]]) {
      const t = telaDaGrade(x, y);
      const v = gradeDaTela(t.x, t.y);
      expect(v.x).toBeCloseTo(x, 6);
      expect(v.y).toBeCloseTo(y, 6);
    }
  });

  it('encaixa sempre dentro do terreno', () => {
    expect(encaixar({ x: -5, y: 99 }, 3, 3)).toEqual({ x: 0, y: LINHAS - 3 });
    expect(encaixar({ x: 4.5, y: 4.5 }, 3, 3)).toEqual({ x: 3, y: 3 });
  });

  it('toda pegada e todo giro têm imagem', () => {
    for (const o of OBJETOS) for (const g of o.giros) {
      for (const n of o.id === 'clinica' ? ['clinica-velha', 'clinica-nova'] : [o.id]) {
        expect(ARTE_OBJETOS[`${n}-${g}`], `${n}-${g}`).toBeDefined();
        expect(`../public/assets/mundo/obj-${n}-${g}.webp` in IMAGENS, `${n}-${g}`).toBe(true);
      }
    }
  });
});

describe('ordem de desenho', () => {
  it('quem está mais perto da câmera fica na frente, mesmo com objetos grandes', () => {
    const grande: Pegada = { x: 5, y: 5, w: 9, h: 6 };
    const frente: Pegada = { x: 12, y: 4, w: 1, h: 1 };
    const atras: Pegada = { x: 5, y: 11, w: 1, h: 1 };
    const esquerda: Pegada = { x: 4, y: 9, w: 1, h: 1 };
    const [g, f, a, e] = profundidades([grande, frente, atras, esquerda]);
    expect(f).toBeGreaterThan(g);
    expect(e).toBeGreaterThan(g);
    expect(a).toBeLessThan(g);
  });

  it('num terreno cheio, nenhum par sai trocado', () => {
    const g = jogo(N);
    g.state.construcao = migrate({ ...Game.newState(0), version: 8, clinicaComprada: true, reforma: TAREFAS_REFORMA.map((t) => t.id), mundoVisto: N })!.construcao;
    const ps = g.construcao.s.itens.filter((i) => !objeto(i.tipo)!.piso).map((i) => g.construcao.pegadaDe(i));
    expect(ps.length).toBeGreaterThan(20);
    const d = profundidades(ps);
    ps.forEach((a, i) => ps.forEach((b, j) => {
      if (i !== j && naFrente(a, b)) expect(d[i]).toBeGreaterThan(d[j]);
    }));
  });

  it('quem anda passa na frente e atrás da clínica', () => {
    const p: Pegada = { x: 5, y: 3, w: 9, h: 6 };
    const prof = profundidades([p])[0];
    for (const x of [5.5, 9, 13.5]) {
      expect(profundidadeDeQuemAnda(telaDaGrade(x, 2.5), [{ p, prof }])).toBeGreaterThan(prof);
      expect(profundidadeDeQuemAnda(telaDaGrade(x, 9.5), [{ p, prof }])).toBeLessThan(prof);
    }
    expect(centroNaTela(p).y).toBeGreaterThan(0);
  });
});

describe('modo construção', () => {
  it('o terreno começa vazio, só com a clínica', () => {
    const g = new Game(undefined, fixo, 0);
    expect(g.construcao.s.itens.map((i) => i.tipo)).toEqual(['clinica']);
    expect(g.construcao.aberta()).toBe(false);
    expect(jogo(1).construcao.aberta()).toBe(true);
  });

  it('comprar cobra, ocupa as casas e não deixa pôr outro em cima', () => {
    const g = jogo(1, preco('arbusto') + preco('laje') + preco('flores'));
    const r = g.construcao.comprar('arbusto', { x: 0, y: 8, giro: 0 });
    expect(r.ok).toBe(true);
    const resto = preco('laje') + preco('flores');
    expect(g.state.coins).toBe(resto);
    expect(g.construcao.comprar('arbusto', { x: 0, y: 8, giro: 0 })).toEqual({ ok: false, motivo: 'lugar' });
    expect(g.construcao.comprar('arbusto', { x: 18, y: 8, giro: 0 })).toEqual({ ok: false, motivo: 'lugar' });
    expect(g.state.coins).toBe(resto);
    // piso cabe embaixo do arbusto
    expect(g.construcao.comprar('laje', { x: 0, y: 8, giro: 0 }).ok).toBe(true);
    expect(g.construcao.comprar('flores', { x: 1, y: 8, giro: 0 }).ok).toBe(true);
    expect(g.state.coins).toBe(0);
    expect(g.construcao.comprar('arbusto', { x: 3, y: 8, giro: 0 })).toEqual({ ok: false, motivo: 'moedas' });
  });

  it('a história libera os objetos aos poucos', () => {
    const g = jogo(1);
    expect(g.construcao.comprar('banco', { x: 0, y: 8, giro: 0 })).toEqual({ ok: false, motivo: 'trancado' });
    expect(g.construcao.loja('praca').find((o) => o.def.id === 'banco')).toMatchObject({ liberado: false, falta: 'Reforma: Banco na calçada' });
    expect(jogo(2).construcao.liberado('banco')).toBe(true);
    const fim = jogo(N);
    expect(fim.chapter()).toBe(4);
    expect(fim.construcao.liberado('mesa')).toBe(true);
    expect(fim.construcao.liberado('fonte')).toBe(false);
    expect(fim.construcao.loja('praca').find((o) => o.def.id === 'fonte')?.falta).toBe('Faltam 10 atendimentos');
    fim.state.ordersCompleted += 10;
    expect(fim.construcao.liberado('fonte')).toBe(true);
    for (const o of OBJETOS) if (o.libera.reforma) expect(o.libera.reforma).toBeLessThanOrEqual(N);
  });

  it('parquinho e piscina vêm da reforma, não da loja', () => {
    const g = jogo(3);
    expect(g.construcao.loja('pets').some((o) => o.def.id === 'parquinho' && !o.liberado)).toBe(true);
    const h = jogo(5);
    expect(h.construcao.primeiro('parquinho')).toBeDefined();
    expect(h.construcao.loja('pets').some((o) => o.def.unico)).toBe(false);
    expect(h.construcao.comprar('piscina', { x: 0, y: 0, giro: 0 })).toEqual({ ok: false, motivo: 'trancado' });
    expect(h.construcao.vender(h.construcao.primeiro('piscina')!.id)).toBe(0);
    expect(h.construcao.guardar(h.construcao.primeiro('piscina')!.id)).toBe(true);
    expect(h.construcao.s.guardados.piscina).toBe(1);
  });

  it('a clínica muda de lugar e gira, mas não sai do terreno', () => {
    const g = jogo(1);
    const id = g.construcao.primeiro('clinica')!.id;
    expect(g.construcao.mover(id, { x: 0, y: 10, giro: 0 })).toBe(true);
    expect(g.construcao.mover(id, { x: 12, y: 0, giro: 3 })).toBe(true);
    expect(g.construcao.mover(id, { x: 13, y: 0, giro: 3 })).toBe(false);
    expect(g.construcao.mover(id, { x: 0, y: 0, giro: 1 })).toBe(false); // sem imagem desse lado
    expect(g.construcao.guardar(id)).toBe(false);
    expect(g.construcao.vender(id)).toBe(0);
  });

  it('girar passa por todos os giros e volta ao começo, sempre dentro do terreno', () => {
    const g = jogo(1);
    for (const o of OBJETOS) {
      let l = { x: 6, y: 5, giro: o.giros[0] as Giro };
      const ini = l;
      const vistos = o.giros.map(() => (l = g.construcao.girado(o.id, l)).giro);
      expect(new Set(vistos).size).toBe(o.giros.length);
      expect(l, o.id).toEqual(ini);
    }
  });

  it('guardar é de graça e vender devolve metade', () => {
    const g = jogo(2, 200);
    const metade = Math.floor(preco('flores') / 2);
    const antes = g.construcao.s.guardados.flores ?? 0;
    const r = g.construcao.comprar('flores', { x: 0, y: 9, giro: 0 });
    if (!r.ok) throw new Error('não comprou');
    g.construcao.guardar(r.id);
    expect(g.construcao.s.guardados.flores).toBe(antes + 1);
    const id = g.construcao.colocarGuardado('flores', { x: 0, y: 9, giro: 0 })!;
    expect(g.construcao.s.guardados.flores ?? 0).toBe(antes);
    expect(g.state.coins).toBe(200 - preco('flores'));
    expect(g.construcao.vender(id)).toBe(metade);
    expect(g.state.coins).toBe(200 - preco('flores') + metade);
  });

  it('desfazer volta compra, venda e mudança de lugar, com as moedas', () => {
    const g = jogo(1, 500);
    const inicio = JSON.stringify(g.construcao.s.itens);
    const r = g.construcao.comprar('arbusto', { x: 0, y: 9, giro: 0 });
    if (!r.ok) throw new Error('não comprou');
    g.construcao.mover(r.id, { x: 2, y: 9, giro: 0 });
    g.construcao.vender(r.id);
    expect(g.state.coins).toBe(500 - preco('arbusto') / 2);
    g.construcao.desfazer();
    expect(g.state.coins).toBe(500 - preco('arbusto'));
    expect(g.construcao.item(r.id)).toMatchObject({ x: 2, y: 9 });
    g.construcao.desfazer();
    expect(g.construcao.item(r.id)).toMatchObject({ x: 0, y: 9 });
    g.construcao.desfazer();
    expect(g.state.coins).toBe(500);
    expect(JSON.stringify(g.construcao.s.itens)).toBe(inicio);
    expect(g.construcao.desfazer()).toBe(false);
  });

  it('a obra da reforma procura outro lugar se o jogador ocupou o dela, e sem espaço vai para os guardados', () => {
    const g = jogo(3);
    const alvo = OBRA_DA_TAREFA.parquinho[0];
    g.construcao.comprar('arbusto', { x: alvo.x + 1, y: alvo.y + 1, giro: 0 });
    g.state.reforma.push('parquinho');
    expect(g.marcarRevelado()).toHaveLength(1);
    terrenoValido(g);
    const h = jogo(4, 1e6);
    for (let y = 0; y < LINHAS; y += 2) for (let x = 0; x < COLUNAS; x++) h.construcao.comprar('arbusto', { x, y, giro: 0 });
    h.state.reforma.push('piscina');
    expect(h.marcarRevelado()).toEqual([]);
    expect(h.construcao.s.guardados.piscina).toBe(1);
  });

  it('os brindes das tarefas existem no catálogo', () => {
    for (const b of Object.values(BRINDE_DA_TAREFA)) for (const t of Object.keys(b)) expect(objeto(t), t).toBeDefined();
  });
});

describe('caminho da Fabrine', () => {
  it('desvia da clínica e não corta quina', () => {
    const g = jogo(1);
    const rota = g.construcao.caminho({ x: 9, y: -1 }, { x: 9, y: 10 });
    expect(rota[0]).toEqual({ x: 9, y: -1 });
    expect(rota.at(-1)).toEqual({ x: 9, y: 10 });
    const c = g.construcao.pegadaDe(g.construcao.primeiro('clinica')!);
    rota.slice(1).forEach((p, i) => {
      const a = rota[i];
      for (let t = 0; t <= 1; t += 0.05) {
        const x = a.x + (p.x - a.x) * t + 0.5;
        const y = a.y + (p.y - a.y) * t + 0.5;
        expect(x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h).toBe(false);
      }
    });
  });

  it('prefere o piso', () => {
    const g = jogo(1);
    for (let y = 0; y < 12; y++) g.construcao.comprar('laje', { x: 1, y, giro: 0 });
    const rota = g.construcao.caminho({ x: 0, y: -1 }, { x: 0, y: 12 });
    expect(rota.some((p) => p.x === 1)).toBe(true);
  });

  it('lugar cercado: para na casa livre mais perto', () => {
    const g = jogo(1);
    for (const [x, y] of [[1, 9], [1, 10], [1, 11], [2, 9], [2, 11], [3, 9], [3, 10], [3, 11]]) g.construcao.comprar('cerca', { x, y, giro: 0 });
    const fim = g.construcao.caminho({ x: 9, y: -1 }, { x: 2, y: 10 }).at(-1)!;
    expect(Math.hypot(fim.x - 2, fim.y - 10)).toBe(2);
  });
});

describe('save da construção', () => {
  const antigo = (feitas: number, visto = feitas): any => {
    const s: any = { ...Game.newState(0), version: 8, clinicaComprada: true, reforma: TAREFAS_REFORMA.slice(0, feitas).map((t) => t.id), mundoVisto: visto };
    delete s.construcao;
    return s;
  };

  it('quem já reformou mantém tudo o que o mapa mostrava', () => {
    for (let k = 0; k <= N; k++) {
      const g = new Game(migrate(antigo(k))!, fixo, 0);
      expect(g.state.version).toBe(SAVE_VERSION);
      const tem = (t: string) => g.construcao.s.itens.filter((i) => i.tipo === t).length;
      expect(tem('clinica')).toBe(1);
      expect([tem('banco'), tem('casinha'), tem('parquinho'), tem('piscina')], `${k} tarefas`).toEqual([k >= 2, k >= 3, k >= 4, k >= 5].map(Number));
      expect(tem('arvore') + tem('arvore-alta')).toBe(k >= 6 ? 10 : 0);
      expect(tem('arbusto')).toBe(k >= 6 ? 8 : 0);
      expect(g.construcao.s.guardados).toEqual({});
      terrenoValido(g);
    }
  });

  it('tarefa feita que o mapa ainda não mostrou entra só na hora da revelação', () => {
    const g = new Game(migrate(antigo(4, 3))!, fixo, 0);
    expect(g.construcao.primeiro('parquinho')).toBeUndefined();
    expect(g.marcarRevelado()).toHaveLength(1);
    expect(g.construcao.primeiro('parquinho')).toBeDefined();
  });

  it('save v9 volta igual e objeto inválido não quebra o jogo', () => {
    const g = jogo(3);
    g.construcao.comprar('arbusto', { x: 0, y: 5, giro: 0 });
    const copia = JSON.parse(JSON.stringify(g.state));
    expect(new Game(migrate(copia)!, fixo, 0).construcao.s).toEqual(g.construcao.s);
    const ruim = JSON.parse(JSON.stringify(g.state));
    ruim.construcao.itens = [{ id: 1, tipo: 'nave', x: 0, y: 0, giro: 0 }, { id: 2, tipo: 'banco', x: 99, y: 0, giro: 0 }];
    const h = new Game(migrate(ruim)!, fixo, 0);
    expect(h.construcao.s.itens.map((i) => i.tipo)).toEqual(['clinica']);
    expect(h.construcao.s.guardados.banco).toBe(1);
  });
});
