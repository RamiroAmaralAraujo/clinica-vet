// Regras do modo construção (sem Phaser): pegada dos objetos na grade, compra, mover, girar, guardar,
// vender, desfazer, ordem de desenho e o caminho da Fabrine entre os objetos.
import {
  BRINDE_DA_TAREFA, CANTO, CASA, CLINICA_INICIAL, COLUNAS, JARDIM_ANTIGO, LINHAS, OBJETOS, OBRA_DA_TAREFA, VALOR_VENDA, objeto,
  type Giro, type Liberacao, type ObjetoDef, type Sugestao,
} from '../data/construcao';
import { PROJECAO } from '../data/construcaoArte';
import { CAPITULOS } from '../data/historia';
import { TAREFAS_REFORMA } from '../data/reforma';
import type { ObjetoPosto, SaveConstrucao } from './types';

export interface Ponto {
  x: number;
  y: number;
}

/** Retângulo de casas: de (x, y) até (x + w - 1, y + h - 1). */
export interface Pegada {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Lugar {
  x: number;
  y: number;
  giro: Giro;
}

/** O que a história já viveu: decide o que está liberado. */
export interface MomentoDaHistoria {
  capitulo: number;
  feitas: number;
  desdeAbertura: number; // atendimentos desde a inauguração
}

export type ResultadoCompra = { ok: true; id: number } | { ok: false; motivo: 'trancado' | 'moedas' | 'lugar' };

// ---------------------------------------------------------------- grade e tela

/** Casas que o objeto ocupa. Um quarto de volta troca largura por fundo. */
export function pegada(def: Pick<ObjetoDef, 'largura' | 'fundo'>, l: Lugar): Pegada {
  const deitado = l.giro % 2 === 1;
  return { x: l.x, y: l.y, w: deitado ? def.fundo : def.largura, h: deitado ? def.largura : def.fundo };
}

export function sobrepoe(a: Pegada, b: Pegada): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function dentro(p: Pegada): boolean {
  return p.x >= 0 && p.y >= 0 && p.x + p.w <= COLUNAS && p.y + p.h <= LINHAS;
}

/** Ponto da grade (em casas, com fração; os cantos são inteiros) para px lógicos do mapa. */
export function telaDaGrade(gx: number, gy: number): Ponto {
  const mx = CANTO.x + gx * CASA;
  const my = CANTO.y + gy * CASA;
  const { origem, ux, uy } = PROJECAO;
  return { x: origem.x + mx * ux.x + my * uy.x, y: origem.y + mx * ux.y + my * uy.y };
}

/** O contrário: px lógicos do mapa para ponto da grade (com fração). */
export function gradeDaTela(x: number, y: number): Ponto {
  const { origem, ux, uy } = PROJECAO;
  const dx = x - origem.x;
  const dy = y - origem.y;
  const det = ux.x * uy.y - uy.x * ux.y;
  const mx = (dx * uy.y - dy * uy.x) / det;
  const my = (ux.x * dy - ux.y * dx) / det;
  return { x: (mx - CANTO.x) / CASA, y: (my - CANTO.y) / CASA };
}

/** Meio da pegada na tela: é onde a imagem do objeto fica presa. */
export function centroNaTela(p: Pegada): Ponto {
  return telaDaGrade(p.x + p.w / 2, p.y + p.h / 2);
}

/** Casa em que a pegada w x h começa para ficar centrada no ponto da grade `c`, sem sair do terreno. */
export function encaixar(c: Ponto, w: number, h: number): Ponto {
  const eixo = (v: number, tam: number, max: number) => Math.min(Math.max(Math.round(v - tam / 2), 0), max - tam);
  return { x: eixo(c.x, w, COLUNAS), y: eixo(c.y, h, LINHAS) };
}

// ---------------------------------------------------------------- ordem de desenho

/** Faixa horizontal da tela coberta pelo chão da pegada. */
function faixa(p: Pegada): [number, number] {
  return [telaDaGrade(p.x, p.y + p.h).x, telaDaGrade(p.x + p.w, p.y).x];
}

/**
 * `a` está entre a câmera e `b`? A câmera olha da frente à esquerda (linha e coluna menores ficam na frente).
 * Só responde sim se os dois se cruzam na tela; `folga` alarga a conta para figuras mais largas que o pé.
 */
export function naFrente(a: Pegada, b: Pegada, folga = 0): boolean {
  const [a0, a1] = faixa(a);
  const [b0, b1] = faixa(b);
  if (a0 - folga >= b1 - 0.01 || b0 >= a1 + folga - 0.01) return false;
  const aAntes = a.y + a.h <= b.y || a.x + a.w <= b.x;
  const bAntes = b.y + b.h <= a.y || b.x + b.w <= a.x;
  return aAntes && !bAntes;
}

/** Profundidade de cada pegada: parte da altura do meio dela na tela e sobe até passar de tudo que está atrás. */
export function profundidades(ps: Pegada[]): number[] {
  const pronta: (number | undefined)[] = ps.map(() => undefined);
  const calc = (i: number): number => {
    const feita = pronta[i];
    if (feita !== undefined) return feita;
    let d = 10 + centroNaTela(ps[i]).y;
    pronta[i] = d; // pegadas que não se sobrepõem nunca formam ciclo; isto só protege contra dado inválido
    ps.forEach((q, j) => {
      if (j !== i && naFrente(ps[i], q)) d = Math.max(d, calc(j) + 0.5);
    });
    pronta[i] = d;
    return d;
  };
  return ps.map((_, i) => calc(i));
}

/** Profundidade de quem anda: na frente do que está atrás dele e atrás do que está na frente. */
export function profundidadeDeQuemAnda(tela: Ponto, objetos: { p: Pegada; prof: number }[]): number {
  const g = gradeDaTela(tela.x, tela.y);
  const eu: Pegada = { x: g.x - 0.1, y: g.y - 0.1, w: 0.2, h: 0.2 };
  let min = -Infinity;
  let max = Infinity;
  for (const o of objetos) {
    if (naFrente(eu, o.p, 25)) min = Math.max(min, o.prof);
    else if (naFrente(o.p, eu, 25)) max = Math.min(max, o.prof);
  }
  const base = 10 + tela.y;
  return base <= min ? min + 0.25 : base >= max ? max - 0.25 : base;
}

// ---------------------------------------------------------------- história

export function liberado(l: Liberacao, m: MomentoDaHistoria): boolean {
  if (m.capitulo !== l.capitulo) return m.capitulo > l.capitulo;
  if (l.capitulo === 3) return m.feitas >= (l.reforma ?? 0);
  if (l.capitulo === 4) return m.desdeAbertura >= (l.pedidos ?? 0);
  return true;
}

/** Texto curto que diz o que falta na história para liberar. */
export function comoLibera(l: Liberacao, m: MomentoDaHistoria): string {
  if (l.capitulo === 3 && l.reforma) return `Reforma: ${TAREFAS_REFORMA[l.reforma - 1].nome}`;
  if (l.capitulo === 4 && l.pedidos && m.capitulo === 4) {
    const n = l.pedidos - m.desdeAbertura;
    return n === 1 ? 'Falta 1 atendimento' : `Faltam ${n} atendimentos`;
  }
  return `Capítulo ${l.capitulo}: ${CAPITULOS[l.capitulo - 1].titulo}`;
}

// ---------------------------------------------------------------- estado

/** O que a construção precisa do jogo (o Game cumpre isto). */
export interface Dono {
  state: { coins: number; construcao: SaveConstrucao };
  momento(): MomentoDaHistoria;
}

type Passo = { itens: ObjetoPosto[]; guardados: Record<string, number>; moedas: number };

export function construcaoNova(): SaveConstrucao {
  return { itens: [{ id: 1, tipo: 'clinica', ...CLINICA_INICIAL }], guardados: {}, proximoId: 2 };
}

/** Terreno de quem já jogava antes da grade: o que o mapa antigo mostrava pronto continua lá. */
export function construcaoDoMapaAntigo(feitas: number): SaveConstrucao {
  const c = new Construcao({ state: { coins: 0, construcao: construcaoNova() }, momento: () => ({ capitulo: 3, feitas, desdeAbertura: 0 }) });
  TAREFAS_REFORMA.slice(0, feitas).forEach((t) => {
    c.porSugestoes(OBRA_DA_TAREFA[t.id] ?? []);
  });
  // o jardim entra por último: a cerca só ocupa o que sobrou na linha do fundo
  if (feitas >= TAREFAS_REFORMA.findIndex((t) => t.id === 'jardim') + 1) {
    c.porSugestoes(JARDIM_ANTIGO);
    for (let x = 0; x < COLUNAS; x++) if (c.cabe('cerca', { x, y: LINHAS - 1, giro: 0 })) c.porSugestoes([{ tipo: 'cerca', x, y: LINHAS - 1 }]);
  }
  return c.s;
}

export class Construcao {
  private passos: Passo[] = [];

  constructor(private dono: Dono) {
    this.consertar();
  }

  get s(): SaveConstrucao {
    return this.dono.state.construcao;
  }

  /** Save mexido à mão ou objeto que saiu do jogo: o que não cabe vai para os guardados. */
  private consertar() {
    const antes = this.s.itens;
    this.s.itens = [];
    for (const i of [...antes].sort((a, b) => Number(!!objeto(b.tipo)?.fixo) - Number(!!objeto(a.tipo)?.fixo))) {
      const def = objeto(i.tipo);
      if (!def) continue;
      if (def.unico && this.s.itens.some((o) => o.tipo === i.tipo)) continue;
      if (def.giros.includes(i.giro) && this.cabe(i.tipo, i)) this.s.itens.push(i);
      else if (!def.fixo) this.guardarUm(i.tipo);
    }
    if (!this.s.itens.some((i) => i.tipo === 'clinica')) this.s.itens.unshift({ id: this.s.proximoId++, tipo: 'clinica', ...(this.lugarLivre('clinica', CLINICA_INICIAL) ?? CLINICA_INICIAL) });
    // a clínica entrou num terreno já cheio: quem ficou embaixo dela vai para os guardados
    const clinica = this.s.itens.find((i) => i.tipo === 'clinica')!;
    const p = this.pegadaDe(clinica);
    this.s.itens = this.s.itens.filter((i) => {
      if (i === clinica || objeto(i.tipo)!.piso || !sobrepoe(p, this.pegadaDe(i))) return true;
      this.guardarUm(i.tipo);
      return false;
    });
  }

  item(id: number): ObjetoPosto | undefined {
    return this.s.itens.find((i) => i.id === id);
  }

  primeiro(tipo: string): ObjetoPosto | undefined {
    return this.s.itens.find((i) => i.tipo === tipo);
  }

  pegadaDe(i: ObjetoPosto): Pegada {
    return pegada(objeto(i.tipo)!, i);
  }

  /** O modo construção abre depois da primeira tarefa (limpar o terreno). */
  aberta(): boolean {
    return liberado({ capitulo: 3, reforma: 1 }, this.dono.momento());
  }

  /** Cabe ali? Pisos só batem em pisos; objetos só batem em objetos. */
  cabe(tipo: string, l: Lugar, ignorar?: number): boolean {
    const def = objeto(tipo);
    if (!def) return false;
    const p = pegada(def, l);
    if (!dentro(p)) return false;
    return !this.s.itens.some((i) => i.id !== ignorar && !!objeto(i.tipo)!.piso === !!def.piso && sobrepoe(p, this.pegadaDe(i)));
  }

  /** Lugar livre mais perto de `perto`, no mesmo giro ou, se não houver, em outro. */
  lugarLivre(tipo: string, perto: Lugar): Lugar | null {
    const def = objeto(tipo)!;
    for (const giro of [perto.giro, ...def.giros.filter((g) => g !== perto.giro)]) {
      let melhor: Lugar | null = null;
      let dist = Infinity;
      for (let y = 0; y < LINHAS; y++) {
        for (let x = 0; x < COLUNAS; x++) {
          const d = Math.hypot(x - perto.x, y - perto.y);
          if (d < dist && this.cabe(tipo, { x, y, giro })) {
            melhor = { x, y, giro };
            dist = d;
          }
        }
      }
      if (melhor) return melhor;
    }
    return null;
  }

  // ---------- loja ----------

  liberado(tipo: string): boolean {
    return liberado(objeto(tipo)!.libera, this.dono.momento());
  }

  /** O que aparece na loja: liberados primeiro; os únicos só enquanto servem de aviso do que vem aí. */
  loja(categoria: string): { def: ObjetoDef; liberado: boolean; falta: string }[] {
    const m = this.dono.momento();
    return OBJETOS.filter((d) => d.categoria === categoria)
      .map((def) => ({ def, liberado: liberado(def.libera, m), falta: comoLibera(def.libera, m) }))
      .filter((o) => !(o.def.unico && o.liberado))
      .sort((a, b) => Number(b.liberado) - Number(a.liberado));
  }

  guardados(): { def: ObjetoDef; quantos: number }[] {
    return OBJETOS.filter((d) => (this.s.guardados[d.id] ?? 0) > 0).map((def) => ({ def, quantos: this.s.guardados[def.id] }));
  }

  comprar(tipo: string, l: Lugar): ResultadoCompra {
    const def = objeto(tipo);
    if (!def || !def.categoria || def.unico || !this.liberado(tipo)) return { ok: false, motivo: 'trancado' };
    if (this.dono.state.coins < def.preco) return { ok: false, motivo: 'moedas' };
    if (!def.giros.includes(l.giro) || !this.cabe(tipo, l)) return { ok: false, motivo: 'lugar' };
    this.lembrar(def.preco);
    this.dono.state.coins -= def.preco;
    return { ok: true, id: this.por(tipo, l) };
  }

  /** Tira um dos guardados e coloca no terreno. */
  colocarGuardado(tipo: string, l: Lugar): number | null {
    if (!(this.s.guardados[tipo] > 0) || !objeto(tipo)?.giros.includes(l.giro) || !this.cabe(tipo, l)) return null;
    this.lembrar();
    this.tirarGuardado(tipo);
    return this.por(tipo, l);
  }

  // ---------- edição ----------

  mover(id: number, l: Lugar): boolean {
    const i = this.item(id);
    if (!i || !objeto(i.tipo)!.giros.includes(l.giro) || !this.cabe(i.tipo, l, id)) return false;
    if (i.x === l.x && i.y === l.y && i.giro === l.giro) return true;
    this.lembrar();
    Object.assign(i, { x: l.x, y: l.y, giro: l.giro });
    return true;
  }

  /** Próximo giro do objeto, mantendo o meio da pegada mais ou menos no lugar. */
  girado(tipo: string, l: Lugar): Lugar {
    const def = objeto(tipo)!;
    const giro = def.giros[(def.giros.indexOf(l.giro) + 1) % def.giros.length];
    const a = pegada(def, l);
    const b = pegada(def, { ...l, giro });
    // a + 0.01 desempata sempre para o mesmo lado: quatro giros voltam ao começo
    return { ...encaixar({ x: a.x + a.w / 2 + (a.w > b.w ? -0.01 : 0.01), y: a.y + a.h / 2 + (a.h > b.h ? -0.01 : 0.01) }, b.w, b.h), giro };
  }

  guardar(id: number): boolean {
    const i = this.item(id);
    if (!i || objeto(i.tipo)!.fixo) return false;
    this.lembrar();
    this.s.itens = this.s.itens.filter((o) => o.id !== id);
    this.guardarUm(i.tipo);
    return true;
  }

  valorDeVenda(tipo: string): number {
    const def = objeto(tipo)!;
    return def.fixo || def.unico ? 0 : Math.floor(def.preco * VALOR_VENDA);
  }

  /** Vende e devolve quantas moedas entraram (0 = não pode vender). */
  vender(id: number): number {
    const i = this.item(id);
    const valor = i ? this.valorDeVenda(i.tipo) : 0;
    if (!valor) return 0;
    this.lembrar(-valor);
    this.s.itens = this.s.itens.filter((o) => o.id !== id);
    this.dono.state.coins += valor;
    return valor;
  }

  podeDesfazer(): boolean {
    return this.passos.length > 0;
  }

  /** Volta a última ação, com as moedas dela. */
  desfazer(): boolean {
    const p = this.passos.pop();
    if (!p) return false;
    this.s.itens = p.itens;
    this.s.guardados = p.guardados;
    // só devolve ou cobra a diferença desta ação: moedas ganhas em outro lugar ficam
    this.dono.state.coins = Math.max(0, this.dono.state.coins + p.moedas);
    return true;
  }

  /** Saiu da edição: não dá mais para desfazer o que ficou para trás. */
  esquecerPassos() {
    this.passos = [];
  }

  /** Guarda como estava antes da ação; `moedas` é o que volta para a carteira ao desfazer. */
  private lembrar(moedas = 0) {
    this.passos.push({ itens: this.s.itens.map((i) => ({ ...i })), guardados: { ...this.s.guardados }, moedas });
    if (this.passos.length > 30) this.passos.shift();
  }

  // ---------- reforma ----------

  /** A tarefa de reforma apareceu no mapa: põe a obra no terreno e os brindes nos guardados. Devolve os ids novos. */
  entregarTarefa(tarefa: string): number[] {
    for (const [tipo, n] of Object.entries(BRINDE_DA_TAREFA[tarefa] ?? {})) for (let k = 0; k < n; k++) this.guardarUm(tipo);
    this.passos = [];
    return this.porSugestoes(OBRA_DA_TAREFA[tarefa] ?? []);
  }

  /** Coloca cada objeto no lugar sugerido ou no livre mais perto; sem espaço, vai para os guardados. */
  porSugestoes(lista: Sugestao[]): number[] {
    const ids: number[] = [];
    for (const g of lista) {
      if (objeto(g.tipo)!.unico && this.primeiro(g.tipo)) continue;
      const l = this.lugarLivre(g.tipo, { x: g.x, y: g.y, giro: g.giro ?? 0 });
      if (l) ids.push(this.por(g.tipo, l));
      else this.guardarUm(g.tipo);
    }
    return ids;
  }

  private por(tipo: string, l: Lugar): number {
    const id = this.s.proximoId++;
    this.s.itens.push({ id, tipo, x: l.x, y: l.y, giro: l.giro });
    return id;
  }

  private guardarUm(tipo: string) {
    this.s.guardados[tipo] = (this.s.guardados[tipo] ?? 0) + 1;
  }

  private tirarGuardado(tipo: string) {
    if (--this.s.guardados[tipo] <= 0) delete this.s.guardados[tipo];
  }

  // ---------- caminho da Fabrine ----------

  /** Casa em frente ao objeto (o lado da porta), que pode estar ocupada ou cair na calçada (linha -1). */
  frente(i: ObjetoPosto): Ponto {
    const p = this.pegadaDe(i);
    const mx = p.x + Math.floor(p.w / 2);
    const my = p.y + Math.floor(p.h / 2);
    return [{ x: mx, y: p.y - 1 }, { x: p.x + p.w, y: my }, { x: mx, y: p.y + p.h }, { x: p.x - 1, y: my }][i.giro];
  }

  /**
   * Caminho mais barato de casa em casa (piso custa menos), desviando dos objetos. A calçada é a linha -1 e está
   * sempre livre. Se o destino estiver cercado ou ocupado, vai até a casa alcançável mais perto dele.
   */
  caminho(de: Ponto, para: Ponto): Ponto[] {
    const L = LINHAS + 1;
    const n = COLUNAS * L;
    const idx = (x: number, y: number) => (y + 1) * COLUNAS + x;
    const ocupada = new Uint8Array(n);
    const custo = new Float32Array(n).fill(1);
    for (const i of this.s.itens) {
      const piso = objeto(i.tipo)!.piso;
      const p = this.pegadaDe(i);
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
        if (piso) custo[idx(x, y)] = 0.6;
        else ocupada[idx(x, y)] = 1;
      }
    }
    const prende = (p: Ponto) => ({ x: Math.min(Math.max(Math.round(p.x), 0), COLUNAS - 1), y: Math.min(Math.max(Math.round(p.y), -1), LINHAS - 1) });
    const a = prende(de);
    const alvo = prende(para);
    const dist = new Float32Array(n).fill(Infinity);
    const veio = new Int32Array(n).fill(-1);
    const feito = new Uint8Array(n);
    dist[idx(a.x, a.y)] = 0;
    for (;;) {
      let u = -1;
      for (let k = 0; k < n; k++) if (!feito[k] && dist[k] < Infinity && (u < 0 || dist[k] < dist[u])) u = k;
      if (u < 0) break;
      feito[u] = 1;
      const ux = u % COLUNAS;
      const uy = Math.floor(u / COLUNAS) - 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = ux + dx;
        const y = uy + dy;
        if ((!dx && !dy) || x < 0 || x >= COLUNAS || y < -1 || y >= LINHAS || ocupada[idx(x, y)]) continue;
        if (dx && dy && (ocupada[idx(ux + dx, uy)] || ocupada[idx(ux, uy + dy)])) continue; // não corta quina
        const v = idx(x, y);
        const d = dist[u] + Math.hypot(dx, dy) * custo[v];
        if (d < dist[v] - 1e-6) {
          dist[v] = d;
          veio[v] = u;
        }
      }
    }
    let fim = idx(a.x, a.y);
    let perto = Infinity;
    for (let k = 0; k < n; k++) {
      if (dist[k] === Infinity || ocupada[k]) continue;
      const d = Math.hypot((k % COLUNAS) - alvo.x, Math.floor(k / COLUNAS) - 1 - alvo.y) + dist[k] * 1e-4;
      if (d < perto) {
        perto = d;
        fim = k;
      }
    }
    const rota: Ponto[] = [];
    for (let k = fim; k >= 0; k = veio[k]) rota.unshift({ x: k % COLUNAS, y: Math.floor(k / COLUNAS) - 1 });
    // tira os pontos do meio de cada reta
    return rota.filter((p, i) => i === 0 || i === rota.length - 1 || rota[i + 1].x - p.x !== p.x - rota[i - 1].x || rota[i + 1].y - p.y !== p.y - rota[i - 1].y);
  }
}
