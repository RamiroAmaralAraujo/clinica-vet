import { describe, expect, it } from 'vitest';
import { COR_CAIXA, COR_REMEDIO, Combina, Fase, contarMapa, faseAtual, multiplicadorDaCascata, progressoAposVitoria, type Peca } from '../src/core/combina';
import { seeded } from '../src/core/rng';
import { FASES } from '../src/data/combina';

// Cores 0..4. Grades pequenas escritas à mão; as peças novas que caem vêm do sorteio com semente.
const rng = () => seeded(7);

function cores(j: Combina) {
  return j.grade.map((l) => l.map((p) => (p ? p.cor : null)));
}

describe('Combina Pet: regras', () => {
  it('grade inicial não tem combinação pronta e tem pelo menos uma jogada', () => {
    for (let s = 1; s <= 30; s++) {
      const j = new Combina({ linhas: 8, colunas: 8, cores: 6, rng: seeded(s) });
      expect(j.encontrarGrupos()).toHaveLength(0);
      expect(j.temJogada()).toBe(true);
    }
  });

  it('troca que não combina nada é recusada e a grade fica igual', () => {
    const j = Combina.deCores(
      [
        [0, 1, 2],
        [1, 2, 3],
        [3, 4, 0],
      ],
      5,
      rng(),
    );
    const antes = cores(j);
    expect(j.trocar({ r: 0, c: 0 }, { r: 0, c: 1 })).toBeNull();
    expect(cores(j)).toEqual(antes);
    expect(j.trocar({ r: 0, c: 0 }, { r: 2, c: 2 })).toBeNull(); // não são vizinhas
  });

  it('três iguais somem, o que está em cima cai e nascem peças novas', () => {
    const j = Combina.deCores(
      [
        [3, 4, 3],
        [0, 2, 0],
        [1, 0, 1],
      ],
      5,
      rng(),
    );
    const res = j.trocar({ r: 1, c: 1 }, { r: 2, c: 1 })!; // o 0 de baixo sobe: linha do meio vira 0 0 0
    expect(res).not.toBeNull();
    const p = res.passos[0];
    expect(p.removidas.map((x) => x.pos)).toEqual(
      expect.arrayContaining([
        { r: 1, c: 0 },
        { r: 1, c: 1 },
        { r: 1, c: 2 },
      ]),
    );
    expect(p.quedas.length).toBe(3); // a linha de cima desce uma casa
    expect(p.novas.length).toBe(3);
    expect(p.pontos).toBeGreaterThan(0);
    expect(j.grade.flat().every((x) => x !== null)).toBe(true);
  });

  it('4 em linha cria peça de linha onde a peça foi solta', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4, 1],
        [0, 0, 4, 0, 2],
        [2, 3, 0, 1, 3],
      ],
      5,
      rng(),
    );
    const res = j.trocar({ r: 2, c: 2 }, { r: 1, c: 2 })!; // o 0 sobe e fecha 0 0 0 0
    const criada = res.passos[0].criadas[0];
    expect(criada.peca.especial).toBe('linhaV');
    expect(criada.pos).toEqual({ r: 1, c: 2 });
  });

  it('5 em linha cria o novelo arco-íris, e L/T cria bomba', () => {
    const cinco = Combina.deCores(
      [
        [1, 2, 3, 4, 1, 2],
        [0, 0, 3, 0, 0, 4],
        [2, 3, 0, 1, 3, 1],
      ],
      5,
      rng(),
    );
    const r5 = cinco.trocar({ r: 2, c: 2 }, { r: 1, c: 2 })!;
    expect(r5.passos[0].criadas[0].peca.especial).toBe('arcoiris');

    // L/T: coluna 0 0 0 e linha 0 0 0 dividindo a casa (2,0)
    const t = Combina.deCores(
      [
        [0, 2, 3, 4],
        [0, 3, 4, 1],
        [2, 0, 0, 3],
        [0, 4, 1, 3],
      ],
      5,
      rng(),
    );
    const rT = t.trocar({ r: 3, c: 0 }, { r: 2, c: 0 })!; // 0 sobe para (2,0): coluna 0 0 0 e linha 0 0 0
    expect(rT.passos[0].criadas[0].peca.especial).toBe('bomba');
  });

  it('peça de linha atingida limpa a linha inteira', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4, 1],
        [0, 0, 2, 3, 4],
        [2, 3, 0, 1, 3],
      ],
      5,
      rng(),
    );
    (j.grade[1][0] as Peca).especial = 'linhaH';
    const res = j.trocar({ r: 2, c: 2 }, { r: 1, c: 2 })!; // 0 0 0 na linha do meio, com a especial junto
    const p = res.passos[0];
    expect(p.ativadas.some((a) => a.peca.especial === 'linhaH')).toBe(true);
    expect(p.removidas.filter((x) => x.pos.r === 1)).toHaveLength(5);
  });

  it('novelo trocado com uma peça leva todas daquela cor', () => {
    const j = Combina.deCores(
      [
        [1, 2, 1, 4],
        [-1, 1, 3, 1],
        [2, 3, 4, 2],
      ],
      5,
      rng(),
    );
    const res = j.trocar({ r: 1, c: 0 }, { r: 1, c: 1 })!;
    const sumiram = res.passos[0].removidas.filter((x) => x.peca.cor === 1);
    expect(sumiram).toHaveLength(4);
    expect(res.passos[0].ativadas[0].peca.especial).toBe('arcoiris');
  });

  it('duas bombas trocadas explodem um quadrado 5x5', () => {
    const j = new Combina({ linhas: 7, colunas: 7, cores: 5, rng: seeded(3) });
    j.grade[3][3] = { id: 900, cor: 0, especial: 'bomba' };
    j.grade[3][4] = { id: 901, cor: 1, especial: 'bomba' };
    const res = j.trocar({ r: 3, c: 3 }, { r: 3, c: 4 })!;
    expect(res.passos[0].removidas.length).toBeGreaterThanOrEqual(25);
  });

  it('a fase conta jogadas, peças coletadas, vitória e estrelas', () => {
    const def = { ...FASES[0], jogadas: 2, objetivos: [{ tipo: 'coletar' as const, cor: 0, qtd: 5 }] };
    const f = new Fase(def);
    const j = new Combina({ linhas: 8, colunas: 8, cores: def.cores, rng: seeded(11) });
    const [a, b] = j.dica()!;
    f.registrar(j.trocar(a, b)!);
    expect(f.jogadas).toBe(1);
    expect(f.pontos).toBeGreaterThan(0);
    expect(f.coletadas.reduce((x, y) => x + y, 0)).toBeGreaterThanOrEqual(3);
    f.coletadas[0] = 999;
    expect(f.venceu()).toBe(true);
    expect(f.estrelas(99999)).toBe(3);
    const g = new Fase({ ...def, jogadas: 0 });
    expect(g.perdeu()).toBe(true);
  });

  it('partidas longas nunca deixam buracos nem travam sem jogada', () => {
    const j = new Combina({ linhas: 8, colunas: 8, cores: 6, rng: seeded(99) });
    for (let i = 0; i < 150; i++) {
      const d = j.dica();
      expect(d).not.toBeNull();
      const res = j.trocar(d![0], d![1]);
      expect(res).not.toBeNull();
      expect(j.grade.flat().every((x) => x !== null)).toBe(true);
      expect(j.encontrarGrupos()).toHaveLength(0);
    }
  });

  it('vencer dá pelo menos 1 estrela e libera a próxima fase', () => {
    const def = { ...FASES[0], objetivos: [{ tipo: 'coletar' as const, cor: 0, qtd: 5 }] };
    const f = new Fase({ ...def, jogadas: 5 });
    expect(f.estrelasDaVitoria()).toBe(0); // ainda não venceu
    f.coletadas[0] = 999;
    f.jogadas = 0;
    expect(f.estrelasDaVitoria()).toBe(1); // venceu com poucos pontos
    f.pontos = def.estrelas[1];
    expect(f.estrelasDaVitoria()).toBe(2);

    let p = { nivel: 1, estrelas: [] as number[] };
    p = progressoAposVitoria(p, 1, 2, 10);
    expect(p).toEqual({ nivel: 2, estrelas: [2] });
    p = progressoAposVitoria(p, 1, 1, 10); // rejogar com menos estrelas não piora
    expect(p).toEqual({ nivel: 2, estrelas: [2] });
    p = progressoAposVitoria(p, 2, 3, 10);
    expect(p).toEqual({ nivel: 3, estrelas: [2, 3] });
    expect(faseAtual(p, 10)).toBe(3);
    p = progressoAposVitoria({ nivel: 10, estrelas: [] }, 10, 3, 10);
    expect(p.nivel).toBe(11);
    expect(faseAtual(p, 10)).toBe(10); // zerou: continua na última
  });

  it('todas as fases têm objetivos e estrelas em ordem', () => {
    FASES.forEach((f, i) => {
      expect(f.numero).toBe(i + 1);
      expect(f.objetivos.length).toBeGreaterThan(0);
      expect(f.estrelas[0]).toBeLessThan(f.estrelas[1]);
      expect(f.estrelas[1]).toBeLessThan(f.estrelas[2]);
      for (const o of f.objetivos) if (o.tipo === 'coletar') expect(o.cor).toBeLessThan(f.cores);
      if (f.mapa) {
        expect(f.mapa).toHaveLength(8);
        for (const linha of f.mapa) expect(linha).toHaveLength(8);
        const n = contarMapa(f.mapa);
        for (const o of f.objetivos) {
          if (o.tipo === 'gelatina') expect(o.qtd).toBe(n.gelatina);
          if (o.tipo === 'caixas') expect(o.qtd).toBeLessThanOrEqual(n.caixas);
          if (o.tipo === 'travas') expect(o.qtd).toBeLessThanOrEqual(n.travas);
        }
      }
      for (const o of f.objetivos) if (o.tipo === 'remedios') expect(f.remedios ?? 0).toBeGreaterThanOrEqual(o.qtd);
    });
  });

  // ------------------------------------------------------------ mecânicas novas

  it('multiplicador de cascata cresce a cada cascata e para no máximo', () => {
    expect(multiplicadorDaCascata(1)).toBe(1);
    expect(multiplicadorDaCascata(2)).toBe(2);
    expect(multiplicadorDaCascata(5)).toBe(5);
    expect(multiplicadorDaCascata(30)).toBe(8);
    const j = new Combina({ linhas: 8, colunas: 8, cores: 4, rng: seeded(5) });
    for (let i = 0; i < 40; i++) {
      const [a, b] = j.dica()!;
      const res = j.trocar(a, b)!;
      res.passos.forEach((p) => expect(p.multiplicador).toBe(multiplicadorDaCascata(p.cascata)));
    }
  });

  it('peça no gelo não se mexe, combina e perde uma camada por acerto', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4],
        [0, 0, 2, 0],
        [2, 3, 0, 1],
      ],
      5,
      rng(),
    );
    const presa = j.grade[1][0] as Peca;
    Object.assign(presa, { trava: 'gelo', camadas: 2 });
    expect(j.trocar({ r: 1, c: 0 }, { r: 0, c: 0 })).toBeNull(); // presa não troca
    const res = j.trocar({ r: 2, c: 2 }, { r: 1, c: 2 })!; // 0 0 0 com a presa junto
    const p = res.passos[0];
    expect(p.travas).toHaveLength(1);
    expect(p.travas[0].restam).toBe(1);
    expect(j.grade[1][0]).toBe(presa); // continua no lugar
    expect(presa.trava).toBe('gelo');
  });

  it('grade solta a peça no primeiro acerto e a fase conta a trava aberta', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4],
        [0, 0, 2, 0],
        [2, 3, 0, 1],
      ],
      5,
      rng(),
    );
    Object.assign(j.grade[1][1]!, { trava: 'grade', camadas: 1 });
    const f = new Fase({ ...FASES[0], objetivos: [{ tipo: 'travas', qtd: 1 }] });
    const res = j.trocar({ r: 2, c: 2 }, { r: 1, c: 2 })!;
    f.registrar(res);
    expect(res.passos[0].travas[0].restam).toBe(0);
    expect(f.venceu()).toBe(true);
  });

  it('caixinha quebra com combinação ao lado e segura o que está em cima', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4],
        [COR_CAIXA, 3, 4, 1],
        [0, 0, 2, 0],
        [2, 3, 0, 1],
      ],
      5,
      rng(),
    );
    (j.grade[1][0] as Peca).camadas = 2;
    const res = j.trocar({ r: 3, c: 2 }, { r: 2, c: 2 })!; // 0 0 0 embaixo da caixinha
    const p = res.passos[0];
    expect(p.caixas).toEqual([expect.objectContaining({ pos: { r: 1, c: 0 }, restam: 1 })]);
    expect(j.grade[1][0]!.cor).toBe(COR_CAIXA);
    // a peça de cima da caixinha não caiu; embaixo dela nasceu peça no lugar
    expect(p.quedas.some((q) => q.peca.id === 1)).toBe(false);
    expect(p.novas.some((n) => n.para.r === 2 && n.para.c === 0 && n.surge)).toBe(true);
    expect(j.grade.flat().every((x) => x !== null)).toBe(true);
  });

  it('gelatina embaixo de peça que some perde uma camada', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4],
        [0, 0, 2, 0],
        [2, 3, 0, 1],
      ],
      5,
      rng(),
    );
    j.gelatina[1][0] = 1;
    j.gelatina[1][1] = 2;
    const f = new Fase({ ...FASES[0], objetivos: [{ tipo: 'gelatina', qtd: 2 }] });
    f.registrar(j.trocar({ r: 2, c: 2 }, { r: 1, c: 2 })!);
    expect(j.gelatina[1][0]).toBe(0);
    expect(j.gelatina[1][1]).toBe(1);
    expect(f.gelatinas).toBe(1);
    expect(f.venceu()).toBe(false);
  });

  it('mapa monta obstáculos, e remédio desce até embaixo e é entregue', () => {
    const mapa = ['...r....', '........', '..cc....', '.i..#...', 'gggggggg', '........', '........', '........'];
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(4), mapa, remedios: 2 });
    expect(contarMapa(mapa)).toEqual({ gelatina: 8, caixas: 2, travas: 2, remedios: 1 });
    expect(j.grade[0][3]!.cor).toBe(COR_REMEDIO);
    expect(j.grade[2][2]!.cor).toBe(COR_CAIXA);
    expect(j.grade[3][1]!.trava).toBe('gelo');
    expect(j.grade[3][4]!.trava).toBe('grade');
    expect(j.gelatinaRestante()).toBe(8);
    expect(j.encontrarGrupos()).toHaveLength(0);
    // joga até entregar os 2 remédios (ou acabar o limite)
    const f = new Fase({ numero: 1, jogadas: 400, cores: 5, objetivos: [{ tipo: 'remedios', qtd: 2 }], estrelas: [1, 2, 3], paciente: 'cao' });
    for (let i = 0; i < 400 && !f.venceu(); i++) {
      const d = j.dica();
      expect(d).not.toBeNull();
      f.registrar(j.trocar(d![0], d![1])!);
      expect(j.grade.flat().every((x) => x !== null)).toBe(true);
    }
    expect(f.remedios).toBe(2);
    expect(j.remediosNoTabuleiro()).toBe(0);
  });

  it('martelo acerta uma casa e troca livre troca sem precisar combinar', () => {
    const j = Combina.deCores(
      [
        [0, 1, 2, 3],
        [1, 2, 3, 0],
        [2, 3, 0, 1],
      ],
      4,
      rng(),
    );
    const alvo = j.grade[1][1]!;
    const m = j.martelo({ r: 1, c: 1 })!;
    expect(m.passos[0].removidas.map((x) => x.peca.id)).toContain(alvo.id);
    const a = j.grade[0][0]!;
    const b = j.grade[0][1]!;
    const t = j.trocaLivre({ r: 0, c: 0 }, { r: 0, c: 1 })!;
    expect(t).not.toBeNull();
    if (!t.passos.length) {
      expect(j.grade[0][0]).toBe(b);
      expect(j.grade[0][1]).toBe(a);
    }
    expect(j.grade.flat().every((x) => x !== null)).toBe(true);
    const f = new Fase({ ...FASES[0], jogadas: 3 });
    f.registrarFerramenta(m);
    expect(f.jogadas).toBe(3); // ferramenta não gasta jogada
    f.adicionarJogadas(5);
    expect(f.jogadas).toBe(8);
  });

  it('especiais escolhidas antes da fase vão para casas comuns', () => {
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(8) });
    const postas = j.colocarEspeciais(['linhaH', 'bomba', 'arcoiris']);
    expect(postas).toHaveLength(3);
    expect(postas.map((p) => j.peca(p.pos)!.especial)).toEqual(['linhaH', 'bomba', 'arcoiris']);
  });

  it('comemoração transforma as jogadas que sobraram em especiais que disparam até acabar', () => {
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(12) });
    const { transformadas, passos } = j.comemoracao(6);
    expect(transformadas).toHaveLength(6);
    expect(passos.length).toBeGreaterThan(0);
    expect(passos.reduce((s, p) => s + p.pontos, 0)).toBeGreaterThan(0);
    expect(j.grade.flat().some((p) => p?.especial)).toBe(false);
    expect(j.grade.flat().every((x) => x !== null)).toBe(true);
  });
});
