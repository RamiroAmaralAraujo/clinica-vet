// Regras da segunda leva de novidades (sem Phaser): jogos rápidos com ingressos, desafios da semana,
// lojinha, charme do terreno, passeio do mascote... Conteúdo em src/data/diversao.ts.
import { MAX_LEVEL } from '../data/chains';
import {
  BINGO, CANTEIROS, CHARME, DIAS_ESPECIAIS, INGREDIENTES, INGRESSOS, LADEIRA, MEMORIA, MUTIRAO, OFERTAS, OFERTAS_POR_DIA, PASSEIOS, PERDIDO, PERGUNTAS, PESCA, PLANTAO,
  PREMIO_FASE_DO_DIA, PREMIO_PERGUNTA, PREMIO_PESCA_COMPLETA, RECEITA, TEMAS, TESOUROS, VAN,
  type BonusDoDia, type OfertaDef, type PeixeDef, type TesouroId,
} from '../data/diversao';
import { OBJETOS } from '../data/construcao';
import type { Premio } from '../data/premios';
import { prontuarioParaGuardar } from './prontuarios';
import { levelDef, unlockedChains } from '../data/progression';
import { diaDe, semanaDe } from './dia';
import type { Game } from './Game';
import { Plantao } from './plantao';
import { pick, randInt, seeded, type Rng } from './rng';
import type { Order, OrderItem, SaveData, SaveDiversao } from './types';

export type PainelDiversao =
  | 'cavar' | 'receita' | 'memoria' | 'pesca' | 'pergunta' | 'ladeira' | 'fasedodia' | 'bingo' | 'van' | 'lojinha'
  | 'mutirao' | 'passeio' | 'charme' | 'temas' | 'historias' | 'foto' | 'festa' | 'carteirinha' | 'cartas' | 'plantao' | 'ajudantes' | 'prontuarios' | 'guia' | 'adocao' | 'medalhas' | 'decisao' | 'novidades' | 'minigamesNovos' | 'minigames' | 'apagao';

export type Dica = 'certo' | 'lugar' | 'nao';

/** Um número estável para um texto (dia, semana): mesmo dia, mesmo sorteio. */
export function semente(texto: string): number {
  let h = 2166136261;
  for (const ch of texto) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function diversaoNova(): SaveDiversao {
  return {
    ingressos: INGRESSOS.inicio,
    cavar: { nivel: 0, semente: 1, abertas: [] },
    receita: { acertos: 0, semente: 1, tentativas: [] },
    memoria: '',
    pesca: {},
    pescaPega: false,
    pergunta: '',
    ladeira: { passo: 0, pegos: [], ativa: false },
    faseDoDia: '',
    bingo: { semana: '', itens: [], feitos: [], linhas: [], cheia: false },
    van: { viagem: 0, itens: [], feitos: [], voltaEm: 0 },
    lojinha: { dia: '', comprados: [] },
    temas: ['lavanda'],
    tema: 'lavanda',
    charmePego: 0,
    perdido: '',
    mutirao: { semana: '', eu: 0, pegos: [] },
    passeio: null,
    plantao: { recorde: 0, partidas: 0 },
    festa: { chave: '', enfeites: 0, pegos: [] },
    cartas: [],
  };
}

export interface Enterrado { id: TesouroId; textura: string; casas: number[]; x: number; y: number; w: number; h: number }

/** Onde estão os tesouros do canteiro. Mesmo nível e semente, mesmo lugar. */
export function enterrados(nivel: number, sem: number): Enterrado[] {
  const def = CANTEIROS[Math.min(nivel, CANTEIROS.length - 1)];
  const rng = seeded(semente(`cavar${nivel}-${sem}`));
  for (;;) {
    const ocupadas = new Set<number>();
    const out: Enterrado[] = [];
    for (const id of def.tesouros) {
      const t = TESOUROS.find((x) => x.id === id)!;
      for (let k = 0; k < 40; k++) {
        const deitado = rng() < 0.5;
        const [w, h] = deitado ? [t.h, t.w] : [t.w, t.h];
        const x = randInt(0, def.lado - w, rng);
        const y = randInt(0, def.lado - h, rng);
        const casas = Array.from({ length: w * h }, (_, i) => (y + Math.floor(i / w)) * def.lado + x + (i % w));
        if (casas.some((c) => ocupadas.has(c))) continue;
        casas.forEach((c) => ocupadas.add(c));
        out.push({ id, textura: t.textura, casas, x, y, w, h });
        break;
      }
    }
    if (out.length === def.tesouros.length) return out;
  }
}

export class Diversao {
  constructor(private game: Game, private rng: Rng) {}

  private get todo(): SaveData {
    return this.game.state;
  }
  private get s(): SaveDiversao {
    return this.todo.diversao;
  }

  /** Os jogos rápidos abrem com a cidade, no capítulo 2. */
  aberta(): boolean {
    return this.game.chapter() >= 2;
  }

  // ---------- ingressos ----------

  ganharIngressos(n: number) {
    this.s.ingressos = Math.min(INGRESSOS.max, this.s.ingressos + n);
  }

  private pagarIngresso(): boolean {
    if (this.s.ingressos <= 0) return false;
    this.s.ingressos--;
    return true;
  }

  // ---------- o que o jogador fez ----------

  aoAtender(order: Order, now: number) {
    if (!this.aberta()) return;
    const n = order.caso ? INGRESSOS.porCaso : order.vip ? INGRESSOS.porVip : INGRESSOS.porPedido;
    this.ganharIngressos(n * (this.temBonus('ingressos', now) ? 2 : 1));
    this.mutirao(now).eu += MUTIRAO.porPedido;
    this.game.festas.aoAtender(order, now);
  }

  /** Fases que valem para a ladeira: as últimas liberadas. Repetir as do começo não sobe nem derruba. */
  valeLadeira(numero: number): boolean {
    return numero >= this.todo.combina.nivel - LADEIRA.margem;
  }

  /** Fase do Combina Pet terminada (`numero` como estava antes de liberar a próxima). Perder derruba da ladeira. */
  aoJogarFase(venceu: boolean, numero: number, now = Date.now()) {
    const l = this.s.ladeira;
    if (venceu) {
      this.ganharIngressos(INGRESSOS.porFase);
      this.mutirao(now).eu += MUTIRAO.porFase;
      this.game.festas.aoVencerFase(now);
      if (l.ativa && this.valeLadeira(numero)) l.passo = Math.min(LADEIRA.vitorias, l.passo + 1);
    } else if (l.ativa && l.passo < LADEIRA.vitorias && this.valeLadeira(numero)) this.s.ladeira = { passo: 0, pegos: [], ativa: false };
  }

  // ---------- dia especial ----------

  hoje(now = Date.now()) {
    return DIAS_ESPECIAIS[new Date(now).getDay()];
  }

  temBonus(b: BonusDoDia, now = Date.now()): boolean {
    return this.aberta() && this.hoje(now).bonus === b;
  }

  // ---------- escavação ----------

  canteiro() {
    const c = this.s.cavar;
    const def = CANTEIROS[Math.min(c.nivel, CANTEIROS.length - 1)];
    const tesouros = enterrados(c.nivel, c.semente).map((t) => ({ ...t, achado: t.casas.every((k) => c.abertas.includes(k)) }));
    return { def, tesouros, abertas: c.abertas, completo: tesouros.every((t) => t.achado) };
  }

  /** Cava uma casa (1 ingresso). `achou` = tinha um pedaço de tesouro. */
  cavar(casa: number): { achou: boolean; premio: Premio | null } | null {
    const { def, tesouros, abertas } = this.canteiro();
    if (casa < 0 || casa >= def.lado ** 2 || abertas.includes(casa) || !this.pagarIngresso()) return null;
    const c = this.s.cavar;
    c.abertas.push(casa);
    const achou = tesouros.some((t) => t.casas.includes(casa));
    if (!this.canteiro().completo) return { achou, premio: null };
    this.game.darPremio(def.premio);
    this.s.cavar = { nivel: c.nivel + 1, semente: Math.floor(this.rng() * 1e9), abertas: [] };
    return { achou, premio: def.premio };
  }

  // ---------- receita secreta ----------

  vagasDaReceita(): number {
    return this.s.receita.acertos >= RECEITA.dificilDepois ? RECEITA.vagasDificil : RECEITA.vagas;
  }

  private receitaCerta(): number[] {
    const r = this.s.receita;
    const rng = seeded(semente(`receita${r.acertos}-${r.semente}`));
    return Array.from({ length: this.vagasDaReceita() }, () => randInt(0, INGREDIENTES.length - 1, rng));
  }

  /** Dica de cada vaga: ingrediente certo, certo no lugar errado ou fora da receita. */
  dicas(tentativa: number[]): Dica[] {
    const certa = this.receitaCerta();
    const sobra = certa.filter((x, i) => x !== tentativa[i]);
    return tentativa.map((x, i) => {
      if (x === certa[i]) return 'certo';
      const k = sobra.indexOf(x);
      if (k < 0) return 'nao';
      sobra.splice(k, 1);
      return 'lugar';
    });
  }

  tentarReceita(tentativa: number[]): { dicas: Dica[]; premio: Premio | null } | null {
    if (tentativa.length !== this.vagasDaReceita() || tentativa.some((x) => !INGREDIENTES[x]) || !this.pagarIngresso()) return null;
    const r = this.s.receita;
    const dicas = this.dicas(tentativa);
    r.tentativas.push([...tentativa]);
    if (dicas.some((d) => d !== 'certo')) return { dicas, premio: null };
    const premio = RECEITA.premios[Math.min(r.tentativas.length, RECEITA.premios.length) - 1];
    this.game.darPremio(premio);
    this.s.receita = { acertos: r.acertos + 1, semente: Math.floor(this.rng() * 1e9), tentativas: [] };
    return { dicas, premio };
  }

  // ---------- memória do dia ----------

  podeMemoria(now = Date.now()): boolean {
    return this.s.memoria !== diaDe(now);
  }

  /** Cartas embaralhadas: cada figura aparece duas vezes. */
  cartasDaMemoria(): string[] {
    const out = [...MEMORIA.cartas, ...MEMORIA.cartas];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  terminarMemoria(erros: number, now = Date.now()): Premio | null {
    if (!this.podeMemoria(now)) return null;
    this.s.memoria = diaDe(now);
    const { premio } = MEMORIA.premios.find((p) => erros <= p.erros)!;
    this.game.darPremio(premio);
    return premio;
  }

  // ---------- pescaria ----------

  podePescar(): boolean {
    return this.todo.reforma.includes('piscina');
  }

  /** Joga a linha (1 ingresso). `mira` vai de 0 (longe) a 1 (na mosca): quanto melhor, mais raros os achados. */
  pescar(mira: number): { peixe: PeixeDef | null; novo: boolean } | null {
    if (!this.podePescar() || !this.pagarIngresso()) return null;
    if (mira < 0.25) return { peixe: null, novo: false };
    const peso = [0, 10, 1 + mira * 5, mira > 0.6 ? mira * 2.5 : 0];
    let r = this.rng() * PESCA.reduce((n, p) => n + peso[p.raridade], 0);
    const peixe = PESCA.find((p) => (r -= peso[p.raridade]) < 0) ?? PESCA[0];
    const novo = !this.s.pesca[peixe.id];
    this.s.pesca[peixe.id] = (this.s.pesca[peixe.id] ?? 0) + 1;
    this.game.darPremio(peixe.premio);
    return { peixe, novo };
  }

  pescaCompleta(): boolean {
    return !this.s.pescaPega && PESCA.every((p) => this.s.pesca[p.id]);
  }

  pegarPesca(): Premio | null {
    if (!this.pescaCompleta()) return null;
    this.s.pescaPega = true;
    this.game.darPremio(PREMIO_PESCA_COMPLETA);
    return PREMIO_PESCA_COMPLETA;
  }

  // ---------- plantão relâmpago ----------

  /** Começa uma partida (1 ingresso), ou null se não houver ingresso. */
  comecarPlantao(): Plantao | null {
    return this.pagarIngresso() ? new Plantao(unlockedChains(this.todo.level), this.rng) : null;
  }

  /** Fecha a partida: guarda o recorde e entrega o melhor prêmio alcançado. */
  terminarPlantao(p: Plantao): { premio: Premio | null; recorde: boolean } {
    const s = this.s.plantao;
    const recorde = p.pontos > s.recorde;
    s.recorde = Math.max(s.recorde, p.pontos);
    s.partidas++;
    const premio = PLANTAO.premios.filter((x) => p.pontos >= x.pontos).at(-1)?.premio ?? null;
    if (premio) this.game.darPremio(premio);
    return { premio, recorde };
  }

  // ---------- pergunta da doutora ----------

  perguntaDeHoje(now = Date.now()) {
    // percorre a lista inteira antes de repetir
    const dias = Math.floor(new Date(`${diaDe(now)}T12:00:00Z`).getTime() / 86400_000);
    return PERGUNTAS[(dias * 11) % PERGUNTAS.length];
  }

  podeResponder(now = Date.now()): boolean {
    return this.s.pergunta !== diaDe(now);
  }

  responder(opcao: number, now = Date.now()): { certo: boolean; premio: Premio } | null {
    if (!this.podeResponder(now)) return null;
    this.s.pergunta = diaDe(now);
    const certo = this.perguntaDeHoje(now).certa === opcao;
    const premio = certo ? PREMIO_PERGUNTA.certa : PREMIO_PERGUNTA.errada;
    this.game.darPremio(premio);
    return { certo, premio };
  }

  // ---------- desafio da ladeira ----------

  comecarLadeira(): boolean {
    if (this.s.ladeira.ativa) return false;
    this.s.ladeira = { passo: 0, pegos: [], ativa: true };
    return true;
  }

  /** Quantos vizinhos ainda estão na subida. */
  turmaNaLadeira(passo = this.s.ladeira.passo): number {
    return Math.max(3, Math.round(LADEIRA.turma * 0.66 ** passo));
  }

  premioDaLadeira(): number | null {
    const l = this.s.ladeira;
    return Object.keys(LADEIRA.premios).map(Number).find((n) => l.passo >= n && !l.pegos.includes(n)) ?? null;
  }

  pegarLadeira(): Premio | null {
    const n = this.premioDaLadeira();
    if (n === null) return null;
    const l = this.s.ladeira;
    l.pegos.push(n);
    this.game.darPremio(LADEIRA.premios[n]);
    if (n === LADEIRA.vitorias) this.s.ladeira = { passo: 0, pegos: [], ativa: false };
    return LADEIRA.premios[n];
  }

  // ---------- fase do dia ----------

  /** Número da fase sorteada para hoje (só entre as primeiras que o jogador já viu e um pouco além). */
  faseDoDia(total: number, now = Date.now()): number {
    const ate = Math.min(total, Math.max(10, this.todo.combina.nivel + 5));
    return 3 + (semente(`fase${diaDe(now)}`) % (ate - 2));
  }

  podeFaseDoDia(now = Date.now()): boolean {
    return this.s.faseDoDia !== diaDe(now);
  }

  vencerFaseDoDia(now = Date.now()): Premio | null {
    if (!this.podeFaseDoDia(now)) return null;
    this.s.faseDoDia = diaDe(now);
    this.game.darPremio(PREMIO_FASE_DO_DIA);
    return PREMIO_FASE_DO_DIA;
  }

  // ---------- entregas com itens do tabuleiro (bingo, van e adoção) ----------

  private sortearItem(menos: number): OrderItem {
    const lv = levelDef(this.todo.level);
    const max = Math.max(2, Math.min(MAX_LEVEL, lv.maxOrderLevel - menos));
    return { chain: pick(unlockedChains(this.todo.level), this.rng), level: randInt(Math.max(2, max - 2), max, this.rng) };
  }

  private casaDoItem(it: OrderItem): number {
    return this.todo.board.findIndex((c) => c?.kind === 'item' && c.chain === it.chain && c.level === it.level && !c.wrapped && !c.bubbleUntil && !c.pulga);
  }

  temNoTabuleiro(it: OrderItem): boolean {
    return this.casaDoItem(it) >= 0;
  }

  entregarItem(it: OrderItem, porValor: number): number | null {
    const casa = this.casaDoItem(it);
    if (casa < 0) return null;
    this.game.tirarDoTabuleiro(casa);
    const moedas = 2 ** (it.level - 1) * porValor;
    this.todo.coins += moedas;
    return moedas;
  }

  // ---------- bingo ----------

  bingoLiberado(): boolean {
    return this.aberta() && this.todo.level >= BINGO.desdeNivel;
  }

  /** A cartela da semana (sorteia uma nova toda segunda). */
  bingo(now = Date.now()) {
    const semana = semanaDe(now);
    if (this.s.bingo.semana !== semana && this.bingoLiberado()) {
      // os itens da diagonal são os mais fáceis: uma linha sempre dá para fechar
      const n = BINGO.lado;
      this.s.bingo = { semana, itens: Array.from({ length: n * n }, (_, i) => this.sortearItem(i % (n + 1) === 0 ? 2 : i % 3 === 0 ? 0 : 1)), feitos: [], linhas: [], cheia: false };
    }
    return this.s.bingo;
  }

  static linhasDoBingo(): number[][] {
    const n = BINGO.lado;
    const v = Array.from({ length: n }, (_, k) => k);
    return [...v.map((r) => v.map((c) => r * n + c)), ...v.map((c) => v.map((r) => r * n + c)), v.map((k) => k * n + k), v.map((k) => k * n + (n - 1 - k))];
  }

  entregarNoBingo(i: number, now = Date.now()): { moedas: number; linhas: number; cheia: boolean } | null {
    const b = this.bingo(now);
    if (!b.itens[i] || b.feitos.includes(i)) return null;
    const moedas = this.entregarItem(b.itens[i], BINGO.moedasPorValor);
    if (moedas === null) return null;
    b.feitos.push(i);
    let linhas = 0;
    Diversao.linhasDoBingo().forEach((l, k) => {
      if (b.linhas.includes(k) || !l.every((c) => b.feitos.includes(c))) return;
      b.linhas.push(k);
      linhas++;
      this.game.darPremio(BINGO.linha);
    });
    const cheia = !b.cheia && b.feitos.length === b.itens.length;
    if (cheia) {
      b.cheia = true;
      this.game.darPremio(BINGO.cheia);
    }
    return { moedas, linhas, cheia };
  }

  // ---------- van de doações ----------

  vanLiberada(): boolean {
    return this.game.chapter() >= VAN.desdeCapitulo;
  }

  /** A van parada na porta, ou null enquanto está viajando. */
  van(now = Date.now()) {
    const v = this.s.van;
    if (!this.vanLiberada() || now < v.voltaEm) return null;
    if (!v.itens.length) this.s.van = { viagem: v.viagem + 1, itens: Array.from({ length: VAN.caixas }, () => this.sortearItem(1)), feitos: [], voltaEm: 0 };
    return this.s.van;
  }

  entregarNaVan(i: number, now = Date.now()): { moedas: number; partiu: boolean } | null {
    const v = this.van(now);
    if (!v?.itens[i] || v.feitos.includes(i)) return null;
    const moedas = this.entregarItem(v.itens[i], VAN.moedasPorValor);
    if (moedas === null) return null;
    v.feitos.push(i);
    const partiu = v.feitos.length === v.itens.length;
    if (partiu) {
      this.game.darPremio(VAN.premio);
      this.s.van = { viagem: v.viagem, itens: [], feitos: [], voltaEm: now + VAN.voltaMs };
    }
    return { moedas, partiu };
  }

  // ---------- lojinha do Téo ----------

  ofertas(now = Date.now()): (OfertaDef & { comprada: boolean })[] {
    const dia = diaDe(now);
    if (this.s.lojinha.dia !== dia) this.s.lojinha = { dia, comprados: [] };
    const rng = seeded(semente(`loja${dia}`));
    const lista = OFERTAS.filter((o) => this.todo.level >= (o.nivel ?? 0));
    const hoje: OfertaDef[] = [];
    while (hoje.length < OFERTAS_POR_DIA) hoje.push(...lista.splice(Math.floor(rng() * lista.length), 1));
    return hoje.map((o) => ({ ...o, comprada: this.s.lojinha.comprados.includes(o.id) }));
  }

  comprarOferta(id: string, now = Date.now()): Premio | null {
    const o = this.ofertas(now).find((x) => x.id === id);
    if (!o || o.comprada || this.todo.coins < o.preco) return null;
    this.todo.coins -= o.preco;
    this.s.lojinha.comprados.push(id);
    this.game.darPremio(o.premio);
    return o.premio;
  }

  // ---------- temas do tabuleiro ----------

  tema() {
    return TEMAS.find((t) => t.id === this.s.tema) ?? TEMAS[0];
  }

  /** Usa o tema; se ainda não é do jogador, compra antes. */
  usarTema(id: string): boolean {
    const t = TEMAS.find((x) => x.id === id);
    if (!t) return false;
    if (!this.s.temas.includes(id)) {
      if (this.todo.coins < t.preco) return false;
      this.todo.coins -= t.preco;
      this.s.temas.push(id);
    }
    this.s.tema = id;
    return true;
  }

  // ---------- charme da clínica ----------

  /** Pontos do que está no terreno, estrela atual e quanto falta para a próxima. */
  charme() {
    const pontos = this.todo.construcao.itens.reduce((n, i) => {
      const def = OBJETOS.find((o) => o.id === i.tipo);
      if (!def || def.fixo) return n;
      return n + (def.preco ? Math.ceil(def.preco / CHARME.porPreco) : CHARME.daReforma);
    }, 0);
    const nivel = CHARME.metas.filter((m) => pontos >= m).length;
    return { pontos, nivel, proxima: CHARME.metas[nivel] ?? null, pronto: nivel > this.s.charmePego };
  }

  pegarCharme(): Premio | null {
    if (!this.charme().pronto) return null;
    const premio = CHARME.premio(++this.s.charmePego);
    this.game.darPremio(premio);
    return premio;
  }

  /** Multiplicador de moedas dos pedidos: charme da clínica e o dia da gorjeta. */
  vezesMoedas(now = Date.now()): number {
    if (!this.aberta()) return 1;
    return 1 + (this.todo.clinicaComprada ? this.charme().nivel * CHARME.moedasPorNivel : 0) + (this.temBonus('moedas', now) ? 0.25 : 0);
  }

  // ---------- bichinho perdido ----------

  /** Índice do esconderijo de hoje entre `lugares`, ou null se já foi achado. */
  perdidoDeHoje(lugares: number, now = Date.now()): number | null {
    if (!this.aberta() || this.s.perdido === diaDe(now)) return null;
    return semente(`perdido${diaDe(now)}`) % lugares;
  }

  acharPerdido(now = Date.now()): Premio | null {
    if (!this.aberta() || this.s.perdido === diaDe(now)) return null;
    this.s.perdido = diaDe(now);
    this.game.darPremio(PERDIDO.premio);
    return PERDIDO.premio;
  }

  // ---------- mutirão da semana ----------

  mutirao(now = Date.now()) {
    const semana = semanaDe(now);
    if (this.s.mutirao.semana !== semana) this.s.mutirao = { semana, eu: 0, pegos: [] };
    return this.s.mutirao;
  }

  /** O que cada um já levou nesta semana. Os vizinhos ajudam um pouco por hora, com jogo aberto ou fechado. */
  placarDoMutirao(now = Date.now()) {
    const m = this.mutirao(now);
    const dias = Math.max(0, (now - new Date(`${m.semana}T00:00:00`).getTime()) / 86400_000);
    const vizinhos = MUTIRAO.vizinhos.map((v) => ({ quem: v.quem, n: Math.floor(v.porDia * dias) }));
    return { eu: m.eu, vizinhos, total: Math.min(MUTIRAO.meta, m.eu + vizinhos.reduce((n, v) => n + v.n, 0)) };
  }

  marcoPronto(i: number, now = Date.now()): boolean {
    const m = MUTIRAO.marcos[i];
    // só ganha quem ajudou: pelo menos um décimo do marco
    const eu = this.mutirao(now).eu;
    return !!m && !this.s.mutirao.pegos.includes(i) && eu >= m.em / 10 && this.placarDoMutirao(now).total >= m.em;
  }

  pegarMarco(i: number, now = Date.now()): Premio | null {
    if (!this.marcoPronto(i, now)) return null;
    this.s.mutirao.pegos.push(i);
    this.game.darPremio(MUTIRAO.marcos[i].premio);
    return MUTIRAO.marcos[i].premio;
  }

  // ---------- passeio do mascote ----------

  sairParaPasseio(id: string, now = Date.now()): boolean {
    const p = PASSEIOS.find((x) => x.id === id);
    if (!p || this.s.passeio) return false;
    this.s.passeio = { id, ate: now + p.min * 60_000 };
    return true;
  }

  voltouDoPasseio(now = Date.now()): boolean {
    return !!this.s.passeio && now >= this.s.passeio.ate;
  }

  receberMascote(now = Date.now()): Premio | null {
    if (!this.voltouDoPasseio(now)) return null;
    const premio = PASSEIOS.find((x) => x.id === this.s.passeio!.id)!.premio;
    this.s.passeio = null;
    this.game.darPremio(premio);
    return premio;
  }

  // ---------- alertas ----------

  /** Quadros com alguma coisa para fazer ou pegar agora. */
  pendentes(now = Date.now()): PainelDiversao[] {
    if (!this.aberta()) return [];
    const out: PainelDiversao[] = [];
    if (this.game.adocao.pendente()) out.push('adocao');
    if (prontuarioParaGuardar(this.game)) out.push('prontuarios');
    if (this.podeMemoria(now)) out.push('memoria');
    if (this.podeResponder(now)) out.push('pergunta');
    if (this.s.ingressos >= 10) out.push('cavar');
    if (this.pescaCompleta()) out.push('pesca');
    if (this.premioDaLadeira() !== null) out.push('ladeira');
    if (this.bingoLiberado()) {
      const b = this.bingo(now);
      if (b.itens.some((it, i) => !b.feitos.includes(i) && this.temNoTabuleiro(it))) out.push('bingo');
    }
    const v = this.van(now);
    if (v?.itens.some((it, i) => !v.feitos.includes(i) && this.temNoTabuleiro(it))) out.push('van');
    if (MUTIRAO.marcos.some((_, i) => this.marcoPronto(i, now))) out.push('mutirao');
    if (this.voltouDoPasseio(now)) out.push('passeio');
    if (this.charme().pronto) out.push('charme');
    return out;
  }
}
