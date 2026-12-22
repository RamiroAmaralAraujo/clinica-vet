// Calibra o Combina Pet: um jogador simulado joga cada fase muitas vezes, sem limite, e as jogadas e as
// estrelas de src/data/combinaRitmo.ts saem do que ele precisou. Rodar com `npm run calibrar`.
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { COR_CAIXA, COR_LAMA, COR_REMEDIO, Combina, Fase, type FaseDef, type Pos } from '../src/core/combina';
import { COLUNAS, FASES as TODAS, LINHAS, PRIMEIRA_VOLTA } from '../src/data/combina';

// a segunda volta herda o ritmo da primeira
const FASES = TODAS.slice(0, PRIMEIRA_VOLTA);

const PARTIDAS = Number(process.argv[2] ?? 160);
const TETO = 70; // jogadas em que o simulado desiste
const OLHADAS = 5; // trocas que ele compara antes de jogar: uma pessoa não vê o tabuleiro inteiro
const SEGUNDOS_POR_JOGADA = 3.4;
/** Parte das partidas que o simulado vence, de fase em fase: aperta, alivia e tem um desafio a cada 5. */
const META = [0.7, 0.6, 0.66, 0.52, 0.36];

function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Quanto vale uma troca para quem está olhando os objetivos da fase. */
function valor(m: Combina, fase: Fase, a: Pos, b: Pos): number {
  const pa = m.peca(a)!;
  const pb = m.peca(b)!;
  if (pa.especial === 'arcoiris' || pb.especial === 'arcoiris') return pa.cor === COR_REMEDIO || pb.cor === COR_REMEDIO ? 0 : 22;
  if (pa.especial && pb.especial) return 20;
  m.grade[a.r][a.c] = pb;
  m.grade[b.r][b.c] = pa;
  let v = 0;
  for (const g of m.encontrarGrupos()) {
    v += g.celulas.length + (g.celulas.length >= 5 ? 6 : g.celulas.length === 4 ? 3 : 0);
    const comEspuma = g.celulas.some((p) => m.espuma[p.r][p.c]);
    for (const p of g.celulas) {
      if (comEspuma && !m.espuma[p.r][p.c]) v += 3;
      const peca = m.peca(p)!;
      if (m.gelatina[p.r][p.c] > 0) v += 3;
      if (peca.trava) v += 3;
      if (peca.pulga) v += 5;
      if (peca.especial) v += 4;
      if (peca.relogio !== undefined) v += peca.relogio <= 4 ? 12 : 3;
      if (fase.def.objetivos.some((o) => o.tipo === 'coletar' && o.cor === peca.cor && fase.falta(o) > 0)) v += 2;
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const cor = m.peca({ r: p.r + dr, c: p.c + dc })?.cor;
        if (cor === COR_CAIXA || cor === COR_LAMA) v += 3;
      }
      for (let r = p.r - 1; r >= 0; r--) if (m.grade[r][p.c]?.cor === COR_REMEDIO) v += 4;
    }
  }
  m.grade[a.r][a.c] = pa;
  m.grade[b.r][b.c] = pb;
  return v;
}

function jogar(def: FaseDef, semente: number) {
  const rng = sorteio(semente);
  const m = new Combina({ linhas: LINHAS, colunas: COLUNAS, cores: def.cores, rng, mapa: def.mapa, remedios: def.remedios, portais: def.portais, relogio: def.relogio });
  const fase = new Fase({ ...def, jogadas: 9999, tempo: undefined });
  for (let n = 1; n <= TETO; n++) {
    const trocas: { a: Pos; b: Pos; v: number }[] = [];
    for (let r = 0; r < LINHAS; r++)
      for (let c = 0; c < COLUNAS; c++)
        for (const b of [{ r, c: c + 1 }, { r: r + 1, c }]) {
          const a = { r, c };
          if (!m.dentro(b) || !m.movel(a) || !m.movel(b)) continue;
          const v = valor(m, fase, a, b);
          if (v > 0) trocas.push({ a, b, v });
        }
    if (!trocas.length) return null;
    const vistas = Array.from({ length: OLHADAS }, () => trocas[Math.floor(rng() * trocas.length)]);
    const melhor = vistas.reduce((x, y) => (y.v > x.v ? y : x));
    const res = m.trocar(melhor.a, melhor.b);
    if (!res) continue;
    fase.registrar(res);
    if (fase.venceu()) return { jogadas: n, pontos: fase.pontos, motor: m, fase };
    if (fase.estourou) return null;
  }
  return null;
}

function calibrar(def: FaseDef) {
  const vitorias = Array.from({ length: PARTIDAS }, (_, k) => jogar(def, def.numero * 10007 + k)).filter((x) => x !== null);
  const precisou = vitorias.map((v) => v.jogadas).sort((a, b) => a - b);
  const alvo = META[(def.numero - 1) % 5] + (def.numero <= 3 ? 0.18 : 0);
  // quem perde para a bomba-relógio conta como derrota
  const limite = Math.max(8, precisou[Math.min(precisou.length - 1, Math.floor(alvo * PARTIDAS))] ?? TETO);
  const dentro = vitorias.filter((v) => v.jogadas <= limite);
  const pontos = dentro
    .map((v) => {
      v.fase.contar(v.motor.comemoracao(Math.min(15, Math.round((limite - v.jogadas) * (def.tempo ? SEGUNDOS_POR_JOGADA / 5 : 1)))).passos);
      return v.fase.pontos;
    })
    .sort((a, b) => a - b);
  const quantil = (q: number) => Math.round((pontos[Math.floor(q * pontos.length)] ?? 5000) / 500) * 500;
  const uma = Math.max(1000, quantil(0.05));
  const duas = Math.max(uma + 1000, quantil(0.45));
  const tres = Math.max(duas + 1500, quantil(0.82));
  const final = def.tempo ? Math.round((limite * SEGUNDOS_POR_JOGADA) / 5) * 5 : limite;
  const linha = `  [${final}, ${uma}, ${duas}, ${tres}], // ${def.numero}: ${def.objetivos.map((o) => o.tipo).join(' + ')}${def.dificil ? ' (difícil)' : ''}`;
  const resumo = `fase ${def.numero}: limite ${final}${def.tempo ? 's' : ''}, vence ${Math.round((100 * dentro.length) / PARTIDAS)}%, sem limite ${Math.round((100 * vitorias.length) / PARTIDAS)}%`;
  return { numero: def.numero, linha, resumo };
}

// uma fatia das fases por processo: o segundo argumento diz qual ("2/4"); sem ele, este processo comanda os outros
if (process.argv[3]) {
  const [parte, total] = process.argv[3].split('/').map(Number);
  console.log(JSON.stringify(FASES.filter((f) => f.numero % total === parte).map(calibrar)));
  process.exit(0);
}
const total = availableParallelism();
const rodar = promisify(execFile);
const partes = await Promise.all(
  Array.from({ length: total }, (_, k) => rodar('npx', ['vite-node', 'scripts/calibrar-combina.ts', String(PARTIDAS), `${k}/${total}`], { maxBuffer: 1e7 })),
);
const feitas = partes.flatMap((p) => JSON.parse(p.stdout.trim().split('\n').pop()!) as ReturnType<typeof calibrar>[]).sort((a, b) => a.numero - b.numero);
for (const f of feitas) console.log(f.resumo);
writeFileSync(
  new URL('../src/data/combinaRitmo.ts', import.meta.url),
  `/** Limite (jogadas ou segundos) e pontos para 1, 2 e 3 estrelas de cada fase. GERADO por \`npm run calibrar\`. */
export const RITMO: [limite: number, uma: number, duas: number, tres: number][] = [
${feitas.map((f) => f.linha).join('\n')}
];
`,
);
