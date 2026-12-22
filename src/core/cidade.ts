// Ruas e calçadas da cidade (sem Phaser), lidas do mapa de ladrilhos src/data/cidadeMapa.json: o mesmo mapa desenha o
// chão (arte/blender/cidade.py), então carro e pedestre andam exatamente onde a rua e a calçada aparecem.
import mapa from '../data/cidadeMapa.json';
import { PROJECAO } from '../data/construcaoArte';
import { AREA_CAMERA } from '../data/mundoCamadas';

export interface PontoMundo {
  x: number;
  y: number;
}
export type Rota = { ini: PontoMundo; fim: PontoMundo };

/** Tamanho dos carros no chão, em unidades do mundo (medido nas folhas do jogo). */
export const CARRO_NO_CHAO = { comprimento: 3.6, largura: 1.7 };

/** Do chão do mundo para px lógicos do mapa. */
export function mundoNaTela(p: PontoMundo): PontoMundo {
  const { origem, ux, uy } = PROJECAO;
  return { x: origem.x + p.x * ux.x + p.y * uy.x, y: origem.y + p.x * ux.y + p.y * uy.y };
}

/** Letra do ladrilho embaixo de um ponto do mundo (ver a legenda no mapa); '' fora dele. */
export function ladrilhoEm(x: number, y: number): string {
  const c = mapa.colunas.findIndex((v, i) => x >= v && x < (mapa.colunas[i + 1] ?? -Infinity));
  const l = mapa.linhas.findIndex((v, i) => y <= v && y > (mapa.linhas[i + 1] ?? Infinity));
  return mapa.ladrilhos[l]?.[c] ?? '';
}

/** O ponto aparece na câmera, com `margem` px de folga em volta? */
export function naCamera(p: PontoMundo, margem = 0): boolean {
  const t = mundoNaTela(p);
  const a = AREA_CAMERA;
  return t.x > a.x - margem && t.x < a.x + a.w + margem && t.y > a.y - margem && t.y < a.y + a.h + margem;
}

// ---------------------------------------------------------------- avenidas (as ruas com trânsito)

interface Faixa {
  y0: number;
  y1: number;
}
const linha = (l: number): Faixa => ({ y0: mapa.linhas[l + 1], y1: mapa.linhas[l] });

/** Cada avenida: as duas mãos e, na rua principal (a da clínica), as vagas de estacionar. */
export const AVENIDAS: { a: Faixa; b: Faixa; vagas?: Faixa }[] = mapa.ladrilhos.flatMap((q, l) => (q[0] === 'a' ? [{ a: linha(l), b: linha(l + 1), ...(mapa.ladrilhos[l - 1][0] === 'V' ? { vagas: linha(l - 1) } : {}) }] : []));
const PRINCIPAL = AVENIDAS.find((r) => r.vagas)!;

const ALEM = 230; // px: carros e pedestres entram e saem fora da câmera

/** Pedaço de uma rua reta (y fixo) que passa pela câmera, da esquerda para a direita. */
function trecho(y: number): [PontoMundo, PontoMundo] {
  const [ini, fim] = [mapa.colunas[0], mapa.colunas.at(-1)!];
  const xs = Array.from({ length: Math.floor((fim - ini) / 0.5) }, (_, k) => ini + 2 + k * 0.5).filter((x) => x < fim - 2 && naCamera({ x, y }, ALEM));
  return [{ x: xs[0], y }, { x: xs.at(-1)!, y }];
}

/** As mãos de todas as avenidas, no meio de cada faixa. */
export const FAIXAS: { nome: 'a' | 'b'; rota: Rota }[] = AVENIDAS.flatMap((r) =>
  (['a', 'b'] as const).map((nome) => {
    const [esq, dir] = trecho((r[nome].y0 + r[nome].y1) / 2);
    return { nome, rota: nome === 'a' ? { ini: dir, fim: esq } : { ini: esq, fim: dir } };
  }),
);

/**
 * As duas calçadas da rua principal, cada uma com um lado para quem vai e outro para quem vem: ninguém se atropela.
 * As que atravessam as ruas laterais passam pelas faixas de pedestres.
 */
export const CALCADAS: { vai: Rota; vem: Rota }[] = mapa.ladrilhos
  .flatMap((q, l) => (q[0] === 'C' ? [linha(l)] : []))
  .filter((c) => Math.abs(c.y0 - PRINCIPAL.vagas!.y1) < 0.01 || Math.abs(c.y1 - PRINCIPAL.b.y0) < 0.01)
  .map((c) => {
    const larg = c.y1 - c.y0;
    const [dentro, fora] = [trecho(c.y1 - larg * 0.31), trecho(c.y1 - larg * 0.62)];
    return { vai: { ini: dentro[0], fim: dentro[1] }, vem: { ini: fora[1], fim: fora[0] } };
  });

// ---------------------------------------------------------------- quarteirões

interface Retangulo {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Quadra {
  /** Letra do miolo: "." casas, "L" clínica, "P" praça. */
  tipo: string;
  /** Até a beira da rua, com a calçada. */
  fora: Retangulo;
  /** Só o miolo. */
  dentro: Retangulo;
}

/** Quarteirões entre as ruas, sem os da beirada do mapa. */
export const QUADRAS: Quadra[] = (() => {
  const blocos = (n: number, rua: (k: number) => boolean) => {
    const out: [number, number][] = []; // primeiro e último ladrilho de cada bloco entre duas ruas
    for (let k = 0; k < n; k++) if (!rua(k)) k && !rua(k - 1) ? (out[out.length - 1][1] = k) : out.push([k, k]);
    return out;
  };
  const cols = blocos(mapa.colunas.length - 1, (c) => mapa.ladrilhos[0][c] === 'R');
  const lins = blocos(mapa.linhas.length - 1, (l) => 'RVab'.includes(mapa.ladrilhos[l][0]));
  return lins.flatMap(([l0, l1]) =>
    cols.map(([c0, c1]) => {
      const beira = { c0: c0 === 0 ? 0 : 1, c1: c1 === mapa.colunas.length - 2 ? 0 : 1, l0: l0 === 0 ? 0 : 1, l1: l1 === mapa.linhas.length - 2 ? 0 : 1 };
      return {
        tipo: mapa.ladrilhos[l0 + beira.l0][c0 + beira.c0],
        fora: { x0: mapa.colunas[c0], x1: mapa.colunas[c1 + 1], y0: mapa.linhas[l1 + 1], y1: mapa.linhas[l0] },
        dentro: { x0: mapa.colunas[c0 + beira.c0], x1: mapa.colunas[c1 + 1 - beira.c1], y0: mapa.linhas[l1 + 1 - beira.l1], y1: mapa.linhas[l0 + beira.l0] },
      };
    }),
  );
})();

const anel = (r: Retangulo, d: number, horario: boolean): PontoMundo[] => {
  const p = [{ x: r.x0 + d, y: r.y0 + d }, { x: r.x0 + d, y: r.y1 - d }, { x: r.x1 - d, y: r.y1 - d }, { x: r.x1 - d, y: r.y0 + d }];
  return horario ? p : p.reverse();
};

/**
 * Voltas de quem passeia: pela calçada em volta do quarteirão, sem atravessar rua. Uma por dentro num sentido e outra por
 * fora no outro. Os quarteirões da rua principal ficam para quem anda reto (CALCADAS). Na praça, a volta é nos caminhos dela.
 */
export const VOLTAS: PontoMundo[][] = QUADRAS.flatMap((q) => {
  if (q.tipo === 'P') return [anel(q.dentro, 4.15, true)].map((v) => v.map((p) => ({ x: Math.sign(p.x) * 10.3, y: p.y })));
  if (q.tipo !== '.' || q.fora.x0 === mapa.colunas[0] || q.fora.x1 === mapa.colunas.at(-1)) return [];
  if (q.fora.y0 === mapa.linhas.at(-1) || q.fora.y1 === mapa.linhas[0]) return [];
  if (q.fora.y0 === PRINCIPAL.vagas!.y1 || q.fora.y1 === PRINCIPAL.b.y0) return [];
  const voltas = [anel(q.fora, 0.4, true), anel(q.fora, 0.84, false)];
  const meio = [0.25, 0.5, 0.75].flatMap((t) => [q.fora.y0, q.fora.y1].map((y) => ({ x: q.fora.x0 + (q.fora.x1 - q.fora.x0) * t, y })));
  return meio.filter((p) => naCamera(p)).length >= 2 ? voltas : [];
});

// ---------------------------------------------------------------- vagas

/** Meio de todas as vagas da rua principal que aparecem na câmera, da esquerda para a direita (mesma conta de cidade.py). */
const TODAS_AS_VAGAS: PontoMundo[] = (() => {
  const l = mapa.ladrilhos.findIndex((q) => q[0] === 'V');
  const y = (mapa.linhas[l] + mapa.linhas[l + 1]) / 2;
  return [...mapa.ladrilhos[l]].flatMap((t, c) => {
    const [a, b] = [mapa.colunas[c], mapa.colunas[c + 1]];
    if (t !== 'V') return [];
    const n = Math.max(1, Math.floor((b - a) / 4.6));
    return Array.from({ length: n }, (_, k) => ({ x: a + ((b - a) / n) * (k + 0.5), y })).filter((p) => naCamera(p, 200));
  });
})();
const daClinica = (p: PontoMundo) => Math.abs(p.x) < 12;
/** Vagas na frente da clínica: a primeira é do carro da Dra. Fabrine e a última, da van. */
export const VAGAS = TODAS_AS_VAGAS.filter(daClinica);
/** As outras vagas da rua: os vizinhos param nelas. */
export const VAGAS_DOS_VIZINHOS = TODAS_AS_VAGAS.filter((p) => !daClinica(p));

/**
 * Quanto somar à profundidade de quem está na rua. Um carro é comprido: só pela altura na tela, a frente dele passaria
 * na frente de quem está numa faixa mais perto da câmera. Cada faixa (y menor = mais perto) ganha um pouco da de trás.
 */
export function ajusteDaFaixa(y: number): number {
  for (const { a, b, vagas } of AVENIDAS) {
    if (y > (vagas ?? a).y1 || y < b.y0 - 1.65) continue;
    if (vagas && y > a.y1) return 2;
    if (y > b.y1) return vagas ? 9 : 5;
    if (y > b.y0) return vagas ? 16 : 12;
    if (vagas) return y > b.y0 - 0.8 ? 14 : 7; // calçada da praça: os dois lados dela
    return y > b.y0 - 1.25 ? 12 : 0;
  }
  return 0;
}
