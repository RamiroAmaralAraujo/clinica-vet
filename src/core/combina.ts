// Regras do minigame "Combina Pet" (combinar 3), sem nada de desenho.
// A cena chama trocar() (ou uma ferramenta) e recebe a lista de passos (o que sumiu, o que caiu,
// o que nasceu, que obstáculo levou dano) para animar um por um.
//
// Peças especiais: 4 em linha = peça de linha, L ou T = bomba, 5 em linha = novelo arco-íris.
// Obstáculos: gelo e grade prendem a peça (ela não se mexe, mas combina; cada acerto tira uma camada),
// caixinha ocupa a casa e quebra com combinação ao lado ou explosão, gelatina fica no fundo da casa e sai
// quando a peça de cima some, e o remédio desce até a última linha para ser entregue.
import type { Rng } from './rng';
import type { ProgressoCombina } from './types';

export type Especial = 'linhaH' | 'linhaV' | 'bomba' | 'arcoiris';
export type Trava = 'gelo' | 'grade';

export interface Peca {
  id: number;
  cor: number; // 0..cores-1; novelo arco-íris = -1, caixinha = -2, remédio = -3
  especial?: Especial;
  trava?: Trava; // presa no gelo ou na grade
  camadas?: number; // camadas da trava ou da caixinha
}

export const COR_NOVELO = -1;
export const COR_CAIXA = -2;
export const COR_REMEDIO = -3;

export interface Pos {
  r: number;
  c: number;
}

export interface Passo {
  removidas: { pos: Pos; peca: Peca }[];
  criadas: { pos: Pos; peca: Peca }[];
  ativadas: { pos: Pos; peca: Peca }[];
  quedas: { de: Pos; para: Pos; peca: Peca }[];
  novas: { para: Pos; peca: Peca; acima: number; surge?: boolean }[]; // "acima": casas acima do topo; surge: nasce no lugar (abaixo de um bloqueio)
  travas: { pos: Pos; peca: Peca; restam: number }[]; // gelo/grade que levou um acerto
  caixas: { pos: Pos; peca: Peca; restam: number }[]; // caixinha que levou um acerto (restam 0 = quebrou)
  gelatinas: { pos: Pos; restam: number }[]; // gelatina que levou um acerto (restam 0 = limpou)
  entregues: { pos: Pos; peca: Peca }[]; // remédios que chegaram embaixo
  pontos: number;
  cascata: number;
  multiplicador: number; // os pontos das peças deste passo valem x multiplicador
}

export interface ResultadoTroca {
  passos: Passo[];
  embaralho?: { de: Pos; para: Pos; peca: Peca }[]; // quando acabam as jogadas
}

export const PONTOS_POR_PECA = 60;
export const PONTOS_OBSTACULO = 100;
export const PONTOS_REMEDIO = 1000;
export const MULTIPLICADOR_MAX = 8;
const BONUS_ESPECIAL: Record<Especial, number> = { linhaH: 120, linhaV: 120, bomba: 200, arcoiris: 300 };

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
}

export class Combina {
  readonly linhas: number;
  readonly colunas: number;
  readonly cores: number;
  grade: (Peca | null)[][];
  gelatina: number[][];
  /** Remédios que ainda vão aparecer no alto do tabuleiro. */
  remediosParaSoltar: number;
  private rng: Rng;
  private proximoId = 1;

  constructor(opts: OpcoesCombina) {
    this.linhas = opts.linhas;
    this.colunas = opts.colunas;
    this.cores = opts.cores;
    this.rng = opts.rng;
    this.gelatina = Array.from({ length: this.linhas }, () => new Array(this.colunas).fill(0));
    this.remediosParaSoltar = opts.remedios ?? 0;
    if (opts.grade) {
      this.grade = opts.grade;
      for (const linha of this.grade) for (const p of linha) if (p) this.proximoId = Math.max(this.proximoId, p.id + 1);
    } else {
      this.grade = this.gradeInicial(opts.mapa);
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

  /** Peça que pode ser trocada de lugar e cair (não está presa nem é caixinha). */
  movel(p: Pos) {
    const peca = this.peca(p);
    return !!peca && !peca.trava && peca.cor !== COR_CAIXA;
  }

  /** Casa que segura o que está em cima dela (caixinha ou peça presa). */
  private bloqueia(peca: Peca | null) {
    return !!peca && (peca.cor === COR_CAIXA || !!peca.trava);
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
          if (l === 'c' || l === 'C') {
            g[r].push({ id: this.proximoId++, cor: COR_CAIXA, camadas: l === 'C' ? 2 : 1 });
            continue;
          }
          if (l === 'r') {
            g[r].push({ id: this.proximoId++, cor: COR_REMEDIO });
            continue;
          }
          let cor: number;
          do {
            cor = Math.floor(this.rng() * this.cores);
          } while (
            (c >= 2 && g[r][c - 1]!.cor === cor && g[r][c - 2]!.cor === cor) ||
            (r >= 2 && g[r - 1][c]!.cor === cor && g[r - 2][c]!.cor === cor)
          );
          const p = this.nova(cor);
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
      const livres = [...Array(this.colunas).keys()].filter((c) => this.movel({ r: 0, c }) && !this.grade[0][c]!.especial);
      if (livres.length) {
        const c = livres[Math.floor(this.rng() * livres.length)];
        this.grade[0][c] = { id: this.proximoId++, cor: COR_REMEDIO };
        this.remediosParaSoltar--;
      }
    }
    return this.grade;
  }

  // ------------------------------------------------------------ combinações

  /** Sequências de 3+ da mesma cor, juntando as que se cruzam (para achar L e T). */
  encontrarGrupos(): { celulas: Pos[]; corridas: { dir: 'h' | 'v'; celulas: Pos[] }[] }[] {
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
    const grupos = new Map<number, { celulas: Map<number, Pos>; corridas: { dir: 'h' | 'v'; celulas: Pos[] }[] }>();
    corridas.forEach((cr, i) => {
      const r = raiz(i);
      if (!grupos.has(r)) grupos.set(r, { celulas: new Map(), corridas: [] });
      const g = grupos.get(r)!;
      g.corridas.push(cr);
      for (const p of cr.celulas) g.celulas.set(chave(p), p);
    });
    return [...grupos.values()].map((g) => ({ celulas: [...g.celulas.values()], corridas: g.corridas }));
  }

  /** Que peça especial um grupo cria (e onde). Peças presas não viram especial. */
  private especialDoGrupo(g: ReturnType<Combina['encontrarGrupos']>[number], preferidas: Pos[]): { tipo: Especial; pos: Pos } | null {
    const maior = g.corridas.reduce((a, b) => (b.celulas.length > a.celulas.length ? b : a));
    const temH = g.corridas.some((c) => c.dir === 'h');
    const temV = g.corridas.some((c) => c.dir === 'v');
    let tipo: Especial | null = null;
    if (maior.celulas.length >= 5) tipo = 'arcoiris';
    else if (temH && temV) tipo = 'bomba';
    else if (maior.celulas.length === 4) tipo = maior.dir === 'h' ? 'linhaV' : 'linhaH';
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
    const meio = maior.celulas[Math.floor(maior.celulas.length / 2)];
    if (livre(meio)) return { tipo, pos: meio };
    const outra = g.celulas.find(livre);
    return outra ? { tipo, pos: outra } : null;
  }

  // ------------------------------------------------------------ efeitos das especiais

  private alcance(p: Pos, peca: Peca): Pos[] {
    const out: Pos[] = [];
    if (peca.especial === 'linhaH') for (let c = 0; c < this.colunas; c++) out.push({ r: p.r, c });
    else if (peca.especial === 'linhaV') for (let r = 0; r < this.linhas; r++) out.push({ r, c: p.c });
    else if (peca.especial === 'bomba') out.push(...this.quadrado(p, 1));
    else if (peca.especial === 'arcoiris') {
      const cor = this.corMaisComum();
      out.push(...this.todasDaCor(cor));
    }
    return out;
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
      if (peca.cor === COR_CAIXA) {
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
        fila.push(...this.alcance(p, peca));
      }
    }
    for (const k of marcadas) {
      const p = dePara(k);
      this.grade[p.r][p.c] = null;
      acertarGelatina(p);
    }
    // caixinhas ao lado de peças que sumiram
    for (const p of vizinhas) {
      for (const [dr, dc] of VIZ) {
        const v = { r: p.r + dr, c: p.c + dc };
        const viz = this.peca(v);
        if (viz?.cor === COR_CAIXA) acertarCaixa(v, viz);
      }
    }
    passo.pontos += (marcadas.size * PONTOS_POR_PECA + obstaculos * PONTOS_OBSTACULO) * passo.multiplicador;
  }

  /**
   * Gravidade. Caixinhas e peças presas seguram o que está em cima; cada trecho da coluna entre bloqueios
   * se acomoda para baixo. No trecho do alto as peças novas descem de fora do tabuleiro; nos trechos de baixo
   * (sem caminho até o topo) elas nascem no lugar.
   */
  private cair(passo: Passo) {
    let remedioSolto = false;
    for (let c = 0; c < this.colunas; c++) {
      let fundo = this.linhas - 1;
      while (fundo >= 0) {
        if (this.bloqueia(this.grade[fundo][c])) {
          fundo--;
          continue;
        }
        let topo = fundo;
        while (topo - 1 >= 0 && !this.bloqueia(this.grade[topo - 1][c])) topo--;
        let destino = fundo;
        for (let r = fundo; r >= topo; r--) {
          const p = this.grade[r][c];
          if (!p) continue;
          if (r !== destino) {
            this.grade[destino][c] = p;
            this.grade[r][c] = null;
            passo.quedas.push({ de: { r, c }, para: { r: destino, c }, peca: p });
          }
          destino--;
        }
        const vazias = destino - topo + 1;
        const doAlto = topo === 0;
        for (let r = destino; r >= topo; r--) {
          let p: Peca;
          if (doAlto && !remedioSolto && this.remediosParaSoltar > 0 && this.remediosNoTabuleiro() === 0) {
            p = { id: this.proximoId++, cor: COR_REMEDIO };
            this.remediosParaSoltar--;
            remedioSolto = true;
          } else p = this.nova();
          this.grade[r][c] = p;
          passo.novas.push(doAlto ? { para: { r, c }, peca: p, acima: vazias } : { para: { r, c }, peca: p, acima: 0, surge: true });
        }
        fundo = topo - 1;
      }
    }
  }

  /** Remédios que chegaram na última linha são entregues (somem e contam no objetivo). */
  private entregar(passo: Passo) {
    const r = this.linhas - 1;
    for (let c = 0; c < this.colunas; c++) {
      const p = this.grade[r][c];
      if (p?.cor === COR_REMEDIO) {
        passo.entregues.push({ pos: { r, c }, peca: p });
        this.grade[r][c] = null;
        passo.pontos += PONTOS_REMEDIO;
      }
    }
    return passo.entregues.length > 0;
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
    return this.resolver(passos, combo ? 2 : 1, [b, a]);
  }

  /**
   * Resolve tudo o que ficou pendente: entrega remédios, combina grupos em cascata e cai até assentar.
   * Usado depois de uma troca, de uma ferramenta e na comemoração final.
   */
  private resolver(passos: Passo[], cascata: number, preferidas: Pos[] = []): ResultadoTroca {
    // um passo anterior pode ter deixado um remédio na última linha
    const entregaInicial = this.passoVazio(cascata);
    if (this.entregar(entregaInicial)) {
      this.cair(entregaInicial);
      passos.push(entregaInicial);
    }
    for (let guarda = 0; guarda < 80; guarda++) {
      const grupos = this.encontrarGrupos();
      if (!grupos.length) break;
      const passo = this.passoVazio(cascata);
      const protegidas = new Set<number>();
      const novasEspeciais: { pos: Pos; peca: Peca }[] = [];
      const alvos: Pos[] = [];
      for (const g of grupos) {
        const esp = this.especialDoGrupo(g, passos.length === 0 ? preferidas : []);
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
            alvos.push(...this.alcance(esp.pos, antiga));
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
    const res: ResultadoTroca = { passos };
    if (!this.temJogada()) res.embaralho = this.embaralhar();
    return res;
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
              const tipo: Especial = outra.especial === 'bomba' ? 'bomba' : this.rng() < 0.5 ? 'linhaH' : 'linhaV';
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
        if (p && p.cor >= 0 && !p.especial && !p.trava) livres.push({ r, c });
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
    return conta(0, -1) + conta(0, 1) >= 2 || conta(-1, 0) + conta(1, 0) >= 2;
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
        this.grade[p.r][p.c] = antiga.especial ? antiga : this.nova();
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
  | { tipo: 'travas'; qtd: number }; // soltar peças do gelo ou da grade

export interface FaseDef {
  numero: number;
  jogadas: number;
  cores: number;
  objetivos: Objetivo[];
  estrelas: [number, number, number]; // pontos para 1, 2 e 3 estrelas
  paciente: string; // id do paciente (data/patients)
  mapa?: Mapa;
  remedios?: number;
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
  maiorCascata = 0;

  constructor(def: FaseDef) {
    this.def = def;
    this.jogadas = def.jogadas;
    this.coletadas = new Array(def.cores).fill(0);
  }

  /** Conta o que um conjunto de passos limpou. */
  contar(passos: Passo[]) {
    for (const p of passos) {
      this.pontos += p.pontos;
      this.maiorCascata = Math.max(this.maiorCascata, p.cascata);
      for (const r of p.removidas) if (r.peca.cor >= 0 && r.peca.cor < this.coletadas.length) this.coletadas[r.peca.cor]++;
      this.gelatinas += p.gelatinas.filter((g) => g.restam === 0).length;
      this.caixas += p.caixas.filter((c) => c.restam <= 0).length;
      this.travas += p.travas.filter((t) => t.restam === 0).length;
      this.remedios += p.entregues.length;
    }
  }

  /** Conta uma jogada válida e tudo o que ela limpou. */
  registrar(res: ResultadoTroca) {
    this.jogadas--;
    this.contar(res.passos);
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
    }
  }

  venceu() {
    return this.def.objetivos.every((o) => this.falta(o) === 0);
  }

  perdeu() {
    return !this.venceu() && this.jogadas <= 0;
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
  return { gelatina: n('gG'), caixas: n('cC'), travas: n('iI#'), remedios: n('r') };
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
