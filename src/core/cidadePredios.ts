// Enche os quarteirões da cidade (sem Phaser): os lugares dos minigames, casas e lojas em fileira, árvores, arbustos e postes.
// Sempre sai igual: o sorteio usa uma semente fixa.
import { ARTE_CIDADE } from '../data/cidadeArte';
import { MARCOS, TERRENO_DA_REDE, type Lugar2D } from '../data/cidadeLugares';
import { ARTE_OBJETOS } from '../data/construcaoArte';
import { MAPA } from '../data/mundoCamadas';
import { mundoNaTela, QUADRAS, type Quadra } from './cidade';

export interface PecaDaCidade {
  /** Textura, sem o "mundo-" da frente: cidade-* (cidadeArte.ts) ou obj-* (construcaoArte.ts). */
  arte: string;
  x: number;
  y: number;
  escala?: number;
  /** Cor que tinge de leve a casa, para a vizinhança não ficar repetida. */
  cor?: number;
  /** Nome, para achar a peça depois. */
  id?: string;
}

/** Modelos de casa e as versões de cada um (posição e pintura). */
const CASAS = ['casa-azul', 'casa-amarela', 'predio', 'padaria', 'lojinha'];
const VERSOES = CASAS.map((c) => Object.keys(ARTE_CIDADE).filter((n) => n.startsWith(`casa-${c}-`)));
const CORES = [0xffffff, 0xffffff, 0xffe9d6, 0xe2ecff, 0xffe0ea, 0xe4fbe6, 0xf0e4ff];
const FRENTE = 4.4; // da calçada até o meio da casa da frente
const FUNDO = 13.7; // idem, da casa que fica atrás

/** Sorteio repetível (mulberry32). */
function sorteio(semente: number) {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A imagem da peça aparece em algum pedaço do mapa? */
function aparece(p: PecaDaCidade): boolean {
  const a = p.arte.startsWith('cidade-') ? ARTE_CIDADE[p.arte.slice(7)] : ARTE_OBJETOS[p.arte.slice(4)];
  const t = mundoNaTela(p);
  const e = p.escala ?? 1;
  return t.x + (a.dx + a.w) * e > MAPA.x && t.x + a.dx * e < MAPA.x + MAPA.w && t.y + (a.dy + a.h) * e > MAPA.y && t.y + a.dy * e < MAPA.y + MAPA.h;
}

function encher(q: Quadra, n: number): PecaDaCidade[] {
  const r = sorteio(n * 7919 + 13);
  const { x0, x1, y0, y1 } = q.dentro;
  const cabe = (y: number) => y0 + y < y1 - 0.4; // os quarteirões da beirada do mapa são mais curtos
  const dentro = (p: Lugar2D) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;
  const out: PecaDaCidade[] = [];
  const ocupados: { x: number; meia: number }[] = [];
  for (const [id, m] of Object.entries(MARCOS)) if (dentro(m)) {
    out.push({ arte: `cidade-marco-${id}`, id: `marco-${id}`, x: m.x, y: m.y });
    ocupados.push({ x: m.x, meia: 5.3 });
  }
  if (dentro(TERRENO_DA_REDE)) {
    out.push({ arte: 'cidade-casa-casa-amarela-a', id: 'casa-da-rede', ...TERRENO_DA_REDE });
    ocupados.push({ x: TERRENO_DA_REDE.x, meia: 5 });
  }
  let ultima = -1;
  const casa = (x: number, y: number) => {
    let k = Math.floor(r() * CASAS.length);
    if (k === ultima) k = (k + 1 + Math.floor(r() * (CASAS.length - 1))) % CASAS.length;
    ultima = k;
    out.push({ arte: `cidade-${VERSOES[k][Math.floor(r() * VERSOES[k].length)]}`, x, y, cor: CORES[Math.floor(r() * CORES.length)] });
  };
  const arvore = (x: number, y: number) => out.push({ arte: r() < 0.62 ? 'obj-arvore-0' : 'obj-arvore-alta-0', x: x + (r() - 0.5) * 0.7, y: y + (r() - 0.5) * 0.5, escala: 0.85 + r() * 0.35 });
  const arbusto = (x: number, y: number) => out.push({ arte: 'obj-arbusto-0', x: x + (r() - 0.5) * 0.5, y: y + (r() - 0.5) * 0.4, escala: 0.9 + r() * 0.4 });
  const vaga = (x: number, meia: number) => ocupados.every((o) => Math.abs(o.x - x) >= o.meia + meia - 0.05);
  const passo = (x1 - x0) / 3;
  for (let k = 0; k < 3; k++) {
    const x = x0 + passo * (k + 0.5);
    // fileira da frente: casa onde não há lugar de minigame; no resto do lado vazio, um jardim
    if (vaga(x, 3.3)) casa(x, y0 + FRENTE);
    // fileira de trás: quase sempre casa, às vezes um bosquezinho
    if (!cabe(FUNDO + 3)) continue;
    if (r() < 0.8) casa(x, y0 + FUNDO);
    else for (const [dx, dy] of [[-2, -1.6], [1.6, -1.9], [-0.4, 0.6], [-2.4, 2.4], [2.2, 2.2]]) arvore(x + dx, y0 + FUNDO + dy);
  }
  if (ocupados.length === 1) for (const dx of [2.6, 5.4]) {
    const x = ocupados[0].x > (x0 + x1) / 2 ? x0 + dx - 1 : x1 - dx + 1;
    if (vaga(x, 1) && !out.some((p) => p.arte.includes('casa-') && Math.abs(p.x - x) < 4 && Math.abs(p.y - y0 - FRENTE) < 1)) arvore(x, y0 + 5);
  }
  // árvores e arbustos no corredor entre as duas fileiras e na beirada de trás
  for (let k = 0; k < 4; k++) {
    const x = x0 + 1.4 + ((x1 - x0 - 2.8) * k) / 3;
    if (cabe(9.8)) r() < 0.7 ? arvore(x, y0 + 9.4) : arbusto(x, y0 + 9.3);
    if (cabe(17.6)) arbusto(Math.min(x + 1.5, x1 - 0.7), y0 + 17.2);
  }
  // postes na calçada da frente e na da esquerda
  out.push({ arte: 'obj-poste-0', id: 'poste', x: (x0 + x1) / 2, y: y0 - 0.12 }, { arte: 'obj-poste-0', id: 'poste', x: x0 - 0.12, y: Math.min(y0 + 9, y1) });
  return out;
}

/** Tudo que fica nos quarteirões, menos o terreno da clínica e a praça. */
export const PREDIOS: PecaDaCidade[] = QUADRAS.filter((q) => q.tipo === '.').flatMap(encher).filter(aparece);
