import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION, type GameEvent } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { ALBUM, AUSENCIA, CESTA, COFRE, COLA_POR_TROCA, CORACOES, CORRIDA, ELOGIO, FATIAS_ROLETA, FICHAS, FIGURINHAS, PASSE, PREMIOS_AMIZADE, PRESENTES_DIARIOS, RELAMPAGO, VALOR_MOEDA } from '../src/data/premios';
import { CENAS, FUNDOS, lugarDoTabuleiro } from '../src/data/historia';
import { PATIENTS } from '../src/data/patients';
import { TAREFAS_REFORMA } from '../src/data/reforma';

const DIA = 24 * 3600_000;
const T0 = new Date(2026, 11, 22, 10).getTime(); // uma terça-feira
const zero = () => 0; // nenhum sorteio "pelo alto" acontece

function jogo(nivel = 1, rng = zero) {
  const s = Game.newState(T0);
  s.level = nivel;
  s.board = s.board.map(() => null);
  return new Game(s, rng, T0);
}
/** Atende um pedido qualquer, colocando os itens no tabuleiro. */
function atender(g: Game, now = T0, ajuste: object = {}) {
  const o = Object.assign(g.state.orders[0], { items: [{ chain: 'curativos', level: 2 }] }, ajuste);
  g.state.board[g.emptyCells()[0]] = { kind: 'item', chain: 'curativos', level: 2 };
  expect(g.completeOrder(o.id, now)).toBe(true);
}

describe('Tabuleiro: turbo, moedas, cesta, organizar e desfazer', () => {
  it('turbo gasta 2 de energia e o item sai um nível acima; com 1 de energia o toque é normal', () => {
    const g = jogo(2);
    const gi = g.state.board.findIndex((c) => c?.kind === 'generator');
    expect(g.alternarTurbo()).toBe(true);
    g.state.energy = 3;
    const r = g.tapGenerator(gi, T0);
    expect(r).toMatchObject({ ok: true, turbo: true });
    if (r.ok) expect(g.state.board[r.index]).toMatchObject({ level: 2 });
    const r2 = g.tapGenerator(gi, T0);
    expect(r2).toMatchObject({ ok: true, turbo: false });
    expect(g.state.energy).toBe(0);
  });

  it('turbo só libera no nível 2', () => {
    const g = jogo(1);
    expect(g.alternarTurbo()).toBe(false);
    expect(g.turboLigado()).toBe(false);
  });

  it('moedas iguais se juntam e a pilha vale mais que as partes; no máximo não junta', () => {
    const g = jogo();
    g.state.board[20] = { kind: 'coin', level: 1 };
    g.state.board[21] = { kind: 'coin', level: 1 };
    expect(g.move(20, 21, T0)).toBe('merged');
    expect(g.recolherMoeda(21)).toBe(VALOR_MOEDA[1]);
    expect(g.state.coins).toBe(VALOR_MOEDA[1]);
    VALOR_MOEDA.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(2 * VALOR_MOEDA[i]));
    g.state.board[20] = { kind: 'coin', level: VALOR_MOEDA.length };
    g.state.board[21] = { kind: 'coin', level: VALOR_MOEDA.length };
    expect(g.move(20, 21, T0)).toBe('swapped');
  });

  it('a cesta chega no nível 2, não gasta energia, esvazia e enche com o tempo', () => {
    expect(jogo(1).state.board.some((c) => c?.kind === 'cesta')).toBe(false);
    const g = jogo(2);
    const i = g.state.board.findIndex((c) => c?.kind === 'cesta');
    expect(i).toBeGreaterThanOrEqual(0);
    const energia = g.state.energy;
    for (let k = 0; k < CESTA.capacidade; k++) expect(g.tapCesta(i, T0).ok).toBe(true);
    expect(g.tapCesta(i, T0)).toEqual({ ok: false, reason: 'vazia' });
    expect(g.state.energy).toBe(energia);
    expect(g.estoqueDaCesta(i, T0 + CESTA.recargaMs * 2.5).estoque).toBe(2);
    expect(g.estoqueDaCesta(i, T0 + DIA)).toEqual({ estoque: CESTA.capacidade, segundos: 0 });
    // recarregar o save não cria outra cesta
    const g2 = new Game(g.state, zero, T0);
    expect(g2.state.board.filter((c) => c?.kind === 'cesta')).toHaveLength(1);
  });

  it('organizar agrupa os itens soltos e não perde nem mexe no resto', () => {
    const g = jogo(2);
    const b = g.state.board;
    b[15] = { kind: 'item', chain: 'remedios', level: 1 };
    b[17] = { kind: 'item', chain: 'curativos', level: 1 };
    b[23] = { kind: 'item', chain: 'curativos', level: 3 };
    b[30] = { kind: 'item', chain: 'petshop', level: 2, wrapped: true };
    b[33] = { kind: 'item', chain: 'curativos', level: 1 };
    const fixos = b.map((c, i) => (c && (c.kind !== 'item' || c.wrapped) ? i : -1)).filter((i) => i >= 0);
    const antes = fixos.map((i) => b[i]);
    expect(g.organizar()).toBe(true);
    expect(fixos.map((i) => b[i])).toEqual(antes);
    const soltos = b.filter((c) => c?.kind === 'item' && !c.wrapped).map((c) => (c?.kind === 'item' ? `${c.chain}:${c.level}` : ''));
    expect(soltos).toEqual(['curativos:3', 'curativos:1', 'curativos:1', 'remedios:1']);
    b.forEach((c, i) => c && expect(g.isLocked(i)).toBe(false));
    expect(g.organizar()).toBe(false);
  });

  it('desfazer a venda devolve o item e as moedas, só até a próxima jogada', () => {
    const g = jogo();
    g.state.board[20] = { kind: 'item', chain: 'curativos', level: 5 };
    g.state.board[25] = { kind: 'item', chain: 'curativos', level: 1 };
    expect(g.sell(20)).toBe(16);
    expect(g.valorParaDesfazer()).toBe(16);
    expect(g.desfazerVenda()).toBe(20);
    expect(g.state.coins).toBe(0);
    expect(g.state.board[20]).toMatchObject({ level: 5 });
    expect(g.desfazerVenda()).toBeNull();
    g.sell(20);
    g.move(25, 26, T0);
    expect(g.desfazerVenda()).toBeNull();
    // gastou as moedas da venda: não dá para desfazer
    g.sell(26);
    g.state.coins = 0;
    expect(g.desfazerVenda()).toBeNull();
  });
});

describe('Pedidos: relâmpago, elogios, corrida e amizade', () => {
  it('presente-relâmpago marca um pedido por vez, paga se for a tempo e some se atrasar', () => {
    const g = jogo(2);
    const ev: GameEvent[] = [];
    g.on((e) => ev.push(e));
    g.tick(T0);
    g.tick(T0 + 1000);
    const marcados = g.state.orders.filter((o) => o.relampagoAte);
    expect(marcados).toHaveLength(1);
    const energia = (g.state.energy = 30); // com espaço na bateria
    atender(g, T0 + 2000);
    expect(ev.some((e) => e.type === 'flashWon')).toBe(true);
    expect(g.state.energy).toBeGreaterThanOrEqual(energia + RELAMPAGO.premio.energia!);
    g.tick(T0 + 3000);
    expect(g.state.orders.some((o) => o.relampagoAte)).toBe(false); // intervalo
    const t = T0 + 2000 + RELAMPAGO.intervaloMs;
    g.tick(t);
    expect(g.state.orders.filter((o) => o.relampagoAte)).toHaveLength(1);
    g.tick(t + RELAMPAGO.duraMs);
    expect(g.state.orders.some((o) => o.relampagoAte)).toBe(false);
  });

  it('elogios enchem o mural, que paga e fica maior', () => {
    const g = jogo(2);
    for (let k = 0; k < ELOGIO.metas[0]; k++) atender(g, T0, { elogio: true, vip: false });
    const p = g.state.premios;
    expect(p.mural).toEqual({ elogios: 0, cheios: 1 });
    expect(p.album.pacotes).toBe(1);
    expect(g.premios.metaDoMural()).toBe(ELOGIO.metas[1]);
  });

  it('corrida: chegar antes dos rivais dá o 1º lugar e um descanso até a próxima', () => {
    const g = jogo(3);
    expect(g.premios.comecarCorrida(T0)).toBe(true);
    expect(g.premios.comecarCorrida(T0)).toBe(false);
    for (let k = 0; k < CORRIDA.meta; k++) atender(g);
    expect(g.state.premios.corrida?.lugar).toBe(1);
    expect(g.premios.pegarCorrida(T0)).toEqual(CORRIDA.premios[0]);
    expect(g.premios.pegarCorrida(T0)).toBeNull();
    expect(g.premios.podeCorrer(T0 + 1)).toBe(false);
    expect(g.premios.podeCorrer(T0 + CORRIDA.descansoMs)).toBe(true);
  });

  it('corrida: os rivais só andam com o jogo aberto e, se todos chegarem, sobra o último lugar', () => {
    const g = jogo(3);
    g.tick(T0);
    g.premios.comecarCorrida(T0);
    g.tick(T0 + DIA); // fechou o jogo por um dia
    expect(g.premios.progressoDoRival(0)).toBe(0);
    g.premios.andarCorrida(CORRIDA.rivais[2].max * 60_000, T0 + DIA);
    expect(g.state.premios.corrida?.lugar).toBe(4);
  });

  it('cada paciente ganha corações com os atendimentos e cada coração paga uma vez', () => {
    const g = jogo();
    g.state.premios.amizade.gato = CORACOES[1];
    expect(g.premios.amizade('gato')).toMatchObject({ coracoes: 2, pegos: 0, pronta: true });
    expect(g.premios.pegarAmizade('gato')).toEqual(PREMIOS_AMIZADE[0]);
    expect(g.premios.pegarAmizade('gato')).toEqual(PREMIOS_AMIZADE[1]);
    expect(g.premios.pegarAmizade('gato')).toBeNull();
    for (const p of PATIENTS) expect(FICHAS[p.id]).toHaveLength(CORACOES.length);
  });
});

describe('Prêmios: diário, roleta, cofre, passe, álbum, conquistas e ausência', () => {
  it('presente diário: um por dia, sem perder o lugar se pular dias', () => {
    const g = jogo();
    expect(g.premios.pegarDiario(T0)).toEqual(PRESENTES_DIARIOS[0]);
    expect(g.premios.pegarDiario(T0 + 1000)).toBeNull();
    expect(g.premios.pegarDiario(T0 + 5 * DIA)).toEqual(PRESENTES_DIARIOS[1]);
    for (let k = 0; k < 5; k++) g.premios.pegarDiario(T0 + (6 + k) * DIA);
    expect(g.state.premios.login.passo).toBe(0);
  });

  it('roleta: um giro grátis por dia, depois usa as fichas', () => {
    const g = jogo(1, () => 0.999);
    expect(g.premios.girar(T0)).toBe(FATIAS_ROLETA.length - 1);
    expect(g.premios.girar(T0)).toBeNull();
    g.darPremio({ fichas: 1 });
    expect(g.premios.giros(T0)).toBe(1);
    expect(g.premios.girar(T0)).not.toBeNull();
    expect(g.state.premios.roleta.fichas).toBe(0);
    expect(g.premios.giros(T0 + DIA)).toBe(1);
  });

  it('cofrinho enche até o limite, quebra a partir da metade e cheio rende bônus', () => {
    const g = jogo();
    const cap = COFRE.capacidade;
    g.state.premios.cofre.moedas = cap / 2 - 1;
    expect(g.premios.quebrarCofre()).toBe(0);
    for (let k = 0; k < cap; k++) g.premios.aoJuntar();
    expect(g.state.premios.cofre.moedas).toBe(cap);
    const v = Math.round(cap * (1 + COFRE.bonusCheio));
    expect(g.premios.quebrarCofre()).toBe(v);
    expect(g.state.coins).toBe(v);
    expect(g.premios.capacidadeDoCofre()).toBe(cap + COFRE.cresce);
  });

  it('passe: etapas liberam com pontos e o que ficou para trás é entregue na virada da semana', () => {
    const g = jogo();
    g.premios.pontosDoPasse(PASSE.pontosPorEtapa * 2, T0);
    expect(g.premios.pegarEtapa(0, T0)).toEqual(PASSE.etapas[0]);
    expect(g.premios.pegarEtapa(0, T0)).toBeNull();
    expect(g.premios.pegarEtapa(2, T0)).toBeNull();
    const energia = (g.state.energy = 30); // com espaço na bateria
    expect(g.premios.passe(T0 + 7 * DIA)).toMatchObject({ pontos: 0, pegos: [] });
    expect(g.state.energy).toBe(energia + PASSE.etapas[1].energia!);
  });

  it('álbum: pacote dá 3, repetida vira cola, cola troca por uma que falta, página completa paga', () => {
    const g = jogo();
    expect(g.premios.abrirPacote()).toBeNull();
    g.darPremio({ figurinhas: 1 });
    const r = g.premios.abrirPacote()!; // sorteio fixo: três vezes a primeira
    expect(r.map((x) => x.nova)).toEqual([true, false, false]);
    expect(g.state.premios.album.cola).toBe(2);
    g.state.premios.album.cola = COLA_POR_TROCA;
    const nova = g.premios.trocarCola()!;
    expect(nova.id).toBe(FIGURINHAS[1].id);
    expect(g.state.premios.album.cola).toBe(0);
    for (const f of ALBUM[0].figurinhas) g.state.premios.album.tem[f.id] = 1;
    expect(g.premios.pegarColecao(ALBUM[0].id)).toEqual(ALBUM[0].premio);
    expect(g.premios.pegarColecao(ALBUM[0].id)).toBeNull();
    expect(g.premios.pegarColecao('album')).toBeNull();
    for (const f of FIGURINHAS) g.state.premios.album.tem[f.id] = 1;
    expect(g.premios.pegarColecao('album')).not.toBeNull();
  });

  it('conquistas pagam uma etapa por vez', () => {
    const g = jogo();
    g.premios.contar('pedidos', 60);
    const moedas = g.state.coins;
    expect(g.premios.pegarConquista('doutora')).not.toBeNull();
    expect(g.premios.pegarConquista('doutora')).not.toBeNull();
    expect(g.premios.pegarConquista('doutora')).toBeNull(); // faltam 200
    expect(g.state.coins).toBeGreaterThan(moedas);
  });

  it('com o jogo fechado a clínica rende até 8 horas; pausas curtas não contam', () => {
    const g = jogo();
    g.premios.marcarPresenca(T0 + AUSENCIA.minimoMs - 1);
    expect(g.state.premios.ausencia.moedas).toBe(0);
    g.premios.marcarPresenca(T0 + DIA);
    const max = (AUSENCIA.maximoMs / 3600_000) * AUSENCIA.moedasPorHora;
    expect(g.state.premios.ausencia.moedas).toBe(max);
    g.premios.marcarPresenca(T0 + 3 * DIA); // sem recolher, não passa do limite
    expect(g.premios.pegarAusencia()).toBe(max);
    expect(g.premios.pegarAusencia()).toBe(0);
  });

  it('Combina Pet: vitória aumenta a sequência e derrota zera', () => {
    const g = jogo();
    g.premios.aoJogarFase(true, T0);
    g.premios.aoJogarFase(true, T0);
    expect(g.state.combina.sequencia).toBe(2);
    g.premios.aoJogarFase(false, T0);
    expect(g.state.combina.sequencia).toBe(0);
  });

  it('pendentes avisa só o que dá para pegar', () => {
    const g = jogo();
    expect(g.premios.pendentes(T0)).toEqual(['diario', 'roleta']);
    g.premios.pegarDiario(T0);
    g.premios.girar(T0);
    expect(g.premios.pendentes(T0)).toEqual([]);
  });
});

describe('Ficha do item', () => {
  it('conta em peças de nível 1 o que o tabuleiro já tem, sem passar do que o item pede', () => {
    const g = jogo();
    const [a, b, c, d] = g.emptyCells();
    g.state.board[a] = { kind: 'item', chain: 'curativos', level: 1 };
    g.state.board[b] = { kind: 'item', chain: 'curativos', level: 2 };
    g.state.board[c] = { kind: 'item', chain: 'curativos', level: 2, wrapped: true }; // embalado não conta
    expect(g.pecasPara('curativos', 3)).toBe(3);
    expect(g.pecasPara('remedios', 3)).toBe(0);
    g.state.board[d] = { kind: 'item', chain: 'curativos', level: 3 };
    expect(g.pecasPara('curativos', 3)).toBe(4);
  });
});

describe('Save v8 e cenas novas', () => {
  it('save da versão 7 ganha os prêmios, conta o que já fez e não revê cenas de capítulos passados', () => {
    const v7: any = { ...Game.newState(T0), version: 7, ordersCompleted: 33, clinicaComprada: true, reforma: TAREFAS_REFORMA.map((t) => t.id), level: 5 };
    v7.seenChapters = CENAS.filter((c) => !c.nova).map((c) => c.id);
    delete v7.premios;
    delete v7.pedidosNaAbertura;
    const s = migrate(v7)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.premios.conta.pedidos).toBe(33);
    expect(s.pedidosNaAbertura).toBe(33);
    const g = new Game(s, zero, T0);
    expect(g.pendingScene()).toBeNull();
    for (let k = 0; k < 4; k++) atender(g);
    expect(g.pendingScene()?.id).toBe('cena_consultorio');
  });

  it('cena sem cenário pronto espera, e cena extra de capítulo passado não volta', () => {
    const g = new Game(Game.newState(T0), zero, T0);
    g.markSceneSeen('cena_intro');
    g.state.historia = { capitulo: 1, atendidos: 5, casos: ['c1_pingo'], semanas: 0, naSemana: 0 };
    expect(g.pendingScene()?.id).toBe('cena_chuva');
    expect(g.pendingScene((c) => c.id !== 'cena_chuva')).toBeNull();
    g.state.historia.capitulo = 2;
    expect(g.pendingScene()?.id).toBe('cena_vende_se');
  });

  it('todo fundo pintado aparece em alguma cena, e o tabuleiro acompanha a última', () => {
    const usados = new Set(CENAS.flatMap((c) => [c.fundo, ...c.falas.map((f) => f.fundo)]));
    for (const f of FUNDOS) expect(usados.has(f), f).toBe(true);
    expect(lugarDoTabuleiro([])).toBe('fundo-clinica-dentro');
    expect(lugarDoTabuleiro(['cena_consultorio', 'cena_plantao'])).toBe('fundo-clinica-noite');
  });
});
