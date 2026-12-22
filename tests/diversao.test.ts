import { describe, expect, it } from 'vitest';
import { Combina } from '../src/core/combina';
import { Diversao, enterrados } from '../src/core/Diversao';
import { Game } from '../src/core/Game';
import { seeded } from '../src/core/rng';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { BINGO, CANTEIROS, LADEIRA, MASCOTE_AJUDA, MUTIRAO, OFERTAS_POR_DIA, PERGUNTAS, PESCA, PLANTAO, VAN } from '../src/data/diversao';
import { CHAINS } from '../src/data/chains';

const DIA = 86400_000;
const TERCA = new Date(2026, 5, 2, 10).getTime(); // ingressos em dobro
const QUARTA = TERCA + DIA;

function jogo(capitulo = 4, semente = 3) {
  const g = new Game(undefined, seeded(semente), QUARTA);
  if (capitulo > 1) pularParaCapitulo(g, capitulo);
  g.state.diversao.ingressos = 60;
  g.state.board.fill(null);
  return g;
}

describe('Jogos rápidos', () => {
  it('ingressos vêm dos pedidos a partir do capítulo 2, em dobro na terça', () => {
    const g = jogo(4);
    const d = g.diversao;
    g.state.diversao.ingressos = 0;
    const o = { id: 1, patientId: 'cao', petName: 'Sol', items: [] };
    d.aoAtender(o, QUARTA);
    expect(g.state.diversao.ingressos).toBe(1);
    d.aoAtender(o, TERCA);
    expect(g.state.diversao.ingressos).toBe(3);
    const c1 = new Game(undefined, () => 0.5, QUARTA);
    const antes = c1.state.diversao.ingressos;
    c1.diversao.aoAtender(o, QUARTA);
    expect(c1.state.diversao.ingressos).toBe(antes);
    expect(c1.diversao.pendentes(QUARTA)).toEqual([]);
  });

  it('escavação: tesouros cabem no canteiro sem se sobrepor, e achar todos dá o prêmio e abre o próximo', () => {
    for (let n = 0; n < CANTEIROS.length + 2; n++) for (let s = 0; s < 30; s++) {
      const casas = enterrados(n, s).flatMap((t) => t.casas);
      expect(new Set(casas).size).toBe(casas.length);
      expect(Math.max(...casas)).toBeLessThan(CANTEIROS[Math.min(n, CANTEIROS.length - 1)].lado ** 2);
    }
    const g = jogo();
    const casas = g.diversao.canteiro().tesouros.flatMap((t) => t.casas);
    const moedas = g.state.coins;
    for (const [k, c] of casas.entries()) {
      const r = g.diversao.cavar(c)!;
      expect(r.achou).toBe(true);
      expect(!!r.premio).toBe(k === casas.length - 1);
    }
    expect(g.state.diversao.ingressos).toBe(60 - casas.length);
    expect(g.state.coins).toBe(moedas + CANTEIROS[0].premio.moedas!);
    expect(g.state.diversao.cavar).toMatchObject({ nivel: 1, abertas: [] });
    g.state.diversao.ingressos = 0;
    expect(g.diversao.cavar(0)).toBeNull();
  });

  it('receita secreta: as dicas contam cada ingrediente uma vez só e acertar troca a receita', () => {
    const g = jogo();
    // descobre a receita pelas próprias dicas
    let achada: number[] | null = null;
    for (let i = 0; i < 6 ** 3 && !achada; i++) {
      const t = [Math.floor(i / 36), Math.floor(i / 6) % 6, i % 6];
      if (g.diversao.dicas(t).every((d) => d === 'certo')) achada = t;
    }
    const outra = achada!.map((x) => (x + 1) % 6);
    expect(g.diversao.tentarReceita(outra)!.premio).toBeNull();
    expect(g.diversao.tentarReceita([0])).toBeNull();
    const r = g.diversao.tentarReceita(achada!)!;
    expect(r.premio).toBeTruthy();
    expect(g.state.diversao.receita).toMatchObject({ acertos: 1, tentativas: [] });
    g.state.diversao.receita.acertos = 3;
    expect(g.diversao.vagasDaReceita()).toBe(4);
  });

  it('memória e pergunta valem uma vez por dia', () => {
    const g = jogo();
    const cartas = g.diversao.cartasDaMemoria();
    expect(cartas).toHaveLength(16);
    for (const c of cartas) expect(cartas.filter((x) => x === c)).toHaveLength(2);
    expect(g.diversao.terminarMemoria(3, QUARTA)).toBeTruthy();
    expect(g.diversao.terminarMemoria(3, QUARTA)).toBeNull();
    expect(g.diversao.podeMemoria(QUARTA + DIA)).toBe(true);
    const p = g.diversao.perguntaDeHoje(QUARTA);
    expect(g.diversao.responder(p.certa, QUARTA)!.certo).toBe(true);
    expect(g.diversao.responder(p.certa, QUARTA)).toBeNull();
    const vistas = new Set(PERGUNTAS.map((_, k) => g.diversao.perguntaDeHoje(QUARTA + k * DIA).texto));
    expect(vistas.size).toBe(PERGUNTAS.length); // não repete antes de acabar
  });

  it('pescaria: só com a piscina, mira ruim não pega nada e completar a coleção dá prêmio uma vez', () => {
    expect(jogo(2).diversao.pescar(1)).toBeNull();
    const g = jogo();
    expect(g.diversao.pescar(0.1)).toEqual({ peixe: null, novo: false });
    expect(g.diversao.pescar(1)!.peixe).toBeTruthy();
    for (const p of PESCA) g.state.diversao.pesca[p.id] = 1;
    expect(g.diversao.pegarPesca()).toBeTruthy();
    expect(g.diversao.pegarPesca()).toBeNull();
  });
});

describe('Desafios', () => {
  it('ladeira: sobe com vitórias seguidas em fases novas, cai com uma derrota e ignora fases antigas', () => {
    const g = jogo();
    g.state.combina.nivel = 20;
    const d = g.diversao;
    d.aoJogarFase(true, 20, QUARTA);
    expect(g.state.diversao.ladeira.passo).toBe(0); // ainda não começou
    d.comecarLadeira();
    d.aoJogarFase(true, 2, QUARTA);
    expect(g.state.diversao.ladeira.passo).toBe(0);
    for (let k = 0; k < 3; k++) d.aoJogarFase(true, 20, QUARTA);
    expect(d.pegarLadeira()).toEqual(LADEIRA.premios[3]);
    d.aoJogarFase(false, 2, QUARTA);
    expect(g.state.diversao.ladeira.passo).toBe(3);
    d.aoJogarFase(false, 20, QUARTA);
    expect(g.state.diversao.ladeira).toEqual({ passo: 0, pegos: [], ativa: false });
    expect(d.turmaNaLadeira(0)).toBe(LADEIRA.turma);
    expect(d.turmaNaLadeira(7)).toBeLessThan(d.turmaNaLadeira(3));
  });

  it('fase do dia: a mesma o dia inteiro, dentro das fases que existem, com um prêmio só', () => {
    const g = jogo();
    for (let k = 0; k < 60; k++) {
      const n = g.diversao.faseDoDia(45, QUARTA + k * DIA);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(45);
    }
    expect(g.diversao.faseDoDia(45, QUARTA)).toBe(g.diversao.faseDoDia(45, QUARTA + 3600_000));
    expect(g.diversao.vencerFaseDoDia(QUARTA)).toBeTruthy();
    expect(g.diversao.vencerFaseDoDia(QUARTA)).toBeNull();
  });

  it('ajuda do mascote leva petiscos, começando pelos obstáculos, e o tabuleiro volta a encher', () => {
    const mapa = ['........', '........', '..ggg...', '........', '........', '........', '........', '........'];
    const j = new Combina({ linhas: 8, colunas: 8, cores: 5, rng: seeded(4), mapa });
    const r = j.ajudaDoMascote(MASCOTE_AJUDA.leva);
    expect(r.passos[0].gelatinas.length).toBeGreaterThanOrEqual(3);
    expect(j.grade.flat().every(Boolean)).toBe(true);
  });

  it('bingo: entrega tira o item do tabuleiro, paga e fecha linhas; a cartela troca toda semana', () => {
    const g = jogo();
    const b = g.diversao.bingo(QUARTA);
    expect(b.itens).toHaveLength(BINGO.lado ** 2);
    expect(g.diversao.entregarNoBingo(0, QUARTA)).toBeNull();
    let linhas = 0;
    let cheia = false;
    b.itens.forEach((it, i) => {
      g.state.board.fill(null);
      g.state.board[20] = { kind: 'item', ...it };
      const r = g.diversao.entregarNoBingo(i, QUARTA)!;
      linhas += r.linhas;
      cheia ||= r.cheia;
      expect(g.state.board.some((c) => c?.kind === 'item')).toBe(false);
    });
    expect(linhas).toBe(Diversao.linhasDoBingo().length);
    expect(cheia).toBe(true);
    expect(g.diversao.bingo(QUARTA + 7 * DIA).feitos).toEqual([]);
  });

  it('van: cheia ela parte, paga e só volta depois do tempo', () => {
    const g = jogo();
    const v = g.diversao.van(QUARTA)!;
    let partiu = false;
    [...v.itens].forEach((it, i) => {
      g.state.board[20] = { kind: 'item', ...it };
      partiu = g.diversao.entregarNaVan(i, QUARTA)!.partiu;
    });
    expect(partiu).toBe(true);
    expect(g.diversao.van(QUARTA + VAN.voltaMs - 1)).toBeNull();
    expect(g.diversao.van(QUARTA + VAN.voltaMs)!.itens).toHaveLength(VAN.caixas);
    expect(jogo(3).diversao.van(QUARTA)).toBeNull();
  });

  it('mutirão: os vizinhos ajudam com o tempo e só ganha quem ajudou também', () => {
    const g = jogo();
    const sexta = QUARTA + 4 * DIA;
    expect(g.diversao.placarDoMutirao(sexta).total).toBeGreaterThanOrEqual(MUTIRAO.marcos[0].em);
    expect(g.diversao.pegarMarco(0, sexta)).toBeNull();
    g.diversao.mutirao(sexta).eu = 10;
    expect(g.diversao.pegarMarco(0, sexta)).toBeTruthy();
    expect(g.diversao.pegarMarco(0, sexta)).toBeNull();
    expect(g.diversao.mutirao(sexta + 7 * DIA)).toMatchObject({ eu: 0, pegos: [] });
  });
});

describe('Cidade e compras', () => {
  it('dia especial muda a recompensa só no dia dele e só depois do capítulo 1', () => {
    const g = jogo(2);
    const o = { id: 1, patientId: 'cao', petName: 'Sol', items: [{ chain: 'curativos' as const, level: 5 }] };
    const quinta = QUARTA + DIA;
    expect(g.orderReward(o, quinta).coins).toBe(Math.round(g.orderReward(o, QUARTA).coins * 1.25));
    const segunda = QUARTA + 5 * DIA;
    expect(g.orderReward(o, segunda).patinhas).toBe(g.orderReward(o, QUARTA).patinhas + 1);
    const c1 = new Game(undefined, () => 0.5, QUARTA);
    expect(c1.orderReward(o, quinta)).toEqual(c1.orderReward(o, QUARTA));
  });

  it('lojinha: quatro ofertas diferentes por dia, cada uma comprada uma vez', () => {
    const g = jogo();
    const of = g.diversao.ofertas(QUARTA);
    expect(new Set(of.map((o) => o.id)).size).toBe(OFERTAS_POR_DIA);
    g.state.coins = of[0].preco;
    expect(g.diversao.comprarOferta(of[0].id, QUARTA)).toEqual(of[0].premio);
    expect(g.diversao.comprarOferta(of[0].id, QUARTA)).toBeNull();
    expect(g.diversao.comprarOferta(of[1].id, QUARTA)).toBeNull(); // sem moedas
    expect(g.diversao.ofertas(QUARTA + DIA).every((o) => !o.comprada)).toBe(true);
  });

  it('tema do tabuleiro: compra uma vez e troca à vontade', () => {
    const g = jogo();
    g.state.coins = 800;
    expect(g.diversao.usarTema('noite')).toBe(false);
    expect(g.diversao.usarTema('menta')).toBe(true);
    expect(g.state.coins).toBe(0);
    expect(g.diversao.usarTema('lavanda')).toBe(true);
    expect(g.diversao.usarTema('menta')).toBe(true);
    expect(g.diversao.tema().id).toBe('menta');
  });

  it('charme: enfeites somam pontos, rendem estrelas com prêmio e moedas a mais nos pedidos', () => {
    const g = jogo();
    g.state.construcao.itens = [];
    expect(g.diversao.charme()).toMatchObject({ pontos: 0, nivel: 0, pronto: false });
    g.state.construcao.itens = [{ id: 1, tipo: 'fonte', x: 0, y: 0, giro: 0 }];
    expect(g.diversao.charme()).toMatchObject({ pontos: 225, nivel: 2, pronto: true });
    expect(g.diversao.vezesMoedas(QUARTA)).toBeCloseTo(1.04);
    expect(g.diversao.pegarCharme()).toBeTruthy();
    expect(g.diversao.pegarCharme()).toBeTruthy();
    expect(g.diversao.pegarCharme()).toBeNull();
  });

  it('bichinho perdido e passeio do mascote', () => {
    const g = jogo();
    expect(g.diversao.perdidoDeHoje(6, QUARTA)).toBeLessThan(6);
    expect(g.diversao.acharPerdido(QUARTA)).toBeTruthy();
    expect(g.diversao.perdidoDeHoje(6, QUARTA)).toBeNull();
    expect(g.diversao.sairParaPasseio('quarteirao', QUARTA)).toBe(true);
    expect(g.diversao.sairParaPasseio('parque', QUARTA)).toBe(false);
    expect(g.diversao.receberMascote(QUARTA + 60_000)).toBeNull();
    expect(g.diversao.receberMascote(QUARTA + 30 * 60_000)).toBeTruthy();
    expect(g.state.diversao.passeio).toBeNull();
  });

  it('save da versão 10 ganha as novidades sem perder nada, e as cartelas só pedem cadeias que existem', () => {
    const g = jogo();
    const velho = JSON.parse(JSON.stringify(g.state));
    velho.version = 10;
    delete velho.diversao;
    const novo = migrate(velho)!;
    expect(novo.diversao.ingressos).toBeGreaterThan(0);
    expect(novo.historia).toEqual(g.state.historia);
    for (const it of g.diversao.bingo(QUARTA).itens) expect(CHAINS[it.chain]).toBeTruthy();
  });
});

describe('Plantão relâmpago', () => {
  const certa = (p: { opcoes: { chain: string; level: number }[]; pedido: { chain: string; level: number } }) =>
    p.opcoes.findIndex((o) => o.chain === p.pedido.chain && o.level === p.pedido.level);

  it('sempre há uma opção certa entre quatro diferentes, e a sequência faz valer mais', () => {
    const g = jogo(5);
    const p = g.diversao.comecarPlantao()!;
    expect(g.state.diversao.ingressos).toBe(59);
    let soma = 0;
    for (let k = 0; k < 60; k++) {
      expect(new Set(p.opcoes.map((o) => `${o.chain}${o.level}`)).size).toBe(PLANTAO.opcoes);
      if (p.atendidos >= PLANTAO.parecidasDepois) expect(new Set(p.opcoes.map((o) => o.chain)).size).toBe(1);
      soma += p.valor;
      expect(p.entregar(certa(p))).toBe(true);
    }
    expect(p.pontos).toBe(soma);
    expect(p.valor).toBe(PLANTAO.maxPorAcerto);
    expect(p.balaoSome).toBe(PLANTAO.balaoMinimo);
  });

  it('errar tira tempo e zera a sequência, e no fim vale o melhor prêmio alcançado', () => {
    const g = jogo(5);
    const p = g.diversao.comecarPlantao()!;
    while (p.pontos < PLANTAO.premios[1].pontos) p.entregar(certa(p));
    const paciente = p.paciente;
    expect(p.entregar((certa(p) + 1) % 4)).toBe(false);
    expect(p.paciente).toBe(paciente);
    expect(p.sequencia).toBe(0);
    expect(p.tempo).toBe(PLANTAO.segundos - PLANTAO.erro);
    p.passar(100);
    expect(p.entregar(certa(p))).toBe(false); // acabou o tempo
    const antes = g.state.coins;
    expect(g.diversao.terminarPlantao(p)).toEqual({ premio: PLANTAO.premios[1].premio, recorde: true });
    expect(g.state.coins).toBe(antes + PLANTAO.premios[1].premio.moedas!);
    expect(g.state.diversao.plantao).toEqual({ recorde: p.pontos, partidas: 1 });
  });

  it('sem ingresso não começa, e save antigo ganha o recorde zerado', () => {
    const g = jogo(5);
    g.state.diversao.ingressos = 0;
    expect(g.diversao.comecarPlantao()).toBeNull();
    const antigo: any = JSON.parse(JSON.stringify({ ...g.state, version: 14 }));
    delete antigo.diversao.plantao;
    expect(migrate(antigo)!.diversao.plantao).toEqual({ recorde: 0, partidas: 0 });
  });
});
