// Regras da Sala de espera (sem Phaser): cada paciente numa poltrona, com todos os pedidos atendidos.
import { PACIENTES_DA_SALA, type CfgSala } from '../data/sala';
import { Limite } from './limite';
import { seeded } from './rng';

/** longe: não são vizinhos; perto: são vizinhos; sol: quer a fileira da janela; fileira: na mesma fileira; canto: numa ponta da sala. Quem aparece é o índice do paciente. */
export type Pedido = { tipo: 'longe' | 'perto' | 'fileira'; a: number; b: number } | { tipo: 'sol'; a: number } | { tipo: 'canto'; a: number };
export type Estado = 'espera' | 'certo' | 'errado';

/** Vizinho é quem está do lado, na frente ou atrás. */
export function vizinhos(x: number, y: number, colunas: number): boolean {
  const dl = Math.abs(Math.floor(x / colunas) - Math.floor(y / colunas));
  const dc = Math.abs((x % colunas) - (y % colunas));
  return dl + dc === 1;
}

const canto = (x: number, colunas: number, linhas: number) => [0, colunas - 1].includes(x % colunas) && [0, linhas - 1].includes(Math.floor(x / colunas));

/** `lugar[i]`: poltrona do paciente i, ou -1 se ele ainda não sentou. */
export function atende(p: Pedido, lugar: number[], colunas: number, linhas = 2): Estado {
  const a = lugar[p.a];
  if (p.tipo === 'sol') return a < 0 ? 'espera' : a < colunas ? 'certo' : 'errado';
  if (p.tipo === 'canto') return a < 0 ? 'espera' : canto(a, colunas, linhas) ? 'certo' : 'errado';
  const b = lugar[p.b];
  if (a < 0 || b < 0) return 'espera';
  if (p.tipo === 'fileira') return Math.floor(a / colunas) === Math.floor(b / colunas) ? 'certo' : 'errado';
  return vizinhos(a, b, colunas) === (p.tipo === 'perto') ? 'certo' : 'errado';
}

/** Todos os jeitos de sentar `n` pacientes nas poltronas livres. */
function arrumacoes(livres: number[], n: number): number[][] {
  let out: number[][] = [[]];
  for (let k = 0; k < n; k++) out = out.flatMap((a) => livres.filter((l) => !a.includes(l)).map((l) => [...a, l]));
  return out;
}

export class Sala {
  readonly pacientes: string[];
  readonly vasos: number[] = [];
  readonly pedidos: Pedido[] = [];
  /** Quantos jeitos resolvem a sala. */
  readonly solucoes: number;
  readonly lugar: number[];
  movimentos = 0;
  readonly limite: Limite;

  constructor(readonly cfg: CfgSala, semente: number) {
    const rng = seeded(semente * 7919 + 13);
    this.limite = new Limite(cfg.pacientes, cfg.folga, 1);
    const sortear = <T>(l: T[]) => l.splice(Math.floor(rng() * l.length), 1)[0];
    const nomes = [...PACIENTES_DA_SALA];
    this.pacientes = Array.from({ length: cfg.pacientes }, () => sortear(nomes));
    const livres = Array.from({ length: cfg.linhas * cfg.colunas }, (_, i) => i);
    for (let k = 0; k < cfg.vasos; k++) this.vasos.push(sortear(livres));
    // uma arrumação secreta decide quais pedidos são possíveis; ficam os que mais apertam o problema
    let jeitos = arrumacoes(livres, cfg.pacientes);
    const secreta = jeitos[Math.floor(rng() * jeitos.length)];
    const c = cfg.colunas;
    const todos: Pedido[] = [];
    for (let a = 0; a < cfg.pacientes; a++) {
      if (secreta[a] < c) todos.push({ tipo: 'sol', a });
      if (cfg.novos && cfg.colunas > 2 && canto(secreta[a], c, cfg.linhas)) todos.push({ tipo: 'canto', a });
      for (let b = a + 1; b < cfg.pacientes; b++) {
        todos.push({ tipo: vizinhos(secreta[a], secreta[b], c) ? 'perto' : 'longe', a, b });
        if (cfg.novos && cfg.colunas > 2 && Math.floor(secreta[a] / c) === Math.floor(secreta[b] / c)) todos.push({ tipo: 'fileira', a, b });
      }
    }
    while (this.pedidos.length < cfg.pedidos && todos.length) {
      const provas = Array.from({ length: Math.min(4, todos.length) }, () => sortear(todos));
      const restam = provas.map((p) => jeitos.filter((l) => atende(p, l, c, cfg.linhas) === 'certo'));
      let m = 0;
      restam.forEach((r, i) => { if (r.length < restam[m].length) m = i; });
      provas.forEach((p, i) => { if (i !== m) todos.push(p); });
      if (restam[m].length === jeitos.length) continue; // este pedido não mudaria nada
      jeitos = restam[m];
      this.pedidos.push(provas[m]);
      if (jeitos.length <= 1) break;
    }
    this.solucoes = jeitos.length;
    this.lugar = this.pacientes.map(() => -1);
  }

  /** Senta o paciente `i` (ou tira, com -1). Se a poltrona tinha alguém, os dois trocam. */
  sentar(i: number, poltrona: number): boolean {
    const de = this.lugar[i];
    if (de === poltrona || this.vasos.includes(poltrona)) return false;
    const outro = poltrona < 0 ? -1 : this.lugar.indexOf(poltrona);
    if (outro >= 0) this.lugar[outro] = de;
    this.lugar[i] = poltrona;
    this.movimentos++;
    return true;
  }

  estado(p: Pedido): Estado {
    return atende(p, this.lugar, this.cfg.colunas, this.cfg.linhas);
  }

  get pronta(): boolean {
    return this.lugar.every((l) => l >= 0) && this.pedidos.every((p) => this.estado(p) === 'certo');
  }

  get perdeu(): boolean {
    return !this.pronta && this.limite.resta(this.movimentos) <= 0;
  }

  estrelas(): number {
    return this.pronta ? this.limite.estrelas(this.movimentos) : 0;
  }
}
