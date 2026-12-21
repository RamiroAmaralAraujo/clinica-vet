// Cadeia "Curativos": 8 modelos, do algodão ao kit de sutura.
import * as THREE from 'three';
import { C, at, cap, crossShape, cyl, extrude, grp, lathe, mat, rbox, sph, torus } from './kit';

const pano = () => mat(C.branco, { rough: 0.85 });

/** Nv1 Algodão: nuvenzinha fofa de bolas brancas. */
export function algodao() {
  const m = mat(0xfbfaf7, { rough: 0.9 });
  const pote = lathe([[0, 0], [0.5, 0], [0.55, 0.05], [0.56, 0.2], [0.5, 0.22], [0.48, 0.08], [0, 0.08]], mat(C.azul, { rough: 0.3, gloss: true }));
  const g = grp(
    pote,
    at(sph(0.26, m), [0, 0.32, 0]),
    at(sph(0.22, m), [-0.26, 0.24, 0.05]),
    at(sph(0.22, m), [0.26, 0.24, -0.02]),
    at(sph(0.2, m), [0.05, 0.22, 0.26]),
    at(sph(0.19, m), [-0.08, 0.22, -0.26]),
    at(sph(0.17, m), [0.1, 0.5, 0.05]),
  );
  return g;
}

/** Nv2 Gaze: duas compressas dobradas, com faixa azul. */
export function gaze() {
  const pacote = at(rbox(0.9, 0.16, 0.9, 0.06, mat(0xe8f4ff, { rough: 0.4, gloss: true })), [0, 0.08, 0]);
  const faixa = at(rbox(0.92, 0.17, 0.22, 0.04, mat(C.azul, { rough: 0.35, gloss: true })), [0, 0.085, 0.2]);
  const cruz = at(extrude(crossShape(0.26), 0.02, mat(C.vermelho, { gloss: true }), 0.01), [-0.18, 0.18, -0.15], [-Math.PI / 2, 0, 0]);
  const dobra = at(rbox(0.7, 0.1, 0.6, 0.04, pano()), [0.12, 0.2, -0.05], [0, 0.35, 0.12]);
  const dobra2 = at(rbox(0.62, 0.08, 0.5, 0.035, pano()), [0.1, 0.29, -0.02], [0, 0.6, 0.05]);
  return grp(pacote, faixa, cruz, dobra, dobra2);
}

/** Nv3 Esparadrapo: rolo deitado com miolo de papelão e ponta solta. */
export function esparadrapo() {
  const fita = lathe([[0.24, 0], [0.47, 0], [0.5, 0.03], [0.5, 0.33], [0.47, 0.36], [0.24, 0.36], [0.24, 0]], mat(C.creme, { rough: 0.55 }));
  const miolo = lathe([[0.2, 0], [0.245, 0], [0.245, 0.37], [0.2, 0.37], [0.2, 0]], mat(C.papelao, { rough: 0.8 }));
  const ponta = at(rbox(0.32, 0.36, 0.03, 0.01, mat(C.creme, { rough: 0.55 })), [0.55, 0.18, 0.18], [0, -0.5, 0]);
  return grp(fita, miolo, ponta);
}

/** Nv4 Curativo adesivo: tira bege com almofada e furinhos. */
export function curativoAdesivo() {
  const pele = mat(0xf2b085, { rough: 0.5, gloss: true });
  const g = grp(
    rbox(1.2, 0.07, 0.42, 0.035, pele),
    at(rbox(0.42, 0.06, 0.34, 0.03, mat(0xffe6cf, { rough: 0.9 })), [0, 0.05, 0]),
  );
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = sx * (0.32 + (i % 3) * 0.1);
      const z = (Math.floor(i / 3) - 0.5) * 0.14;
      g.add(at(sph(0.018, mat(0xc98560)), [x, 0.035, z]));
    }
  }
  g.rotation.set(0.25, 0.5, 0.15);
  g.position.y = 0.25;
  return g;
}

/** Nv5 Atadura: rolo branco deitado com listra vermelha e ponta desenrolada. */
export function atadura() {
  const rolo = at(cyl(0.34, 0.34, 0.8, mat(C.branco, { rough: 0.8 })), [0, 0.34, 0], [0, 0, Math.PI / 2]);
  const listra1 = at(cyl(0.345, 0.345, 0.07, mat(C.vermelho, { rough: 0.6 })), [-0.25, 0.34, 0], [0, 0, Math.PI / 2]);
  const listra2 = at(cyl(0.345, 0.345, 0.07, mat(C.vermelho, { rough: 0.6 })), [0.25, 0.34, 0], [0, 0, Math.PI / 2]);
  const furo = at(cyl(0.1, 0.1, 0.82, mat(0xd8d8d0, { rough: 0.9 })), [0, 0.34, 0], [0, 0, Math.PI / 2]);
  const ponta = at(rbox(0.8, 0.025, 0.55, 0.01, mat(C.branco, { rough: 0.8 })), [0, 0.015, 0.42]);
  const tiras = [-0.25, 0.25].map((x) => at(rbox(0.07, 0.03, 0.55, 0.01, mat(C.vermelho, { rough: 0.6 })), [x, 0.018, 0.42]));
  return grp(rolo, listra1, listra2, furo, ponta, ...tiras);
}

/** Nv6 Tala: duas réguas de madeira com tiras de velcro. */
export function tala() {
  const mad = mat(C.madeira, { rough: 0.6 });
  const g = grp(
    at(rbox(0.26, 0.09, 1.25, 0.045, mad), [-0.2, 0.08, 0]),
    at(rbox(0.26, 0.09, 1.25, 0.045, mad), [0.2, 0.08, 0]),
  );
  for (const z of [-0.33, 0.33]) {
    g.add(at(rbox(0.72, 0.13, 0.16, 0.05, mat(C.branco, { rough: 0.8 })), [0, 0.09, z]));
    g.add(at(rbox(0.2, 0.135, 0.165, 0.05, mat(C.azul, { rough: 0.7 })), [0.25, 0.1, z]));
  }
  g.rotation.y = 0.9;
  return g;
}

/** Nv7 Colar elizabetano: cone translúcido azul com borda macia. */
export function colarElizabetano() {
  const plast = mat(C.azulClaro, { rough: 0.15, gloss: true, opacity: 0.78, side: THREE.DoubleSide });
  const corpo = lathe([[0.62, 0], [0.26, 0.5]], plast, 64);
  const borda = at(torus(0.62, 0.05, mat(0x5fb2f0, { rough: 0.4 })), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const gola = at(torus(0.26, 0.045, mat(C.branco, { rough: 0.8 })), [0, 0.5, 0], [Math.PI / 2, 0, 0]);
  const g = grp(corpo, borda, gola);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    g.add(at(rbox(0.1, 0.04, 0.12, 0.02, mat(C.branco)), [Math.cos(a) * 0.3, 0.47, Math.sin(a) * 0.3], [0, -a, 0]));
  }
  g.rotation.x = -0.35;
  g.position.y = 0.18;
  return g;
}

/** Nv8 Kit de sutura: maleta vermelha com cruz branca, alça e fechos dourados. */
export function kitSutura() {
  const caixa = at(rbox(1.0, 0.66, 0.62, 0.12, mat(C.vermelho, { rough: 0.35, gloss: true })), [0, 0.35, 0]);
  const tampa = at(rbox(1.03, 0.08, 0.65, 0.04, mat(C.vermelhoEsc, { rough: 0.4 })), [0, 0.5, 0]);
  const cruz = at(extrude(crossShape(0.34), 0.04, mat(C.branco, { rough: 0.3, gloss: true }), 0.015), [0, 0.32, 0.31]);
  const alca = at(torus(0.16, 0.04, mat(C.cinzaEsc, { rough: 0.4 }), Math.PI), [0, 0.68, 0]);
  const fechos = [-0.3, 0.3].map((x) => at(rbox(0.1, 0.1, 0.04, 0.02, mat(C.dourado, { metal: 0.7, rough: 0.25 })), [x, 0.5, 0.32]));
  const pes = [-0.38, 0.38].map((x) => at(cap(0.035, 0.12, mat(C.cinzaEsc)), [x, 0.03, 0], [Math.PI / 2, 0, 0]));
  return grp(caixa, tampa, cruz, alca, ...fechos, ...pes);
}

