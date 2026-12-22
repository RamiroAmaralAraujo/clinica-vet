// Regras do Raio-X misterioso (sem Phaser): trocar peças de lugar, girar, e adivinhar o que o bichinho engoliu.

import type { CfgRaioX } from '../data/raiox';
import { Limite } from './limite';

export interface Peca {
  certa: number; // casa onde ela mora
  giro: number; // quartos de volta (0 = em pé)
  queimada: boolean; // a imagem só aparece quando alguém mexe nela
}

export class RaioX {
  /** Peça que está em cada casa. */
  readonly casas: Peca[];
  movimentos = 0;
  palpitesErrados = 0;
  /** Menor número de movimentos que resolve o embaralhado. */
  readonly ideal: number;
  readonly limite: Limite;
  readonly colunas!: number;
  readonly linhas!: number;
  readonly gira!: boolean;

  constructor(cfg: CfgRaioX, rng: () => number = Math.random) {
    const { colunas, linhas, gira } = cfg;
    Object.assign(this, { colunas, linhas, gira });
    const n = colunas * linhas;
    const ordem = Array.from({ length: n }, (_, i) => i);
    // Sattolo: um ciclo só, então nenhuma peça começa no lugar certo
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * i);
      [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
    }
    this.casas = ordem.map((certa) => ({ certa, giro: gira ? Math.floor(rng() * 4) : 0, queimada: false }));
    const giros = this.casas.reduce((s, p) => s + ((4 - p.giro) % 4), 0);
    this.ideal = n - 1 + giros;
    // a folga é só das trocas: girar não tem como errar muito
    this.limite = new Limite(this.ideal, (giros * 1.1 + (n - 1) * cfg.folga) / this.ideal, 3);
    for (let k = 0; k < cfg.queimadas; k++) this.casas[Math.floor(rng() * n)].queimada = true;
  }

  /** Peça certa e em pé fica presa: não sai mais do lugar. */
  presa(casa: number): boolean {
    const p = this.casas[casa];
    return p.certa === casa && p.giro === 0;
  }

  trocar(a: number, b: number): boolean {
    if (a === b || !this.casas[a] || !this.casas[b] || this.presa(a) || this.presa(b)) return false;
    [this.casas[a], this.casas[b]] = [this.casas[b], this.casas[a]];
    this.casas[a].queimada = this.casas[b].queimada = false;
    this.movimentos++;
    return true;
  }

  girar(casa: number): boolean {
    if (!this.gira || this.presa(casa)) return false;
    this.casas[casa].giro = (this.casas[casa].giro + 1) % 4;
    this.casas[casa].queimada = false;
    this.movimentos++;
    return true;
  }

  get pronto(): boolean {
    return this.casas.every((_, i) => this.presa(i));
  }

  get perdeu(): boolean {
    return !this.pronto && this.limite.resta(this.movimentos) <= 0;
  }

  /** Três se foi quase direto; cada palpite errado custa uma. Quem monta sempre leva ao menos uma. */
  estrelas(): number {
    if (!this.pronto) return 0;
    return Math.max(1, this.limite.estrelas(this.movimentos) - this.palpitesErrados);
  }
}

/** O objeto certo no meio de outros, embaralhados. */
export function opcoes(certo: string, todos: string[], quantas: number, rng: () => number = Math.random): string[] {
  const outros = todos.filter((o) => o !== certo);
  const saida = [certo];
  while (saida.length < quantas && outros.length) saida.push(outros.splice(Math.floor(rng() * outros.length), 1)[0]);
  for (let i = saida.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [saida[i], saida[j]] = [saida[j], saida[i]];
  }
  return saida;
}
