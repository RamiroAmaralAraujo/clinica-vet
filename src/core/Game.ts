// Toda a regra do jogo, sem nada de desenho. A cena só chama estes métodos e redesenha.
import { BALANCE, LOCKED_CELLS, PULGAS, START_WRAPPED } from '../data/balance';
import { BAUS, type BauId } from '../data/baus';
import { caso, casosDoCapitulo, ULTIMO_CAPITULO, metaDeAtendimentos, type CasoDef } from '../data/casos';
import { CHAINS, MAX_LEVEL, type ChainId } from '../data/chains';
import { Adocao, adocaoNova } from './adocao';
import { Ajudantes } from './ajudantes';
import { GENERATORS, GENERATOR_MAX_LEVEL, GENERATOR_UPGRADES, type GeneratorDef, type GeneratorUpgrade } from '../data/generators';
import { PET_NAMES, sortearPaciente } from '../data/patients';
import { LEVELS, levelDef, unlockedChains } from '../data/progression';
import { TAREFAS_REFORMA, type TarefaReforma } from '../data/reforma';
import type { EstadoMundo } from './mundo';
import { CENAS, type CenaDef } from '../data/historia';
import { Apagao, apagaoNovo } from './apagao';
import { fugaNova, Fugas } from './fuga';
import { metaDaSemana, SEMANAS, type SemanaDef } from '../data/semanas';
import { DIARIAS, PREMIO_DIA_COMPLETO, type DiariaDef, type DiariaId } from '../data/diarias';
import { CESTA, CHANCE_MOEDA, ELOGIO, PREMIO_DO_CAPITULO, RELAMPAGO, TURBO, VALOR_MOEDA, type Premio } from '../data/premios';
import { Construcao, construcaoNova, type MomentoDaHistoria } from './construcao';
import { diaDe } from './dia';
import { desafioNovo, Minigames } from './minigames';
import { LANCHES_POR_DIA } from '../data/desafio';
import { Diversao, diversaoNova } from './Diversao';
import { Cartas } from './Cartas';
import { Festas } from './Festas';
import { Premios, premiosNovos } from './Premios';
import { defaultRng, pick, randInt, type Rng } from './rng';
import type { Cell, Order, OrderItem, SaveData, ToolId } from './types';

export const SAVE_VERSION = 21;

export type GameEvent =
  | { type: 'levelUp'; level: number }
  | { type: 'generatorUnlocked'; generator: GeneratorDef }
  | { type: 'discovered'; chain: ChainId; level: number }
  | { type: 'orderCompleted'; order: Order; coins: number; xp: number }
  | { type: 'cellsUnlocked'; cells: number[] }
  | { type: 'bubbleSpawned'; index: number }
  | { type: 'chestPlaced'; index: number; chest: BauId }
  | { type: 'toolPlaced'; index: number; tool: ToolId }
  | { type: 'orderExpired'; order: Order }
  | { type: 'coinPlaced'; index: number }
  | { type: 'basketPlaced'; index: number }
  | { type: 'flashStarted'; order: Order }
  | { type: 'flashWon'; order: Order; premio: Premio }
  | { type: 'praised'; order: Order; muralCheio: boolean }
  | { type: 'raceFinished'; lugar: number }
  | { type: 'caseSolved'; caso: CasoDef }
  | { type: 'fleaJumped'; index: number }
  | { type: 'fleasGone'; cells: number[] }
  | { type: 'renovated'; task: TarefaReforma }
  | { type: 'clinicBought' }
  | { type: 'chapterChanged'; chapter: number; premio: Premio } // premio: o que rendeu o capítulo que acabou
  | { type: 'storyFinished'; premio: Premio }
  | { type: 'energyOverflow'; coins: number } // a energia que não coube na bateria virou moedas
  | { type: 'coffee'; energy: number } // a Dona Lurdes trouxe café
  | { type: 'weekFinished'; semana: SemanaDef; premio: Premio };

export type TapResult =
  | { ok: true; index: number; turbo: boolean }
  | { ok: false; reason: 'noEnergy' | 'boardFull' | 'notGenerator' };

export type MoveResult = 'moved' | 'merged' | 'swapped' | 'unwrapped' | 'split' | 'wild' | 'invalid';

export type ChestTap =
  | { kind: 'started'; seconds: number } // começou a destrancar
  | { kind: 'waiting'; seconds: number } // ainda trancado
  | { kind: 'dropped'; index: number; emptied: boolean } // soltou um item na casa `index`
  | { kind: 'boardFull' }
  | { kind: 'notChest' };

/** Item que dá para arrastar, vender, guardar e entregar. */
export function itemSolto(c: Cell): c is Extract<Cell, { kind: 'item' }> {
  return c?.kind === 'item' && !c.wrapped && !c.bubbleUntil && !c.pulga;
}

export class Game {
  state: SaveData;
  readonly premios: Premios;
  readonly diversao: Diversao;
  readonly minigames: Minigames;
  readonly apagao: Apagao;
  readonly fugas: Fugas;
  readonly festas: Festas;
  readonly cartas: Cartas;
  readonly adocao: Adocao;
  readonly ajudantes: Ajudantes;
  readonly construcao: Construcao;
  private rng: Rng;
  private vendaDesfazivel: { cell: Cell; index: number; valor: number } | null = null;
  private ultimoTick = 0;
  private listeners: ((e: GameEvent) => void)[] = [];

  constructor(state?: SaveData, rng: Rng = defaultRng, now = Date.now()) {
    this.rng = rng;
    this.state = state ?? Game.newState(now);
    this.premios = new Premios(this, rng);
    this.diversao = new Diversao(this, rng);
    this.minigames = new Minigames(this);
    this.apagao = new Apagao(this);
    this.fugas = new Fugas(this);
    this.festas = new Festas(this);
    this.cartas = new Cartas(this);
    this.adocao = new Adocao(this);
    this.ajudantes = new Ajudantes(this);
    this.construcao = new Construcao(this);
    this.relocateFromLocked();
    this.ensureGeneratorsPlaced();
    this.garantirCesta(now);
    this.placePending();
    this.fillOrders(now);
  }

  static newState(now = Date.now()): SaveData {
    const cells = BALANCE.boardCols * BALANCE.boardRows;
    const board = Array<Cell>(cells).fill(null);
    for (const w of START_WRAPPED) board[w.index] = { kind: 'item', chain: w.chain, level: w.level, wrapped: true };
    return {
      version: SAVE_VERSION,
      board,
      energy: BALANCE.energyStart,
      energyUpdatedAt: now,
      coins: BALANCE.coinsStart,
      xp: 0,
      level: 1,
      orders: [],
      nextOrderId: 1,
      discovered: [],
      ordersCompleted: 0,
      seenChapters: [],
      combina: { nivel: 1, estrelas: [] },
      minigames: {},
      desafio: desafioNovo(),
      apagao: apagaoNovo(),
      fuga: fugaNova(),
      patinhas: 0,
      reforma: [],
      pendingCells: [],
      clinicaComprada: false,
      inventario: [],
      inventarioVagas: BALANCE.inventorySlotsStart,
      colecaoResgatada: [],
      diarias: { dia: '', feito: {}, resgatadas: [] },
      mundoVisto: 0,
      turbo: false,
      proximoRelampago: 0,
      adocao: adocaoNova(),
      ajudantes: {},
      historia: { capitulo: 1, atendidos: 0, casos: [], semanas: 0, naSemana: 0 },
      pedidosNaAbertura: 0,
      construcao: construcaoNova(),
      diversao: diversaoNova(),
      premios: premiosNovos(now),
    };
  }

  /** Escuta os eventos do jogo. Devolve a função que para de escutar (usada quando a tela fecha). */
  on(fn: (e: GameEvent) => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((f) => f !== fn);
    };
  }

  private emit(e: GameEvent) {
    for (const fn of this.listeners) fn(e);
  }

  // ---------- Energia ----------

  /** O máximo que dá para guardar, venha de onde vier (menos durante o conserto do apagão). */
  energiaMax(): number {
    return this.apagao.limite();
  }

  /** Prêmio de energia: enche até o limite, e cada ponto que não cabe vira 1 moeda. */
  ganharEnergia(quanto: number) {
    if (quanto <= 0) return;
    const s = this.state;
    const cabe = Math.max(0, Math.min(quanto, this.energiaMax() - s.energy));
    s.energy += cabe;
    const sobra = quanto - cabe;
    if (!sobra) return;
    s.coins += sobra;
    this.emit({ type: 'energyOverflow', coins: sobra });
  }

  /** Uma vez por dia, quando falta energia, a Dona Lurdes aparece com café. Devolve se ele chegou agora. */
  private tomarCafe(now: number): boolean {
    const quanto = this.ajudantes.bonus('cafe');
    const a = this.state.apagao;
    if (!quanto || a.cafe === diaDe(now)) return false;
    a.cafe = diaDe(now);
    this.ganharEnergia(quanto);
    this.emit({ type: 'coffee', energy: quanto });
    return true;
  }

  /** Tempo para voltar 1 de energia (a fornada da Marina diminui). */
  segundosPorEnergia(): number {
    return BALANCE.energyRegenSeconds - this.ajudantes.bonus('recarga');
  }

  /** Aplica a recarga desde a última atualização (funciona com o app fechado). */
  tickEnergy(now = Date.now()) {
    const s = this.state;
    if (s.energy >= this.energiaMax()) {
      s.energyUpdatedAt = now;
      return;
    }
    const period = this.segundosPorEnergia() * 1000;
    const gained = Math.floor((now - s.energyUpdatedAt) / period);
    if (gained > 0) {
      s.energy = Math.min(this.energiaMax(), s.energy + gained);
      s.energyUpdatedAt += gained * period;
      if (s.energy >= this.energiaMax()) s.energyUpdatedAt = now;
    }
  }

  /** Segundos até a próxima unidade de energia (0 se cheia). */
  secondsToNextEnergy(now = Date.now()): number {
    if (this.state.energy >= this.energiaMax()) return 0;
    const period = this.segundosPorEnergia() * 1000;
    return Math.ceil((period - (now - this.state.energyUpdatedAt)) / 1000);
  }

  // ---------- Tabuleiro ----------

  /** Nível que libera a casa, ou 0 se ela já está livre para este jogador. */
  lockLevel(i: number): number {
    const lv = LOCKED_CELLS[i] ?? 0;
    return lv > this.state.level ? lv : 0;
  }

  isLocked(i: number): boolean {
    return this.lockLevel(i) > 0;
  }

  emptyCells(): number[] {
    const out: number[] = [];
    this.state.board.forEach((c, i) => c === null && !this.isLocked(i) && out.push(i));
    return out;
  }

  /** Casa livre mais próxima de `from` (distância de Manhattan). */
  nearestEmpty(from: number): number | null {
    const cols = BALANCE.boardCols;
    const fx = from % cols;
    const fy = Math.floor(from / cols);
    let best: number | null = null;
    let bestD = Infinity;
    for (const i of this.emptyCells()) {
      const d = Math.abs((i % cols) - fx) + Math.abs(Math.floor(i / cols) - fy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  /** Saves antigos podem ter itens em casas que agora estão bloqueadas: move para a casa livre mais próxima. */
  private relocateFromLocked() {
    const b = this.state.board;
    b.forEach((c, i) => {
      if (c && this.isLocked(i)) {
        b[i] = null;
        const to = this.nearestEmpty(i);
        if (to !== null) b[to] = c;
      }
    });
  }

  private ensureGeneratorsPlaced() {
    for (const g of GENERATORS) {
      if (g.unlockLevel > this.state.level) continue;
      const placed = this.state.board.some((c) => c?.kind === 'generator' && c.id === g.id);
      if (placed) continue;
      // Geradores ficam na última linha, da esquerda para a direita.
      const lastRow = (BALANCE.boardRows - 1) * BALANCE.boardCols;
      let idx: number | null = null;
      for (let i = lastRow; i < this.state.board.length; i++) {
        if (this.state.board[i] === null && !this.isLocked(i)) {
          idx = i;
          break;
        }
      }
      idx ??= this.nearestEmpty(lastRow);
      if (idx === null) continue; // tabuleiro cheio: tenta de novo depois
      this.state.board[idx] = { kind: 'generator', id: g.id };
      this.emit({ type: 'generatorUnlocked', generator: g });
    }
  }

  /** Toque num gerador: gasta energia e cria um item numa casa livre próxima. */
  tapGenerator(index: number, now = Date.now()): TapResult {
    const cell = this.state.board[index];
    if (cell?.kind !== 'generator') return { ok: false, reason: 'notGenerator' };
    const gen = GENERATORS.find((g) => g.id === cell.id)!;
    this.tickEnergy(now);
    if (this.state.energy < gen.energyCost) this.tomarCafe(now);
    if (this.state.energy < gen.energyCost) return { ok: false, reason: 'noEnergy' };
    // turbo: gasta o dobro e o item sai um nível acima (com energia só para um toque normal, segue normal)
    const turbo = this.turboLigado() && this.state.energy >= gen.energyCost * TURBO.energia;
    const target = this.nearestEmpty(index);
    if (target === null) return { ok: false, reason: 'boardFull' };

    const wasFull = this.state.energy >= this.energiaMax();
    this.state.energy -= gen.energyCost * (turbo ? TURBO.energia : 1);
    if (wasFull) this.state.energyUpdatedAt = now;

    let r = this.rng();
    const drops = this.generatorLevel(index) > 1 ? GENERATOR_UPGRADES[this.generatorLevel(index) - 2].drops : gen.drops;
    let level = drops[0].level;
    for (const d of drops) {
      if (r < d.chance) {
        level = d.level;
        break;
      }
      r -= d.chance;
    }
    if (turbo) level = Math.min(MAX_LEVEL, level + 1);
    this.vendaDesfazivel = null;
    this.state.board[target] = { kind: 'item', chain: gen.chain, level };
    this.discover(gen.chain, level);
    this.countDaily('geradores', now);
    this.premios.contar('geradores');
    return { ok: true, index: target, turbo };
  }

  // ---------- Turbo ----------

  turboLiberado(): boolean {
    return this.state.level >= TURBO.desdeNivel;
  }

  turboLigado(): boolean {
    return this.state.turbo && this.turboLiberado();
  }

  alternarTurbo(): boolean {
    if (!this.turboLiberado()) return false;
    this.state.turbo = !this.state.turbo;
    return true;
  }

  // ---------- Cesta de doações ----------

  private garantirCesta(now: number) {
    if (this.state.level < CESTA.desdeNivel) return;
    const tem = (c: Cell) => c?.kind === 'cesta';
    if (this.state.board.some(tem) || this.state.pendingCells.some(tem)) return;
    this.state.pendingCells.push({ kind: 'cesta', estoque: CESTA.capacidade, desde: now });
  }

  /** Itens prontos na cesta e segundos até o próximo (0 se cheia). */
  estoqueDaCesta(index: number, now = Date.now()): { estoque: number; segundos: number } {
    const c = this.state.board[index];
    if (c?.kind !== 'cesta') return { estoque: 0, segundos: 0 };
    if (c.estoque < CESTA.capacidade) {
      const n = Math.max(0, Math.floor((now - c.desde) / CESTA.recargaMs));
      c.estoque = Math.min(CESTA.capacidade, c.estoque + n);
      c.desde += n * CESTA.recargaMs;
    }
    if (c.estoque >= CESTA.capacidade) return { estoque: c.estoque, segundos: 0 };
    return { estoque: c.estoque, segundos: Math.ceil((CESTA.recargaMs - (now - c.desde)) / 1000) };
  }

  /** Toque na cesta: solta um item de qualquer cadeia liberada, sem gastar energia. */
  tapCesta(index: number, now = Date.now()): { ok: true; index: number } | { ok: false; reason: 'vazia' | 'boardFull' | 'notCesta' } {
    const c = this.state.board[index];
    if (c?.kind !== 'cesta') return { ok: false, reason: 'notCesta' };
    if (this.estoqueDaCesta(index, now).estoque <= 0) return { ok: false, reason: 'vazia' };
    const target = this.nearestEmpty(index);
    if (target === null) return { ok: false, reason: 'boardFull' };
    if (c.estoque >= CESTA.capacidade) c.desde = now;
    c.estoque--;
    let r = this.rng();
    const lv = CESTA.drops.findIndex((p) => (r -= p) < 0);
    const level = lv < 0 ? CESTA.drops.length : lv + 1;
    const chain = pick(unlockedChains(this.state.level), this.rng);
    this.vendaDesfazivel = null;
    this.state.board[target] = { kind: 'item', chain, level };
    this.discover(chain, level);
    return { ok: true, index: target };
  }

  // ---------- Moedas do tabuleiro ----------

  darMoedaNoTabuleiro(level: number) {
    this.state.pendingCells.push({ kind: 'coin', level });
    this.placePending();
  }

  /** Recolhe a moeda (ou pilha) da casa. Devolve quanto valia. */
  recolherMoeda(index: number): number {
    const c = this.state.board[index];
    if (c?.kind !== 'coin') return 0;
    const v = VALOR_MOEDA[c.level - 1];
    this.vendaDesfazivel = null;
    this.state.board[index] = null;
    this.state.coins += v;
    this.premios.contar('moedasTab', v);
    this.placePending();
    return v;
  }

  // ---------- Organizar ----------

  /** Junta os itens soltos por cadeia e nível, do maior para o menor. Geradores e afins ficam onde estão. */
  organizar(): boolean {
    const b = this.state.board;
    const solto = (c: Cell) => itemSolto(c) || c?.kind === 'coin';
    const casas = b.map((c, i) => ((c === null || solto(c)) && !this.isLocked(i) ? i : -1)).filter((i) => i >= 0);
    const ordem = Object.keys(CHAINS);
    const chave = (c: Cell) => (c?.kind === 'item' ? ordem.indexOf(c.chain) * 100 - c.level : c?.kind === 'coin' ? 9000 - c.level : 0);
    const itens = casas.map((i) => b[i]).filter((c) => c !== null).sort((x, y) => chave(x) - chave(y));
    let mudou = false;
    casas.forEach((i, k) => {
      const novo = itens[k] ?? null;
      if (b[i] !== novo) mudou = true;
      b[i] = novo;
    });
    if (mudou) this.vendaDesfazivel = null;
    return mudou;
  }

  // ---------- Prêmios ----------

  /** Entrega um prêmio inteiro de uma vez. */
  darPremio(p: Premio) {
    const s = this.state;
    s.coins += p.moedas ?? 0;
    this.ganharEnergia(p.energia ?? 0);
    s.patinhas += p.patinhas ?? 0;
    s.premios.album.pacotes += p.figurinhas ?? 0;
    s.premios.roleta.fichas += p.fichas ?? 0;
    if (p.ingressos) this.diversao.ganharIngressos(p.ingressos);
    for (let k = 0; k < (p.presente ?? 0); k++) this.giveChest('presente');
    for (let k = 0; k < (p.bau ?? 0); k++) this.giveChest('bau');
    for (let k = 0; k < (p.coringa ?? 0); k++) this.giveTool('coringa');
    for (let k = 0; k < (p.tesoura ?? 0); k++) this.giveTool('tesoura');
  }

  /** Tira um item do tabuleiro para uma entrega (bingo, van de doações). */
  tirarDoTabuleiro(index: number) {
    this.state.board[index] = null;
    this.vendaDesfazivel = null;
    this.placePending();
  }

  avisarCorrida(lugar: number) {
    this.emit({ type: 'raceFinished', lugar });
  }

  /** Nível de melhoria do gerador na casa `index` (1 se não for gerador ou nunca melhorou). */
  generatorLevel(index: number): number {
    const c = this.state.board[index];
    return c?.kind === 'generator' ? (c.nivel ?? 1) : 1;
  }

  /** Próxima melhoria do gerador (null se já está no máximo). */
  nextGeneratorUpgrade(index: number): GeneratorUpgrade | null {
    const c = this.state.board[index];
    if (c?.kind !== 'generator') return null;
    const lv = c.nivel ?? 1;
    if (lv >= GENERATOR_MAX_LEVEL) return null;
    const up = GENERATOR_UPGRADES[lv - 1];
    return { ...up, preco: Math.round(up.preco * (1 - this.ajudantes.bonus('oficina') / 100)) };
  }

  canUpgradeGenerator(index: number): boolean {
    const up = this.nextGeneratorUpgrade(index);
    return !!up && this.state.level >= up.nivelJogador && this.state.coins >= up.preco;
  }

  /** Melhora o gerador: gasta moedas e ele passa a soltar itens melhores. */
  upgradeGenerator(index: number): boolean {
    const c = this.state.board[index];
    const up = this.nextGeneratorUpgrade(index);
    if (c?.kind !== 'generator' || !up || !this.canUpgradeGenerator(index)) return false;
    this.state.coins -= up.preco;
    c.nivel = up.nivel;
    return true;
  }

  /** Arrastar de `from` para `to`. Dois itens iguais viram o próximo nível. */
  move(from: number, to: number, now = Date.now()): MoveResult {
    if (from === to || this.isLocked(to) || this.isLocked(from)) return 'invalid';
    const b = this.state.board;
    const a = b[from];
    const c = b[to];
    if (!a) return 'invalid';
    this.vendaDesfazivel = null;
    if (a.kind === 'item' && !itemSolto(a)) return 'invalid'; // embalado, na bolha ou com pulga não sai do lugar
    if (c?.kind === 'item' && c.bubbleUntil) return 'invalid';
    if (c === null) {
      b[to] = a;
      b[from] = null;
      return 'moved';
    }
    if (a.kind === 'coin' && c.kind === 'coin' && a.level === c.level && a.level < VALOR_MOEDA.length) {
      b[to] = { kind: 'coin', level: a.level + 1 };
      b[from] = null;
      this.placePending();
      return 'merged';
    }
    if (a.kind === 'tool' && c.kind === 'item' && !c.wrapped) return this.useTool(from, to, now);
    if (
      a.kind === 'item' &&
      c.kind === 'item' &&
      a.chain === c.chain &&
      a.level === c.level &&
      a.level < MAX_LEVEL
    ) {
      const unwrapped = !!c.wrapped;
      b[to] = { kind: 'item', chain: a.chain, level: a.level + 1 };
      b[from] = null;
      this.discover(a.chain, a.level + 1);
      this.maybeBubble(a.chain, a.level + 1, to, now);
      this.placePending();
      this.countDaily('juncoes', now);
      this.premios.aoJuntar();
      this.espantarPulgas(to);
      return unwrapped ? 'unwrapped' : 'merged';
    }
    if (c.kind === 'item' && !itemSolto(c)) return 'invalid'; // não dá para trocar de lugar com item embalado ou com pulga
    b[to] = a;
    b[from] = c;
    return 'swapped';
  }

  /** Usa a ferramenta em `from` no item em `to`. */
  private useTool(from: number, to: number, now: number): MoveResult {
    const b = this.state.board;
    const t = b[from];
    const it = b[to];
    if (t?.kind !== 'tool' || it?.kind !== 'item' || it.wrapped) return 'invalid';
    if (t.tool === 'coringa') {
      // o coringa vira uma cópia do item e os dois se juntam na hora
      if (it.level >= MAX_LEVEL) return 'invalid';
      b[from] = null;
      b[to] = { kind: 'item', chain: it.chain, level: it.level + 1, bubbleUntil: it.bubbleUntil };
      if (!it.bubbleUntil) delete (b[to] as { bubbleUntil?: number }).bubbleUntil;
      this.discover(it.chain, it.level + 1);
      this.countDaily('juncoes', now);
      this.premios.aoJuntar();
      this.espantarPulgas(to);
      return 'wild';
    }
    // tesoura: o item vira dois do nível de baixo (o segundo vai para onde estava a tesoura)
    if (it.level <= 1 || it.bubbleUntil) return 'invalid';
    b[to] = { kind: 'item', chain: it.chain, level: it.level - 1 };
    b[from] = { kind: 'item', chain: it.chain, level: it.level - 1 };
    return 'split';
  }

  /** Coloca uma ferramenta no tabuleiro (ou na fila, se não houver casa livre). */
  giveTool(tool: ToolId) {
    this.state.pendingCells.push({ kind: 'tool', tool });
    this.placePending();
  }

  /** Vende um item por moedas. Geradores não podem ser vendidos. */
  sell(index: number): number {
    const cell = this.state.board[index];
    if (!itemSolto(cell)) return 0;
    const value = CHAINS[cell.chain].items[cell.level - 1].sellValue;
    this.state.board[index] = null;
    this.state.coins += value;
    this.placePending();
    this.vendaDesfazivel = { cell, index, valor: value };
    return value;
  }

  /** Moedas a devolver para desfazer a última venda (0 se não dá mais). Vale até a próxima jogada. */
  valorParaDesfazer(): number {
    const v = this.vendaDesfazivel;
    return v && this.state.coins >= v.valor ? v.valor : 0;
  }

  /** Desfaz a última venda: devolve as moedas e o item volta (à mesma casa, se ela seguir livre). */
  desfazerVenda(): number | null {
    const v = this.vendaDesfazivel;
    if (!v || !this.valorParaDesfazer()) return null;
    const idx = this.state.board[v.index] === null ? v.index : this.nearestEmpty(v.index);
    if (idx === null) return null;
    this.state.coins -= v.valor;
    this.state.board[idx] = v.cell;
    this.vendaDesfazivel = null;
    return idx;
  }

  // ---------- Bolhas ----------

  /** Depois de um merge, às vezes uma cópia do item novo aparece numa bolha ao lado. */
  private maybeBubble(chain: ChainId, level: number, near: number, now: number) {
    // sorteio "pelo alto" (rng perto de 1): com rng fixo em 0 os testes ficam sem bolhas
    if (this.rng() <= 1 - BALANCE.bubbleChance * (this.diversao.temBonus('bolhas', now) ? 2 : 1)) return;
    const idx = this.nearestEmpty(near);
    if (idx === null) return;
    this.state.board[idx] = { kind: 'item', chain, level, bubbleUntil: now + BALANCE.bubbleSeconds * 1000 };
    this.emit({ type: 'bubbleSpawned', index: idx });
  }

  bubblePrice(index: number): number {
    const c = this.state.board[index];
    if (c?.kind !== 'item' || !c.bubbleUntil) return 0;
    return 2 ** (c.level - 1) * BALANCE.bubblePricePerValue;
  }

  /** Compra o item da bolha com moedas: ele vira um item normal. */
  buyBubble(index: number): boolean {
    const c = this.state.board[index];
    const price = this.bubblePrice(index);
    if (c?.kind !== 'item' || !price || this.state.coins < price) return false;
    this.state.coins -= price;
    delete c.bubbleUntil;
    return true;
  }

  /** Bolhas que passaram do tempo estouram e somem. Devolve as casas que estouraram. */
  popBubbles(now = Date.now()): number[] {
    const out: number[] = [];
    this.state.board.forEach((c, i) => {
      if (c?.kind === 'item' && c.bubbleUntil && c.bubbleUntil <= now) {
        this.state.board[i] = null;
        out.push(i);
      }
    });
    if (out.length) this.placePending();
    return out;
  }

  // ---------- Presentes e baús ----------

  /** Coloca um presente ou baú no tabuleiro (ou na fila, se não houver casa livre). */
  giveChest(id: BauId) {
    const def = BAUS[id];
    const chains = unlockedChains(this.state.level);
    const max = Math.max(1, Math.min(def.nivelMax, levelDef(this.state.level).maxOrderLevel - 1));
    const contents: OrderItem[] = [];
    for (let k = 0; k < def.itens; k++) contents.push({ chain: pick(chains, this.rng), level: randInt(1, max, this.rng) });
    this.state.pendingCells.push({ kind: 'chest', chest: id, contents });
    this.placePending();
  }

  /** Põe no tabuleiro o que estava esperando casa livre (perto do centro). */
  placePending() {
    const center = Math.floor(BALANCE.boardRows / 2) * BALANCE.boardCols + Math.floor(BALANCE.boardCols / 2);
    while (this.state.pendingCells.length) {
      const idx = this.nearestEmpty(center);
      if (idx === null) return;
      const cell = this.state.pendingCells.shift()!;
      this.state.board[idx] = cell;
      if (cell?.kind === 'chest') this.emit({ type: 'chestPlaced', index: idx, chest: cell.chest });
      if (cell?.kind === 'tool') this.emit({ type: 'toolPlaced', index: idx, tool: cell.tool });
      if (cell?.kind === 'coin') this.emit({ type: 'coinPlaced', index: idx });
      if (cell?.kind === 'cesta') this.emit({ type: 'basketPlaced', index: idx });
    }
  }

  /** Toque no baú: destranca (se tiver tempo) ou solta o próximo item numa casa livre. */
  tapChest(index: number, now = Date.now()): ChestTap {
    const c = this.state.board[index];
    if (c?.kind !== 'chest') return { kind: 'notChest' };
    const def = BAUS[c.chest];
    if (def.segundos > 0 && c.openAt === undefined) {
      c.openAt = now + def.segundos * 1000;
      return { kind: 'started', seconds: def.segundos };
    }
    if (c.openAt !== undefined && now < c.openAt) return { kind: 'waiting', seconds: Math.ceil((c.openAt - now) / 1000) };
    const target = this.nearestEmpty(index);
    if (target === null) return { kind: 'boardFull' };
    const it = c.contents.shift()!;
    this.vendaDesfazivel = null;
    this.state.board[target] = { kind: 'item', chain: it.chain, level: it.level };
    this.discover(it.chain, it.level);
    const emptied = c.contents.length === 0;
    if (emptied) {
      this.state.board[index] = null;
      this.placePending();
    }
    return { kind: 'dropped', index: target, emptied };
  }

  /** Moedas para abrir o baú na hora (0 se já está aberto ou nem começou). */
  chestSkipPrice(index: number, now = Date.now()): number {
    const c = this.state.board[index];
    if (c?.kind !== 'chest' || c.openAt === undefined || now >= c.openAt) return 0;
    return Math.ceil((c.openAt - now) / 60000) * BALANCE.chestSkipCoinsPerMinute;
  }

  skipChest(index: number, now = Date.now()): boolean {
    const price = this.chestSkipPrice(index, now);
    const c = this.state.board[index];
    if (!price || c?.kind !== 'chest' || this.state.coins < price) return false;
    this.state.coins -= price;
    c.openAt = now;
    return true;
  }

  private discover(chain: ChainId, level: number) {
    const key = `${chain}:${level}`;
    if (!this.state.discovered.includes(key)) {
      this.state.discovered.push(key);
      this.emit({ type: 'discovered', chain, level });
    }
  }

  // ---------- Pedidos ----------

  fillOrders(now = Date.now()) {
    this.chamarCaso();
    while (this.state.orders.length < BALANCE.ordersVisible) {
      this.state.orders.push(this.makeOrder(now));
    }
  }

  /** Caso especial que já chegou e ainda não foi resolvido: ele segura a história até ser atendido. */
  casoPendente(): CasoDef | null {
    const h = this.state.historia;
    const c = casosDoCapitulo(this.chapter()).find((x) => !h.casos.includes(x.id));
    if (!c) return null;
    const chegou = 'atendidos' in c.quando ? h.atendidos >= c.quando.atendidos - 1 : this.state.reforma.length >= c.quando.reforma;
    return chegou ? c : null;
  }

  /** Próximo caso especial do capítulo, mesmo que ainda não tenha chegado. */
  proximoCaso(): CasoDef | null {
    return casosDoCapitulo(this.chapter()).find((x) => !this.state.historia.casos.includes(x.id)) ?? null;
  }

  /** O caso especial entra no primeiro cartão. Se os cartões estiverem cheios, toma o lugar do último pedido comum. */
  private chamarCaso() {
    const c = this.casoPendente();
    const s = this.state;
    s.orders = s.orders.filter((o) => !o.caso || o.caso === c?.id);
    if (!c || s.orders.some((o) => o.caso)) return;
    if (s.orders.length >= BALANCE.ordersVisible) {
      const comum = s.orders.map((o) => !o.vip).lastIndexOf(true);
      s.orders.splice(comum, 1);
    }
    const abertas = unlockedChains(s.level);
    s.orders.unshift({
      id: s.nextOrderId++,
      patientId: c.patientId,
      petName: c.pet,
      caso: c.id,
      // quem ainda não abriu uma cadeia recebe o mesmo desafio na última que abriu
      items: c.itens.map((it) => ({ chain: abertas.includes(it.chain) ? it.chain : abertas[abertas.length - 1], level: it.level })),
    });
  }

  private makeOrder(now: number): Order {
    const def = levelDef(this.state.level);
    const chains = unlockedChains(this.state.level);
    const count = randInt(1, def.maxItemsPerOrder, this.rng);
    const items: OrderItem[] = [];
    for (let i = 0; i < count; i++) {
      items.push({ chain: pick(chains, this.rng), level: randInt(def.minOrderLevel, def.maxOrderLevel, this.rng) });
    }
    const order: Order = {
      id: this.state.nextOrderId++,
      patientId: sortearPaciente(this.rng).id,
      petName: pick(PET_NAMES, this.rng),
      items,
    };
    // no máximo um VIP por vez; sorteio "pelo alto" como nas bolhas
    const temVip = this.state.orders.some((o) => o.vip);
    if (!temVip && this.state.level >= BALANCE.vipFromLevel && this.rng() > 1 - BALANCE.vipChance) {
      order.vip = true;
      order.expiresAt = now + (BALANCE.vipMinutes + this.ajudantes.bonus('vip')) * 60000;
    }
    if (this.state.level >= ELOGIO.desdeNivel && this.rng() > 1 - ELOGIO.chance * (this.diversao.temBonus('elogios', now) ? 2 : 1)) order.elogio = true;
    return order;
  }

  /** Presente-relâmpago: um pedido por vez ganha um extra se for entregue a tempo. */
  private cuidarDoRelampago(now: number) {
    const s = this.state;
    for (const o of s.orders) {
      if (o.relampagoAte === undefined || o.relampagoAte > now) continue;
      delete o.relampagoAte;
      s.proximoRelampago = now + RELAMPAGO.intervaloMs;
    }
    if (s.level < RELAMPAGO.desdeNivel || now < s.proximoRelampago) return;
    if (s.orders.some((o) => o.relampagoAte !== undefined)) return;
    const livres = s.orders.filter((o) => !o.vip && !o.caso);
    if (!livres.length) return;
    const o = pick(livres, this.rng);
    o.relampagoAte = now + RELAMPAGO.duraMs;
    this.emit({ type: 'flashStarted', order: o });
  }

  /** Pacientes VIP que esperaram demais vão embora. Devolve os pedidos que saíram. */
  expireOrders(now = Date.now()): Order[] {
    const out = this.state.orders.filter((o) => o.expiresAt !== undefined && o.expiresAt <= now);
    if (!out.length) return out;
    this.state.orders = this.state.orders.filter((o) => !out.includes(o));
    for (const o of out) this.emit({ type: 'orderExpired', order: o });
    this.fillOrders(now);
    return out;
  }

  /** Tudo o que anda com o relógio: energia, bolhas e pacientes VIP. */
  tick(now = Date.now()) {
    this.tickEnergy(now);
    this.premios.marcarPresenca(now);
    // a corrida só anda com o tabuleiro aberto: um intervalo grande (app fechado) não conta
    const passou = now - this.ultimoTick;
    this.ultimoTick = now;
    if (passou > 0 && passou <= 5000) this.premios.andarCorrida(passou, now);
    this.cuidarDoRelampago(now);
    return { popped: this.popBubbles(now), expired: this.expireOrders(now) };
  }

  /** Para cada item do pedido, a casa do tabuleiro que o atende (ou null). */
  matchOrder(order: Order): (number | null)[] {
    const used = new Set<number>();
    return order.items.map((it) => {
      const idx = this.state.board.findIndex(
        (c, i) => !used.has(i) && itemSolto(c) && c.chain === it.chain && c.level === it.level,
      );
      if (idx === -1) return null;
      used.add(idx);
      return idx;
    });
  }

  /** Quanto do tabuleiro já serve para montar um item, em peças de nível 1 (no máximo o que ele pede). */
  pecasPara(chain: ChainId, level: number): number {
    let n = 0;
    for (const c of this.state.board) {
      if (itemSolto(c) && c.chain === chain && c.level <= level) n += 2 ** (c.level - 1);
    }
    return Math.min(n, 2 ** (level - 1));
  }

  canComplete(order: Order): boolean {
    return this.matchOrder(order).every((i) => i !== null);
  }

  orderReward(order: Order, now = Date.now()) {
    const base = order.items.reduce((sum, it) => sum + 2 ** (it.level - 1), 0);
    const vezes = order.caso ? BALANCE.caseMultiplier : order.vip ? 2 : 1;
    return {
      coins: Math.round(base * BALANCE.orderCoinMultiplier * vezes * this.diversao.vezesMoedas(now) * (1 + this.ajudantes.bonus('moedas') / 100)),
      xp: Math.max(1, Math.round(base * BALANCE.orderXpMultiplier * (this.diversao.temBonus('xp', now) ? 1.5 : 1) * (1 + this.ajudantes.bonus('xp') / 100))),
      patinhas: order.items.length + (order.caso ? BALANCE.casePaws : order.vip ? 2 : 0) + (this.diversao.temBonus('patinhas', now) ? 1 : 0),
      gift: !!order.vip,
    };
  }

  completeOrder(orderId: number, now = Date.now()): boolean {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const match = this.matchOrder(order);
    if (match.some((i) => i === null)) return false;
    for (const i of match) this.state.board[i!] = null;
    const reward = this.orderReward(order, now);
    const antes = this.chapter();
    this.state.coins += reward.coins;
    this.state.patinhas += reward.patinhas;
    this.state.ordersCompleted++;
    const semana = this.contarNaSemana(order); // antes da história: o pedido do final ainda não conta
    const especial = this.contarNaHistoria(order);
    this.countDaily('pedidos', now);
    this.state.orders = this.state.orders.filter((o) => o.id !== orderId);
    this.emit({ type: 'orderCompleted', order, coins: reward.coins, xp: reward.xp });
    this.vendaDesfazivel = null;
    this.premios.aoAtender(order, reward.coins, now);
    this.diversao.aoAtender(order, now);
    if (especial) {
      this.darPremio(especial.premio);
      this.emit({ type: 'caseSolved', caso: especial });
      if (this.historiaCompleta()) {
        const premio = PREMIO_DO_CAPITULO[ULTIMO_CAPITULO - 1];
        this.darPremio(premio);
        this.emit({ type: 'storyFinished', premio });
      }
    }
    if (semana) {
      this.darPremio(semana.premio);
      this.emit({ type: 'weekFinished', semana, premio: semana.premio });
    }
    if (order.elogio) this.emit({ type: 'praised', order, muralCheio: this.premios.aoReceberElogio() });
    if (order.relampagoAte !== undefined && order.relampagoAte > now) {
      this.darPremio(RELAMPAGO.premio);
      this.premios.contar('relampagos');
      this.state.proximoRelampago = now + RELAMPAGO.intervaloMs;
      this.emit({ type: 'flashWon', order, premio: RELAMPAGO.premio });
    }
    if (this.state.level >= 2 && this.rng() > 1 - CHANCE_MOEDA) this.darMoedaNoTabuleiro(this.rng() > 0.75 ? 2 : 1);
    if (reward.gift) this.giveChest('presente');
    if (this.state.ordersCompleted % BALANCE.giftEveryOrders === 0) this.giveChest('presente');
    this.addXp(reward.xp);
    this.checkChapter(antes);
    this.fillOrders(now);
    if (this.state.level >= PULGAS.desdeNivel && this.rng() > 1 - PULGAS.chance) this.soltarPulga();
    return true;
  }

  /** A semana do bairro que está valendo, ou null enquanto a história não termina. */
  semana(): { def: SemanaDef; done: number; goal: number; numero: number } | null {
    if (!this.historiaCompleta()) return null;
    const h = this.state.historia;
    return { def: SEMANAS[h.semanas % SEMANAS.length], done: h.naSemana, goal: metaDaSemana(h.semanas), numero: h.semanas + 1 };
  }

  /** Cada paciente vale 1 ponto na semana, ou 2 se pedir algo da família em destaque. Devolve a semana que acabou de ser cumprida. */
  private contarNaSemana(order: Order): SemanaDef | null {
    const s = this.semana();
    if (!s) return null;
    const h = this.state.historia;
    h.naSemana += order.items.some((it) => it.chain === s.def.chain) ? 2 : 1;
    if (h.naSemana < s.goal) return null;
    h.semanas++;
    h.naSemana = 0;
    return s.def;
  }

  /** Anota o atendimento no capítulo. Com um caso especial à espera, só ele faz a história andar. */
  private contarNaHistoria(order: Order): CasoDef | null {
    const h = this.state.historia;
    const pendente = this.casoPendente();
    const c = caso(order.caso);
    if (!c || c.id !== pendente?.id) {
      if (!pendente) h.atendidos++;
      return null;
    }
    h.casos.push(c.id);
    h.atendidos++;
    const cap = this.chapter();
    const acabou = casosDoCapitulo(cap).every((x) => h.casos.includes(x.id));
    // os capítulos 2 e 3 terminam com a compra e com a reforma
    if (acabou && (cap === 1 || (cap > 3 && cap < ULTIMO_CAPITULO))) h.capitulo = cap + 1;
    return c;
  }

  // ---------- Pulguinhas ----------

  /** Uma pulguinha pula num item solto e prende ele no lugar. */
  private soltarPulga() {
    const b = this.state.board;
    if (b.filter((c) => c?.kind === 'item' && c.pulga).length >= PULGAS.max) return;
    const alvos = b.map((c, i) => (itemSolto(c) ? i : -1)).filter((i) => i >= 0);
    if (!alvos.length) return;
    const i = pick(alvos, this.rng);
    (b[i] as { pulga?: boolean }).pulga = true;
    this.vendaDesfazivel = null;
    this.emit({ type: 'fleaJumped', index: i });
  }

  /** Juntar itens espanta as pulguinhas das oito casas em volta. */
  private espantarPulgas(perto: number) {
    const cols = BALANCE.boardCols;
    const cells: number[] = [];
    this.state.board.forEach((c, i) => {
      if (c?.kind !== 'item' || !c.pulga) return;
      if (Math.abs((i % cols) - (perto % cols)) > 1 || Math.abs(Math.floor(i / cols) - Math.floor(perto / cols)) > 1) return;
      delete c.pulga;
      cells.push(i);
    });
    if (cells.length) this.emit({ type: 'fleasGone', cells });
  }

  // ---------- Reforma ----------

  /** Próxima tarefa de reforma (ou null se a clínica já está toda reformada). */
  nextRenovation(): TarefaReforma | null {
    return TAREFAS_REFORMA[this.state.reforma.length] ?? null;
  }

  /** Só dá para reformar depois de comprar a clínica, sem caso especial esperando e com as patinhas e moedas da tarefa. */
  canRenovate(): boolean {
    const t = this.nextRenovation();
    return this.state.clinicaComprada && !!t && !this.casoPendente() && this.state.patinhas >= t.patinhas && this.state.coins >= t.custo;
  }

  /** Faz a próxima tarefa: gasta patinhas e moedas, muda um pedaço do mini mundo e dá energia e XP. */
  renovate(): TarefaReforma | null {
    const t = this.nextRenovation();
    if (!t || !this.canRenovate()) return null;
    const antes = this.chapter();
    this.state.patinhas -= t.patinhas;
    this.state.reforma.push(t.id);
    this.state.coins -= t.custo;
    this.ganharEnergia(t.energia);
    this.emit({ type: 'renovated', task: t });
    this.addXp(t.xp);
    this.checkChapter(antes);
    this.fillOrders();
    return t;
  }

  // ---------- Mini mundo ----------

  /** Situação do mapa para montar os ícones. */
  estadoMundo(): EstadoMundo {
    return { capitulo: this.chapter(), feitas: this.state.reforma.length, podeComprar: this.canBuyClinic(), podeReformar: this.canRenovate() };
  }

  /** Número da próxima tarefa de reforma que o mapa ainda não mostrou acontecendo (ou null). */
  revelacaoPendente(): number | null {
    return this.state.mundoVisto < this.state.reforma.length ? this.state.mundoVisto + 1 : null;
  }

  /** O mapa mostrou a mudança da próxima tarefa: a obra dela entra no terreno. Devolve os objetos novos (ids). */
  marcarRevelado(): number[] {
    const k = this.revelacaoPendente();
    if (!k) return [];
    this.state.mundoVisto = k;
    return this.construcao.entregarTarefa(this.state.reforma[k - 1]);
  }

  /** Em que ponto da história o jogador está (o modo construção libera objetos por aqui). */
  momento(): MomentoDaHistoria {
    // conta só o que o mapa já mostrou: o objeto não aparece na loja antes da obra
    return {
      capitulo: this.chapter(),
      feitas: this.state.mundoVisto,
      desdeAbertura: this.state.ordersCompleted - this.state.pedidosNaAbertura,
    };
  }

  // ---------- História ----------

  /** Capítulo atual: 1 a domicílio, 2 juntando para a clínica, 3 reformando; do 4 em diante, a clínica aberta. */
  chapter(): number {
    const s = this.state;
    if (!s.clinicaComprada) return s.historia.capitulo < 2 ? 1 : 2;
    if (s.reforma.length < TAREFAS_REFORMA.length) return 3;
    return Math.min(ULTIMO_CAPITULO, Math.max(4, s.historia.capitulo));
  }

  /** A história terminou: todos os casos do último capítulo resolvidos (dá para continuar atendendo). */
  historiaCompleta(): boolean {
    return this.chapter() === ULTIMO_CAPITULO && casosDoCapitulo(ULTIMO_CAPITULO).every((c) => this.state.historia.casos.includes(c.id));
  }

  /** Casos especiais resolvidos no capítulo atual e quantos ele tem. */
  casosFeitos(): { done: number; goal: number } {
    const lista = casosDoCapitulo(this.chapter());
    return { done: lista.filter((c) => this.state.historia.casos.includes(c.id)).length, goal: lista.length };
  }

  /** Quanto falta da meta do capítulo (para a barrinha da tela). */
  chapterProgress(): { done: number; goal: number } {
    const s = this.state;
    switch (this.chapter()) {
      case 2:
        return { done: Math.min(s.coins, BALANCE.clinicPrice), goal: BALANCE.clinicPrice };
      case 3:
        return { done: s.reforma.length, goal: TAREFAS_REFORMA.length };
      default: {
        const goal = metaDeAtendimentos(this.chapter());
        return { done: Math.min(s.historia.atendidos, goal), goal };
      }
    }
  }

  /** A compra pede o preço inteiro e as assinaturas (os casos do capítulo 2). */
  canBuyClinic(): boolean {
    const assinaturas = this.casosFeitos();
    return this.chapter() === 2 && assinaturas.done >= assinaturas.goal && this.state.coins >= BALANCE.clinicPrice;
  }

  /** Compra a clínica antiga do Seu Antônio: começa o capítulo da reforma. */
  buyClinic(): boolean {
    if (!this.canBuyClinic()) return false;
    this.state.coins -= BALANCE.clinicPrice;
    this.state.clinicaComprada = true;
    this.checkChapter(2, false);
    this.fillOrders();
    this.emit({ type: 'clinicBought' });
    this.fecharCapitulo(2);
    return true;
  }

  private checkChapter(antes: number, avisar = true) {
    const agora = this.chapter();
    if (agora === antes) return;
    this.state.historia.capitulo = agora;
    this.state.historia.atendidos = 0;
    if (agora === 4) this.state.pedidosNaAbertura = this.state.ordersCompleted;
    if (avisar) this.fecharCapitulo(antes);
  }

  /** Entrega o prêmio do capítulo que acabou e avisa a tela. */
  private fecharCapitulo(antes: number) {
    const premio = PREMIO_DO_CAPITULO[antes - 1];
    this.darPremio(premio);
    this.emit({ type: 'chapterChanged', chapter: this.chapter(), premio });
  }

  /**
   * Próxima cena de conversa que já pode aparecer e ainda não foi vista.
   * `pronta` deixa a tela segurar cenas cujo cenário não carregou (sem internet ou ainda sem arte).
   */
  pendingScene(pronta: (c: CenaDef) => boolean = () => true): CenaDef | null {
    const cap = this.chapter();
    const feitas = this.state.reforma.length;
    const { atendidos } = this.state.historia;
    const casos = this.casosFeitos().done;
    return (
      CENAS.find((c) => {
        const q = c.quando;
        if (this.state.seenChapters.includes(c.id) || cap < q.capitulo || !pronta(c)) return false;
        // cena extra que ficou para trás não interrompe o capítulo seguinte
        if (cap > q.capitulo) return !c.nova;
        return feitas >= (q.reforma ?? 0) && atendidos >= (q.pedidos ?? 0) && casos >= (q.casos ?? 0);
      }) ?? null
    );
  }

  markSceneSeen(id: string) {
    if (!this.state.seenChapters.includes(id)) this.state.seenChapters.push(id);
  }

  // ---------- Maleta (inventário) ----------

  /** Guarda um item do tabuleiro na maleta. Só itens soltos (sem embalagem nem bolha). */
  storeItem(index: number): boolean {
    const c = this.state.board[index];
    if (!itemSolto(c)) return false;
    if (this.state.inventario.length >= this.state.inventarioVagas) return false;
    this.vendaDesfazivel = null;
    this.state.inventario.push({ chain: c.chain, level: c.level });
    this.state.board[index] = null;
    this.placePending();
    return true;
  }

  /** Tira um item da maleta para a casa livre mais perto do centro. Devolve a casa, ou null se não couber. */
  takeFromInventory(slot: number): number | null {
    const it = this.state.inventario[slot];
    if (!it) return null;
    const center = Math.floor(BALANCE.boardRows / 2) * BALANCE.boardCols + Math.floor(BALANCE.boardCols / 2);
    const idx = this.nearestEmpty(center);
    if (idx === null) return null;
    this.vendaDesfazivel = null;
    this.state.inventario.splice(slot, 1);
    this.state.board[idx] = { kind: 'item', chain: it.chain, level: it.level };
    return idx;
  }

  /** Preço da próxima vaga da maleta (0 se já está no máximo). */
  inventorySlotPrice(): number {
    const extra = this.state.inventarioVagas - BALANCE.inventorySlotsStart;
    if (this.state.inventarioVagas >= BALANCE.inventorySlotsMax) return 0;
    return BALANCE.inventorySlotPrice * 2 ** extra;
  }

  buyInventorySlot(): boolean {
    const price = this.inventorySlotPrice();
    if (!price || this.state.coins < price) return false;
    this.state.coins -= price;
    this.state.inventarioVagas++;
    return true;
  }

  // ---------- Energia por moedas ----------

  /** Quantos lanches ainda dá para comprar hoje. */
  lanchesHoje(now = Date.now()): number {
    const { compras, diaDaCompra } = this.state.desafio;
    return Math.max(0, LANCHES_POR_DIA - (diaDaCompra === diaDe(now) ? compras : 0));
  }

  /** Preço do próximo lanche: dobra a cada compra e volta ao começo no dia seguinte. */
  precoDaEnergia(now = Date.now()): number {
    const { compras, diaDaCompra } = this.state.desafio;
    return BALANCE.energyPackPrice * 2 ** (diaDaCompra === diaDe(now) ? compras : 0);
  }

  /** Segundos até a energia chegar a `quanto` (0 se já tem; Infinity se passa do que volta sozinho). */
  segundosParaEnergia(quanto: number, now = Date.now()): number {
    const falta = quanto - this.state.energy;
    if (falta <= 0) return 0;
    if (quanto > this.energiaMax()) return Infinity;
    return this.secondsToNextEnergy(now) + (falta - 1) * this.segundosPorEnergia();
  }

  /** Gasta energia numa partida. Sem o bastante, não gasta nada. */
  gastarEnergia(quanto: number, now = Date.now()): boolean {
    this.tickEnergy(now);
    if (this.state.energy < quanto) this.tomarCafe(now);
    if (this.state.energy < quanto) return false;
    this.state.energy -= quanto;
    return true;
  }

  /** Lanche da Fabrine: troca moedas por energia até o limite, poucas vezes por dia. */
  buyEnergy(now = Date.now()): boolean {
    const preco = this.precoDaEnergia(now);
    this.tickEnergy(now);
    if (this.state.coins < preco || !this.lanchesHoje(now) || this.state.energy >= this.energiaMax()) return false;
    this.state.coins -= preco;
    const d = this.state.desafio;
    d.compras = d.diaDaCompra === diaDe(now) ? d.compras + 1 : 1;
    d.diaDaCompra = diaDe(now);
    this.ganharEnergia(BALANCE.energyPack);
    return true;
  }

  // ---------- Livro de coleção ----------

  /** Moedas que o livro de coleção paga por um item descoberto. */
  collectionReward(level: number): number {
    return BALANCE.collectionCoinsPerValue * 2 ** (level - 1);
  }

  canClaimCollection(chain: ChainId, level: number): boolean {
    const key = `${chain}:${level}`;
    return this.state.discovered.includes(key) && !this.state.colecaoResgatada.includes(key);
  }

  /** Pega o prêmio de um item do livro. Devolve as moedas ganhas (0 se não havia prêmio). */
  claimCollection(chain: ChainId, level: number): number {
    if (!this.canClaimCollection(chain, level)) return 0;
    const coins = this.collectionReward(level);
    this.state.colecaoResgatada.push(`${chain}:${level}`);
    this.state.coins += coins;
    return coins;
  }

  /** Quantos prêmios do livro estão esperando. */
  unclaimedCollection(): number {
    return this.state.discovered.filter((k) => !this.state.colecaoResgatada.includes(k)).length;
  }

  // ---------- Tarefas do dia ----------

  /** Virou o dia? Zera as tarefas. */
  private rollDaily(now: number) {
    const dia = diaDe(now);
    const d = this.state.diarias;
    if (d.dia !== dia) this.state.diarias = { dia, feito: {}, resgatadas: [], sequencia: d.sequencia, ultimoCompleto: d.ultimoCompleto };
  }

  private countDaily(id: DiariaId, now: number) {
    this.rollDaily(now);
    const f = this.state.diarias.feito;
    f[id] = (f[id] ?? 0) + 1;
  }

  /** As tarefas de hoje com o andamento de cada uma. */
  dailyTasks(now = Date.now()): { def: DiariaDef; done: number; claimed: boolean; ready: boolean }[] {
    this.rollDaily(now);
    const d = this.state.diarias;
    return DIARIAS.map((def) => {
      const done = Math.min(def.meta, d.feito[def.id] ?? 0);
      const claimed = d.resgatadas.includes(def.id);
      return { def, done, claimed, ready: done >= def.meta && !claimed };
    });
  }

  /** Pega o prêmio de uma tarefa do dia já cumprida. */
  claimDaily(id: DiariaId, now = Date.now()): boolean {
    const t = this.dailyTasks(now).find((x) => x.def.id === id);
    if (!t?.ready) return false;
    this.state.diarias.resgatadas.push(id);
    this.state.coins += t.def.premio.moedas ?? 0;
    this.ganharEnergia(t.def.premio.energia ?? 0);
    if (t.def.premio.presente) this.giveChest('presente');
    return true;
  }

  /** Bônus por terminar (e resgatar) as três tarefas no mesmo dia. */
  canClaimDayBonus(now = Date.now()): boolean {
    return this.dailyTasks(now).every((t) => t.claimed) && !this.state.diarias.resgatadas.includes('dia');
  }

  /** Dias seguidos com o bônus do dia pego (contando hoje, se já pegou). Zera se pulou um dia. */
  dailyStreak(now = Date.now()): number {
    const d = this.state.diarias;
    if (!d.ultimoCompleto || !d.sequencia) return 0;
    const hoje = diaDe(now);
    const ontem = diaDe(new Date(now).setDate(new Date(now).getDate() - 1));
    return d.ultimoCompleto === hoje || d.ultimoCompleto === ontem ? d.sequencia : 0;
  }

  /** Moedas extras do bônus do dia pela sequência (10 por dia seguido, até 7 dias). */
  streakBonus(now = Date.now()): number {
    return Math.min(7, this.dailyStreak(now) + 1) * BALANCE.streakCoinsPerDay;
  }

  claimDayBonus(now = Date.now()): boolean {
    if (!this.canClaimDayBonus(now)) return false;
    const extra = this.streakBonus(now);
    const seq = this.dailyStreak(now) + 1;
    this.state.diarias.resgatadas.push('dia');
    this.state.diarias.sequencia = seq;
    this.state.diarias.ultimoCompleto = diaDe(now);
    this.state.coins += extra;
    this.state.coins += PREMIO_DIA_COMPLETO.moedas;
    this.ganharEnergia(PREMIO_DIA_COMPLETO.energia);
    this.giveTool('coringa');
    return true;
  }

  /** Tem prêmio de tarefa do dia esperando? (para o alerta do botão) */
  dailyReady(now = Date.now()): boolean {
    return this.dailyTasks(now).some((t) => t.ready) || this.canClaimDayBonus(now);
  }

  // ---------- Ajudas visuais ----------

  /** Casas com itens que algum pedido está pedindo (a tela pinta de verde). */
  neededCells(): Set<number> {
    const out = new Set<number>();
    for (const o of this.state.orders) for (const i of this.matchOrder(o)) if (i !== null) out.add(i);
    return out;
  }

  /** Um par de itens iguais que dá para juntar (dica para quem parou de jogar). O primeiro é sempre um item solto. */
  findMergePair(): [number, number] | null {
    const b = this.state.board;
    for (let i = 0; i < b.length; i++) {
      const a = b[i];
      if (!itemSolto(a) || a.level >= MAX_LEVEL || this.isLocked(i)) continue;
      for (let j = 0; j < b.length; j++) {
        const c = b[j];
        if (j === i || c?.kind !== 'item' || c.bubbleUntil || this.isLocked(j)) continue;
        if (c.chain === a.chain && c.level === a.level) return [i, j];
      }
    }
    return null;
  }

  // ---------- Progressão ----------

  xpToNext(): number {
    return levelDef(this.state.level).xpToNext;
  }

  isMaxLevel(): boolean {
    return this.state.level >= LEVELS.length;
  }

  addXp(amount: number) {
    this.state.xp += amount;
    while (!this.isMaxLevel() && this.state.xp >= this.xpToNext()) {
      this.state.xp -= this.xpToNext();
      this.state.level++;
      const opened = Object.entries(LOCKED_CELLS).filter(([, lv]) => lv === this.state.level).map(([i]) => Number(i));
      if (opened.length) this.emit({ type: 'cellsUnlocked', cells: opened });
      const def = levelDef(this.state.level);
      if (def.reward?.coins) this.state.coins += def.reward.coins;
      if (def.reward?.energy) this.ganharEnergia(def.reward.energy);
      this.emit({ type: 'levelUp', level: this.state.level });
      this.ensureGeneratorsPlaced();
      this.garantirCesta(Date.now());
      this.giveChest('bau'); // presente de subida de nível (e põe a cesta, no nível 2)
      if (this.state.level % 2 === 1) this.giveTool('tesoura'); // níveis ímpares trazem uma tesoura
    }
  }
}
