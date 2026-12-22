// Regras da Sala de espera (sem Phaser): cada paciente numa poltrona, com todos os pedidos atendidos.
import { PACIENTES_DA_SALA, type CfgSala } from '../data/sala';
import { seeded } from './rng';

/** longe: não são vizinhos; perto: são vizinhos; sol: quer a fileira da janela. Quem aparece é o índice do paciente. */
export type Pedido = { tipo: 'longe' | 'perto'; a: number; b: number } | { tipo: 'sol'; a: number };
export type Estado = 'espera' | 'certo' | 'errado';

/** Vizinho é quem está do lado, na frente ou atrás. */
export function vizinhos(x: number, y: number, colunas: number): boolean {
  const dl = Math.abs(Math.floor(x / colunas) - Math.floor(y / colunas));
  const dc = Math.abs((x % colunas) - (y % colunas));
  return dl + dc === 1;
}

/** `lugar[i]`: poltrona do paciente i, ou -1 se ele ainda não sentou. */
export function atende(p: Pedido, lugar: number[], colunas: number): Estado {
  const a = lugar[p.a];
  if (p.tipo === 'sol') return a < 0 ? 'espera' : a < colunas ? 'certo' : 'errado';
  const b = lugar[p.b];
  if (a < 0 || b < 0) return 'espera';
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

  constructor(readonly cfg: CfgSala, semente: number) {
    const rng = seeded(semente * 7919 + 13);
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
      for (let b = a + 1; b < cfg.pacientes; b++) todos.push({ tipo: vizinhos(secreta[a], secreta[b], c) ? 'perto' : 'longe', a, b });
    }
    while (this.pedidos.length < cfg.pedidos && todos.length) {
      const provas = Array.from({ length: Math.min(4, todos.length) }, () => sortear(todos));
      const restam = provas.map((p) => jeitos.filter((l) => atende(p, l, c) === 'certo'));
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
    return atende(p, this.lugar, this.cfg.colunas);
  }

  get pronta(): boolean {
    return this.lugar.every((l) => l >= 0) && this.pedidos.every((p) => this.estado(p) === 'certo');
  }

  estrelas(): number {
    if (!this.pronta) return 0;
    const n = this.pacientes.length;
    return this.movimentos <= n + 2 ? 3 : this.movimentos <= n * 2 + 3 ? 2 : 1;
  }
}
