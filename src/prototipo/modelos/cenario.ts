// Peças do cenário da clínica (vista isométrica). Cada peça é um modelo separado.
import * as THREE from 'three';
import { C, at, cone, crossShape, cyl, extrude, grp, heartShape, mat, paw, rbox, sph, torus } from './kit';

function rnd(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Árvore: tronco e copa feita de bolas verdes. */
export function arvore(seed = 3) {
  const r = rnd(seed);
  const g = grp(at(cyl(0.12, 0.16, 1.0, mat(0x8a5a34, { rough: 0.8 })), [0, 0.5, 0]));
  const tons = [0x5fbf4a, 0x4aa83e, 0x7cd25a];
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 0.45;
    g.add(at(sph(0.38 + r() * 0.18, mat(tons[i % 3], { rough: 0.8 }), 20), [Math.cos(a) * d, 1.25 + r() * 0.5, Math.sin(a) * d]));
  }
  return g;
}

/** Arbusto florido (flores coloridas sobre bolas verdes). */
export function arbustoFlorido(seed = 7, w = 1) {
  const r = rnd(seed);
  const g = new THREE.Group();
  const flores = [0xff8fb1, 0xffd24a, 0xffffff, 0xff6f61, 0xc89bff];
  for (let i = 0; i < 5; i++) g.add(at(sph(0.3 + r() * 0.1, mat(0x4aa83e, { rough: 0.85 }), 16), [(r() - 0.5) * w, 0.25 + r() * 0.15, (r() - 0.5) * 0.5]));
  for (let i = 0; i < 22; i++) {
    const f = at(sph(0.07, mat(flores[Math.floor(r() * flores.length)], { rough: 0.6 }), 10), [(r() - 0.5) * w * 1.1, 0.35 + r() * 0.3, (r() - 0.5) * 0.6 + 0.12]);
    g.add(f);
  }
  return g;
}

/** Floreira de janela. */
export function floreira(w = 1.2) {
  return grp(at(rbox(w, 0.22, 0.3, 0.05, mat(C.madeira, { rough: 0.6 })), [0, 0.11, 0]), at(arbustoFlorido(11, w * 0.8), [0, 0.05, 0], [0, 0, 0], [1, 0.6, 0.6]));
}

/** Banco de praça. */
export function banco() {
  const mad = mat(0xe08a4a, { rough: 0.6 });
  const ferro = mat(0x3a3f4a, { rough: 0.4, metal: 0.5 });
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) g.add(at(rbox(1.3, 0.06, 0.13, 0.03, mad), [0, 0.42, -0.15 + i * 0.15]));
  for (let i = 0; i < 2; i++) g.add(at(rbox(1.3, 0.13, 0.05, 0.03, mad), [0, 0.62 + i * 0.17, -0.27], [-0.15, 0, 0]));
  for (const x of [-0.55, 0.55]) {
    g.add(at(rbox(0.06, 0.42, 0.06, 0.02, ferro), [x, 0.21, 0.12]));
    g.add(at(rbox(0.06, 0.8, 0.06, 0.02, ferro), [x, 0.4, -0.25]));
  }
  return g;
}

/** Poste de luz com lâmpada acesa. */
export function poste() {
  const ferro = mat(0x2f3a4a, { rough: 0.35, metal: 0.5 });
  return grp(
    at(cyl(0.14, 0.18, 0.15, ferro), [0, 0.07, 0]),
    at(cyl(0.05, 0.06, 2.0, ferro), [0, 1.1, 0]),
    at(sph(0.17, mat(0xfff2b0, { emissive: 0xffd36a, rough: 0.2 })), [0, 2.2, 0]),
    at(cone(0.24, 0.16, ferro), [0, 2.42, 0]),
  );
}

/** Cone de obra. */
export function coneObra() {
  return grp(
    at(rbox(0.36, 0.04, 0.36, 0.02, mat(0xff7a2a)), [0, 0.02, 0]),
    at(cone(0.15, 0.5, mat(0xff7a2a, { rough: 0.4, gloss: true })), [0, 0.27, 0]),
    at(cyl(0.085, 0.115, 0.1, mat(C.branco, { rough: 0.4 })), [0, 0.27, 0]),
  );
}

/** Pilha de caixas e entulho coberta por lona (área a reformar). */
export function entulho() {
  const pap = mat(C.papelao, { rough: 0.8 });
  const g = grp(
    at(rbox(0.6, 0.45, 0.5, 0.04, pap), [-0.3, 0.22, 0.1], [0, 0.2, 0]),
    at(rbox(0.45, 0.35, 0.45, 0.04, pap), [0.3, 0.17, 0.25], [0, -0.3, 0]),
    at(rbox(0.5, 0.4, 0.45, 0.04, mat(0xc4945a, { rough: 0.8 })), [-0.2, 0.65, 0.05], [0, -0.1, 0]),
    at(sph(0.6, mat(0x9a8a6a, { rough: 0.95 })), [0.35, 0.25, -0.35], [0, 0, 0], [1.2, 0.8, 1]),
    at(rbox(0.9, 0.08, 0.2, 0.03, mat(0x8a6a4a)), [0.1, 0.05, 0.6], [0, 0.6, 0.1]),
  );
  for (const [x, z] of [[-0.5, -0.4], [0.75, 0.3]]) g.add(at(rbox(0.25, 0.25, 0.25, 0.03, mat(0x9b7b55, { rough: 0.8 })), [x, 0.12, z], [0, 0.5, 0]));
  return g;
}

/** Fita de isolamento entre dois cones. */
export function isolamento(len = 2.2) {
  const g = grp(at(coneObra(), [-len / 2, 0, 0]), at(coneObra(), [len / 2, 0, 0]));
  const n = 10;
  for (let i = 0; i < n; i++) {
    g.add(at(rbox(len / n - 0.01, 0.08, 0.01, 0.005, mat(i % 2 ? 0xffd23a : 0x2a2a2a)), [-len / 2 + (i + 0.5) * (len / n), 0.42 - Math.sin((i / (n - 1)) * Math.PI) * 0.05, 0]));
  }
  return g;
}

/** Placa redonda da clínica (cruz + pata). */
export function placaClinica() {
  return grp(
    at(cyl(0.45, 0.45, 0.08, mat(C.branco, { rough: 0.3, gloss: true })), [0, 0, 0], [Math.PI / 2, 0, 0]),
    at(torus(0.45, 0.05, mat(0x2fb3a0, { rough: 0.35, gloss: true })), [0, 0, 0]),
    at(extrude(crossShape(0.42), 0.03, mat(C.vermelho, { gloss: true }), 0.015), [-0.08, 0.05, 0.06]),
    at(paw(0.38, mat(0x2fb3a0)), [0.17, -0.18, 0.05]),
  );
}

/** Toldo listrado (turquesa e branco). */
export function toldo(w = 2.4) {
  const g = new THREE.Group();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const cor = i % 2 ? C.branco : 0x2fb3a0;
    g.add(at(rbox(w / n, 0.06, 0.8, 0.02, mat(cor, { rough: 0.6 })), [-w / 2 + (i + 0.5) * (w / n), 0, 0.4], [0.45, 0, 0]));
    const aba = at(cyl(w / n / 2, w / n / 2, 0.06, mat(cor, { rough: 0.6 }), 20), [-w / 2 + (i + 0.5) * (w / n), -0.2, 0.78], [Math.PI / 2, 0, 0], [1, 1, 1]);
    g.add(aba);
  }
  return g;
}

/** Janela de vidro com moldura. */
export function janela(w = 1, h = 0.9) {
  return grp(
    rbox(w + 0.12, h + 0.12, 0.08, 0.04, mat(C.branco, { rough: 0.4 })),
    at(rbox(w, h, 0.06, 0.02, mat(0x9fd8f0, { rough: 0.05, gloss: true, metal: 0.2 })), [0, 0, 0.03]),
    at(rbox(0.05, h, 0.04, 0.01, mat(C.branco)), [0, 0, 0.06]),
    at(rbox(w, 0.05, 0.04, 0.01, mat(C.branco)), [0, 0, 0.06]),
  );
}

/** Prédio da clínica: dois andares, vitrine, porta, toldo, placa e flores. */
export function predioClinica() {
  const parede = mat(0xfff1e0, { rough: 0.7 });
  const tijolo = mat(0xd9775a, { rough: 0.75 });
  const g = grp(
    at(rbox(3.4, 1.6, 2.4, 0.06, parede), [0, 0.8, 0]),
    at(rbox(3.4, 1.4, 2.4, 0.06, tijolo), [0, 2.3, 0]),
    at(rbox(3.6, 0.16, 2.6, 0.05, mat(C.branco)), [0, 1.62, 0]),
    at(rbox(3.6, 0.2, 2.6, 0.05, mat(0x4b6fd6, { rough: 0.4, gloss: true })), [0, 3.08, 0]),
  );
  // Fachada (frente = +Z)
  g.add(at(janela(1.5, 0.9), [-0.65, 0.85, 1.21]));
  g.add(at(rbox(0.7, 1.15, 0.08, 0.04, mat(0x2fb3a0, { rough: 0.4, gloss: true })), [0.95, 0.6, 1.22]));
  g.add(at(rbox(0.5, 0.75, 0.06, 0.03, mat(0x9fd8f0, { rough: 0.05, gloss: true })), [0.95, 0.72, 1.26]));
  g.add(at(sph(0.04, mat(C.dourado, { metal: 0.8, rough: 0.2 })), [0.75, 0.55, 1.29]));
  g.add(at(toldo(3.2), [0, 1.48, 1.2]));
  g.add(at(placaClinica(), [0, 2.35, 1.27]));
  g.add(at(janela(0.8, 0.7), [-1.15, 2.3, 1.21]));
  g.add(at(janela(0.8, 0.7), [1.15, 2.3, 1.21]));
  g.add(at(floreira(0.9), [-1.15, 1.85, 1.35]));
  g.add(at(floreira(0.9), [1.15, 1.85, 1.35]));
  // Lateral (+X)
  g.add(at(janela(0.9, 0.8), [1.71, 0.85, 0.2], [0, Math.PI / 2, 0]));
  g.add(at(janela(0.9, 0.7), [1.71, 2.3, 0.2], [0, Math.PI / 2, 0]));
  // Degrau
  g.add(at(rbox(0.9, 0.08, 0.3, 0.03, mat(0xcfc6bb)), [0.95, 0.04, 1.35]));
  // Coração no telhado
  g.add(at(extrude(heartShape(0.4), 0.08, mat(C.vermelho, { gloss: true })), [1.3, 3.45, 0.6]));
  return g;
}

/** Piso de calçada: lajotas arredondadas. */
export function calcada(nx = 9, nz = 7, tam = 0.8) {
  const g = new THREE.Group();
  const tons = [0xe9e2d6, 0xdfd6c8, 0xe4dccf];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const t = at(rbox(tam - 0.04, 0.08, tam - 0.04, 0.03, mat(tons[(i * 7 + j * 3) % 3], { rough: 0.9 })), [(i - (nx - 1) / 2) * tam, -0.04, (j - (nz - 1) / 2) * tam]);
      t.castShadow = false;
      g.add(t);
    }
  }
  return g;
}

/** Rua com faixa de pedestres. */
export function rua(len = 9) {
  const g = grp(at(rbox(len, 0.06, 2.2, 0.02, mat(0x6b6f7a, { rough: 0.95 })), [0, -0.08, 0]));
  for (let i = 0; i < 6; i++) g.add(at(rbox(0.22, 0.02, 1.5, 0.01, mat(C.branco, { rough: 0.8 })), [-1.6 + i * 0.4, -0.04, 0]));
  for (let i = 0; i < 5; i++) g.add(at(rbox(0.7, 0.02, 0.1, 0.01, mat(0xffd23a)), [1.2 + i * 1.0, -0.04, 0]));
  return g;
}

/** Área de espera reformada: banco, vaso e caminha. */
export function areaEspera() {
  const vaso = grp(at(cyl(0.2, 0.16, 0.35, mat(0xe0704a, { rough: 0.5 })), [0, 0.17, 0]), at(arbustoFlorido(5, 0.4), [0, 0.25, 0], [0, 0, 0], 0.7));
  const tapete = at(cyl(0.6, 0.6, 0.03, mat(0x9fd8c8, { rough: 0.9 })), [0, 0.015, 0], [0, 0, 0], [1.4, 1, 1]);
  return grp(tapete, at(banco(), [0, 0, -0.3]), at(vaso, [1.0, 0, -0.2]), at(vaso.clone(), [-1.0, 0, -0.2]));
}
