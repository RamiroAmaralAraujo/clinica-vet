// Regras do ciclo de recompensas (sem Phaser). O Game avisa o que o jogador fez (`registrar`)
// e aqui se decide o que enche, o que destrava e o que dá para pegar.
import {
  ALBUM, AUSENCIA, COFRE, COLA_POR_TROCA, CONQUISTAS, CORACOES, CORRIDA, ELOGIO, FATIAS_ROLETA, FIGURINHAS, PASSE, PESO_RARIDADE,
  POR_PACOTE, PREMIO_ALBUM, PREMIOS_AMIZADE, PREMIOS_CONQUISTA, PRESENTES_DIARIOS,
  type ConquistaDef, type Contador, type FigurinhaDef, type Premio,
} from '../data/premios';
import { diaDe, semanaDe } from './dia';
import type { Game } from './Game';
import type { Rng } from './rng';
import type { Order, SaveData, SavePremios } from './types';

export type Painel = 'tarefas' | 'diario' | 'roleta' | 'cofre' | 'passe' | 'album' | 'conquistas' | 'amigos' | 'corrida' | 'mural';

export function premiosNovos(now: number): SavePremios {
  return {
    conta: {},
    login: { ultimo: '', passo: 0 },
    roleta: { dia: '', fichas: 0 },
    cofre: { moedas: 0, quebras: 0 },
    passe: { semana: semanaDe(now), pontos: 0, pegos: [] },
    album: { tem: {}, pacotes: 0, cola: 0, pegos: [] },
    conquistas: {},
    amizade: {},
    amizadePega: {},
    mural: { elogios: 0, cheios: 0 },
    corrida: null,
    corridaLivreEm: 0,
    ausencia: { vistoEm: now, moedas: 0, horas: 0 },
  };
}

export class Premios {
  constructor(private game: Game, private rng: Rng) {}

  private get todo(): SaveData {
    return this.game.state;
  }
  private get s(): SavePremios {
    return this.todo.premios;
  }

  // ---------- o que o jogador fez ----------

  contar(c: Contador, n = 1) {
    this.s.conta[c] = (this.s.conta[c] ?? 0) + n;
  }

  aoJuntar() {
    this.contar('juncoes');
    this.guardarNoCofre(COFRE.porJuncao);
  }

  aoAtender(order: Order, moedas: number, now: number) {
    this.contar('pedidos');
    this.game.apagao.ajudar();
    if (order.vip) this.contar('vips');
    this.guardarNoCofre(Math.round(moedas * COFRE.parteDoPedido));
    this.pontosDoPasse(order.vip ? PASSE.pedidoVip : PASSE.pedido, now);
    this.s.amizade[order.patientId] = (this.s.amizade[order.patientId] ?? 0) + 1;
    const c = this.s.corrida;
    if (c && c.lugar === null) {
      c.eu++;
      if (c.eu >= CORRIDA.meta) this.terminarCorrida(now);
    }
  }

  /** Fase do Combina Pet terminada: alimenta o passe, as conquistas e a sequência de vitórias. */
  aoJogarFase(venceu: boolean, now = Date.now()) {
    const c = this.todo.combina;
    if (!venceu) {
      c.sequencia = 0;
      return;
    }
    c.sequencia = (c.sequencia ?? 0) + 1;
    this.contar('fases');
    this.game.apagao.ajudar();
    this.pontosDoPasse(PASSE.faseCombina, now);
  }

  /** Pedido com elogio entregue. Devolve true quando o mural encheu (e já paga o prêmio). */
  aoReceberElogio(): boolean {
    const m = this.s.mural;
    this.contar('elogios');
    m.elogios++;
    if (m.elogios < this.metaDoMural()) return false;
    m.elogios = 0;
    m.cheios++;
    this.game.darPremio(ELOGIO.premio);
    return true;
  }

  metaDoMural(): number {
    return ELOGIO.metas[Math.min(this.s.mural.cheios, ELOGIO.metas.length - 1)];
  }

  // ---------- presente diário ----------

  podePegarDiario(now = Date.now()): boolean {
    return this.s.login.ultimo !== diaDe(now);
  }

  pegarDiario(now = Date.now()): Premio | null {
    if (!this.podePegarDiario(now)) return null;
    const l = this.s.login;
    const premio = PRESENTES_DIARIOS[l.passo];
    l.ultimo = diaDe(now);
    l.passo = (l.passo + 1) % PRESENTES_DIARIOS.length;
    this.contar('dias');
    this.game.darPremio(premio);
    return premio;
  }

  // ---------- roleta ----------

  /** Giros disponíveis: um de graça por dia mais as fichas guardadas. */
  giros(now = Date.now()): number {
    return this.s.roleta.fichas + (this.s.roleta.dia !== diaDe(now) ? 1 : 0);
  }

  /** Gira e já entrega o prêmio. Devolve a fatia sorteada (a tela só anima até ela). */
  girar(now = Date.now()): number | null {
    if (this.giros(now) <= 0) return null;
    const r = this.s.roleta;
    if (r.dia !== diaDe(now)) r.dia = diaDe(now);
    else r.fichas--;
    const i = Math.min(FATIAS_ROLETA.length - 1, Math.floor(this.rng() * FATIAS_ROLETA.length));
    this.game.darPremio(FATIAS_ROLETA[i].premio);
    return i;
  }

  // ---------- cofrinho ----------

  capacidadeDoCofre(): number {
    return Math.min(COFRE.capacidadeMax, COFRE.capacidade + this.s.cofre.quebras * COFRE.cresce);
  }

  private guardarNoCofre(n: number) {
    this.s.cofre.moedas = Math.min(this.capacidadeDoCofre(), this.s.cofre.moedas + n);
  }

  podeQuebrarCofre(): boolean {
    return this.s.cofre.moedas >= this.capacidadeDoCofre() * COFRE.minimo;
  }

  cofreCheio(): boolean {
    return this.s.cofre.moedas >= this.capacidadeDoCofre();
  }

  /** Quanto o cofrinho paga se quebrar agora (cheio rende um bônus). */
  valorDoCofre(): number {
    return Math.round(this.s.cofre.moedas * (this.cofreCheio() ? 1 + COFRE.bonusCheio : 1));
  }

  quebrarCofre(): number {
    if (!this.podeQuebrarCofre()) return 0;
    const v = this.valorDoCofre();
    this.s.cofre = { moedas: 0, quebras: this.s.cofre.quebras + 1 };
    this.game.darPremio({ moedas: v });
    return v;
  }

  // ---------- passe da semana ----------

  /** Virou a semana? Entrega o que ficou por pegar e recomeça. */
  private virarSemana(now: number) {
    const p = this.s.passe;
    const semana = semanaDe(now);
    if (p.semana === semana) return;
    const devidos = PASSE.etapas.filter((_, i) => this.etapaPronta(i));
    this.s.passe = { semana, pontos: 0, pegos: [] };
    for (const d of devidos) this.game.darPremio(d);
  }

  pontosDoPasse(n: number, now = Date.now()) {
    this.virarSemana(now);
    this.s.passe.pontos += n;
  }

  passe(now = Date.now()) {
    this.virarSemana(now);
    return this.s.passe;
  }

  etapaPronta(i: number): boolean {
    const p = this.s.passe;
    return p.pontos >= (i + 1) * PASSE.pontosPorEtapa && !p.pegos.includes(i);
  }

  pegarEtapa(i: number, now = Date.now()): Premio | null {
    this.virarSemana(now);
    if (!PASSE.etapas[i] || !this.etapaPronta(i)) return null;
    this.s.passe.pegos.push(i);
    this.game.darPremio(PASSE.etapas[i]);
    return PASSE.etapas[i];
  }

  // ---------- álbum ----------

  figurinhasDiferentes(): number {
    return FIGURINHAS.filter((x) => (this.s.album.tem[x.id] ?? 0) > 0).length;
  }

  private colar(fig: FigurinhaDef): boolean {
    const a = this.s.album;
    const nova = !a.tem[fig.id];
    a.tem[fig.id] = (a.tem[fig.id] ?? 0) + 1;
    if (!nova) a.cola += fig.raridade;
    return nova;
  }

  abrirPacote(): { fig: FigurinhaDef; nova: boolean }[] | null {
    const a = this.s.album;
    if (a.pacotes <= 0) return null;
    a.pacotes--;
    const total = FIGURINHAS.reduce((n, x) => n + PESO_RARIDADE[x.raridade], 0);
    return Array.from({ length: POR_PACOTE }, () => {
      let r = this.rng() * total;
      const fig = FIGURINHAS.find((x) => (r -= PESO_RARIDADE[x.raridade]) < 0) ?? FIGURINHAS[FIGURINHAS.length - 1];
      return { fig, nova: this.colar(fig) };
    });
  }

  podeTrocarCola(): boolean {
    return this.s.album.cola >= COLA_POR_TROCA && this.figurinhasDiferentes() < FIGURINHAS.length;
  }

  /** Troca a cola das repetidas por uma figurinha que ainda falta. */
  trocarCola(): FigurinhaDef | null {
    if (!this.podeTrocarCola()) return null;
    const faltam = FIGURINHAS.filter((x) => !this.s.album.tem[x.id]);
    const fig = faltam[Math.min(faltam.length - 1, Math.floor(this.rng() * faltam.length))];
    this.s.album.cola -= COLA_POR_TROCA;
    this.colar(fig);
    return fig;
  }

  colecaoPronta(id: string): boolean {
    if (this.s.album.pegos.includes(id)) return false;
    if (id === 'album') return this.figurinhasDiferentes() === FIGURINHAS.length;
    const c = ALBUM.find((x) => x.id === id);
    return !!c && c.figurinhas.every((x) => this.s.album.tem[x.id]);
  }

  /** Prêmio de uma página completa (ou do álbum inteiro, com id "album"). */
  pegarColecao(id: string): Premio | null {
    if (!this.colecaoPronta(id)) return null;
    const premio = id === 'album' ? PREMIO_ALBUM : ALBUM.find((x) => x.id === id)!.premio;
    this.s.album.pegos.push(id);
    this.game.darPremio(premio);
    return premio;
  }

  // ---------- conquistas ----------

  conquista(def: ConquistaDef) {
    const valor = def.conta === 'figurinhas' ? this.figurinhasDiferentes() : def.conta === 'nivel' ? this.todo.level : (this.s.conta[def.conta] ?? 0);
    const etapa = this.s.conquistas[def.id] ?? 0; // etapas já pegas (0 a 3)
    const completa = etapa >= def.metas.length;
    const meta = def.metas[Math.min(etapa, def.metas.length - 1)];
    return { valor, etapa, meta, completa, pronta: !completa && valor >= meta };
  }

  pegarConquista(id: string): Premio | null {
    const def = CONQUISTAS.find((c) => c.id === id);
    if (!def) return null;
    const c = this.conquista(def);
    if (!c.pronta) return null;
    this.s.conquistas[id] = c.etapa + 1;
    this.game.darPremio(PREMIOS_CONQUISTA[c.etapa]);
    return PREMIOS_CONQUISTA[c.etapa];
  }

  // ---------- amizade ----------

  amizade(patientId: string) {
    const visitas = this.s.amizade[patientId] ?? 0;
    const coracoes = CORACOES.filter((n) => visitas >= n).length;
    const pegos = this.s.amizadePega[patientId] ?? 0;
    return { visitas, coracoes, pegos, proxima: CORACOES[coracoes] ?? null, pronta: coracoes > pegos };
  }

  pegarAmizade(patientId: string): Premio | null {
    const a = this.amizade(patientId);
    if (!a.pronta) return null;
    this.s.amizadePega[patientId] = a.pegos + 1;
    this.game.darPremio(PREMIOS_AMIZADE[a.pegos]);
    return PREMIOS_AMIZADE[a.pegos];
  }

  // ---------- corrida do bairro ----------

  corridaLiberada(): boolean {
    return this.todo.level >= CORRIDA.desdeNivel;
  }

  podeCorrer(now = Date.now()): boolean {
    return this.corridaLiberada() && !this.s.corrida && now >= this.s.corridaLivreEm;
  }

  comecarCorrida(now = Date.now()): boolean {
    if (!this.podeCorrer(now)) return false;
    this.s.corrida = {
      eu: 0,
      jogadoMs: 0,
      rivais: CORRIDA.rivais.map((r) => Math.round((r.min + (r.max - r.min) * this.rng()) * 60_000)),
      lugar: null,
    };
    return true;
  }

  /** Quantos pedidos o rival `i` já fez. */
  progressoDoRival(i: number): number {
    const c = this.s.corrida;
    if (!c) return 0;
    return Math.min(CORRIDA.meta, Math.floor((c.jogadoMs / c.rivais[i]) * CORRIDA.meta));
  }

  /** Tempo de jogo com o tabuleiro aberto: é o que faz os rivais andarem. */
  andarCorrida(ms: number, now: number) {
    const c = this.s.corrida;
    if (!c || c.lugar !== null) return;
    c.jogadoMs += ms;
    if (c.rivais.every((_, i) => this.progressoDoRival(i) >= CORRIDA.meta)) this.terminarCorrida(now);
  }

  private terminarCorrida(now: number) {
    const c = this.s.corrida!;
    c.lugar = 1 + c.rivais.filter((_, i) => this.progressoDoRival(i) >= CORRIDA.meta).length;
    if (c.lugar === 1) {
      this.contar('corridas');
      this.pontosDoPasse(PASSE.corridaVencida, now);
    }
    this.game.avisarCorrida(c.lugar);
  }

  pegarCorrida(now = Date.now()): Premio | null {
    const c = this.s.corrida;
    if (!c || c.lugar === null) return null;
    const premio = CORRIDA.premios[c.lugar - 1];
    this.s.corrida = null;
    this.s.corridaLivreEm = now + CORRIDA.descansoMs;
    this.game.darPremio(premio);
    return premio;
  }

  // ---------- enquanto você esteve fora ----------

  /** Chamado o tempo todo com o jogo aberto: um buraco grande desde a última vez é tempo fora. */
  marcarPresenca(now = Date.now()) {
    const a = this.s.ausencia;
    const fora = now - a.vistoEm;
    a.vistoEm = now;
    if (fora < AUSENCIA.minimoMs) return;
    const horas = Math.min(fora, AUSENCIA.maximoMs) / 3600_000;
    // o que não foi recolhido continua valendo, até o limite
    const max = AUSENCIA.maximoMs / 3600_000;
    const soma = Math.min(max, a.horas + horas);
    const porHora = AUSENCIA.moedasPorHora + AUSENCIA.porReforma * this.todo.reforma.length;
    a.moedas = Math.max(a.moedas, Math.max(1, Math.round(soma * porHora)));
    a.horas = soma;
  }

  pegarAusencia(): number {
    const a = this.s.ausencia;
    const v = a.moedas;
    a.moedas = 0;
    a.horas = 0;
    if (v) this.game.darPremio({ moedas: v });
    return v;
  }

  // ---------- alertas ----------

  /** Painéis com alguma coisa para pegar agora. */
  pendentes(now = Date.now()): Painel[] {
    const out: Painel[] = [];
    if (this.game.dailyReady(now)) out.push('tarefas');
    if (this.podePegarDiario(now)) out.push('diario');
    if (this.giros(now) > 0) out.push('roleta');
    if (this.cofreCheio()) out.push('cofre');
    this.passe(now);
    if (PASSE.etapas.some((_, i) => this.etapaPronta(i))) out.push('passe');
    if (this.s.album.pacotes > 0 || this.podeTrocarCola() || [...ALBUM.map((c) => c.id), 'album'].some((id) => this.colecaoPronta(id))) out.push('album');
    if (CONQUISTAS.some((c) => this.conquista(c).pronta)) out.push('conquistas');
    if (Object.keys(this.s.amizade).some((id) => this.amizade(id).pronta)) out.push('amigos');
    if (this.podeCorrer(now) || (this.s.corrida && this.s.corrida.lugar !== null)) out.push('corrida');
    return out;
  }
}
