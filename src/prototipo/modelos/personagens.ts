// Personagens: pacientes (cão, gato, coelho) e a veterinária.
// Proporção "cabeça grande", olhos brilhantes, bochechas rosadas.
import * as THREE from 'three';
import { C, at, cap, cone, cyl, eye, grp, lathe, mat, rbox, smoothProfile, sph, torus } from './kit';

export type Humor = 'doente' | 'feliz';

function bochechas(r: number, y: number, z: number, x: number) {
  const m = mat(0xff8fa6, { rough: 0.9, opacity: 0.75 });
  return [at(sph(r, m), [-x, y, z], [0, 0, 0], [1, 0.6, 0.4]), at(sph(r, m), [x, y, z], [0, 0, 0], [1, 0.6, 0.4])];
}

/** Boca: sorriso (feliz) ou boquinha triste (doente). */
function boca(humor: Humor, y: number, z: number, w = 0.07) {
  const m = mat(0x5a2a2a, { rough: 0.6 });
  const arco = at(torus(w, 0.014, m, Math.PI), [0, y, z], [0, 0, humor === 'feliz' ? Math.PI : 0]);
  return arco;
}

/** Sobrancelhas inclinadas para cara de doente. */
function sobrancelhas(y: number, z: number, x: number, humor: Humor) {
  if (humor === 'feliz') return [];
  const m = mat(0x4a2a1c, { rough: 0.6 });
  return [at(cap(0.012, 0.07, m), [-x, y, z], [0, 0, 1.2]), at(cap(0.012, 0.07, m), [x, y, z], [0, 0, -1.2])];
}

/** Corpo sentado genérico (barriga + patas). */
function corpoSentado(cor: number, barriga: number) {
  const m = mat(cor, { rough: 0.75 });
  const g = grp(
    at(sph(0.34, m), [0, 0.3, -0.02], [0, 0, 0], [1, 1.05, 0.95]),
    at(sph(0.2, mat(barriga, { rough: 0.85 })), [0, 0.3, 0.2], [0, 0, 0], [1, 1.2, 0.5]),
  );
  for (const x of [-0.14, 0.14]) {
    g.add(at(cap(0.08, 0.14, m), [x, 0.1, 0.22], [Math.PI / 2, 0, 0]));
    g.add(at(sph(0.1, m), [x * 1.9, 0.08, 0.05], [0, 0, 0], [1, 0.7, 1.3]));
  }
  return g;
}

/** Bandagem na cabeça (paciente doente). */
function bandagem(r: number, y: number) {
  return grp(
    at(torus(r * 0.98, 0.05, mat(C.branco, { rough: 0.85 })), [0, y, 0], [Math.PI / 2 - 0.35, 0, 0.15]),
    at(rbox(0.18, 0.06, 0.1, 0.03, mat(C.branco, { rough: 0.85 })), [r * 0.55, y + 0.25, r * 0.55], [0.3, 0.6, 0.6]),
    at(rbox(0.04, 0.12, 0.1, 0.02, mat(C.vermelho)), [r * 0.55, y + 0.25, r * 0.56], [0.3, 0.6, 0.6]),
  );
}

/** Paciente cão (caramelo, orelhas caídas). */
export function cao(humor: Humor = 'doente') {
  const pelo = mat(C.caramelo, { rough: 0.75 });
  const escuro = mat(C.marrom, { rough: 0.8 });
  const cabeca = grp(
    sph(0.42, pelo),
    at(sph(0.2, mat(C.creme, { rough: 0.85 })), [0, -0.1, 0.33], [0, 0, 0], [1.25, 0.85, 0.8]),
    at(sph(0.07, mat(C.preto, { rough: 0.2, gloss: true })), [0, -0.02, 0.5], [0, 0, 0], [1.3, 0.9, 1]),
    at(eye(0.065), [-0.16, 0.1, 0.36]),
    at(eye(0.065), [0.16, 0.1, 0.36]),
    at(sph(0.2, escuro), [-0.38, 0.05, 0], [0, 0, 0.35], [0.5, 1.15, 0.8]),
    at(sph(0.2, escuro), [0.38, 0.05, 0], [0, 0, -0.35], [0.5, 1.15, 0.8]),
    at(sph(0.13, escuro), [0.12, 0.3, 0.25], [0, 0, 0], [1, 0.8, 0.5]),
    boca(humor, -0.18, 0.4),
    ...bochechas(0.07, -0.04, 0.34, 0.27),
    ...sobrancelhas(0.22, 0.38, 0.16, humor),
  );
  if (humor === 'doente') cabeca.add(bandagem(0.42, 0.12));
  const g = grp(corpoSentado(C.caramelo, C.creme), at(cabeca, [0, 0.85, 0.05]));
  g.add(at(cap(0.06, 0.2, pelo), [0, 0.25, -0.36], [-0.9, 0, 0]));
  return g;
}

/** Paciente gato (cinza, orelhas pontudas, olhos verdes). */
export function gato(humor: Humor = 'doente') {
  const pelo = mat(0xa9b0bb, { rough: 0.75 });
  const rosa = mat(C.rosa, { rough: 0.7 });
  const cabeca = grp(
    at(sph(0.42, pelo), [0, 0, 0], [0, 0, 0], [1.1, 0.95, 1]),
    at(sph(0.14, mat(0xf2f2f2, { rough: 0.85 })), [0, -0.13, 0.32], [0, 0, 0], [1.4, 0.8, 0.8]),
    at(sph(0.04, rosa), [0, -0.06, 0.43], [0, 0, 0], [1.3, 0.8, 1]),
    at(eye(0.075, 0x2f8f4a), [-0.17, 0.06, 0.34]),
    at(eye(0.075, 0x2f8f4a), [0.17, 0.06, 0.34]),
    at(cone(0.14, 0.26, pelo), [-0.26, 0.38, 0], [0, 0, 0.35]),
    at(cone(0.14, 0.26, pelo), [0.26, 0.38, 0], [0, 0, -0.35]),
    at(cone(0.08, 0.16, rosa), [-0.25, 0.36, 0.05], [0, 0, 0.35]),
    at(cone(0.08, 0.16, rosa), [0.25, 0.36, 0.05], [0, 0, -0.35]),
    boca(humor, -0.17, 0.4, 0.05),
    ...bochechas(0.06, -0.08, 0.33, 0.27),
    ...sobrancelhas(0.2, 0.37, 0.17, humor),
  );
  for (const sx of [-1, 1]) for (const dy of [-0.03, 0.03]) cabeca.add(at(cyl(0.006, 0.006, 0.3, mat(C.branco)), [sx * 0.3, -0.12 + dy, 0.34], [0, 0, Math.PI / 2 + sx * dy * 3]));
  if (humor === 'doente') cabeca.add(at(rbox(0.16, 0.05, 0.08, 0.02, mat(C.branco, { rough: 0.85 })), [0.22, 0.18, 0.36], [0, 0.4, 0.6]));
  const g = grp(corpoSentado(0xa9b0bb, 0xf2f2f2), at(cabeca, [0, 0.85, 0.05]));
  g.add(at(torus(0.25, 0.05, pelo, Math.PI * 1.2), [0.2, 0.18, -0.2], [Math.PI / 2, 0, 0.6]));
  return g;
}

/** Paciente coelho (branco, orelhas longas). */
export function coelho(humor: Humor = 'doente') {
  const pelo = mat(0xfafafa, { rough: 0.85 });
  const rosa = mat(C.rosa, { rough: 0.7 });
  const cabeca = grp(
    at(sph(0.4, pelo), [0, 0, 0], [0, 0, 0], [1.05, 0.95, 1]),
    at(sph(0.045, rosa), [0, -0.04, 0.4], [0, 0, 0], [1.3, 0.9, 1]),
    at(eye(0.07, 0x6a3a2a), [-0.16, 0.08, 0.33]),
    at(eye(0.07, 0x6a3a2a), [0.16, 0.08, 0.33]),
    at(cap(0.09, 0.42, pelo), [-0.14, 0.52, -0.05], [-0.15, 0, 0.18]),
    at(cap(0.09, 0.42, pelo), [0.14, 0.52, -0.05], [-0.15, 0, -0.18]),
    at(cap(0.05, 0.34, rosa), [-0.14, 0.52, 0.03], [-0.15, 0, 0.18], [1, 1, 0.5]),
    at(cap(0.05, 0.34, rosa), [0.14, 0.52, 0.03], [-0.15, 0, -0.18], [1, 1, 0.5]),
    boca(humor, -0.15, 0.37, 0.045),
    ...bochechas(0.07, -0.08, 0.31, 0.25),
    ...sobrancelhas(0.22, 0.36, 0.16, humor),
  );
  if (humor === 'doente') cabeca.add(at(torus(0.06, 0.03, mat(C.branco, { rough: 0.85 })), [0.14, 0.4, 0.06], [0, 0, 0]));
  const g = grp(corpoSentado(0xfafafa, 0xffe9ef), at(cabeca, [0, 0.82, 0.05]));
  g.add(at(sph(0.1, pelo), [0, 0.18, -0.34]));
  return g;
}

/** Veterinária: jaleco branco, estetoscópio, rabo de cavalo. */
export function veterinaria() {
  const pele = mat(C.pele, { rough: 0.6 });
  const cabelo = mat(0x7a4326, { rough: 0.55, gloss: true });
  const jaleco = mat(C.branco, { rough: 0.6 });
  const corpo = lathe(smoothProfile([[0, 0.2], [0.3, 0.2], [0.33, 0.35], [0.28, 0.7], [0.18, 0.86], [0, 0.88]]), jaleco);
  const blusa = at(cyl(0.12, 0.16, 0.12, mat(0x5ad1c0, { rough: 0.5 })), [0, 0.8, 0.12], [0.3, 0, 0]);
  const pernas = [-0.11, 0.11].map((x) => at(cap(0.08, 0.18, mat(0x3a4a7a, { rough: 0.6 })), [x, 0.15, 0]));
  const sapatos = [-0.11, 0.11].map((x) => at(sph(0.1, mat(C.preto)), [x, 0.04, 0.05], [0, 0, 0], [1, 0.6, 1.4]));
  const bracos = [-1, 1].map((s) => at(cap(0.075, 0.32, jaleco), [s * 0.33, 0.58, 0.02], [0, 0, s * 0.25]));
  const maos = [-1, 1].map((s) => at(sph(0.075, pele), [s * 0.38, 0.38, 0.04]));
  const esteto = at(torus(0.17, 0.02, mat(0x3a3f4a, { rough: 0.4 }), Math.PI * 1.1), [0, 0.76, 0.13], [0.6, 0, Math.PI * 1.45]);
  const disco = at(cyl(0.045, 0.045, 0.03, mat(C.metal, { metal: 0.8, rough: 0.2 })), [0.13, 0.62, 0.22], [Math.PI / 2, 0, 0]);
  const cabeca = grp(
    sph(0.36, pele),
    at(sph(0.38, cabelo), [0, 0.08, -0.05], [0, 0, 0], [1.02, 0.92, 0.98]),
    at(sph(0.3, pele), [0, -0.04, 0.12], [0, 0, 0], [1, 1, 0.9]),
    at(sph(0.17, cabelo), [0, 0.12, -0.38], [0, 0, 0], [0.9, 1.1, 1]),
    at(cap(0.1, 0.22, cabelo), [0, -0.12, -0.46], [0.4, 0, 0]),
    at(sph(0.06, mat(C.vermelho, { gloss: true })), [0, 0.22, -0.33]),
    at(rbox(0.5, 0.12, 0.2, 0.06, cabelo), [-0.06, 0.24, 0.24], [0.5, 0, 0.25]),
    at(eye(0.055, 0x3a6a3a), [-0.12, -0.0, 0.36]),
    at(eye(0.055, 0x3a6a3a), [0.12, -0.0, 0.36]),
    boca('feliz', -0.14, 0.38, 0.05),
    ...bochechas(0.055, -0.09, 0.33, 0.21),
    at(sph(0.04, pele), [0, -0.06, 0.42]),
  );
  return grp(corpo, blusa, ...pernas, ...sapatos, ...bracos, ...maos, esteto, disco, at(cabeca, [0, 1.15, 0]));
}

export const PERSONAGENS: Record<string, (h?: Humor) => THREE.Object3D> = { cao, gato, coelho };
