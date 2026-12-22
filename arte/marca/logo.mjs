// O letreiro "VeterAnna": letras desenhadas por traços (nenhuma fonte de fora), em camadas de contorno, cor e brilho.
// Uso: import { logo } from './logo.mjs'; logo({ linhas: 1 | 2 }) devolve um <svg>.
const PATA = '<ellipse cx="0" cy="9" rx="13" ry="10.5"/><ellipse cx="-15" cy="-4" rx="5.6" ry="7.6" transform="rotate(-24 -15 -4)"/><ellipse cx="-5.6" cy="-12" rx="5.8" ry="8"/><ellipse cx="5.6" cy="-12" rx="5.8" ry="8"/><ellipse cx="15" cy="-4" rx="5.6" ry="7.6" transform="rotate(24 15 -4)"/>';
export const pata = PATA;
export const CORACAO = 'M0,18 C-34,-4 -20,-28 -4,-18 Q-1,-16 0,-12 Q1,-16 4,-18 C20,-28 34,-4 0,18 Z';
// cada letra: [largura, caminhos], com a linha de base em y=100, maiúscula com 100 e minúscula com 64 de altura
const L = {
  V: [70, 'M2,2 L35,98 L68,2'],
  e: [70, 'M5,65 L64,65 C65,42 54,28 35,28 C15,28 3,43 3,64 C3,86 16,99 37,99 C46,99 53,97 59,93'],
  t: [40, 'M18,8 L18,80 C18,94 26,99 38,96 M2,34 L37,34'],
  r: [38, 'M4,32 L4,98 M4,58 C8,40 19,29 36,32'],
  A: [78, 'M2,98 L39,0 L76,98 M17,67 L61,67'],
  n: [56, 'M4,32 L4,98 M4,60 C7,41 17,30 30,30 C45,30 52,40 52,57 L52,98'],
  a: [60, 'M56,32 L56,98 M56,64 C56,43 46,29 30,29 C13,29 3,43 3,64 C3,85 13,99 30,99 C46,99 56,85 56,64'],
};
function palavra(txt, vao = 25) {
  let x = 0;
  const out = [...txt].map((c) => { const o = { c, x, w: L[c][0], d: L[c][1] }; x += L[c][0] + (c === 'r' ? vao - 5 : vao); return o; });
  return { out, w: x - vao };
}
/** Letras em arco: sobem no meio e giram um pouco para fora. */
function emArco(p, arco) {
  return p.out.map((o) => { const t = (o.x + o.w / 2) / p.w * 2 - 1; return { ...o, tr: `translate(${o.x} ${arco * t * t}) rotate(${t * arco * 0.28} ${o.w / 2} 60)` }; });
}
const camada = (ls, attr) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round" ${attr}>${ls.map((o) => `<path d="${o.d}" transform="${o.tr}"/>`).join('')}</g>`;
function bloco(ls, cor) {
  return { fundo: camada(ls, 'stroke="#3d2159" stroke-width="50"'), base: camada(ls, 'stroke="#3d2159" stroke-width="50" transform="translate(0 9)"'), branco: camada(ls, 'stroke="#ffffff" stroke-width="36"'),
    cor: camada(ls, `stroke="url(#${cor}b)" stroke-width="24" transform="translate(0 1.5)"`) + camada(ls, `stroke="url(#${cor})" stroke-width="21"`), brilho: camada(ls, 'stroke="url(#luz)" stroke-width="6" transform="translate(-4.5 -5)"') };
}
export function logo({ linhas = 1, enfeite = true } = {}) {
  const [v, a] = [palavra('Veter'), palavra('Anna')];
  let W, H, partes, extra = '';
  if (linhas === 1) {
    const tudo = palavra('VeterAnna');
    const ls = emArco(tudo, 22);
    partes = [bloco(ls.slice(0, 5), 'roxo'), bloco(ls.slice(5), 'ciano')];
    W = tudo.w; H = 122;
    if (enfeite) extra = `<g transform="translate(${tudo.out[5].x + 38} -34) scale(.95)"><path d="${CORACAO}" fill="#ff5d7d" stroke="#3d2159" stroke-width="13" stroke-linejoin="round" paint-order="stroke"/><path d="${CORACAO}" fill="url(#cor)"/><ellipse cx="-11" cy="-10" rx="5" ry="3.4" fill="#fff" opacity=".75" transform="rotate(-35 -11 -10)"/></g>`;
  } else {
    const l1 = emArco(v, 14).map((o) => ({ ...o, tr: `translate(8 0) ${o.tr}` }));
    const e = 1.16, l2 = emArco(a, -10).map((o) => ({ ...o, tr: `translate(${v.w * 0.24} 128) scale(${e}) ${o.tr}` }));
    partes = [bloco(l1, 'roxo'), bloco(l2, 'ciano')];
    W = v.w * 0.24 + a.w * e; H = 250;
    if (enfeite) extra = `<g transform="translate(26 188) rotate(-18) scale(1.7)" fill="#fff" stroke="#3d2159" stroke-width="9" paint-order="stroke" stroke-linejoin="round">${PATA}</g><g transform="translate(26 188) rotate(-18) scale(1.7)" fill="#ffc93c">${PATA}</g>`
      + `<g transform="translate(${W - 8} 88) rotate(12) scale(1.15)"><path d="${CORACAO}" fill="#3d2159" stroke="#3d2159" stroke-width="12" stroke-linejoin="round"/><path d="${CORACAO}" fill="url(#cor)"/><ellipse cx="-11" cy="-10" rx="5" ry="3.4" fill="#fff" opacity=".75" transform="rotate(-35 -11 -10)"/></g>`;
  }
  const g = (id, a, b) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const m = 48;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m - 12} ${W + 2 * m} ${H + 2 * m + 14}"><defs>${g('roxo', '#b98ae6', '#7a45b0')}${g('roxob', '#6e4592', '#5a3280')}${g('ciano', '#8cecf8', '#23aeca')}${g('cianob', '#1b8fa8', '#13758c')}
<linearGradient id="luz" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".42" stop-color="#fff" stop-opacity=".6"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="cor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fa6"/><stop offset="1" stop-color="#ee3f66"/></linearGradient></defs>
${partes.map((p) => p.base + p.fundo).join('')}${partes.map((p) => p.branco).join('')}${partes.map((p) => p.cor + p.brilho).join('')}${extra}</svg>`;
}
