// Regras do minigame "Combina Pet" (combinar 3), sem nada de desenho.
// A cena chama trocar() (ou uma ferramenta) e recebe a lista de passos (o que sumiu, o que caiu,
// o que nasceu, que obstáculo levou dano) para animar um por um.
//
// Peças especiais: 4 em linha = peça de linha, L ou T = bomba, 5 em linha = novelo arco-íris.
// Obstáculos: gelo e grade prendem a peça (ela não se mexe, mas combina; cada acerto tira uma camada),
// caixinha ocupa a casa e quebra com combinação ao lado ou explosão, gelatina fica no fundo da casa e sai
// quando a peça de cima some, e o remédio desce até a última linha para ser entregue.
// Lama ocupa a casa como a caixinha, mas se espalha para uma vizinha quando a jogada não limpa nenhuma.
// Quadrado 2x2 cria o peixinho, que nada até um obstáculo (ou uma peça qualquer) e acerta ali.
// Bomba-relógio é uma peça comum com contagem: se chegar a zero, a fase acaba.
// Pulguinha fica em cima de uma peça comum e pula para uma vizinha depois de cada jogada; combinar a peça pega ela.
// O tabuleiro pode ter buracos (casas que não existem), portais (o que cai numa casa sai em outra)
// e esteiras (depois de cada jogada as peças andam uma casa).
import type { Rng } from './rng';
import type { ProgressoCombina } from './types';

export type Especial = 'linhaH' | 'linhaV' | 'bomba' | 'arcoiris' | 'peixe';
export type Trava = 'gelo' | 'grade';

export interface Peca {
  id: number;
  cor: number; // 0..cores-1; novelo arco-íris = -1, caixinha = -2, remédio = -3, lama = -4
  especial?: Especial;
  trava?: Trava; // presa no gelo ou na grade
  camadas?: number; // camadas da trava ou da caixinha
  relogio?: number; // bomba-relógio: jogadas até estourar
  pulga?: boolean; // tem uma pulguinha em cima: some junto com a peça, senão pula para a vizinha
}

export const COR_NOVELO = -1;
export const COR_CAIXA = -2;
export const COR_REMEDIO = -3;
export const COR_LAMA = -4;

export interface Pos {
  r: number;
  c: number;
}

export interface Passo {
  removidas: { pos: Pos; peca: Peca }[];
  criadas: { pos: Pos; peca: Peca }[];
  ativadas: { pos: Pos; peca: Peca }[];
  quedas: { de: Pos; para: Pos; peca: Peca; porPortal?: boolean }[]; // porPortal: passou por um portal no caminho
  novas: { para: Pos; peca: Peca; acima: number; surge?: boolean; porPortal?: boolean }[]; // "acima": casas acima do topo; surge: nasce no lugar (abaixo de um bloqueio)
  travas: { pos: Pos; peca: Peca; restam: number }[]; // gelo/grade que levou um acerto
  caixas: { pos: Pos; peca: Peca; restam: number }[]; // caixinha ou lama que levou um acerto (restam 0 = quebrou)
  gelatinas: { pos: Pos; restam: number }[]; // gelatina que levou um acerto (restam 0 = limpou)
  entregues: { pos: Pos; peca: Peca }[]; // remédios que chegaram embaixo
  peixes: { de: Pos; para: Pos; peca: Peca }[]; // peixinho que nadou até um alvo
  esteira: { de: Pos; para: Pos; peca: Peca }[]; // peças que a esteira andou
  espumas: Pos[]; // casas que ganharam espuma do banho
  lamas: { pos: Pos; peca: Peca; antiga: Peca }[]; // lama que se espalhou por cima de uma peça
  pontos: number;
  cascata: number;
  multiplicador: number; // os pontos das peças deste passo valem x multiplicador
}

export interface ResultadoTroca {
  passos: Passo[];
  embaralho?: { de: Pos; para: Pos; peca: Peca }[]; // quando acabam as jogadas
  relogios?: { pos: Pos; peca: Peca; restam: number }[]; // bombas-relógio depois da jogada
  estourou?: boolean; // alguma bomba-relógio chegou a zero
  pulos?: { de: Pos; para: Pos; sai: Peca; entra: Peca }[]; // pulguinhas que trocaram de peça depois da jogada
}

export const PONTOS_POR_PECA = 60;
export const PONTOS_OBSTACULO = 100;
export const PONTOS_REMEDIO = 1000;
export const MULTIPLICADOR_MAX = 8;
const BONUS_ESPECIAL: Record<Especial, number> = { linhaH: 120, linhaV: 120, bomba: 200, arcoiris: 300, peixe: 150 };

const chave = (p: Pos) => p.r * 100 + p.c;
const dePara = (k: number): Pos => ({ r: Math.floor(k / 100), c: k % 100 });
const VIZ = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];

/** Multiplicador de uma cascata: a primeira vale x1, cada cascata seguida soma 1 (até x8). */
export function multiplicadorDaCascata(cascata: number) {
  return Math.min(MULTIPLICADOR_MAX, Math.max(1, cascata));
}

/**
 * Mapa da fase, uma letra por casa:
 *  .  normal            g / G  gelatina (1 / 2 camadas)
 *  i / I  peça no gelo (1 / 2 camadas)     #  peça na grade
 *  c / C  caixinha (1 / 2 camadas)         r  remédio (começa ali)
 *  l  lama              t  bomba-relógio       x  buraco (casa que não existe)
 *  p  peça com pulguinha
 *  > < ^ v  esteira (a peça anda uma casa nessa direção depois de cada jogada)
 */
export type Mapa = string[];

export interface OpcoesCombina {
  linhas: number;
  colunas: number;
  cores: number;
  rng: Rng;
  grade?: (Peca | null)[][];
  mapa?: Mapa;
  remedios?: number; // quantos remédios a fase solta no total (contando os do mapa)
  portais?: Portal[];
  relogio?: Relogio;
}

/** O que cai pelo fundo da casa "de" sai pelo alto da casa "para". */
export interface Portal {
  de: Pos;
  para: Pos;
}

/** Bombas-relógio: com quantas jogadas nascem e a chance de uma peça nova vir com relógio. */
export interface Relogio {
  jogadas: number;
  chance?: number;
  max?: number; // no máximo tantas no tabuleiro ao mesmo tempo (padrão 3)
}

const SETAS: Record<string, [number, number]> = { '>': [0, 1], '<': [0, -1], '^': [-1, 0], v: [1, 0] };

export class Combina {
  readonly linhas: number;
  readonly colunas: number;
  readonly cores: number;
  grade: (Peca | null)[][];
  gelatina: number[][];
  /** Casas com a espuma do banho: quem combina em cima dela espalha para as outras casas da combinação. */
  espuma: boolean[][];
  /** Remédios que ainda vão aparecer no alto do tabuleiro. */
  remediosParaSoltar: number;
  /** Casas que não existem (buracos no formato do tabuleiro). */
  buraco: boolean[][];
  /** Esteira: de cada casa, para onde a peça anda depois de cada jogada. */
  esteira = new Map<number, Pos>();
  readonly portais: Portal[];
  readonly relogio?: Relogio;
  /** Caminhos de queda, de cima para baixo (colunas, emendadas pelos portais). */
  private cadeias: Pos[][] = [];
  private saltos: Set<number>[] = []; // índices da cadeia em que o próximo passo é um portal
  private rng: Rng;
  private proximoId = 1;

  constructor(opts: OpcoesCombina) {
    this.linhas = opts.linhas;
    this.colunas = opts.colunas;
    this.cores = opts.cores;
    this.rng = opts.rng;
    this.gelatina = Array.from({ length: this.linhas }, () => new Array(this.colunas).fill(0));
    this.espuma = Array.from({ length: this.linhas }, (_, r) => Array.from({ length: this.colunas }, (_, c) => opts.mapa?.[r]?.[c] === 's'));
    this.buraco = Array.from({ length: this.linhas }, (_, r) => Array.from({ length: this.colunas }, (_, c) => opts.mapa?.[r]?.[c] === 'x'));
    this.remediosParaSoltar = opts.remedios ?? 0;
    this.portais = opts.portais ?? [];
    this.relogio = opts.relogio;
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        const seta = SETAS[opts.mapa?.[r]?.[c] ?? ''];
        if (seta) this.esteira.set(chave({ r, c }), { r: r + seta[0], c: c + seta[1] });
      }
    }
    this.montarCadeias();
    if (opts.grade) {
      this.grade = opts.grade;
      for (const linha of this.grade) for (const p of linha) if (p) this.proximoId = Math.max(this.proximoId, p.id + 1);
    } else {
      this.grade = this.gradeInicial(opts.mapa);
    }
  }

  /** Casa que existe no tabuleiro (dentro e sem buraco). */
  jogavel(p: Pos) {
    return this.dentro(p) && !this.buraco[p.r][p.c];
  }

  /** Para onde vai a peça que cai desta casa (null = fundo). */
  private abaixo(p: Pos): Pos | null {
    const portal = this.portais.find((pt) => pt.de.r === p.r && pt.de.c === p.c);
    if (portal) return portal.para;
    const n = { r: p.r + 1, c: p.c };
    if (!this.jogavel(n) || this.portais.some((pt) => pt.para.r === n.r && pt.para.c === n.c)) return null;
    return n;
  }

  /** De onde vem a peça que cai nesta casa (null = do alto, de fora do tabuleiro). */
  private acima(p: Pos): Pos | null {
    const portal = this.portais.find((pt) => pt.para.r === p.r && pt.para.c === p.c);
    if (portal) return portal.de;
    const n = { r: p.r - 1, c: p.c };
    if (!this.jogavel(n) || this.portais.some((pt) => pt.de.r === n.r && pt.de.c === n.c)) return null;
    return n;
  }

  private montarCadeias() {
    this.cadeias = [];
    this.saltos = [];
    for (let c = 0; c < this.colunas; c++) {
      for (let r = 0; r < this.linhas; r++) {
        const inicio = { r, c };
        if (!this.jogavel(inicio) || this.acima(inicio)) continue;
        const cadeia: Pos[] = [];
        const saltos = new Set<number>();
        const vistos = new Set<number>();
        let p: Pos | null = inicio;
        while (p && !vistos.has(chave(p))) {
          vistos.add(chave(p));
          cadeia.push(p);
          const prox = this.abaixo(p);
          if (prox && prox.c !== p.c) saltos.add(cadeia.length - 1);
          else if (prox && prox.r !== p.r + 1) saltos.add(cadeia.length - 1);
          p = prox;
        }
        this.cadeias.push(cadeia);
        this.saltos.push(saltos);
      }
    }
  }

  /** Monta uma grade a partir de números (cores), útil nos testes. -1 = novelo, -2 = caixinha, -3 = remédio. */
  static deCores(linhas: number[][], cores: number, rng: Rng): Combina {
    let id = 1;
    const grade = linhas.map((l) =>
      l.map((cor): Peca => {
        if (cor === COR_NOVELO) return { id: id++, cor, especial: 'arcoiris' };
        if (cor === COR_CAIXA) return { id: id++, cor, camadas: 1 };
        return { id: id++, cor };
      }),
    );
    return new Combina({ linhas: linhas.length, colunas: linhas[0].length, cores, rng, grade });
  }

  peca(p: Pos) {
    return this.grade[p.r]?.[p.c] ?? null;
  }

  dentro(p: Pos) {
    return p.r >= 0 && p.r < this.linhas && p.c >= 0 && p.c < this.colunas;
  }

  adjacentes(a: Pos, b: Pos) {
    return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
  }

  /** Peça que pode ser trocada de lugar e cair (não está presa nem é caixinha ou lama). */
  movel(p: Pos) {
    const peca = this.peca(p);
    return !!peca && !peca.trava && peca.cor !== COR_CAIXA && peca.cor !== COR_LAMA;
  }

  /** Casa que segura o que está em cima dela (caixinha, lama ou peça presa). */
  private bloqueia(peca: Peca | null) {
    return !!peca && (peca.cor === COR_CAIXA || peca.cor === COR_LAMA || !!peca.trava);
  }

  private bloco(peca: Peca | null) {
    return !!peca && (peca.cor === COR_CAIXA || peca.cor === COR_LAMA);
  }

  private nova(cor?: number): Peca {
    return { id: this.proximoId++, cor: cor ?? Math.floor(this.rng() * this.cores) };
  }

  /** Quanto falta limpar de gelatina (casas com pelo menos uma camada). */
  gelatinaRestante() {
    return this.gelatina.flat().filter((n) => n > 0).length;
  }

  remediosNoTabuleiro() {
    return this.grade.flat().filter((p) => p?.cor === COR_REMEDIO).length;
  }

  lamaNoTabuleiro() {
    return this.grade.flat().filter((p) => p?.cor === COR_LAMA).length;
  }

  relogiosNoTabuleiro() {
    return this.grade.flat().filter((p) => p?.relogio !== undefined).length;
  }

  /** Casas do fundo de cada caminho de queda (onde o remédio é entregue). */
  fundos(): Pos[] {
    return this.cadeias.map((c) => c[c.length - 1]);
  }

  /** Casas do alto de cada caminho de queda (por onde entram peças novas). */
  topos(): Pos[] {
    return this.cadeias.map((c) => c[0]);
  }

  // ------------------------------------------------------------ grade inicial

  private gradeInicial(mapa?: Mapa): (Peca | null)[][] {
    const letra = (r: number, c: number) => mapa?.[r]?.[c] ?? '.';
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        const l = letra(r, c);
        this.gelatina[r][c] = l === 'g' ? 1 : l === 'G' ? 2 : 0;
      }
    }
    for (let tentativa = 0; tentativa < 200; tentativa++) {
      const g: (Peca | null)[][] = [];
      for (let r = 0; r < this.linhas; r++) {
        g.push([]);
        for (let c = 0; c < this.colunas; c++) {
          const l = letra(r, c);
          if (l === 'x') {
            g[r].push(null);
            continue;
          }
          if (l === 'l') {
            g[r].push({ id: this.proximoId++, cor: COR_LAMA, camadas: 1 });
            continue;
          }
          if (l === 'c' || l === 'C') {
            g[r].push({ id: this.proximoId++, cor: COR_CAIXA, camadas: l === 'C' ? 2 : 1 });
            continue;
          }
          if (l === 'r') {
            g[r].push({ id: this.proximoId++, cor: COR_REMEDIO });
            continue;
          }
          const em = (rr: number, cc: number) => (rr >= 0 && cc >= 0 ? g[rr]?.[cc]?.cor : undefined);
          let cor: number;
          do {
            cor = Math.floor(this.rng() * this.cores);
          } while (
            (em(r, c - 1) === cor && em(r, c - 2) === cor) ||
            (em(r - 1, c) === cor && em(r - 2, c) === cor) ||
            (em(r - 1, c) === cor && em(r, c - 1) === cor && em(r - 1, c - 1) === cor)
          );
          const p = this.nova(cor);
          if (l === 'p') p.pulga = true;
          if (l === 't') p.relogio = this.relogio?.jogadas ?? 10;
          if (l === 'i' || l === 'I') Object.assign(p, { trava: 'gelo', camadas: l === 'I' ? 2 : 1 });
          if (l === '#') Object.assign(p, { trava: 'grade', camadas: 1 });
          g[r].push(p);
        }
      }
      this.grade = g;
      if (this.temJogada()) break;
    }
    // remédios do mapa já contam no total da fase
    this.remediosParaSoltar = Math.max(0, this.remediosParaSoltar - this.remediosNoTabuleiro());
    // sem remédio no mapa: o primeiro já começa no alto
    if (this.remediosParaSoltar > 0 && this.remediosNoTabuleiro() === 0) {
      const livres = this.topos().filter((p) => this.movel(p) && !this.peca(p)!.especial && !this.peca(p)!.relogio);
      if (livres.length) {
        const p = livres[Math.floor(this.rng() * livres.length)];
        this.grade[p.r][p.c] = { id: this.proximoId++, cor: COR_REMEDIO };
        this.remediosParaSoltar--;
      }
    }
    return this.grade;
  }

  // ------------------------------------------------------------ combinações

  /**
   * Sequências de 3+ da mesma cor e quadrados 2x2, juntando os que dividem casas (para achar L, T e o peixinho).
   */
  encontrarGrupos(): { celulas: Pos[]; corridas: { dir: 'h' | 'v'; celulas: Pos[] }[]; quadrado: boolean }[] {
    const corridas: { dir: 'h' | 'v'; celulas: Pos[] }[] = [];
    const varrer = (dir: 'h' | 'v') => {
      const externo = dir === 'h' ? this.linhas : this.colunas;
      const interno = dir === 'h' ? this.colunas : this.linhas;
      for (let i = 0; i < externo; i++) {
        let inicio = 0;
        for (let j = 1; j <= interno; j++) {
          const pos = (k: number): Pos => (dir === 'h' ? { r: i, c: k } : { r: k, c: i });
          const a = this.peca(pos(inicio));
          const b = j < interno ? this.peca(pos(j)) : null;
          if (b && a && b.cor === a.cor && a.cor >= 0) continue;
          if (a && a.cor >= 0 && j - inicio >= 3) {
            const cel: Pos[] = [];
            for (let k = inicio; k < j; k++) cel.push(pos(k));
            corridas.push({ dir, celulas: cel });
          }
          inicio = j;
        }
      }
    };
    varrer('h');
    varrer('v');
    const nCorridas = corridas.length;
    // quadrados 2x2 da mesma cor (viram peixinho) entram como "corridas" especiais
    for (let r = 0; r + 1 < this.linhas; r++) {
      for (let c = 0; c + 1 < this.colunas; c++) {
        const cor = this.grade[r][c]?.cor;
        if (cor === undefined || cor < 0) continue;
        const cel = [
          { r, c },
          { r, c: c + 1 },
          { r: r + 1, c },
          { r: r + 1, c: c + 1 },
        ];
        if (cel.every((p) => this.peca(p)?.cor === cor)) corridas.push({ dir: 'h', celulas: cel });
      }
    }
    // junta corridas que dividem alguma casa
    const pai = corridas.map((_, i) => i);
    const raiz = (i: number): number => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
    const dono = new Map<number, number>();
    corridas.forEach((cr, i) => {
      for (const p of cr.celulas) {
        const k = chave(p);
        if (dono.has(k)) pai[raiz(i)] = raiz(dono.get(k)!);
        else dono.set(k, i);
      }
    });
    const grupos = new Map<number, { celulas: Map<number, Pos>; corridas: { dir: 'h' | 'v'; celulas: Pos[] }[]; quadrado: boolean }>();
    corridas.forEach((cr, i) => {
      const r = raiz(i);
      if (!grupos.has(r)) grupos.set(r, { celulas: new Map(), corridas: [], quadrado: false });
      const g = grupos.get(r)!;
      if (i < nCorridas) g.corridas.push(cr);
      else g.quadrado = true;
      for (const p of cr.celulas) g.celulas.set(chave(p), p);
    });
    return [...grupos.values()].map((g) => ({ celulas: [...g.celulas.values()], corridas: g.corridas, quadrado: g.quadrado }));
  }

  /** Que peça especial um grupo cria (e onde). Peças presas não viram especial. */
  private especialDoGrupo(g: ReturnType<Combina['encontrarGrupos']>[number], preferidas: Pos[]): { tipo: Especial; pos: Pos } | null {
    const maior = g.corridas.length ? g.corridas.reduce((a, b) => (b.celulas.length > a.celulas.length ? b : a)) : null;
    const temH = g.corridas.some((c) => c.dir === 'h');
    const temV = g.corridas.some((c) => c.dir === 'v');
    let tipo: Especial | null = null;
    if (maior && maior.celulas.length >= 5) tipo = 'arcoiris';
    else if (temH && temV) tipo = 'bomba';
    else if (maior && maior.celulas.length === 4) tipo = maior.dir === 'h' ? 'linhaV' : 'linhaH';
    else if (g.quadrado) tipo = 'peixe';
    if (!tipo) return null;
    const livre = (p: Pos) => !this.peca(p)?.trava;
    const naTroca = preferidas.find((p) => livre(p) && g.celulas.some((q) => q.r === p.r && q.c === p.c));
    if (naTroca) return { tipo, pos: naTroca };
    if (tipo === 'bomba') {
      // o cruzamento do L/T
      const contagem = new Map<number, number>();
      for (const cr of g.corridas) for (const p of cr.celulas) contagem.set(chave(p), (contagem.get(chave(p)) ?? 0) + 1);
      for (const [k, n] of contagem) if (n > 1 && livre(dePara(k))) return { tipo, pos: dePara(k) };
    }
    const base = maior?.celulas ?? g.celulas;
    const meio = base[Math.floor(base.length / 2)];
    if (livre(meio)) return { tipo, pos: meio };
    const outra = g.celulas.find(livre);
    return outra ? { tipo, pos: outra } : null;
  }

  // ------------------------------------------------------------ efeitos das especiais

  private alcance(p: Pos, peca: Peca, passo?: Passo): Pos[] {
    const out: Pos[] = [];
    if (peca.especial === 'peixe') {
      const alvo = this.alvoDoPeixe(p);
      if (alvo) {
        passo?.peixes.push({ de: p, para: alvo, peca });
        out.push(alvo);
      }
      return out;
    }
    if (peca.especial === 'linhaH') for (let c = 0; c < this.colunas; c++) out.push({ r: p.r, c });
    else if (peca.especial === 'linhaV') for (let r = 0; r < this.linhas; r++) out.push({ r, c: p.c });
    else if (peca.especial === 'bomba') out.push(...this.quadrado(p, 1));
    else if (peca.especial === 'arcoiris') {
      const cor = this.corMaisComum();
      out.push(...this.todasDaCor(cor));
    }
    return out;
  }

  /**
   * Para onde o peixinho nada: primeiro casas com gelatina, lama, caixinha, gelo/grade ou bomba-relógio;
   * se não houver nenhuma, uma peça comum qualquer.
   */
  private alvoDoPeixe(origem: Pos, evitar = new Set<number>()): Pos | null {
    const prioridade: Pos[] = [];
    const comuns: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        const k = chave({ r, c });
        if ((r === origem.r && c === origem.c) || evitar.has(k)) continue;
        const p = this.grade[r][c];
        if (!p || p.cor === COR_REMEDIO) continue;
        if (this.gelatina[r][c] > 0 || this.bloco(p) || p.trava || p.pulga || p.relogio !== undefined) prioridade.push({ r, c });
        else if (p.cor >= 0) comuns.push({ r, c });
      }
    }
    const lista = prioridade.length ? prioridade : comuns;
    return lista.length ? lista[Math.floor(this.rng() * lista.length)] : null;
  }

  private quadrado(p: Pos, raio: number): Pos[] {
    const out: Pos[] = [];
    for (let r = p.r - raio; r <= p.r + raio; r++) for (let c = p.c - raio; c <= p.c + raio; c++) if (this.dentro({ r, c })) out.push({ r, c });
    return out;
  }

  private todasDaCor(cor: number): Pos[] {
    const out: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) for (let c = 0; c < this.colunas; c++) if (this.grade[r][c]?.cor === cor) out.push({ r, c });
    return out;
  }

  private corMaisComum(): number {
    const n = new Array(this.cores).fill(0);
    for (const l of this.grade) for (const p of l) if (p && p.cor >= 0) n[p.cor]++;
    return n.indexOf(Math.max(...n));
  }

  /**
   * Acerta as casas marcadas: peças comuns somem (disparando em cadeia as especiais), peças presas perdem
   * uma camada da trava, caixinhas perdem uma camada, gelatina embaixo de peça que sumiu perde uma camada
   * e caixinhas vizinhas de peça que sumiu levam um acerto. Remédios não são destruídos.
   * "protegidas" são casas onde acabou de nascer uma especial (não somem neste passo).
   */
  private limpar(alvos: Pos[], passo: Passo, protegidas = new Set<number>(), jaAtivadas = new Set<number>()) {
    const fila = [...alvos];
    const marcadas = new Set<number>();
    const atingidas = new Set<number>(); // travas e caixinhas já acertadas neste passo
    const gelatinaAcertada = new Set<number>();
    let obstaculos = 0;
    const acertarGelatina = (p: Pos) => {
      const k = chave(p);
      if (gelatinaAcertada.has(k) || this.gelatina[p.r][p.c] <= 0) return;
      gelatinaAcertada.add(k);
      this.gelatina[p.r][p.c]--;
      passo.gelatinas.push({ pos: p, restam: this.gelatina[p.r][p.c] });
      obstaculos++;
    };
    const acertarCaixa = (p: Pos, peca: Peca) => {
      const k = chave(p);
      if (atingidas.has(k)) return;
      atingidas.add(k);
      peca.camadas = (peca.camadas ?? 1) - 1;
      passo.caixas.push({ pos: p, peca, restam: peca.camadas });
      obstaculos++;
      if (peca.camadas <= 0) {
        this.grade[p.r][p.c] = null;
        acertarGelatina(p);
      }
    };
    const vizinhas: Pos[] = [];
    while (fila.length) {
      const p = fila.shift()!;
      if (!this.dentro(p)) continue;
      const k = chave(p);
      if (marcadas.has(k) || protegidas.has(k)) continue;
      const peca = this.peca(p);
      if (!peca) continue;
      if (this.bloco(peca)) {
        acertarCaixa(p, peca);
        continue;
      }
      if (peca.cor === COR_REMEDIO) continue;
      if (peca.trava) {
        if (atingidas.has(k)) continue;
        atingidas.add(k);
        peca.camadas = (peca.camadas ?? 1) - 1;
        passo.travas.push({ pos: p, peca, restam: Math.max(0, peca.camadas) });
        obstaculos++;
        if (peca.camadas <= 0) {
          delete peca.trava;
          delete peca.camadas;
        }
        continue;
      }
      marcadas.add(k);
      passo.removidas.push({ pos: p, peca });
      vizinhas.push(p);
      if (peca.especial && !jaAtivadas.has(peca.id)) {
        jaAtivadas.add(peca.id);
        passo.ativadas.push({ pos: p, peca });
        passo.pontos += BONUS_ESPECIAL[peca.especial];
        fila.push(...this.alcance(p, peca, passo));
      }
    }
    for (const k of marcadas) {
      const p = dePara(k);
      this.grade[p.r][p.c] = null;
      acertarGelatina(p);
    }
    this.espalharEspuma([...marcadas, ...protegidas], passo);
    // caixinhas ao lado de peças que sumiram
    for (const p of vizinhas) {
      for (const [dr, dc] of VIZ) {
        const v = { r: p.r + dr, c: p.c + dc };
        const viz = this.peca(v);
        if (this.bloco(viz)) acertarCaixa(v, viz!);
      }
    }
    passo.pontos += (marcadas.size * PONTOS_POR_PECA + obstaculos * PONTOS_OBSTACULO) * passo.multiplicador;
  }

  /** A espuma passa para todas as casas limpas que se encostam numa casa limpa que já tinha espuma. */
  private espalharEspuma(limpas: number[], passo: Passo) {
    const faltam = new Set(limpas);
    const fila = limpas.filter((k) => {
      const p = dePara(k);
      return this.espuma[p.r][p.c];
    });
    for (const k of fila) faltam.delete(k);
    while (fila.length) {
      const p = dePara(fila.shift()!);
      for (const [dr, dc] of VIZ) {
        const v = { r: p.r + dr, c: p.c + dc };
        if (!this.dentro(v) || !faltam.delete(chave(v))) continue;
        fila.push(chave(v));
        if (this.espuma[v.r][v.c]) continue;
        this.espuma[v.r][v.c] = true;
        passo.espumas.push(v);
        passo.pontos += PONTOS_OBSTACULO * passo.multiplicador;
      }
    }
  }

  /**
   * Gravidade. Caixinhas e peças presas seguram o que está em cima; cada trecho da coluna entre bloqueios
   * se acomoda para baixo. No trecho do alto as peças novas descem de fora do tabuleiro; nos trechos de baixo
   * (sem caminho até o topo) elas nascem no lugar.
   */
  private cair(passo: Passo) {
    let remedioSolto = false;
    this.cadeias.forEach((cad, ci) => {
      const saltos = this.saltos[ci];
      const cruza = (de: number, ate: number) => {
        for (let k = de; k < ate; k++) if (saltos.has(k)) return true;
        return false;
      };
      const em = (i: number) => this.grade[cad[i].r][cad[i].c];
      let fundo = cad.length - 1;
      while (fundo >= 0) {
        if (this.bloqueia(em(fundo))) {
          fundo--;
          continue;
        }
        let topo = fundo;
        while (topo - 1 >= 0 && !this.bloqueia(em(topo - 1))) topo--;
        let destino = fundo;
        for (let i = fundo; i >= topo; i--) {
          const p = em(i);
          if (!p) continue;
          if (i !== destino) {
            const de = cad[i];
            const para = cad[destino];
            this.grade[para.r][para.c] = p;
            this.grade[de.r][de.c] = null;
            const q: Passo['quedas'][number] = { de, para, peca: p };
            if (cruza(i, destino)) q.porPortal = true;
            passo.quedas.push(q);
          }
          destino--;
        }
        const vazias = destino - topo + 1;
        const doAlto = topo === 0;
        for (let i = destino; i >= topo; i--) {
          let p: Peca;
          if (doAlto && !remedioSolto && this.remediosParaSoltar > 0 && this.remediosNoTabuleiro() === 0) {
            p = { id: this.proximoId++, cor: COR_REMEDIO };
            this.remediosParaSoltar--;
            remedioSolto = true;
          } else {
            p = this.nova();
            const rl = this.relogio;
            if (rl && rl.chance && this.rng() < rl.chance && this.relogiosNoTabuleiro() < (rl.max ?? 3)) p.relogio = rl.jogadas;
          }
          const para = cad[i];
          this.grade[para.r][para.c] = p;
          if (!doAlto) passo.novas.push({ para, peca: p, acima: 0, surge: true });
          else {
            const n: Passo['novas'][number] = { para, peca: p, acima: vazias };
            if (cruza(0, i)) n.porPortal = true;
            passo.novas.push(n);
          }
        }
        fundo = topo - 1;
      }
    });
  }

  /** Remédios que chegaram ao fundo do caminho são entregues (somem e contam no objetivo). */
  private entregar(passo: Passo) {
    for (const pos of this.fundos()) {
      const p = this.peca(pos);
      if (p?.cor === COR_REMEDIO) {
        passo.entregues.push({ pos, peca: p });
        this.grade[pos.r][pos.c] = null;
        passo.pontos += PONTOS_REMEDIO;
      }
    }
    return passo.entregues.length > 0;
  }

  /** A esteira anda: cada peça numa casa de esteira vai para a casa que a seta aponta. */
  private andarEsteira(passo: Passo) {
    const movidas: { de: Pos; para: Pos; peca: Peca }[] = [];
    for (const [k, para] of this.esteira) {
      const de = dePara(k);
      const peca = this.peca(de);
      if (peca) movidas.push({ de, para, peca });
    }
    for (const m of movidas) this.grade[m.de.r][m.de.c] = null;
    for (const m of movidas) this.grade[m.para.r][m.para.c] = m.peca;
    passo.esteira.push(...movidas);
    return movidas.length > 0;
  }

  /** A lama se espalha para uma peça comum vizinha. */
  private espalharLama(passo: Passo) {
    const alvos: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        if (this.grade[r][c]?.cor !== COR_LAMA) continue;
        for (const [dr, dc] of VIZ) {
          const v = { r: r + dr, c: c + dc };
          const p = this.peca(v);
          if (p && p.cor >= 0 && !p.especial && !p.trava && !p.pulga && p.relogio === undefined && !alvos.some((a) => a.r === v.r && a.c === v.c)) alvos.push(v);
        }
      }
    }
    if (!alvos.length) return false;
    const pos = alvos[Math.floor(this.rng() * alvos.length)];
    const antiga = this.peca(pos)!;
    const peca: Peca = { id: this.proximoId++, cor: COR_LAMA, camadas: 1 };
    this.grade[pos.r][pos.c] = peca;
    passo.lamas.push({ pos, peca, antiga });
    return true;
  }

  /** Cada pulguinha que sobrou pula para uma peça comum vizinha (se não houver nenhuma, fica onde está). */
  private pularPulgas() {
    const pulos: NonNullable<ResultadoTroca['pulos']> = [];
    const onde: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) for (let c = 0; c < this.colunas; c++) if (this.grade[r][c]?.pulga) onde.push({ r, c });
    for (const de of onde) {
      const alvos = VIZ.map(([dr, dc]) => ({ r: de.r + dr, c: de.c + dc })).filter((v) => {
        const p = this.peca(v);
        return !!p && p.cor >= 0 && !p.especial && !p.trava && !p.pulga && p.relogio === undefined;
      });
      if (!alvos.length) continue;
      const para = alvos[Math.floor(this.rng() * alvos.length)];
      const sai = this.peca(de)!;
      const entra = this.peca(para)!;
      delete sai.pulga;
      entra.pulga = true;
      pulos.push({ de, para, sai, entra });
    }
    return pulos;
  }

  private passoVazio(cascata: number): Passo {
    return {
      removidas: [],
      criadas: [],
      ativadas: [],
      quedas: [],
      novas: [],
      travas: [],
      caixas: [],
      gelatinas: [],
      entregues: [],
      peixes: [],
      esteira: [],
      espumas: [],
      lamas: [],
      pontos: 0,
      cascata,
      multiplicador: multiplicadorDaCascata(cascata),
    };
  }

  // ------------------------------------------------------------ jogada

  /** Troca duas peças vizinhas. Devolve null (e não muda nada) se a troca não combinar nada. */
  trocar(a: Pos, b: Pos): ResultadoTroca | null {
    if (!this.dentro(a) || !this.dentro(b) || !this.adjacentes(a, b)) return null;
    if (!this.movel(a) || !this.movel(b)) return null;
    const pa = this.peca(a)!;
    const pb = this.peca(b)!;
    this.grade[a.r][a.c] = pb;
    this.grade[b.r][b.c] = pa;
    const passos: Passo[] = [];

    // combinações de especiais trocadas entre si (ou com o novelo) disparam na hora
    const combo = this.comboDeTroca(a, b, pa, pb);
    if (combo) passos.push(combo);
    else if (this.encontrarGrupos().length === 0) {
      this.grade[a.r][a.c] = pa;
      this.grade[b.r][b.c] = pb;
      return null;
    }
    return this.resolver(passos, combo ? 2 : 1, [b, a], true);
  }

  /**
   * Resolve tudo o que ficou pendente: entrega remédios, combina grupos em cascata e cai até assentar.
   * Usado depois de uma troca, de uma ferramenta e na comemoração final.
   */
  private resolver(passos: Passo[], cascata: number, preferidas: Pos[] = [], fimDeJogada = false): ResultadoTroca {
    // um passo anterior pode ter deixado um remédio no fundo
    const entregaInicial = this.passoVazio(cascata);
    if (this.entregar(entregaInicial)) {
      this.cair(entregaInicial);
      passos.push(entregaInicial);
    }
    cascata = this.cascatas(passos, cascata, passos.length === 0 ? preferidas : []);
    const res: ResultadoTroca = { passos };
    if (fimDeJogada) {
      // a esteira anda uma casa e o que combinar depois disso também conta
      if (this.esteira.size) {
        const pe = this.passoVazio(cascata);
        if (this.andarEsteira(pe)) {
          passos.push(pe);
          cascata++;
          const entrega = this.passoVazio(cascata);
          if (this.entregar(entrega)) {
            this.cair(entrega);
            passos.push(entrega);
          }
          cascata = this.cascatas(passos, cascata, []);
        }
      }
      // jogada que não limpou lama nenhuma: a lama cresce
      const limpouLama = passos.some((p) => p.caixas.some((c) => c.peca.cor === COR_LAMA));
      if (!limpouLama && this.lamaNoTabuleiro() > 0) {
        const pl = this.passoVazio(cascata);
        if (this.espalharLama(pl)) passos.push(pl);
      }
      const pulos = this.pularPulgas();
      if (pulos.length) res.pulos = pulos;
      // bombas-relógio que sobraram contam uma jogada (as que acabaram de nascer não)
      const recem = new Set(passos.flatMap((p) => p.novas.map((n) => n.peca.id)));
      const relogios: NonNullable<ResultadoTroca['relogios']> = [];
      for (let r = 0; r < this.linhas; r++) {
        for (let c = 0; c < this.colunas; c++) {
          const p = this.grade[r][c];
          if (!p || p.relogio === undefined) continue;
          if (!recem.has(p.id)) p.relogio = Math.max(0, p.relogio - 1);
          relogios.push({ pos: { r, c }, peca: p, restam: p.relogio });
        }
      }
      if (relogios.length) {
        res.relogios = relogios;
        if (relogios.some((x) => x.restam <= 0)) res.estourou = true;
      }
    }
    if (!this.temJogada()) res.embaralho = this.embaralhar();
    return res;
  }

  /** Combina grupos em cascata e cai até assentar. Devolve a cascata seguinte. */
  private cascatas(passos: Passo[], cascata: number, preferidas: Pos[]): number {
    for (let guarda = 0; guarda < 80; guarda++) {
      const grupos = this.encontrarGrupos();
      if (!grupos.length) break;
      const passo = this.passoVazio(cascata);
      const protegidas = new Set<number>();
      const novasEspeciais: { pos: Pos; peca: Peca }[] = [];
      const alvos: Pos[] = [];
      for (const g of grupos) {
        const esp = this.especialDoGrupo(g, guarda === 0 ? preferidas : []);
        const cor = this.peca(g.celulas[0])!.cor;
        if (esp) {
          const nova: Peca = { id: this.proximoId++, cor: esp.tipo === 'arcoiris' ? COR_NOVELO : cor, especial: esp.tipo };
          novasEspeciais.push({ pos: esp.pos, peca: nova });
          protegidas.add(chave(esp.pos));
          // a peça que vira especial some (a nova toma o lugar dela)
          const antiga = this.peca(esp.pos)!;
          passo.removidas.push({ pos: esp.pos, peca: antiga });
          if (this.gelatina[esp.pos.r][esp.pos.c] > 0) {
            this.gelatina[esp.pos.r][esp.pos.c]--;
            passo.gelatinas.push({ pos: esp.pos, restam: this.gelatina[esp.pos.r][esp.pos.c] });
          }
          if (antiga.especial) {
            passo.ativadas.push({ pos: esp.pos, peca: antiga });
            alvos.push(...this.alcance(esp.pos, antiga, passo));
          }
        }
        alvos.push(...g.celulas);
      }
      this.limpar(alvos, passo, protegidas);
      passo.pontos += novasEspeciais.length * PONTOS_POR_PECA * passo.multiplicador;
      for (const n of novasEspeciais) {
        this.grade[n.pos.r][n.pos.c] = n.peca;
        passo.criadas.push(n);
      }
      this.cair(passo);
      passos.push(passo);
      cascata++;
      // remédios que desceram até o fim saem num passo próprio, e o tabuleiro cai de novo
      const entrega = this.passoVazio(cascata);
      if (this.entregar(entrega)) {
        this.cair(entrega);
        passos.push(entrega);
      }
    }
    return cascata;
  }

  private comboDeTroca(a: Pos, b: Pos, pa: Peca, pb: Peca): Passo | null {
    const ea = pa.especial;
    const eb = pb.especial;
    if (!ea && !eb) return null;
    // depois da troca: pa está em b e pb está em a
    const passo = this.passoVazio(1);
    const ativadas = new Set<number>();
    const marcar = (p: Pos, peca: Peca) => {
      ativadas.add(peca.id);
      passo.ativadas.push({ pos: p, peca });
      passo.pontos += BONUS_ESPECIAL[peca.especial!];
    };
    let alvos: Pos[] = [];
    if (ea === 'arcoiris' || eb === 'arcoiris') {
      const [arco, arcoPos, outra, outraPos] = ea === 'arcoiris' ? [pa, b, pb, a] : [pb, a, pa, b];
      if (outra.cor < 0 && outra.especial !== 'arcoiris') return null; // novelo com remédio: não faz nada
      marcar(arcoPos, arco);
      if (outra.especial === 'arcoiris') {
        marcar(outraPos, outra);
        for (let r = 0; r < this.linhas; r++) for (let c = 0; c < this.colunas; c++) alvos.push({ r, c });
      } else {
        const cor = outra.cor;
        alvos = [arcoPos, ...this.todasDaCor(cor)];
        if (outra.especial) {
          // todas daquela cor viram a mesma especial e disparam
          for (const p of this.todasDaCor(cor)) {
            const atual = this.peca(p)!;
            if (!atual.especial && !atual.trava) {
              const tipo: Especial =
                outra.especial === 'bomba' || outra.especial === 'peixe' ? outra.especial : this.rng() < 0.5 ? 'linhaH' : 'linhaV';
              this.grade[p.r][p.c] = { ...atual, especial: tipo };
            }
          }
        }
      }
      this.limpar(alvos, passo, new Set(), ativadas);
      this.cair(passo);
      return passo;
    }
    if (ea && eb) {
      marcar(a, pb);
      marcar(b, pa);
      if (ea === 'peixe' || eb === 'peixe') {
        const evitar = new Set([chave(a), chave(b)]);
        if (ea === 'peixe' && eb === 'peixe') {
          // dois peixinhos: três saem nadando
          for (let k = 0; k < 3; k++) {
            const t = this.alvoDoPeixe(b, evitar);
            if (!t) break;
            evitar.add(chave(t));
            passo.peixes.push({ de: b, para: t, peca: pa });
            alvos.push(t);
          }
        } else {
          // o peixinho leva a outra especial até o alvo e ela dispara lá
          const [peixe, outra] = ea === 'peixe' ? [pa, pb] : [pb, pa];
          const t = this.alvoDoPeixe(b, evitar);
          if (t) {
            passo.peixes.push({ de: b, para: t, peca: peixe });
            alvos.push(t, ...this.alcance(t, outra));
          }
        }
        alvos.push(a, b);
        this.limpar(alvos, passo, new Set(), ativadas);
        this.cair(passo);
        return passo;
      }
      const linhas = (x: Especial) => x === 'linhaH' || x === 'linhaV';
      const cruz = (raio: number) => {
        for (let d = -raio; d <= raio; d++) {
          for (let c = 0; c < this.colunas; c++) if (this.dentro({ r: b.r + d, c })) alvos.push({ r: b.r + d, c });
          for (let r = 0; r < this.linhas; r++) if (this.dentro({ r, c: b.c + d })) alvos.push({ r, c: b.c + d });
        }
      };
      if (linhas(ea) && linhas(eb)) cruz(0);
      else if (ea === 'bomba' && eb === 'bomba') alvos = this.quadrado(b, 2);
      else cruz(1); // linha + bomba: 3 linhas e 3 colunas
      alvos.push(a, b);
      this.limpar(alvos, passo, new Set(), ativadas);
      this.cair(passo);
      return passo;
    }
    return null; // uma especial com uma comum: vale só se combinar 3, como qualquer peça
  }

  // ------------------------------------------------------------ ferramentas

  /** Ajuda do mascote: leva `n` petiscos de uma vez, começando pelos obstáculos. */
  ajudaDoMascote(n: number): ResultadoTroca {
    const fora = { r: -9, c: -9 };
    const levados = new Set<number>();
    const alvos: Pos[] = [];
    while (alvos.length < n) {
      const p = this.alvoDoPeixe(fora, levados);
      if (!p) break;
      levados.add(chave(p));
      alvos.push(p);
    }
    const passo = this.passoVazio(1);
    this.limpar(alvos, passo);
    this.cair(passo);
    return this.resolver([passo], 2);
  }

  /** Martelo: acerta uma casa (some a peça, tira camada de obstáculo, dispara especial). Não gasta jogada. */
  martelo(p: Pos): ResultadoTroca | null {
    const peca = this.peca(p);
    if (!peca || peca.cor === COR_REMEDIO) return null;
    const passo = this.passoVazio(1);
    this.limpar([p], passo);
    this.cair(passo);
    return this.resolver([passo], 2);
  }

  /** Troca livre: troca duas vizinhas mesmo sem combinar. Não gasta jogada. */
  trocaLivre(a: Pos, b: Pos): ResultadoTroca | null {
    if (!this.dentro(a) || !this.dentro(b) || !this.adjacentes(a, b)) return null;
    if (!this.movel(a) || !this.movel(b)) return null;
    const pa = this.peca(a)!;
    const pb = this.peca(b)!;
    this.grade[a.r][a.c] = pb;
    this.grade[b.r][b.c] = pa;
    const combo = this.comboDeTroca(a, b, pa, pb);
    return this.resolver(combo ? [combo] : [], combo ? 2 : 1, [b, a]);
  }

  /** Peças comuns e livres, sorteadas sem repetir. */
  private sortearComuns(qtd: number): Pos[] {
    const livres: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        const p = this.grade[r][c];
        if (p && p.cor >= 0 && !p.especial && !p.trava && !p.pulga && p.relogio === undefined) livres.push({ r, c });
      }
    }
    for (let i = livres.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [livres[i], livres[j]] = [livres[j], livres[i]];
    }
    return livres.slice(0, qtd);
  }

  /** Começa a fase com especiais já no tabuleiro (escolhidas antes de jogar). Devolve onde elas ficaram. */
  colocarEspeciais(tipos: Especial[]): { pos: Pos; peca: Peca }[] {
    const lugares = this.sortearComuns(tipos.length);
    return lugares.map((pos, i) => {
      const antiga = this.peca(pos)!;
      const tipo = tipos[i];
      const peca: Peca = { id: this.proximoId++, cor: tipo === 'arcoiris' ? COR_NOVELO : antiga.cor, especial: tipo };
      this.grade[pos.r][pos.c] = peca;
      return { pos, peca };
    });
  }

  /**
   * Comemoração do fim da fase: cada jogada que sobrou vira uma peça de linha (até o limite) e depois todas
   * as especiais do tabuleiro disparam, em ondas, até não sobrar nenhuma. Os pontos vão para a fase.
   */
  comemoracao(jogadas: number, limite = 15): { transformadas: { pos: Pos; peca: Peca }[]; passos: Passo[] } {
    const transformadas = this.sortearComuns(Math.min(jogadas, limite)).map((pos, i) => {
      const antiga = this.peca(pos)!;
      const peca: Peca = { id: this.proximoId++, cor: antiga.cor, especial: i % 2 ? 'linhaV' : 'linhaH' };
      this.grade[pos.r][pos.c] = peca;
      return { pos, peca };
    });
    const passos: Passo[] = [];
    let cascata = 2;
    for (let onda = 0; onda < 12; onda++) {
      const especiais: Pos[] = [];
      for (let r = 0; r < this.linhas; r++) for (let c = 0; c < this.colunas; c++) if (this.grade[r][c]?.especial) especiais.push({ r, c });
      if (!especiais.length) break;
      const passo = this.passoVazio(cascata);
      this.limpar(especiais, passo);
      this.cair(passo);
      passos.push(passo);
      const res = this.resolver([], cascata + 1);
      passos.push(...res.passos);
      cascata += 1 + res.passos.length;
    }
    return { transformadas, passos };
  }

  // ------------------------------------------------------------ jogadas possíveis

  private combinaEm(p: Pos): boolean {
    const peca = this.peca(p);
    if (!peca || peca.cor < 0) return false;
    const conta = (dr: number, dc: number) => {
      let n = 0;
      let r = p.r + dr;
      let c = p.c + dc;
      while (this.dentro({ r, c }) && this.grade[r][c]?.cor === peca.cor) {
        n++;
        r += dr;
        c += dc;
      }
      return n;
    };
    if (conta(0, -1) + conta(0, 1) >= 2 || conta(-1, 0) + conta(1, 0) >= 2) return true;
    // quadrado 2x2 com esta casa num dos cantos
    const mesma = (r: number, c: number) => this.dentro({ r, c }) && this.grade[r][c]?.cor === peca.cor;
    for (const dr of [-1, 0]) {
      for (const dc of [-1, 0]) {
        const r = p.r + dr;
        const c = p.c + dc;
        if (mesma(r, c) && mesma(r + 1, c) && mesma(r, c + 1) && mesma(r + 1, c + 1)) return true;
      }
    }
    return false;
  }

  /** Uma troca que funciona (para a dica), ou null. */
  dica(): [Pos, Pos] | null {
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        for (const [dr, dc] of [
          [0, 1],
          [1, 0],
        ]) {
          const a = { r, c };
          const b = { r: r + dr, c: c + dc };
          if (!this.dentro(b) || !this.movel(a) || !this.movel(b)) continue;
          const pa = this.peca(a)!;
          const pb = this.peca(b)!;
          if ((pa.especial === 'arcoiris' && pb.cor !== COR_REMEDIO) || (pb.especial === 'arcoiris' && pa.cor !== COR_REMEDIO) || (pa.especial && pb.especial))
            return [a, b];
          this.grade[a.r][a.c] = pb;
          this.grade[b.r][b.c] = pa;
          const ok = this.combinaEm(a) || this.combinaEm(b);
          this.grade[a.r][a.c] = pa;
          this.grade[b.r][b.c] = pb;
          if (ok) return [a, b];
        }
      }
    }
    return null;
  }

  temJogada() {
    return this.dica() !== null;
  }

  /** Mistura as peças soltas (não mexe em obstáculos nem remédios) sem formar combinações prontas, garantindo uma jogada. */
  embaralhar(): { de: Pos; para: Pos; peca: Peca }[] {
    const posicoes: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) {
      for (let c = 0; c < this.colunas; c++) {
        const p = this.grade[r][c];
        if (p && this.movel({ r, c }) && p.cor !== COR_REMEDIO) posicoes.push({ r, c });
      }
    }
    const pecas = posicoes.map((p) => this.peca(p)!);
    for (let tentativa = 0; tentativa < 300; tentativa++) {
      const ordem = pecas.map((_, i) => i);
      for (let i = ordem.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
      }
      posicoes.forEach((p, i) => (this.grade[p.r][p.c] = pecas[ordem[i]]));
      if (!this.encontrarGrupos().length && this.temJogada()) {
        return posicoes.map((p, i) => ({ de: posicoes[ordem[i]], para: p, peca: pecas[ordem[i]] }));
      }
    }
    // não achou: troca as cores das peças soltas por cores novas (a cena redesenha tudo)
    for (let tentativa = 0; tentativa < 300; tentativa++) {
      for (const p of posicoes) {
        const antiga = this.grade[p.r][p.c]!;
        const nova = antiga.especial ? antiga : this.nova();
        if (antiga.pulga) nova.pulga = true;
        this.grade[p.r][p.c] = nova;
      }
      if (!this.encontrarGrupos().length && this.temJogada()) break;
    }
    return [];
  }
}

// ------------------------------------------------------------ fase (objetivos, jogadas, estrelas)

export type Objetivo =
  | { tipo: 'pontos'; valor: number }
  | { tipo: 'coletar'; cor: number; qtd: number }
  | { tipo: 'gelatina'; qtd: number } // limpar todas as casas com gelatina
  | { tipo: 'caixas'; qtd: number } // quebrar caixinhas
  | { tipo: 'remedios'; qtd: number } // levar remédios até embaixo
  | { tipo: 'travas'; qtd: number } // soltar peças do gelo ou da grade
  | { tipo: 'pulgas'; qtd: number } // pegar pulguinhas (combinando a peça em que elas estão)
  | { tipo: 'espuma'; qtd: number } // deixar tantas casas com espuma (contando as do começo)
  | { tipo: 'lama'; qtd: number }; // limpar toda a lama (qtd = quanto tinha no começo)

export interface FaseDef {
  numero: number;
  dificil?: boolean; // fase de desafio: aperta mais e paga em dobro
  jogadas: number;
  cores: number;
  objetivos: Objetivo[];
  estrelas: [number, number, number]; // pontos para 1, 2 e 3 estrelas
  paciente: string; // id do paciente (data/patients)
  mapa?: Mapa;
  remedios?: number;
  tempo?: number; // fase contra o relógio: segundos em vez de jogadas
  portais?: Portal[];
  relogio?: Relogio;
}

export class Fase {
  readonly def: FaseDef;
  jogadas: number;
  pontos = 0;
  coletadas: number[];
  gelatinas = 0;
  caixas = 0;
  remedios = 0;
  travas = 0;
  pulgas = 0;
  /** Casas com espuma agora. */
  espuma: number;
  maiorCascata = 0;
  /** Lama no tabuleiro agora (começa com a do mapa, cresce quando se espalha). */
  lama: number;
  /** Segundos que faltam (fases com tempo). */
  tempo: number;
  /** Uma bomba-relógio chegou a zero. */
  estourou = false;

  constructor(def: FaseDef) {
    this.def = def;
    this.jogadas = def.jogadas;
    this.coletadas = new Array(def.cores).fill(0);
    this.lama = def.mapa ? contarMapa(def.mapa).lama : 0;
    this.espuma = def.mapa ? contarMapa(def.mapa).espuma : 0;
    this.tempo = def.tempo ?? 0;
  }

  get porTempo() {
    return !!this.def.tempo;
  }

  passarTempo(segundos: number) {
    this.tempo = Math.max(0, this.tempo - segundos);
  }

  adicionarTempo(segundos: number) {
    this.tempo += segundos;
  }

  /** Conta o que um conjunto de passos limpou. */
  contar(passos: Passo[]) {
    for (const p of passos) {
      this.pontos += p.pontos;
      this.maiorCascata = Math.max(this.maiorCascata, p.cascata);
      for (const r of p.removidas) if (r.peca.cor >= 0 && r.peca.cor < this.coletadas.length) this.coletadas[r.peca.cor]++;
      this.pulgas += p.removidas.filter((r) => r.peca.pulga).length;
      this.gelatinas += p.gelatinas.filter((g) => g.restam === 0).length;
      this.caixas += p.caixas.filter((c) => c.restam <= 0 && c.peca.cor === COR_CAIXA).length;
      this.lama -= p.caixas.filter((c) => c.restam <= 0 && c.peca.cor === COR_LAMA).length;
      this.lama += p.lamas.length;
      this.espuma += p.espumas.length;
      this.travas += p.travas.filter((t) => t.restam === 0).length;
      this.remedios += p.entregues.length;
    }
  }

  /** Conta uma jogada válida e tudo o que ela limpou. */
  registrar(res: ResultadoTroca) {
    if (!this.porTempo) this.jogadas--;
    this.contar(res.passos);
    if (res.estourou) this.estourou = true;
  }

  /** Ferramentas: contam o que limparam, sem gastar jogada. */
  registrarFerramenta(res: ResultadoTroca) {
    this.contar(res.passos);
  }

  adicionarJogadas(n: number) {
    this.jogadas += n;
  }

  /** Quanto falta de um objetivo. */
  falta(o: Objetivo) {
    switch (o.tipo) {
      case 'pontos':
        return Math.max(0, o.valor - this.pontos);
      case 'coletar':
        return Math.max(0, o.qtd - this.coletadas[o.cor]);
      case 'gelatina':
        return Math.max(0, o.qtd - this.gelatinas);
      case 'caixas':
        return Math.max(0, o.qtd - this.caixas);
      case 'remedios':
        return Math.max(0, o.qtd - this.remedios);
      case 'travas':
        return Math.max(0, o.qtd - this.travas);
      case 'pulgas':
        return Math.max(0, o.qtd - this.pulgas);
      case 'espuma':
        return Math.max(0, o.qtd - this.espuma);
      case 'lama':
        return Math.max(0, this.lama);
    }
  }

  venceu() {
    return this.def.objetivos.every((o) => this.falta(o) === 0);
  }

  perdeu() {
    if (this.venceu()) return false;
    return this.estourou || (this.porTempo ? this.tempo <= 0 : this.jogadas <= 0);
  }

  estrelas(pontos = this.pontos) {
    return this.def.estrelas.filter((e) => pontos >= e).length;
  }

  /** Estrelas ao vencer (depois da comemoração somar os pontos): pelo menos 1. */
  estrelasDaVitoria() {
    if (!this.venceu()) return 0;
    return Math.max(1, this.estrelas(this.pontos));
  }
}

/** Contagens de obstáculos de um mapa (para montar os objetivos das fases). */
export function contarMapa(mapa: Mapa) {
  const n = (letras: string) => mapa.join('').split('').filter((l) => letras.includes(l)).length;
  return { gelatina: n('gG'), caixas: n('cC'), travas: n('iI#'), remedios: n('r'), lama: n('l'), relogios: n('t'), pulgas: n('p'), espuma: n('s'), buracos: n('x') };
}

/** Progresso salvo depois de vencer uma fase: libera a próxima e guarda o melhor número de estrelas. */
export function progressoAposVitoria(p: ProgressoCombina, numero: number, estrelas: number, totalFases: number): ProgressoCombina {
  const lista = [...p.estrelas];
  while (lista.length < numero) lista.push(0);
  lista[numero - 1] = Math.max(lista[numero - 1] ?? 0, estrelas);
  return { ...p, nivel: Math.min(totalFases + 1, Math.max(p.nivel, numero + 1)), estrelas: lista };
}

/** Fase em que o jogador entra pelo menu: a última liberada (ou a última que existe, se zerou tudo). */
export function faseAtual(p: ProgressoCombina, totalFases: number) {
  return Math.max(1, Math.min(p.nivel, totalFases));
}

/** Situação de cada fase no mapa: estrelas já ganhas, se está liberada e qual é a da vez. */
export function estadoDoMapa(p: ProgressoCombina, totalFases: number) {
  const atual = faseAtual(p, totalFases);
  return Array.from({ length: totalFases }, (_, i) => {
    const numero = i + 1;
    return { numero, estrelas: p.estrelas[i] ?? 0, liberada: numero <= p.nivel || numero === 1, atual: numero === atual };
  });
}

/** Total de estrelas ganhas no Combina Pet. */
export function totalDeEstrelas(p: ProgressoCombina) {
  return p.estrelas.reduce((s, e) => s + (e ?? 0), 0);
}
