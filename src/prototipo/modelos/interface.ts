// Ícones 3D da interface: moeda, energia, gema, estrela, maleta.
import * as THREE from 'three';
import { C, at, crossShape, cyl, extrude, grp, mat, paw, rbox, torus } from './kit';

/** Moeda dourada com pata em relevo. */
export function moeda() {
  const ouro = mat(C.dourado, { metal: 0.75, rough: 0.22 });
  const g = grp(
    at(cyl(0.5, 0.5, 0.14, ouro, 48), [0, 0, 0], [Math.PI / 2, 0, 0]),
    at(torus(0.44, 0.035, mat(0xffe07a, { metal: 0.7, rough: 0.2 })), [0, 0, 0.07]),
    at(paw(0.62, mat(0xe6a316, { metal: 0.7, rough: 0.25 })), [0, 0.02, 0.06]),
  );
  g.rotation.set(-0.15, 0.35, 0);
  g.position.y = 0.5;
  return g;
}

/** Raio de energia. */
export function energia() {
  const s = new THREE.Shape();
  s.moveTo(0.12, 0.55);
  s.lineTo(-0.3, -0.05);
  s.lineTo(-0.02, -0.05);
  s.lineTo(-0.14, -0.55);
  s.lineTo(0.3, 0.08);
  s.lineTo(0.02, 0.08);
  s.closePath();
  const g = grp(extrude(s, 0.14, mat(0xffb800, { rough: 0.2, gloss: true }), 0.04));
  g.rotation.set(-0.1, 0.3, 0);
  g.position.y = 0.6;
  return g;
}

/** Gema roxa lapidada. */
export function gema() {
  const geo = new THREE.OctahedronGeometry(0.5, 0);
  geo.scale(0.9, 1.25, 0.9);
  const g = grp(new THREE.Mesh(geo, mat(C.roxo, { rough: 0.1, gloss: true, metal: 0.1 })));
  (g.children[0] as THREE.Mesh).castShadow = true;
  g.rotation.set(0, 0.4, 0);
  g.position.y = 0.65;
  return g;
}

/** Estrela de experiência. */
export function estrela() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.22 : 0.52;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = grp(extrude(s, 0.12, mat(0xffc21a, { rough: 0.2, gloss: true }), 0.06));
  g.rotation.set(-0.1, 0.3, 0);
  g.position.y = 0.55;
  return g;
}

/** Maleta de veterinário (botão do inventário). */
export function maleta() {
  return grp(
    at(rbox(1.0, 0.7, 0.5, 0.14, mat(0x7a4a2a, { rough: 0.45, gloss: true })), [0, 0.36, 0]),
    at(torus(0.18, 0.045, mat(0x4a2a1c), Math.PI), [0, 0.72, 0]),
    at(extrude(crossShape(0.3), 0.03, mat(C.branco, { gloss: true }), 0.012), [0, 0.38, 0.26]),
    at(rbox(1.02, 0.06, 0.52, 0.03, mat(C.dourado, { metal: 0.7, rough: 0.25 })), [0, 0.56, 0]),
  );
}
