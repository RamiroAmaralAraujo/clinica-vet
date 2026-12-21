// Cadeia "Pet shop": 8 modelos, do petisco à casinha.
import * as THREE from 'three';
import { C, at, cyl, extrude, grp, heap, heartShape, lathe, mat, paw, rbox, smoothProfile, sph, torus } from './kit';

/** Osso de petisco (usado em vários modelos). */
function osso(cor = 0xf3d6a6, s = 1) {
  const m = mat(cor, { rough: 0.55 });
  const g = grp(at(cyl(0.09, 0.09, 0.62, m), [0, 0, 0], [0, 0, Math.PI / 2]));
  for (const x of [-0.33, 0.33]) for (const z of [-0.09, 0.09]) g.add(at(sph(0.12, m), [x, 0, z]));
  g.scale.setScalar(s);
  return g;
}

/** Nv1 Petisco: ossinho. */
export function petisco() {
  const g = osso();
  g.rotation.set(0.2, 0.5, 0.15);
  g.position.y = 0.16;
  g.scale.setScalar(1.2);
  return g;
}

/** Nv2 Saquinho de ração: sacola laranja com pata e grãos caídos. */
export function saquinho() {
  const corpo = at(rbox(0.62, 0.8, 0.32, 0.12, mat(C.ambar, { rough: 0.45, gloss: true })), [0, 0.4, 0]);
  const dobra = at(rbox(0.64, 0.1, 0.18, 0.04, mat(0xd8792a, { rough: 0.5 })), [0, 0.84, 0]);
  const janela = at(rbox(0.36, 0.3, 0.02, 0.06, mat(C.creme, { rough: 0.6 })), [0, 0.42, 0.16]);
  const pata = at(paw(0.42, mat(C.marrom, { rough: 0.5 })), [0, 0.42, 0.175]);
  const graos = at(heap(7, 0.15, 0.05, 0.045, [0x9b5a2a, 0x7c4520]), [0.3, 0.02, 0.3]);
  return grp(corpo, dobra, janela, pata, graos);
}

/** Nv3 Pote de ração: tigela vermelha cheia, com coração. */
export function poteRacao() {
  const pote = lathe(smoothProfile([[0, 0], [0.52, 0], [0.55, 0.04], [0.48, 0.34], [0.44, 0.36], [0.4, 0.33], [0.42, 0.1], [0, 0.1]]), mat(C.vermelho, { rough: 0.3, gloss: true }));
  const racao = at(heap(42, 0.38, 0.18, 0.06, [0x9b5a2a, 0x7c4520, 0xb86d34]), [0, 0.28, 0]);
  const coracao = at(extrude(heartShape(0.18), 0.02, mat(C.branco)), [0, 0.18, 0.47], [-0.25, 0, 0]);
  return grp(pote, racao, coracao);
}

/** Nv4 Bolinha: bola de tênis verde-limão com costura branca. */
export function bolinha() {
  const bola = at(sph(0.4, mat(0xcde84a, { rough: 0.95 })), [0, 0.4, 0]);
  const c1 = at(torus(0.4, 0.025, mat(C.branco, { rough: 0.8 })), [0, 0.4, 0], [0.5, 0.3, 0.9]);
  return grp(bola, c1);
}

/** Nv5 Coleira: coleira roxa com fivela e plaquinha dourada. */
export function coleira() {
  const fita = at(torus(0.4, 0.075, mat(C.roxo, { rough: 0.4, gloss: true })), [0, 0.18, 0], [Math.PI / 2 - 0.35, 0, 0], [1, 1, 0.75]);
  const fivela = at(rbox(0.16, 0.2, 0.08, 0.03, mat(C.metal, { metal: 0.8, rough: 0.2 })), [0.4, 0.2, -0.05], [0.3, Math.PI / 2, 0]);
  const argola = at(torus(0.06, 0.015, mat(C.dourado, { metal: 0.8, rough: 0.2 })), [0, 0.06, 0.42], [0, 0, 0]);
  const plaquinha = at(extrude(heartShape(0.24), 0.025, mat(C.dourado, { metal: 0.8, rough: 0.2 })), [0, -0.06, 0.46], [-0.4, 0, 0]);
  const g = grp(fita, fivela, argola, plaquinha);
  g.position.y = 0.16;
  return g;
}

/** Nv6 Caminha: cama redonda azul com almofada e ossinho. */
export function caminha() {
  const borda = at(torus(0.48, 0.19, mat(C.azul, { rough: 0.8 })), [0, 0.2, 0], [Math.PI / 2, 0, 0], [1, 1, 1.1]);
  const base = at(cyl(0.52, 0.55, 0.14, mat(0x3a7fd0, { rough: 0.8 })), [0, 0.07, 0]);
  const almofada = at(sph(0.42, mat(C.creme, { rough: 0.95 })), [0, 0.16, 0], [0, 0, 0], [1, 0.25, 1]);
  const brinquedo = at(osso(0xffffff, 0.45), [0.05, 0.27, 0.05], [0, 0.8, 0]);
  return grp(base, borda, almofada, brinquedo);
}

/** Nv7 Arranhador: poste de corda com plataformas e bolinha pendurada. */
export function arranhador() {
  const carpete = mat(0xb48ce8, { rough: 0.95 });
  const corda = mat(0xe0bc84, { rough: 0.9 });
  const base = at(rbox(0.9, 0.12, 0.9, 0.05, carpete), [0, 0.06, 0]);
  const poste = at(cyl(0.13, 0.13, 0.8, corda), [0, 0.52, 0]);
  const g = grp(base, poste);
  for (let i = 0; i < 9; i++) g.add(at(torus(0.13, 0.018, mat(0xc99d62, { rough: 0.9 })), [0, 0.16 + i * 0.09, 0], [Math.PI / 2, 0, 0]));
  g.add(at(rbox(0.62, 0.1, 0.62, 0.05, carpete), [0, 0.95, 0]));
  g.add(at(cyl(0.008, 0.008, 0.3, mat(C.cinzaEsc)), [0.25, 0.77, 0.25]));
  g.add(at(sph(0.08, mat(C.vermelho, { rough: 0.6 })), [0.25, 0.6, 0.25]));
  return g;
}

/** Nv8 Casinha: casinha de madeira com telhado, porta em arco e plaquinha. */
export function casinha() {
  const parede = mat(0xf07a5a, { rough: 0.55 });
  const telhado = mat(0x4b6fd6, { rough: 0.45, gloss: true });
  const corpo = at(rbox(0.9, 0.62, 0.8, 0.06, parede), [0, 0.31, 0]);
  const frente = new THREE.Shape();
  frente.moveTo(-0.45, 0);
  frente.lineTo(0.45, 0);
  frente.lineTo(0, 0.36);
  frente.closePath();
  const empena = at(extrude(frente, 0.72, parede, 0.03), [0, 0.74, 0]);
  const t1 = at(rbox(0.66, 0.07, 1.0, 0.03, telhado), [-0.23, 0.82, 0], [0, 0, 0.68]);
  const t2 = at(rbox(0.66, 0.07, 1.0, 0.03, telhado), [0.23, 0.82, 0], [0, 0, -0.68]);
  const arco = new THREE.Shape();
  arco.moveTo(-0.16, 0);
  arco.lineTo(0.16, 0);
  arco.lineTo(0.16, 0.24);
  arco.absarc(0, 0.24, 0.16, 0, Math.PI, false);
  arco.closePath();
  const porta = at(extrude(arco, 0.02, mat(0x4a2a1c, { rough: 0.9 }), 0.01), [0, 0.2, 0.4]);
  const placa = at(rbox(0.28, 0.1, 0.03, 0.02, mat(C.creme)), [0, 0.52, 0.41]);
  const osso1 = at(osso(0xffffff, 0.3), [0, 0.52, 0.44]);
  const pote = at(lathe([[0, 0], [0.13, 0], [0.12, 0.08], [0, 0.08]], mat(C.vermelho, { rough: 0.3, gloss: true })), [0.4, 0, 0.5]);
  return grp(corpo, empena, t1, t2, porta, placa, osso1, pote);
}

// Elementos reaproveitados pelo cenário.
export { osso };
