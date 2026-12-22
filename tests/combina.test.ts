import { describe, expect, it } from 'vitest';
import { COR_CAIXA, COR_LAMA, COR_REMEDIO, Combina, Fase, contarMapa, estadoDoMapa, faseAtual, totalDeEstrelas, multiplicadorDaCascata, progressoAposVitoria, type Peca } from '../src/core/combina';
import { seeded } from '../src/core/rng';
import { APERTO_DA_VOLTA, FASES, moedasDaFase, noEspelho, patinhasDaFase, PRIMEIRA_VOLTA } from '../src/data/combina';
import { RITMO } from '../src/data/combinaRitmo';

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
          if (o.tipo === 'espuma') {
            expect(n.espuma).toBeGreaterThan(0); // sem espuma no começo não há o que espalhar
            expect(o.qtd).toBeGreaterThan(n.espuma);
            expect(o.qtd).toBeLessThanOrEqual(64 - n.buracos);
          }
        }
      }
      for (const o of f.objetivos) if (o.tipo === 'remedios') expect(f.remedios ?? 0).toBeGreaterThanOrEqual(o.qtd);
      if (f.mapa) {
        // esteira fecha um circuito: cada seta aponta para outra casa de esteira, e cada casa recebe uma só
        const j = new Combina({ linhas: 8, colunas: 8, cores: f.cores, rng: seeded(1), mapa: f.mapa, portais: f.portais, relogio: f.relogio });
        const recebe = new Map<number, number>();
        for (const para of j.esteira.values()) {
          expect(j.esteira.has(para.r * 100 + para.c)).toBe(true);
          recebe.set(para.r * 100 + para.c, (recebe.get(para.r * 100 + para.c) ?? 0) + 1);
        }
        for (const n of recebe.values()) expect(n).toBe(1);
        expect(j.encontrarGrupos()).toHaveLength(0);
        expect(j.temJogada()).toBe(true);
      }
      for (const pt of f.portais ?? []) {
        expect(f.mapa?.[pt.de.r]?.[pt.de.c]).not.toBe('x');
        expect(f.mapa?.[pt.para.r]?.[pt.para.c]).not.toBe('x');
      }
      if (f.tempo) expect(f.tempo).toBeGreaterThan(0);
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

  it('combinar em cima da espuma espalha para a combinação toda; longe dela, não', () => {
    const cores = [
      [1, 2, 3, 4],
      [0, 0, 2, 0],
      [2, 3, 0, 1],
    ];
    const def = { ...FASES[0], objetivos: [{ tipo: 'espuma' as const, qtd: 3 }], mapa: ['....', 's...', '....'] };
    const troca = [{ r: 2, c: 2 }, { r: 1, c: 2 }] as const;
    const com = Combina.deCores(cores.map((l) => [...l]), 5, rng());
    com.espuma[1][0] = true;
    const f = new Fase(def);
    expect(f.falta(def.objetivos[0])).toBe(2);
    f.registrar(com.trocar(...troca)!);
    expect([0, 1, 2].every((c) => com.espuma[1][c])).toBe(true);
    expect(f.espuma).toBe(com.espuma.flat().filter(Boolean).length); // a conta da fase bate com o tabuleiro
    expect(f.venceu()).toBe(true);
    const sem = Combina.deCores(cores.map((l) => [...l]), 5, rng());
    sem.espuma[0][3] = true; // não encosta na combinação
    const res = sem.trocar(...troca)!;
    expect(res.passos[0].espumas).toEqual([]);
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
    expect(contarMapa(mapa)).toEqual({ gelatina: 8, caixas: 2, travas: 2, remedios: 1, lama: 0, pulgas: 0, espuma: 0, relogios: 0, buracos: 0 });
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

  // ------------------------------------------------------------ mecânicas 11 a 18

  it('quadrado 2x2 cria o peixinho, e o peixinho nada até um obstáculo', () => {
    const j = Combina.deCores(
      [
        [1, 2, 3, 4, 1],
        [0, 0, 2, 3, 4],
        [0, 1, 0, 4, 3],
        [2, 3, 4, 1, 2],
        [3, 4, 1, 2, COR_CAIXA],
      ],
      5,
      rng(),
    );
    // 0 desce para (2,1): forma o quadrado (1,0)(1,1)(2,0)(2,1)
    const res = j.trocar({ r: 2, c: 2 }, { r: 2, c: 1 })!;
    expect(res).not.toBeNull();
    const criada = res.passos[0].criadas[0];
    expect(criada.peca.especial).toBe('peixe');
    // o peixinho, quando dispara, vai direto na caixinha (único obstáculo)
    const pos = criada.pos;
    const m = j.martelo(pos)!;
    const nado = m.passos[0].peixes[0];
    expect(nado.para).toEqual({ r: 4, c: 4 });
    expect(m.passos[0].caixas[0].restam).toBe(0);
  });

  it('lama segura o que está em cima, sai com combinação ao lado e se espalha quando não é limpa', () => {
    const mapa = ['.....', '.....', 'l....', '.....', '.....'];
    let achouEspalho = false;
    for (let s = 1; s <= 20 && !achouEspalho; s++) {
      const j = new Combina({ linhas: 5, colunas: 5, cores: 5, rng: seeded(s), mapa });
      const f = new Fase({ numero: 1, jogadas: 30, cores: 5, objetivos: [{ tipo: 'lama', qtd: 1 }], estrelas: [1, 2, 3], paciente: 'cao', mapa });
      expect(j.grade[2][0]!.cor).toBe(COR_LAMA);
      expect(j.movel({ r: 2, c: 0 })).toBe(false);
      expect(f.lama).toBe(1);
      for (let k = 0; k < 30 && !f.venceu(); k++) {
        const d = j.dica()!;
        const res = j.trocar(d[0], d[1])!;
        const limpou = res.passos.some((p) => p.caixas.some((c) => c.peca.cor === COR_LAMA && c.restam === 0));
        const espalhou = res.passos.some((p) => p.lamas.length > 0);
        if (espalhou) achouEspalho = true;
        expect(limpou && espalhou).toBe(false); // limpou lama: não espalha
        f.registrar(res);
        expect(f.lama).toBe(j.lamaNoTabuleiro());
        for (const l of j.grade) for (const p of l) expect(p).not.toBeNull();
      }
    }
    expect(achouEspalho).toBe(true);
  });

  it('buracos ficam vazios e o resto do tabuleiro nunca fica sem peça', () => {
    const mapa = ['x......x', '........', '...xx...', '........', '........', 'x......x', '........', '..x..x..'];
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(3), mapa });
    expect(contarMapa(mapa).buracos).toBe(8);
    expect(j.encontrarGrupos()).toHaveLength(0);
    for (let k = 0; k < 80; k++) {
      const d = j.dica();
      expect(d).not.toBeNull();
      j.trocar(d![0], d![1]);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) expect(j.grade[r][c] === null).toBe(mapa[r][c] === 'x');
    }
  });

  it('portal: o que cai no fundo de uma coluna sai no alto de outra', () => {
    // coluna 0 só tem 2 casas (as de baixo são buraco) e o portal leva para a coluna 2
    const mapa = ['...', '...', 'x..', 'x..'];
    const j = new Combina({ linhas: 4, colunas: 3, cores: 5, rng: seeded(9), mapa, portais: [{ de: { r: 1, c: 0 }, para: { r: 0, c: 2 } }] });
    expect(j.topos()).toEqual([{ r: 0, c: 0 }, { r: 0, c: 1 }]);
    expect(j.fundos()).toEqual([{ r: 3, c: 2 }, { r: 3, c: 1 }]);
    // martelo no fundo da coluna 2: tudo desce, e a peça de (1,0) passa pelo portal
    const de10 = j.grade[1][0]!;
    const m = j.martelo({ r: 3, c: 2 })!;
    const q = m.passos[0].quedas.find((x) => x.peca.id === de10.id)!;
    expect(q.de).toEqual({ r: 1, c: 0 });
    expect(q.para).toEqual({ r: 0, c: 2 });
    expect(q.porPortal).toBe(true);
    expect(j.grade.flat().filter((p) => p === null)).toHaveLength(2);
  });

  it('esteira anda uma casa depois de cada jogada', () => {
    const mapa = ['........', '........', '........', '>>>>>>>v', '^<<<<<<<', '........', '........', '........'];
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(21), mapa });
    expect(j.esteira.size).toBe(16);
    const d = j.dica()!;
    const res = j.trocar(d[0], d[1])!;
    const passoEsteira = res.passos.find((p) => p.esteira.length);
    expect(passoEsteira?.esteira).toHaveLength(16);
    for (const m of passoEsteira!.esteira) expect(Math.abs(m.de.r - m.para.r) + Math.abs(m.de.c - m.para.c)).toBe(1);
    expect(j.grade.flat().every((p) => p !== null)).toBe(true);
  });

  it('bomba-relógio conta as jogadas e acaba a fase se chegar a zero', () => {
    const mapa = ['........', '........', '........', '...t....', '........', '........', '........', '........'];
    const def = { numero: 1, jogadas: 20, cores: 6, objetivos: [{ tipo: 'pontos' as const, valor: 999999 }], estrelas: [1, 2, 3] as [number, number, number], paciente: 'cao', mapa, relogio: { jogadas: 3 } };
    const j = new Combina({ linhas: 8, colunas: 8, cores: 6, rng: seeded(2), mapa, relogio: def.relogio });
    const f = new Fase(def);
    const bomba = j.grade[3][3]!;
    expect(bomba.relogio).toBe(3);
    let jogadas = 0;
    while (!f.perdeu() && jogadas < 20) {
      // evita a bomba: joga longe dela
      const d = j.dica()!;
      f.registrar(j.trocar(d[0], d[1])!);
      jogadas++;
      if (!j.grade.flat().some((p) => p?.id === bomba.id)) break; // a bomba foi limpa sem querer
    }
    if (j.grade.flat().some((p) => p?.id === bomba.id)) {
      expect(f.estourou).toBe(true);
      expect(jogadas).toBe(3);
      expect(f.perdeu()).toBe(true);
    }
  });

  it('fase com tempo não gasta jogadas e acaba quando o tempo zera', () => {
    const f = new Fase({ numero: 1, jogadas: 0, tempo: 60, cores: 5, objetivos: [{ tipo: 'pontos', valor: 5000 }], estrelas: [5000, 7000, 9000], paciente: 'cao' });
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(4) });
    const d = j.dica()!;
    f.registrar(j.trocar(d[0], d[1])!);
    expect(f.perdeu()).toBe(false);
    f.passarTempo(30);
    expect(f.tempo).toBe(30);
    f.adicionarTempo(10);
    f.passarTempo(45);
    expect(f.tempo).toBe(0);
    expect(f.perdeu()).toBe(true);
  });

  it('tabuleiro com tudo junto aguenta partidas longas', () => {
    const mapa = ['x..r...x', '.l....l.', '..cIi#..', '>>>>>>>v', '^<<<<<<<', '.gg..gg.', '..t..t..', 'xg....gx'];
    for (let s = 1; s <= 5; s++) {
      const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(s), mapa, remedios: 3, relogio: { jogadas: 12, chance: 0.05 }, portais: [] });
      for (let k = 0; k < 120; k++) {
        const d = j.dica();
        expect(d).not.toBeNull();
        expect(j.trocar(d![0], d![1])).not.toBeNull();
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) expect(j.grade[r][c] === null).toBe(mapa[r][c] === 'x');
      }
    }
  });

  it('mapa de fases mostra estrelas, liberadas e a fase da vez', () => {
    const m = estadoDoMapa({ nivel: 3, estrelas: [3, 1] }, 20);
    expect(m).toHaveLength(20);
    expect(m.slice(0, 4).map((f) => f.liberada)).toEqual([true, true, true, false]);
    expect(m[0].estrelas).toBe(3);
    expect(m[2].estrelas).toBe(0);
    expect(m.filter((f) => f.atual).map((f) => f.numero)).toEqual([3]);
    expect(totalDeEstrelas({ nivel: 3, estrelas: [3, 1] })).toBe(4);
    // zerou tudo: a da vez é a última
    const fim = estadoDoMapa({ nivel: 21, estrelas: new Array(20).fill(2) }, 20);
    expect(fim.every((f) => f.liberada)).toBe(true);
    expect(fim[19].atual).toBe(true);
    // jogo novo: só a primeira
    const novo = estadoDoMapa({ nivel: 1, estrelas: [] }, 20);
    expect(novo.filter((f) => f.liberada)).toHaveLength(1);
  });
});

describe('Combina Pet: pulguinhas, fases difíceis e prêmios', () => {
  it('a pulguinha pula para uma vizinha depois da jogada e continua sendo a mesma quantidade', () => {
    const mapa = ['........', '........', '........', 'p......p', '........', '........', '........', '........'];
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(7), mapa });
    const conta = () => j.grade.flat().filter((p) => p?.pulga).length;
    expect(conta()).toBe(2);
    const d = j.dica()!;
    const res = j.trocar(d[0], d[1])!;
    const pegas = res.passos.flatMap((p) => p.removidas).filter((r) => r.peca.pulga).length;
    expect(conta()).toBe(2 - pegas);
    for (const p of res.pulos ?? []) {
      expect(Math.abs(p.de.r - p.para.r) + Math.abs(p.de.c - p.para.c)).toBe(1);
      expect(p.sai.pulga).toBeFalsy();
    }
  });

  it('são 75 fases na primeira volta, cada uma com o seu ritmo, e uma em cada cinco é difícil', () => {
    expect(PRIMEIRA_VOLTA).toBe(75);
    expect(RITMO).toHaveLength(PRIMEIRA_VOLTA);
    FASES.forEach((f, i) => expect([f.numero, !!f.dificil]).toEqual([i + 1, (i + 1) % 5 === 0]));
    for (const f of FASES) {
      // só pede cor que cai nessa fase
      for (const o of f.objetivos) if (o.tipo === 'coletar') expect(o.cor).toBeLessThan(f.cores);
      expect(f.estrelas[0]).toBeLessThan(f.estrelas[1]);
      expect(f.estrelas[1]).toBeLessThan(f.estrelas[2]);
    }
  });

  it('a segunda volta espelha as fases 16 a 75, com menos jogadas', () => {
    expect(FASES).toHaveLength(135);
    const [antes, depois] = [FASES[15], FASES[75]];
    expect(depois.numero).toBe(76);
    if (antes.jogadas) expect(depois.jogadas).toBe(Math.round(antes.jogadas * APERTO_DA_VOLTA));
    // virar duas vezes volta ao desenho original, com esteiras e portais no lugar
    for (const f of FASES.slice(0, 75)) {
      const dobro = noEspelho(noEspelho(f, 1), 1);
      expect(dobro.mapa).toEqual(f.mapa);
      expect(dobro.portais).toEqual(f.portais);
      for (const { de, para } of noEspelho(f, 1).portais ?? []) {
        expect(noEspelho(f, 1).mapa![para.r][para.c]).not.toBe('x');
        expect(de.c).toBeLessThan(8);
      }
    }
  });

  it('a primeira vitória paga mais que repetir, e a fase difícil paga em dobro', () => {
    expect(moedasDaFase(3)).toBeGreaterThan(moedasDaFase(3, false, false));
    expect(moedasDaFase(2, true)).toBe(moedasDaFase(2) * 2);
    expect(patinhasDaFase(true)).toBeGreaterThan(patinhasDaFase());
  });
});
