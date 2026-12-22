// A rotina do mascote no terreno da clínica (sem Phaser): o que ele faz a cada momento e por onde passa.
// Ele anda de casa em casa, sem sair do quarteirão e sem pisar nas casas ocupadas por construções e objetos.
import { COLUNAS, LINHAS, objeto } from '../data/construcao';
import type { Construcao, Ponto } from './construcao';

export type Atividade = 'passear' | 'deitar' | 'dormir' | 'brincar';
export type Sentido = 'xp' | 'xm' | 'yp' | 'ym';

/** Casas livres do terreno: livre[y][x]. */
export type Livres = boolean[][];

const PASSOS: Record<Sentido, Ponto> = { xp: { x: 1, y: 0 }, xm: { x: -1, y: 0 }, yp: { x: 0, y: 1 }, ym: { x: 0, y: -1 } };

/** Peso de cada atividade no sorteio. Dormir só vem depois de deitar. */
const PESOS: [Atividade, number][] = [['passear', 5], ['deitar', 2.5], ['brincar', 2.5]];
const CHANCE_DE_DORMIR = 0.6;

/** Terreno sem as casas dos objetos em pé (pisos deixam passar) e sem as de `fora` (o mato alto, a bola). */
export function casasLivres(c: Pick<Construcao, 's' | 'pegadaDe'>, fora: Ponto[] = []): Livres {
  const livre: Livres = Array.from({ length: LINHAS }, () => Array<boolean>(COLUNAS).fill(true));
  for (const i of c.s.itens) {
    if (objeto(i.tipo)!.piso) continue;
    const p = c.pegadaDe(i);
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) livre[y][x] = false;
  }
  for (const f of fora) if (livre[Math.floor(f.y)]?.[Math.floor(f.x)]) livre[Math.floor(f.y)][Math.floor(f.x)] = false;
  return livre;
}

export const estaLivre = (l: Livres, p: Ponto) => !!l[p.y]?.[p.x];

/** O que ele faz depois de `antes`: nunca repete deitar ou brincar em seguida. `r` vai de 0 a 1. */
export function proximaAtividade(antes: Atividade | null, r: number): Atividade {
  if (antes === 'deitar') {
    if (r < CHANCE_DE_DORMIR) return 'dormir';
    r = (r - CHANCE_DE_DORMIR) / (1 - CHANCE_DE_DORMIR);
  }
  // acabou de descansar ou brincar: levanta e faz outra coisa
  const opcoes = PESOS.filter(([a]) => a === 'passear' || (a !== antes && !(a === 'deitar' && antes === 'dormir')));
  let k = r * opcoes.reduce((s, [, p]) => s + p, 0);
  for (const [a, p] of opcoes) if ((k -= p) < 0) return a;
  return 'passear';
}

/** Casas alcançáveis a partir de `de`, com a distância em passos e de onde se veio. */
function alcance(l: Livres, de: Ponto) {
  const chave = (p: Ponto) => p.y * COLUNAS + p.x;
  const achadas = new Map<number, { p: Ponto; dist: number; veio: number }>([[chave(de), { p: de, dist: 0, veio: -1 }]]);
  const fila = [de];
  for (let k = 0; k < fila.length; k++) {
    const { dist } = achadas.get(chave(fila[k]))!;
    for (const d of Object.values(PASSOS)) {
      const p = { x: fila[k].x + d.x, y: fila[k].y + d.y };
      if (!estaLivre(l, p) || achadas.has(chave(p))) continue;
      achadas.set(chave(p), { p, dist: dist + 1, veio: chave(fila[k]) });
      fila.push(p);
    }
  }
  return { achadas, chave };
}

/** Caminho mais curto, uma casa por vez e sem diagonal, com a saída incluída. Vazio se não dá para chegar. */
export function caminhoDoMascote(l: Livres, de: Ponto, para: Ponto): Ponto[] {
  const { achadas, chave } = alcance(l, de);
  const rota: Ponto[] = [];
  for (let k = achadas.has(chave(para)) ? chave(para) : -1; k >= 0; k = achadas.get(k)!.veio) rota.unshift(achadas.get(k)!.p);
  return rota;
}

/** Sorteia para onde passear: uma casa alcançável de `min` a `max` passos (ou a mais longe, se estiver apertado). */
export function destinoDoPasseio(l: Livres, de: Ponto, r: number, min = 3, max = 10): Ponto {
  const todas = [...alcance(l, de).achadas.values()].filter((a) => a.dist > 0);
  if (!todas.length) return de;
  const boas = todas.filter((a) => a.dist >= min && a.dist <= max);
  if (!boas.length) return todas[todas.length - 1].p;
  return boas[Math.min(boas.length - 1, Math.floor(r * boas.length))].p;
}

/** Casa livre mais perto de `perto`, em linha reta. Terreno todo ocupado: null. */
export function casaLivrePerto(l: Livres, perto: Ponto): Ponto | null {
  let melhor: Ponto | null = null;
  let menor = Infinity;
  l.forEach((linha, y) => linha.forEach((ok, x) => {
    const d = Math.hypot(x - perto.x, y - perto.y);
    if (ok && d < menor) [melhor, menor] = [{ x, y }, d];
  }));
  return melhor;
}

/** De que lado fica a casa vizinha `b`. */
export function sentidoDoPasso(a: Ponto, b: Ponto): Sentido {
  return b.x > a.x ? 'xp' : b.x < a.x ? 'xm' : b.y > a.y ? 'yp' : 'ym';
}

/**
 * Empurrão na bola: ela rola em linha reta de 2 a 5 casas livres e para antes de qualquer objeto.
 * Prefere rolar para longe do cachorro. null = não tem para onde rolar.
 */
export function rolarBola(l: Livres, bola: Ponto, cao: Ponto, r: number): { sentido: Sentido; fim: Ponto; casas: number } | null {
  const opcoes = (Object.keys(PASSOS) as Sentido[]).flatMap((sentido) => {
    const d = PASSOS[sentido];
    if (Math.sign(cao.x - bola.x) === d.x && Math.sign(cao.y - bola.y) === d.y) return []; // em cima dele, não
    let casas = 0;
    while (casas < 5 && estaLivre(l, { x: bola.x + d.x * (casas + 1), y: bola.y + d.y * (casas + 1) })) casas++;
    return casas >= 2 ? [{ sentido, casas, fim: { x: bola.x + d.x * casas, y: bola.y + d.y * casas } }] : [];
  });
  return opcoes[Math.min(opcoes.length - 1, Math.floor(r * opcoes.length))] ?? null;
}

/** Onde ele para para alcançar a bola: a vizinha livre dela mais perto a pé. null = não dá para chegar. */
export function ladoDaBola(l: Livres, cao: Ponto, bola: Ponto): Ponto[] | null {
  const sem = l.map((linha) => [...linha]);
  if (sem[bola.y]) sem[bola.y][bola.x] = false;
  let melhor: Ponto[] | null = null;
  for (const d of Object.values(PASSOS)) {
    const p = { x: bola.x + d.x, y: bola.y + d.y };
    const rota = estaLivre(sem, p) ? caminhoDoMascote(sem, cao, p) : [];
    if (rota.length && (!melhor || rota.length < melhor.length)) melhor = rota;
  }
  return melhor;
}
