import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { BALANCE } from '../src/data/balance';
import { CASOS, caso, ULTIMO_CAPITULO, casosDoCapitulo, metaDeAtendimentos } from '../src/data/casos';
import { MAX_LEVEL } from '../src/data/chains';
import { PATIENTS } from '../src/data/patients';
import { metaDaSemana, SEMANAS } from '../src/data/semanas';
import { PREMIO_DO_CAPITULO } from '../src/data/premios';
import { pularParaCapitulo } from '../src/core/teste';
import { CAPITULOS, CENAS, PERSONAGENS } from '../src/data/historia';
import { TAREFAS_REFORMA } from '../src/data/reforma';

const fixo = () => 0;

/** Entrega o primeiro pedido, colocando no tabuleiro o que ele pede. */
function atender(g: Game) {
  const o = g.state.orders[0];
  const livres = g.emptyCells();
  o.items.forEach((it, k) => (g.state.board[livres[k]] = { kind: 'item', chain: it.chain, level: it.level }));
  expect(g.completeOrder(o.id)).toBe(true);
}

/** Atende até o capítulo mudar. */
function terminarCapitulo(g: Game) {
  const cap = g.chapter();
  for (let k = 0; k < 200 && g.chapter() === cap; k++) atender(g);
}

describe('História: domicílio, compra da clínica e reforma', () => {
  it('começa no capítulo 1, sem clínica e sem poder reformar', () => {
    const g = new Game(undefined, fixo, 0);
    expect(g.chapter()).toBe(1);
    expect(g.state.clinicaComprada).toBe(false);
    g.state.patinhas = 999;
    expect(g.canRenovate()).toBe(false);
    expect(g.renovate()).toBeNull();
    expect(g.chapterProgress()).toEqual({ done: 0, goal: metaDeAtendimentos(1) });
  });

  it('atender os pacientes a domicílio leva ao capítulo 2 e avisa a tela', () => {
    const g = new Game(undefined, fixo, 0);
    const caps: number[] = [];
    g.on((e) => e.type === 'chapterChanged' && caps.push(e.chapter));
    for (let k = 0; k < metaDeAtendimentos(1) - 1; k++) atender(g);
    expect(g.chapter()).toBe(1);
    atender(g);
    expect(g.chapter()).toBe(2);
    expect(g.chapterProgress().goal).toBe(BALANCE.clinicPrice);
    expect(caps).toEqual([2]);
  });

  it('a clínica só é comprada no capítulo 2, com os casos resolvidos e com o dinheiro todo', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.coins = BALANCE.clinicPrice;
    expect(g.buyClinic()).toBe(false); // ainda no capítulo 1
    terminarCapitulo(g);
    g.state.coins = BALANCE.clinicPrice;
    expect(g.canBuyClinic()).toBe(false); // faltam os casos difíceis
    g.state.historia.casos.push(...casosDoCapitulo(2).map((c) => c.id));
    g.state.coins = BALANCE.clinicPrice - 1;
    expect(g.canBuyClinic()).toBe(false);
    g.state.coins = BALANCE.clinicPrice + 7;
    const eventos: string[] = [];
    g.on((e) => eventos.push(e.type));
    g.state.energy = 0;
    expect(g.buyClinic()).toBe(true);
    expect(g.state.coins).toBe(7);
    expect(g.state.clinicaComprada).toBe(true);
    expect(g.chapter()).toBe(3);
    expect(eventos).toEqual(['clinicBought', 'chapterChanged']);
    expect(g.buyClinic()).toBe(false);
  });

  it('a obra para quando chega um caso difícil e cobra moedas e patinhas', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.clinicaComprada = true;
    g.state.patinhas = 999;
    expect(g.canRenovate()).toBe(false); // sem moedas
    g.state.coins = TAREFAS_REFORMA[0].custo;
    g.state.xp = -9999; // sem prêmio de nível no meio da conta
    g.state.energy = 0;
    expect(g.renovate()?.id).toBe('terreno');
    expect(g.state.coins).toBe(0);
    g.state.coins = 99999;
    expect(g.casoPendente()?.id).toBe('c3_prego');
    expect(g.state.orders[0].caso).toBe('c3_prego');
    expect(g.renovate()).toBeNull();
    atender(g);
    expect(g.renovate()?.id).toBe('banco');
  });

  it('terminar a reforma inaugura a clínica (capítulo 4)', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.clinicaComprada = true;
    g.state.coins = 99999;
    g.state.patinhas = 999;
    const caps: number[] = [];
    g.on((e) => e.type === 'chapterChanged' && caps.push(e.chapter));
    for (let k = 0; k < TAREFAS_REFORMA.length; k++) {
      while (g.casoPendente()) atender(g);
      expect(g.renovate()).not.toBeNull();
    }
    expect(g.chapter()).toBe(4);
    expect(caps).toEqual([4]);
    expect(g.chapterProgress()).toEqual({ done: 0, goal: metaDeAtendimentos(4) });
  });

  it('as cenas aparecem na ordem da história, uma vez só', () => {
    const g = new Game(undefined, fixo, 0);
    expect(g.pendingScene()?.id).toBe('cena_intro');
    g.markSceneSeen('cena_intro');
    expect(g.pendingScene()).toBeNull();
    for (let k = 0; k < 5; k++) atender(g);
    expect(g.pendingScene()?.id).toBe('cena_chuva');
    g.markSceneSeen('cena_chuva');
    terminarCapitulo(g);
    expect(g.pendingScene()?.id).toBe('cena_vende_se');
    g.markSceneSeen('cena_vende_se');
    g.state.clinicaComprada = true;
    expect(g.pendingScene()?.id).toBe('cena_compra');
    g.markSceneSeen('cena_compra');
    expect(g.pendingScene()).toBeNull(); // a Bia só chega depois de duas tarefas
    g.state.reforma = ['terreno'];
    expect(g.pendingScene()?.id).toBe('cena_sitio');
    g.markSceneSeen('cena_sitio');
    g.state.reforma = ['terreno', 'banco'];
    expect(g.pendingScene()?.id).toBe('cena_bia');
    g.markSceneSeen('cena_bia');
    g.markSceneSeen('cena_bia');
    expect(g.state.seenChapters.filter((c) => c === 'cena_bia')).toHaveLength(1);
  });

  it('toda cena tem capítulo válido e personagens que existem', () => {
    expect(CAPITULOS.map((c) => c.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(CAPITULOS).toHaveLength(ULTIMO_CAPITULO);
    for (const c of CENAS) {
      expect(c.quando.capitulo).toBeGreaterThanOrEqual(1);
      expect(c.quando.capitulo).toBeLessThanOrEqual(CAPITULOS.length);
      expect(c.falas.length).toBeGreaterThan(0);
      for (const f of c.falas) if (f.quem !== 'narrador') expect(PERSONAGENS[f.quem]).toBeDefined();
    }
    expect(new Set(CENAS.map((c) => c.id)).size).toBe(CENAS.length);
    // cada capítulo tem uma cena de abertura, e as outras cabem dentro dele
    for (const { numero } of CAPITULOS) {
      const cenas = CENAS.filter((c) => c.quando.capitulo === numero);
      // o Ramiro chegou depois: quem já passou do capítulo 3 também é apresentado a ele
      expect(cenas.filter((c) => !c.nova && c.id !== 'cena_ramiro')).toHaveLength(1);
      for (const c of cenas) {
        if (metaDeAtendimentos(numero)) expect(c.quando.pedidos ?? 0, c.id).toBeLessThanOrEqual(metaDeAtendimentos(numero));
        expect(c.quando.casos ?? 0, c.id).toBeLessThanOrEqual(casosDoCapitulo(numero).length);
      }
    }
  });

  it('os casos especiais existem, crescem dentro do capítulo e pedem itens possíveis', () => {
    expect(new Set(CASOS.map((c) => c.id)).size).toBe(CASOS.length);
    for (const c of CASOS) {
      expect(PERSONAGENS[c.quem], c.id).toBeDefined();
      expect(PATIENTS.some((x) => x.id === c.patientId), c.id).toBe(true);
      expect(c.itens.length).toBeLessThanOrEqual(3);
      for (const it of c.itens) expect(it.level).toBeLessThanOrEqual(MAX_LEVEL);
    }
    for (const { numero } of CAPITULOS) {
      const n = casosDoCapitulo(numero).map((c) => ('atendidos' in c.quando ? c.quando.atendidos : c.quando.reforma));
      expect(n.length).toBeGreaterThanOrEqual(3);
      expect(n).toEqual([...new Set(n)].sort((a, b) => a - b));
    }
  });

  it('com um caso especial na fila, só ele faz o capítulo andar', () => {
    const g = new Game(undefined, fixo, 0);
    for (let k = 0; k < 4; k++) atender(g);
    expect(g.state.orders[0].caso).toBe('c1_pingo');
    expect(g.state.orders).toHaveLength(BALANCE.ordersVisible);
    const comum = g.state.orders[1];
    comum.items = [{ chain: 'curativos', level: 1 }];
    g.state.board[g.emptyCells()[0]] = { kind: 'item', chain: 'curativos', level: 1 };
    expect(g.completeOrder(comum.id)).toBe(true);
    expect(g.chapterProgress().done).toBe(4);
    const energia = (g.state.energy = 30); // com espaço na bateria
    g.state.xp = -9999; // sem prêmio de nível no meio da conta
    atender(g);
    expect(g.chapterProgress().done).toBe(5);
    expect(g.state.historia.casos).toEqual(['c1_pingo']);
    expect(g.state.energy).toBe(energia + caso('c1_pingo')!.premio.energia!);
  });

  it('a história inteira dá para terminar, do capítulo 1 ao 10, com todas as cenas', () => {
    const g = new Game(undefined, Math.random, 0);
    const vistas: string[] = [];
    for (let k = 0; k < 2000 && !(g.historiaCompleta() && !g.pendingScene()); k++) {
      const c = g.pendingScene();
      if (c) {
        g.markSceneSeen(c.id);
        vistas.push(c.id);
        continue;
      }
      g.state.coins += 500;
      g.state.patinhas += 5;
      // tabuleiro livre: o teste é sobre a ordem da história
      g.state.board = g.state.board.map((x) => (x?.kind === 'generator' ? x : null));
      if (g.canBuyClinic()) g.buyClinic();
      else if (g.canRenovate()) g.renovate();
      else atender(g);
    }
    expect(g.historiaCompleta()).toBe(true);
    expect(vistas).toEqual(CENAS.map((c) => c.id));
  });

  it('save da versão 9 não volta de capítulo e mantém o que já estava liberado', () => {
    const v9 = (extra: object) => {
      const v: any = { ...Game.newState(0), version: 9, ...extra };
      delete v.historia;
      return new Game(migrate(v)!, fixo, 0);
    };
    expect(v9({ ordersCompleted: 3, level: 1 }).chapter()).toBe(1);
    expect(v9({ ordersCompleted: 9, level: 3 }).chapter()).toBe(2);
    const obra = v9({ ordersCompleted: 20, level: 4, clinicaComprada: true, reforma: ['terreno', 'banco'] });
    expect(obra.chapter()).toBe(3);
    expect(obra.isLocked(2)).toBe(obra.state.level < obra.lockLevel(2)!);
    const pronta = v9({ ordersCompleted: 60, pedidosNaAbertura: 40, level: 7, clinicaComprada: true, reforma: TAREFAS_REFORMA.map((t) => t.id) });
    expect(pronta.chapter()).toBe(4);
    expect(pronta.chapterProgress().done).toBe(20);
    expect(pronta.isLocked(61)).toBe(false);
    expect(CENAS.filter((c) => c.quando.capitulo < 4).every((c) => pronta.state.seenChapters.includes(c.id))).toBe(true);
  });

  it('save da versão 5 com reforma feita vira dono da clínica e pula as cenas do começo', () => {
    const v5: any = { ...Game.newState(0), version: 5, reforma: ['lixo'], seenChapters: ['boas_vindas'] };
    delete v5.clinicaComprada;
    delete v5.inventario;
    delete v5.inventarioVagas;
    const s = migrate(v5)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.clinicaComprada).toBe(true);
    expect(s.inventario).toEqual([]);
    expect(s.inventarioVagas).toBe(BALANCE.inventorySlotsStart);
    const g = new Game(s, fixo, 0);
    expect(g.chapter()).toBe(3);
    expect(g.pendingScene()?.id).toBe('cena_compra');
  });

  it('save da versão 5 sem reforma começa a história do capítulo 1', () => {
    const v5: any = { ...Game.newState(0), version: 5 };
    delete v5.clinicaComprada;
    const s = migrate(v5)!;
    expect(s.clinicaComprada).toBe(false);
    expect(new Game(s, fixo, 0).pendingScene()?.id).toBe('cena_intro');
  });
});

describe('Maleta, energia por moedas e ajudas', () => {
  it('guarda e devolve itens, respeitando as vagas', () => {
    const g = new Game(undefined, fixo, 0);
    const livres = g.emptyCells();
    for (let k = 0; k < BALANCE.inventorySlotsStart + 1; k++) g.state.board[livres[k]] = { kind: 'item', chain: 'curativos', level: k + 1 };
    for (let k = 0; k < BALANCE.inventorySlotsStart; k++) expect(g.storeItem(livres[k])).toBe(true);
    expect(g.storeItem(livres[BALANCE.inventorySlotsStart])).toBe(false); // maleta cheia
    expect(g.state.inventario).toHaveLength(BALANCE.inventorySlotsStart);
    expect(g.state.board[livres[0]]).toBeNull();
    const idx = g.takeFromInventory(1)!;
    expect(g.state.board[idx]).toEqual({ kind: 'item', chain: 'curativos', level: 2 });
    expect(g.state.inventario.map((i) => i.level)).toEqual([1, 3, 4]);
    expect(g.takeFromInventory(9)).toBeNull();
  });

  it('não guarda gerador, item embalado nem item na bolha', () => {
    const g = new Game(undefined, fixo, 0);
    const gen = g.state.board.findIndex((c) => c?.kind === 'generator');
    const emb = g.state.board.findIndex((c) => c?.kind === 'item' && c.wrapped);
    expect(g.storeItem(gen)).toBe(false);
    expect(g.storeItem(emb)).toBe(false);
    const livre = g.emptyCells()[0];
    g.state.board[livre] = { kind: 'item', chain: 'curativos', level: 1, bubbleUntil: 99999 };
    expect(g.storeItem(livre)).toBe(false);
  });

  it('com o tabuleiro cheio o item fica na maleta', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.inventario = [{ chain: 'curativos', level: 1 }];
    for (const i of g.emptyCells()) g.state.board[i] = { kind: 'item', chain: 'remedios', level: 1 };
    expect(g.takeFromInventory(0)).toBeNull();
    expect(g.state.inventario).toHaveLength(1);
  });

  it('vaga extra dobra de preço e para no máximo', () => {
    const g = new Game(undefined, fixo, 0);
    expect(g.inventorySlotPrice()).toBe(BALANCE.inventorySlotPrice);
    expect(g.buyInventorySlot()).toBe(false); // sem moedas
    g.state.coins = 100000;
    expect(g.buyInventorySlot()).toBe(true);
    expect(g.state.inventarioVagas).toBe(BALANCE.inventorySlotsStart + 1);
    expect(g.inventorySlotPrice()).toBe(BALANCE.inventorySlotPrice * 2);
    while (g.buyInventorySlot());
    expect(g.state.inventarioVagas).toBe(BALANCE.inventorySlotsMax);
    expect(g.inventorySlotPrice()).toBe(0);
  });

  it('lanche troca moedas por energia', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.energy = 3;
    expect(g.buyEnergy(0)).toBe(false);
    g.state.coins = BALANCE.energyPackPrice;
    expect(g.buyEnergy(0)).toBe(true);
    expect(g.state.coins).toBe(0);
    expect(g.state.energy).toBe(3 + BALANCE.energyPack);
  });

  it('marca as casas que servem a pedidos e acha um par para a dica', () => {
    const g = new Game(undefined, fixo, 0);
    expect(g.neededCells().size).toBe(0);
    const o = g.state.orders[0];
    const livres = g.emptyCells();
    g.state.board[livres[0]] = { kind: 'item', chain: o.items[0].chain, level: o.items[0].level };
    expect(g.neededCells().has(livres[0])).toBe(true);
    // tabuleiro só com um par solto
    for (let i = 0; i < g.state.board.length; i++) if (g.state.board[i]?.kind === 'item') g.state.board[i] = null;
    expect(g.findMergePair()).toBeNull();
    g.state.board[livres[1]] = { kind: 'item', chain: 'petshop', level: 2 };
    g.state.board[livres[2]] = { kind: 'item', chain: 'petshop', level: 2 };
    expect(g.findMergePair()).toEqual([livres[1], livres[2]]);
  });
});

describe('Livro de coleção e tarefas do dia', () => {
  it('cada item descoberto paga uma vez no livro', () => {
    const g = new Game(undefined, fixo, 0);
    expect(g.canClaimCollection('curativos', 3)).toBe(false);
    expect(g.claimCollection('curativos', 3)).toBe(0);
    g.state.discovered.push('curativos:3');
    expect(g.unclaimedCollection()).toBe(1);
    expect(g.claimCollection('curativos', 3)).toBe(4 * BALANCE.collectionCoinsPerValue);
    expect(g.state.coins).toBe(4 * BALANCE.collectionCoinsPerValue);
    expect(g.claimCollection('curativos', 3)).toBe(0);
    expect(g.unclaimedCollection()).toBe(0);
  });

  it('tarefas do dia contam pedidos, junções e geradores, pagam uma vez e zeram no dia seguinte', () => {
    const dia1 = new Date(2026, 0, 10, 9).getTime();
    const g = new Game(undefined, fixo, dia1);
    const gen = g.state.board.findIndex((c) => c?.kind === 'generator');
    for (let k = 0; k < 3; k++) expect(g.tapGenerator(gen, dia1).ok).toBe(true);
    const livres = g.emptyCells();
    g.state.board[livres[0]] = { kind: 'item', chain: 'petshop', level: 1 };
    g.state.board[livres[1]] = { kind: 'item', chain: 'petshop', level: 1 };
    expect(g.move(livres[0], livres[1], dia1)).toBe('merged');
    const t = Object.fromEntries(g.dailyTasks(dia1).map((x) => [x.def.id, x.done]));
    expect(t).toEqual({ pedidos: 0, juncoes: 1, geradores: 3 });
    expect(g.claimDaily('juncoes', dia1)).toBe(false); // ainda não cumpriu
    g.state.diarias.feito.pedidos = 5;
    expect(g.dailyReady(dia1)).toBe(true);
    expect(g.claimDaily('pedidos', dia1)).toBe(true);
    expect(g.state.coins).toBe(40);
    expect(g.claimDaily('pedidos', dia1)).toBe(false);
    expect(g.canClaimDayBonus(dia1)).toBe(false);
    g.state.diarias.feito.juncoes = 20;
    g.state.diarias.feito.geradores = 30;
    const energia = (g.state.energy = 30); // com espaço na bateria
    expect(g.claimDaily('juncoes', dia1)).toBe(true);
    expect(g.state.energy).toBe(energia + 10);
    expect(g.claimDaily('geradores', dia1)).toBe(true); // dá um presente
    expect(g.state.board.some((c) => c?.kind === 'chest' && c.chest === 'presente')).toBe(true);
    expect(g.claimDayBonus(dia1)).toBe(true);
    expect(g.claimDayBonus(dia1)).toBe(false);
    const dia2 = new Date(2026, 0, 11, 0, 5).getTime();
    expect(g.dailyTasks(dia2).every((x) => x.done === 0 && !x.claimed)).toBe(true);
  });

  it('save antigo ganha o livro e as tarefas vazios', () => {
    const v5: any = { ...Game.newState(0), version: 5, discovered: ['curativos:1'] };
    delete v5.colecaoResgatada;
    delete v5.diarias;
    const s = migrate(v5)!;
    expect(s.colecaoResgatada).toEqual([]);
    expect(s.diarias).toEqual({ dia: '', feito: {}, resgatadas: [] });
    expect(new Game(s, fixo, 0).unclaimedCollection()).toBe(1);
  });
});

describe('Ferramentas: tesoura e coringa', () => {
  it('tesoura divide o item em dois do nível de baixo', () => {
    const g = new Game(undefined, fixo, 0);
    const [a, b] = g.emptyCells();
    g.state.board[a] = { kind: 'tool', tool: 'tesoura' };
    g.state.board[b] = { kind: 'item', chain: 'remedios', level: 4 };
    expect(g.move(a, b)).toBe('split');
    expect(g.state.board[a]).toEqual({ kind: 'item', chain: 'remedios', level: 3 });
    expect(g.state.board[b]).toEqual({ kind: 'item', chain: 'remedios', level: 3 });
  });

  it('tesoura não corta item de nível 1 nem embalado', () => {
    const g = new Game(undefined, fixo, 0);
    const [a, b] = g.emptyCells();
    g.state.board[a] = { kind: 'tool', tool: 'tesoura' };
    g.state.board[b] = { kind: 'item', chain: 'remedios', level: 1 };
    expect(g.move(a, b)).toBe('invalid');
    const emb = g.state.board.findIndex((c) => c?.kind === 'item' && c.wrapped);
    expect(g.move(a, emb)).toBe('invalid');
    expect(g.state.board[a]).toEqual({ kind: 'tool', tool: 'tesoura' });
  });

  it('coringa junta com qualquer item e conta como descoberta', () => {
    const g = new Game(undefined, fixo, 0);
    const [a, b] = g.emptyCells();
    g.state.board[a] = { kind: 'tool', tool: 'coringa' };
    g.state.board[b] = { kind: 'item', chain: 'petshop', level: 5 };
    expect(g.move(a, b)).toBe('wild');
    expect(g.state.board[a]).toBeNull();
    expect(g.state.board[b]).toEqual({ kind: 'item', chain: 'petshop', level: 6 });
    expect(g.state.discovered).toContain('petshop:6');
  });

  it('ferramenta move para casa vazia, não vai para a maleta e não é vendida', () => {
    const g = new Game(undefined, fixo, 0);
    const [a, b] = g.emptyCells();
    g.state.board[a] = { kind: 'tool', tool: 'coringa' };
    expect(g.move(a, b)).toBe('moved');
    expect(g.storeItem(b)).toBe(false);
    expect(g.sell(b)).toBe(0);
  });

  it('subir para nível ímpar dá tesoura; dia completo dá coringa', () => {
    const g = new Game(undefined, fixo, 0);
    g.state.level = 2;
    g.addXp(g.xpToNext());
    expect(g.state.level).toBe(3);
    expect(g.state.board.some((c) => c?.kind === 'tool' && c.tool === 'tesoura')).toBe(true);
    const dia = new Date(2026, 0, 10, 9).getTime();
    g.state.diarias = { dia: '2026-01-10', feito: { pedidos: 5, juncoes: 20, geradores: 30 }, resgatadas: ['pedidos', 'juncoes', 'geradores'] };
    expect(g.claimDayBonus(dia)).toBe(true);
    expect(g.state.board.some((c) => c?.kind === 'tool' && c.tool === 'coringa')).toBe(true);
  });
});

describe('Geradores melhorados e sequência de dias', () => {
  it('melhorar o gerador cobra moedas, pede nível do jogador e solta itens melhores', () => {
    const g = new Game(undefined, () => 0.99, 0); // sorteio alto: sempre o último nível da tabela
    const gen = g.state.board.findIndex((c) => c?.kind === 'generator');
    expect(g.generatorLevel(gen)).toBe(1);
    const up = g.nextGeneratorUpgrade(gen)!;
    g.state.coins = up.preco;
    expect(g.upgradeGenerator(gen)).toBe(false); // jogador no nível 1
    g.state.level = up.nivelJogador;
    expect(g.upgradeGenerator(gen)).toBe(true);
    expect(g.state.coins).toBe(0);
    expect(g.generatorLevel(gen)).toBe(2);
    const r = g.tapGenerator(gen, 0);
    expect(r.ok).toBe(true);
    if (r.ok) expect(g.state.board[r.index]).toMatchObject({ level: 3 });
    g.state.level = 99;
    g.state.coins = 999999;
    for (let nivel = 3; nivel <= 5; nivel++) expect(g.upgradeGenerator(gen)).toBe(true);
    expect(g.nextGeneratorUpgrade(gen)).toBeNull();
    expect(g.upgradeGenerator(gen)).toBe(false);
  });

  it('a sequência cresce em dias seguidos e zera se pular um dia', () => {
    const g = new Game(undefined, fixo, 0);
    const completar = (t: number) => {
      g.dailyTasks(t);
      g.state.diarias.resgatadas = ['pedidos', 'juncoes', 'geradores'];
      g.state.energy = 0;
      const antes = g.state.coins;
      expect(g.claimDayBonus(t)).toBe(true);
      return g.state.coins - antes;
    };
    const dia = (d: number) => new Date(2026, 0, d, 10).getTime();
    expect(completar(dia(1))).toBe(60 + 10);
    expect(g.dailyStreak(dia(1))).toBe(1);
    expect(completar(dia(2))).toBe(60 + 20);
    expect(g.dailyStreak(dia(3))).toBe(2); // ainda vale no dia seguinte
    expect(g.dailyStreak(dia(4))).toBe(0); // pulou o dia 3
    expect(completar(dia(4))).toBe(60 + 10);
  });
});

describe('prêmio de fim de capítulo', () => {
  const resolver = (g: Game) => {
    const c = g.casoPendente()!;
    const o = g.state.orders.find((x) => x.caso === c.id)!;
    o.items = [];
    expect(g.completeOrder(o.id)).toBe(true);
  };
  it('cada capítulo rende uma vez, na virada, e o último rende no final da história', () => {
    const g = new Game();
    pularParaCapitulo(g, 5);
    const avisos: string[] = [];
    g.on((e) => {
      if (e.type === 'chapterChanged') avisos.push(`cap${e.chapter}:${e.premio.moedas}`);
      if (e.type === 'storyFinished') avisos.push('fim');
    });
    const terminar = () => {
      for (const c of casosDoCapitulo(g.chapter())) {
        g.state.historia.atendidos = (c.quando as { atendidos: number }).atendidos - 1;
        g.fillOrders();
        resolver(g);
      }
    };
    terminar();
    expect(g.chapter()).toBe(6);
    expect(avisos).toEqual([`cap6:${PREMIO_DO_CAPITULO[4].moedas}`]);
    while (g.chapter() < 10) terminar();
    terminar();
    expect(avisos.filter((a) => a === 'fim')).toHaveLength(1);
    expect(PREMIO_DO_CAPITULO).toHaveLength(10);
  });
});

describe('semanas do bairro', () => {
  const noFim = () => {
    const g = new Game();
    pularParaCapitulo(g, 10);
    g.state.historia.casos = CASOS.map((c) => c.id);
    g.state.orders = [];
    g.fillOrders();
    return g;
  };
  const entregar = (g: Game, chain: 'curativos' | 'remedios') => {
    const o = g.state.orders[0];
    g.state.board[0] = { kind: 'item', chain, level: 1 };
    o.items = [{ chain, level: 1 }];
    expect(g.completeOrder(o.id)).toBe(true);
  };
  it('só começam depois do final e o destaque vale 2', () => {
    const cedo = new Game();
    expect(cedo.semana()).toBeNull();
    const g = noFim();
    expect(g.semana()).toMatchObject({ numero: 1, done: 0, goal: metaDaSemana(0) });
    entregar(g, 'curativos');
    expect(g.semana()!.done).toBe(2);
    entregar(g, 'remedios');
    expect(g.semana()!.done).toBe(3);
  });
  it('cumprir a meta entrega o prêmio e troca o tema', () => {
    const g = noFim();
    g.state.historia.naSemana = metaDaSemana(0) - 1;
    const avisos: string[] = [];
    g.on((e) => e.type === 'weekFinished' && avisos.push(e.semana.nome));
    const antes = g.state.coins;
    entregar(g, 'curativos');
    expect(avisos).toEqual([SEMANAS[0].nome]);
    expect(g.state.coins).toBeGreaterThanOrEqual(antes + SEMANAS[0].premio.moedas!);
    expect(g.semana()).toMatchObject({ numero: 2, done: 0, def: SEMANAS[1] });
    g.state.historia.semanas = SEMANAS.length;
    expect(g.semana()!.def).toBe(SEMANAS[0]);
    expect(metaDaSemana(50)).toBe(metaDaSemana(10));
  });
  it('save da versão 13 ganha a contagem zerada', () => {
    const antigo: any = JSON.parse(JSON.stringify({ ...noFim().state, version: 13 }));
    delete antigo.historia.semanas;
    delete antigo.historia.naSemana;
    expect(migrate(antigo)!.historia).toMatchObject({ semanas: 0, naSemana: 0, capitulo: 10 });
  });
});
