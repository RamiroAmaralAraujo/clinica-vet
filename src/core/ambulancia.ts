// Regras da Ambulância no trânsito (sem Phaser): carros que só andam na própria rua, até a ambulância sair pela direita.

import { DESFAZER } from '../data/ambulancia';
import { Limite } from './limite';

export const LADO_DA_RUA = 6;

export interface Carro {
  deitado: boolean;
  rua: number; // linha (deitado) ou coluna (em pé)
  casa: number; // primeira casa que ocupa
  tamanho: number;
}

export function lerFase(texto: string): Carro[] {
  return texto.split(' ').map((t) => ({ deitado: t[0] === 'h', rua: +t[1], casa: +t[2], tamanho: +t[3] }));
}

export class Transito {
  readonly carros: Carro[];
  movimentos = 0;
  desfeitas = 0;
  readonly limite: Limite;
  private feitos: { i: number; de: number }[] = [];

  constructor(readonly ideal: number, texto: string, folga = 2) {
    this.limite = new Limite(ideal, folga, 3);
    this.carros = lerFase(texto);
  }

  private ocupada(linha: number, coluna: number, menos: number): boolean {
    return this.carros.some((c, i) => {
      if (i === menos) return false;
      const [rua, casa] = c.deitado ? [linha, coluna] : [coluna, linha];
      return c.rua === rua && casa >= c.casa && casa < c.casa + c.tamanho;
    });
  }

  /** Até onde o carro pode deslizar agora: primeira casa mínima e máxima. */
  limites(i: number): [number, number] {
    const c = this.carros[i];
    const livre = (casa: number) => casa >= 0 && casa < LADO_DA_RUA && !(c.deitado ? this.ocupada(c.rua, casa, i) : this.ocupada(casa, c.rua, i));
    let min = c.casa;
    let max = c.casa;
    while (livre(min - 1)) min--;
    while (livre(max + c.tamanho)) max++;
    return [min, max];
  }

  mover(i: number, casa: number): boolean {
    const [min, max] = this.limites(i);
    const c = this.carros[i];
    if (casa === c.casa || casa < min || casa > max) return false;
    this.feitos.push({ i, de: c.casa });
    c.casa = casa;
    this.movimentos++;
    return true;
  }

  desfazer(): number {
    if (this.desfeitas >= DESFAZER) return -1;
    const f = this.feitos.pop();
    if (!f) return -1;
    this.carros[f.i].casa = f.de;
    this.movimentos--;
    this.desfeitas++;
    return f.i;
  }

  get livre(): boolean {
    return this.carros[0].casa === LADO_DA_RUA - this.carros[0].tamanho;
  }

  get perdeu(): boolean {
    return !this.livre && this.limite.resta(this.movimentos) <= 0;
  }

  estrelas(): number {
    return this.livre ? this.limite.estrelas(this.movimentos) : 0;
  }
}

/** Menor caminho até a saída (busca em largura): lista de [carro, casa], ou null se não tem saída. */
export function resolver(texto: string): [number, number][] | null {
  const t = new Transito(0, texto);
  const inicio = t.carros.map((c) => c.casa);
  const veio = new Map<string, { de: string; passo: [number, number] } | null>([[inicio.join(''), null]]);
  let fila = [inicio];
  while (fila.length) {
    const prox: number[][] = [];
    for (const pos of fila) {
      const chave = pos.join('');
      t.carros.forEach((c, i) => { c.casa = pos[i]; });
      if (t.livre) {
        const caminho: [number, number][] = [];
        for (let k = chave, v = veio.get(k); v; k = v.de, v = veio.get(k)) caminho.unshift(v.passo);
        return caminho;
      }
      for (let i = 0; i < pos.length; i++) {
        const [min, max] = t.limites(i);
        for (let casa = min; casa <= max; casa++) {
          if (casa === pos[i]) continue;
          const q = pos.slice();
          q[i] = casa;
          const k = q.join('');
          if (veio.has(k)) continue;
          veio.set(k, { de: chave, passo: [i, casa] });
          prox.push(q);
        }
      }
    }
    fila = prox;
  }
  return null;
}
