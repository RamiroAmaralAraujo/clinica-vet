// Regras do minigame "Combina Pet" (combinar 3), sem nada de desenho.
// A cena chama trocar() e recebe a lista de passos (o que sumiu, o que caiu, o que nasceu)
// para animar um por um. Peças especiais seguem a mecânica clássica do gênero:
// 4 em linha = peça de linha, L ou T = bomba, 5 em linha = novelo arco-íris.
import type { Rng } from './rng';
import type { ProgressoCombina } from './types';

export type Especial = 'linhaH' | 'linhaV' | 'bomba' | 'arcoiris';

export interface Peca {
  id: number;
  cor: number; // 0..cores-1; o novelo arco-íris usa -1
  especial?: Especial;
}

export interface Pos {
  r: number;
  c: number;
}

export interface Passo {
  removidas: { pos: Pos; peca: Peca }[];
  criadas: { pos: Pos; peca: Peca }[];
  ativadas: { pos: Pos; peca: Peca }[];
  quedas: { de: Pos; para: Pos; peca: Peca }[];
  novas: { para: Pos; peca: Peca; acima: number }[]; // "acima": quantas casas acima do topo ela começa
  pontos: number;
  cascata: number;
}

export interface ResultadoTroca {
  passos: Passo[];
  embaralho?: { de: Pos; para: Pos; peca: Peca }[]; // quando acabam as jogadas
}

export const PONTOS_POR_PECA = 60;
const BONUS_ESPECIAL: Record<Especial, number> = { linhaH: 120, linhaV: 120, bomba: 200, arcoiris: 300 };

const chave = (p: Pos) => p.r * 100 + p.c;
const dePara = (k: number): Pos => ({ r: Math.floor(k / 100), c: k % 100 });

export class Combina {
  readonly linhas: number;
  readonly colunas: number;
  readonly cores: number;
  grade: (Peca | null)[][];
  private rng: Rng;
  private proximoId = 1;

  constructor(opts: { linhas: number; colunas: number; cores: number; rng: Rng; grade?: (Peca | null)[][] }) {
    this.linhas = opts.linhas;
    this.colunas = opts.colunas;
    this.cores = opts.cores;
    this.rng = opts.rng;
    if (opts.grade) {
      this.grade = opts.grade;
      for (const linha of this.grade) for (const p of linha) if (p) this.proximoId = Math.max(this.proximoId, p.id + 1);
    } else {
      this.grade = this.gradeInicial();
    }
  }

  /** Monta uma grade a partir de números (cores), útil nos testes. -1 = novelo arco-íris. */
  static deCores(linhas: number[][], cores: number, rng: Rng): Combina {
    let id = 1;
    const grade = linhas.map((l) => l.map((cor) => (cor === -1 ? { id: id++, cor: -1, especial: 'arcoiris' as Especial } : { id: id++, cor })));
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

  private nova(cor?: number): Peca {
    return { id: this.proximoId++, cor: cor ?? Math.floor(this.rng() * this.cores) };
  }

  // ------------------------------------------------------------ grade inicial

  private gradeInicial(): (Peca | null)[][] {
    for (let tentativa = 0; tentativa < 200; tentativa++) {
      const g: (Peca | null)[][] = [];
      for (let r = 0; r < this.linhas; r++) {
        g.push([]);
        for (let c = 0; c < this.colunas; c++) {
          let cor: number;
          do {
            cor = Math.floor(this.rng() * this.cores);
          } while (
            (c >= 2 && g[r][c - 1]!.cor === cor && g[r][c - 2]!.cor === cor) ||
            (r >= 2 && g[r - 1][c]!.cor === cor && g[r - 2][c]!.cor === cor)
          );
          g[r].push(this.nova(cor));
        }
      }
      this.grade = g;
      if (this.temJogada()) return g;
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

  /** Que peça especial um grupo cria (e onde). */
  private especialDoGrupo(g: ReturnType<Combina['encontrarGrupos']>[number], preferidas: Pos[]): { tipo: Especial; pos: Pos } | null {
    const maior = g.corridas.reduce((a, b) => (b.celulas.length > a.celulas.length ? b : a));
    const temH = g.corridas.some((c) => c.dir === 'h');
    const temV = g.corridas.some((c) => c.dir === 'v');
    let tipo: Especial | null = null;
    if (maior.celulas.length >= 5) tipo = 'arcoiris';
    else if (temH && temV) tipo = 'bomba';
    else if (maior.celulas.length === 4) tipo = maior.dir === 'h' ? 'linhaV' : 'linhaH';
    if (!tipo) return null;
    const naTroca = preferidas.find((p) => g.celulas.some((q) => q.r === p.r && q.c === p.c));
    if (naTroca) return { tipo, pos: naTroca };
    if (tipo === 'bomba') {
      // o cruzamento do L/T
      const contagem = new Map<number, number>();
      for (const cr of g.corridas) for (const p of cr.celulas) contagem.set(chave(p), (contagem.get(chave(p)) ?? 0) + 1);
      for (const [k, n] of contagem) if (n > 1) return { tipo, pos: dePara(k) };
    }
    return { tipo, pos: maior.celulas[Math.floor(maior.celulas.length / 2)] };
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
   * Remove as casas marcadas, disparando em cadeia as especiais atingidas.
   * "protegidas" são casas onde acabou de nascer uma especial (não somem neste passo).
   */
  private limpar(alvos: Pos[], passo: Passo, protegidas = new Set<number>(), jaAtivadas = new Set<number>()) {
    const fila = [...alvos];
    const marcadas = new Set<number>();
    while (fila.length) {
      const p = fila.shift()!;
      const k = chave(p);
      if (marcadas.has(k) || protegidas.has(k)) continue;
      const peca = this.peca(p);
      if (!peca) continue;
      marcadas.add(k);
      passo.removidas.push({ pos: p, peca });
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
    }
    passo.pontos += marcadas.size * PONTOS_POR_PECA * passo.cascata;
  }

  /** Peças caem para preencher buracos e novas nascem em cima. */
  private cair(passo: Passo) {
    for (let c = 0; c < this.colunas; c++) {
      let destino = this.linhas - 1;
      for (let r = this.linhas - 1; r >= 0; r--) {
        const p = this.grade[r][c];
        if (!p) continue;
        if (r !== destino) {
          this.grade[destino][c] = p;
          this.grade[r][c] = null;
          passo.quedas.push({ de: { r, c }, para: { r: destino, c }, peca: p });
        }
        destino--;
      }
      const vazias = destino + 1;
      for (let r = destino; r >= 0; r--) {
        const p = this.nova();
        this.grade[r][c] = p;
        passo.novas.push({ para: { r, c }, peca: p, acima: vazias });
      }
    }
  }

  private passoVazio(cascata: number): Passo {
    return { removidas: [], criadas: [], ativadas: [], quedas: [], novas: [], pontos: 0, cascata };
  }

  // ------------------------------------------------------------ jogada

  /** Troca duas peças vizinhas. Devolve null (e não muda nada) se a troca não combinar nada. */
  trocar(a: Pos, b: Pos): ResultadoTroca | null {
    if (!this.dentro(a) || !this.dentro(b) || !this.adjacentes(a, b)) return null;
    const pa = this.peca(a);
    const pb = this.peca(b);
    if (!pa || !pb) return null;
    this.grade[a.r][a.c] = pb;
    this.grade[b.r][b.c] = pa;
    const passos: Passo[] = [];
    let cascata = 1;

    // combinações de especiais trocadas entre si (ou com o novelo) disparam na hora
    const combo = this.comboDeTroca(a, b, pa, pb);
    if (combo) {
      passos.push(combo);
      cascata++;
    } else if (this.encontrarGrupos().length === 0) {
      this.grade[a.r][a.c] = pa;
      this.grade[b.r][b.c] = pb;
      return null;
    }

    for (let guarda = 0; guarda < 60; guarda++) {
      const grupos = this.encontrarGrupos();
      if (!grupos.length) break;
      const passo = this.passoVazio(cascata);
      const protegidas = new Set<number>();
      const novasEspeciais: { pos: Pos; peca: Peca }[] = [];
      const alvos: Pos[] = [];
      for (const g of grupos) {
        const esp = this.especialDoGrupo(g, cascata === 1 ? [b, a] : []);
        const cor = this.peca(g.celulas[0])!.cor;
        if (esp) {
          const nova: Peca = { id: this.proximoId++, cor: esp.tipo === 'arcoiris' ? -1 : cor, especial: esp.tipo };
          novasEspeciais.push({ pos: esp.pos, peca: nova });
          protegidas.add(chave(esp.pos));
          // a peça que vira especial some (a nova toma o lugar dela)
          const antiga = this.peca(esp.pos)!;
          passo.removidas.push({ pos: esp.pos, peca: antiga });
          if (antiga.especial) {
            passo.ativadas.push({ pos: esp.pos, peca: antiga });
            alvos.push(...this.alcance(esp.pos, antiga));
          }
        }
        alvos.push(...g.celulas);
      }
      this.limpar(alvos, passo, protegidas);
      passo.pontos += novasEspeciais.length * PONTOS_POR_PECA * cascata;
      for (const n of novasEspeciais) {
        this.grade[n.pos.r][n.pos.c] = n.peca;
        passo.criadas.push(n);
      }
      this.cair(passo);
      passos.push(passo);
      cascata++;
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
            if (!atual.especial) {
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
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const a = { r, c };
          const b = { r: r + dr, c: c + dc };
          if (!this.dentro(b)) continue;
          const pa = this.peca(a);
          const pb = this.peca(b);
          if (!pa || !pb) continue;
          if (pa.especial === 'arcoiris' || pb.especial === 'arcoiris' || (pa.especial && pb.especial)) return [a, b];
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

  /** Mistura as peças sem formar combinações prontas e garantindo uma jogada. */
  embaralhar(): { de: Pos; para: Pos; peca: Peca }[] {
    const posicoes: Pos[] = [];
    for (let r = 0; r < this.linhas; r++) for (let c = 0; c < this.colunas; c++) if (this.grade[r][c]) posicoes.push({ r, c });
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
    // não achou: começa uma grade nova (a cena redesenha tudo)
    this.grade = this.gradeInicial();
    return [];
  }
}

// ------------------------------------------------------------ fase (objetivos, jogadas, estrelas)

export type Objetivo = { tipo: 'pontos'; valor: number } | { tipo: 'coletar'; cor: number; qtd: number };

export interface FaseDef {
  numero: number;
  jogadas: number;
  cores: number;
  objetivos: Objetivo[];
  estrelas: [number, number, number]; // pontos para 1, 2 e 3 estrelas
  paciente: string; // id do paciente (data/patients)
}

export class Fase {
  readonly def: FaseDef;
  jogadas: number;
  pontos = 0;
  coletadas: number[];

  constructor(def: FaseDef) {
    this.def = def;
    this.jogadas = def.jogadas;
    this.coletadas = new Array(def.cores).fill(0);
  }

  /** Conta uma jogada válida e tudo o que ela limpou. */
  registrar(res: ResultadoTroca) {
    this.jogadas--;
    for (const p of res.passos) {
      this.pontos += p.pontos;
      for (const r of p.removidas) if (r.peca.cor >= 0) this.coletadas[r.peca.cor]++;
    }
  }

  falta(o: Objetivo) {
    return o.tipo === 'pontos' ? Math.max(0, o.valor - this.pontos) : Math.max(0, o.qtd - this.coletadas[o.cor]);
  }

  venceu() {
    return this.def.objetivos.every((o) => this.falta(o) === 0);
  }

  perdeu() {
    return !this.venceu() && this.jogadas <= 0;
  }

  /** Jogadas que sobraram viram pontos no fim (comemoração). */
  bonusFinal() {
    return this.jogadas * 250;
  }

  estrelas(pontos = this.pontos) {
    return this.def.estrelas.filter((e) => pontos >= e).length;
  }

  /** Estrelas ao vencer: conta o bônus das jogadas que sobraram e garante pelo menos 1. */
  estrelasDaVitoria() {
    if (!this.venceu()) return 0;
    return Math.max(1, this.estrelas(this.pontos + this.bonusFinal()));
  }
}

/** Progresso salvo depois de vencer uma fase: libera a próxima e guarda o melhor número de estrelas. */
export function progressoAposVitoria(p: ProgressoCombina, numero: number, estrelas: number, totalFases: number): ProgressoCombina {
  const lista = [...p.estrelas];
  while (lista.length < numero) lista.push(0);
  lista[numero - 1] = Math.max(lista[numero - 1] ?? 0, estrelas);
  return { nivel: Math.min(totalFases + 1, Math.max(p.nivel, numero + 1)), estrelas: lista };
}

/** Fase em que o jogador entra pelo menu: a última liberada (ou a última que existe, se zerou tudo). */
export function faseAtual(p: ProgressoCombina, totalFases: number) {
  return Math.max(1, Math.min(p.nivel, totalFases));
}
