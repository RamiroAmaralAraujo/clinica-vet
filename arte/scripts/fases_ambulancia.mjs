// Cria as fases da Ambulância no trânsito: sorteia tabuleiros, mapeia todas as posições possíveis e
// escolhe, de cada um, a posição que fica exatamente a N movimentos da saída.
//   node arte/scripts/fases_ambulancia.mjs > fases.txt   (as linhas vão para src/data/ambulancia.ts)
let a = 20261222;
const rnd = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const casa = (c, p) => (c.h ? c.f * 6 + p : p * 6 + c.f);
const chave = (pos) => pos.reduce((s, p) => s * 6 + p, 0);

function vizinhos(cs, pos) {
  const g = new Uint8Array(36);
  cs.forEach((c, i) => { for (let k = 0; k < c.t; k++) g[casa(c, pos[i] + k)] = 1; });
  const out = [];
  cs.forEach((c, i) => {
    for (const s of [-1, 1]) for (let p = pos[i]; ;) {
      const b = s < 0 ? p - 1 : p + c.t;
      if (b < 0 || b > 5 || g[casa(c, b)]) break;
      p += s;
      const q = pos.slice();
      q[i] = p;
      out.push(q);
    }
  });
  return out;
}

/** Distância de cada posição alcançável até a saída. */
function mapa(cs, max) {
  const todos = new Map([[chave(cs.map((c) => c.p)), cs.map((c) => c.p)]]);
  for (const pos of todos.values()) {
    for (const q of vizinhos(cs, pos)) if (!todos.has(chave(q))) todos.set(chave(q), q);
    if (todos.size > max) return null;
  }
  const dist = new Map();
  let fila = [...todos.values()].filter((p) => p[0] === 4);
  fila.forEach((p) => dist.set(chave(p), 0));
  for (let d = 1; fila.length; d++) {
    const prox = [];
    for (const p of fila) for (const q of vizinhos(cs, p)) if (!dist.has(chave(q))) { dist.set(chave(q), d); prox.push(q); }
    fila = prox;
  }
  return { todos, dist };
}

const alvos = Array.from({ length: 60 }, (_, k) => Math.min(24, Math.round(3 + k * 0.38)));
const falta = new Map();
for (const m of alvos) falta.set(m, (falta.get(m) ?? 0) + 1);
const achados = new Map(alvos.map((m) => [m, []]));
const fim = Date.now() + 40000;
while (Date.now() < fim && [...falta.values()].some((v) => v > 0)) {
  const cs = [{ h: 1, f: 2, p: 0, t: 2 }];
  const g = new Uint8Array(36);
  g[12] = g[13] = 1;
  const qtd = 5 + Math.floor(rnd() * 8);
  for (let k = 0; k < qtd * 5 && cs.length < qtd; k++) {
    const c = { h: rnd() < 0.45 ? 1 : 0, f: Math.floor(rnd() * 6), t: rnd() < 0.35 ? 3 : 2 };
    if (c.h && c.f === 2) continue; // na rua da ambulância, só ela anda deitada
    c.p = Math.floor(rnd() * (7 - c.t));
    const casas = Array.from({ length: c.t }, (_, q) => casa(c, c.p + q));
    if (casas.some((q) => g[q])) continue;
    casas.forEach((q) => { g[q] = 1; });
    cs.push(c);
  }
  const m = mapa(cs, 9000);
  if (!m || !m.dist.size) continue;
  let maior = 0;
  for (const d of m.dist.values()) maior = Math.max(maior, d);
  const alvo = [...falta].filter(([n, v]) => v > 0 && n <= maior && (n > 7 || cs.length <= 6 + n / 2)).map(([n]) => n).sort((x, y) => y - x)[0];
  if (!alvo) continue;
  const pos = m.todos.get([...m.dist].find(([, d]) => d === alvo)[0]);
  falta.set(alvo, falta.get(alvo) - 1);
  achados.get(alvo).push(cs.map((c, i) => `${c.h ? 'h' : 'v'}${c.f}${pos[i]}${c.t}`).join(' '));
}
for (const m of alvos) {
  const f = achados.get(m).shift();
  if (f) console.log(`  [${m}, '${f}'],`);
}
console.error('faltaram', [...falta].filter(([, v]) => v > 0).join(' ') || 'nenhuma');
