// A rotina do mascote e do Toninho no terreno da clínica (sem Phaser): o que cada um faz a cada momento, por onde passa
// e do que os dois brincam juntos. Eles andam de casa em casa, sem sair do quarteirão e sem pisar nas casas ocupadas por construções e objetos.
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

// ---------------------------------------------------------------- os dois juntos

/** Pega-pega, passar a bola um para o outro, um carinho de focinho e a soneca lado a lado. */
export type Brincadeira = 'pegapega' | 'bola' | 'carinho' | 'soneca';
const BRINCADEIRAS: [Brincadeira, number][] = [['pegapega', 4], ['bola', 3], ['carinho', 2], ['soneca', 1.5]];

/** A próxima brincadeira a dois: nunca a mesma duas vezes seguidas. `r` vai de 0 a 1. */
export function proximaBrincadeira(antes: Brincadeira | null, r: number): Brincadeira {
  const opcoes = BRINCADEIRAS.filter(([b]) => b !== antes);
  let k = r * opcoes.reduce((s, [, p]) => s + p, 0);
  for (const [b, p] of opcoes) if ((k -= p) < 0) return b;
  return opcoes[0][0];
}

/** Vizinhas de uma casa que ficam na mesma altura da tela primeiro: um de frente para o outro. */
const AO_LADO: Ponto[] = [{ x: 1, y: -1 }, { x: -1, y: 1 }, ...Object.values(PASSOS)];

/** Onde `quem` para para ficar do lado do amigo, e o caminho até lá (a saída incluída). null = não dá. */
export function aoLadoDoAmigo(l: Livres, quem: Ponto, amigo: Ponto): Ponto[] | null {
  const sem = l.map((linha) => [...linha]);
  if (sem[amigo.y]) sem[amigo.y][amigo.x] = false;
  for (const grupo of [AO_LADO.slice(0, 2), AO_LADO.slice(2)]) {
    const rotas = grupo.map((d) => ({ x: amigo.x + d.x, y: amigo.y + d.y })).filter((p) => estaLivre(sem, p)).map((p) => caminhoDoMascote(sem, quem, p)).filter((r) => r.length);
    if (rotas.length) return rotas.sort((a, b) => a.length - b.length)[0];
  }
  return null;
}

/** Pega-pega: quem foge corre até um canto, e o outro vai atrás pelo mesmo caminho, parando uma casa antes. */
export function pegaPega(l: Livres, foge: Ponto, pega: Ponto, r: number): { foge: Ponto[]; pega: Ponto[] } | null {
  const sem = l.map((linha) => [...linha]);
  if (sem[pega.y]) sem[pega.y][pega.x] = false; // não corre para cima de quem vem pegar
  const fuga = caminhoDoMascote(sem, foge, destinoDoPasseio(sem, foge, r, 7, 14));
  const ate = caminhoDoMascote(l, pega, foge);
  if (fuga.length < 3 || !ate.length) return null;
  return { foge: fuga, pega: [...ate, ...fuga.slice(1, -1)] };
}

/** Passeio para perto do amigo: eles gostam de andar juntos. */
export function passeioAteOAmigo(l: Livres, de: Ponto, amigo: Ponto, r: number): Ponto {
  const perto = [...alcance(l, de).achadas.values()].filter((a) => {
    const d = Math.abs(a.p.x - amigo.x) + Math.abs(a.p.y - amigo.y);
    return a.dist > 0 && d >= 1 && d <= 3;
  });
  return perto.length ? perto[Math.min(perto.length - 1, Math.floor(r * perto.length))].p : destinoDoPasseio(l, de, r);
}
