// Cadeia "Remédios": 8 modelos, do comprimido à bolsa de soro.
import * as THREE from 'three';
import { C, at, cyl, crossShape, extrude, grp, heartShape, lathe, mat, rbox, smoothProfile, sph, torus } from './kit';

const vidro = (cor: number, op = 0.55) => mat(cor, { rough: 0.08, gloss: true, opacity: op });

/** Meia cápsula (cilindro + ponta redonda), apontando para +X. */
function meiaCapsula(r: number, len: number, m: THREE.Material) {
  const g = grp(at(cyl(r, r, len, m), [len / 2, 0, 0], [0, 0, Math.PI / 2]));
  const ponta = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
  ponta.castShadow = true;
  g.add(at(ponta, [len, 0, 0], [0, 0, -Math.PI / 2]));
  return g;
}

/** Nv1 Comprimido: cápsula vermelha e branca. */
export function comprimido() {
  const g = grp(
    meiaCapsula(0.2, 0.32, mat(C.vermelho, { rough: 0.25, gloss: true })),
    at(meiaCapsula(0.2, 0.32, mat(C.branco, { rough: 0.25, gloss: true })), [0, 0, 0], [0, Math.PI, 0]),
  );
  g.rotation.set(0, 0.6, 0.35);
  g.position.y = 0.3;
  return g;
}

/** Nv2 Cartela de comprimidos: base prateada com bolhas e pílulas azuis. */
export function cartela() {
  const g = grp(rbox(1.0, 0.06, 0.66, 0.03, mat(C.azul, { rough: 0.3, gloss: true })), at(rbox(0.9, 0.01, 0.56, 0.02, mat(C.metal, { metal: 0.7, rough: 0.25 })), [0, 0.03, 0]));
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const x = -0.33 + i * 0.22;
      const z = -0.14 + j * 0.28;
      g.add(at(sph(0.09, vidro(0xffffff, 0.45)), [x, 0.03, z], [0, 0, 0], [1, 0.6, 1]));
      if (!(i === 3 && j === 1)) g.add(at(sph(0.065, mat(i % 2 ? C.vermelho : C.dourado, { rough: 0.3, gloss: true })), [x, 0.04, z], [0, 0, 0], [1, 0.55, 1]));
    }
  }
  g.rotation.set(0.75, 0.3, 0);
  g.position.y = 0.35;
  return g;
}

/** Nv3 Gotas: frasco conta-gotas âmbar com bulbo de borracha. */
export function gotas() {
  const corpo = lathe(smoothProfile([[0, 0], [0.24, 0.01], [0.27, 0.1], [0.27, 0.42], [0.18, 0.52], [0.1, 0.56], [0, 0.56]]), vidro(C.ambar, 0.85));
  const liquido = lathe(smoothProfile([[0, 0.02], [0.22, 0.03], [0.245, 0.1], [0.245, 0.33], [0, 0.33]]), mat(0x9b4a12, { rough: 0.2 }));
  const tampa = at(cyl(0.12, 0.12, 0.14, mat(C.branco, { rough: 0.4 })), [0, 0.63, 0]);
  const bulbo = at(sph(0.11, mat(C.vermelho, { rough: 0.35, gloss: true })), [0, 0.78, 0], [0, 0, 0], [1, 1.25, 1]);
  const rotulo = at(cyl(0.275, 0.275, 0.18, mat(C.branco, { rough: 0.7 }), 48), [0, 0.24, 0]);
  const gota = at(extrude(heartShape(0.16), 0.02, mat(C.azul)), [0, 0.24, 0.28]);
  return grp(corpo, liquido, rotulo, gota, tampa, bulbo);
}

/** Nv4 Xarope: garrafa âmbar com tampa vermelha e rótulo com cruz. */
export function xarope() {
  const corpo = lathe(smoothProfile([[0, 0], [0.3, 0.01], [0.33, 0.1], [0.33, 0.6], [0.2, 0.78], [0.13, 0.84], [0.13, 0.92], [0, 0.92]]), vidro(0xd0732c, 0.9));
  const rotulo = at(cyl(0.335, 0.335, 0.3, mat(C.creme, { rough: 0.6 }), 48), [0, 0.33, 0]);
  const cruz = at(extrude(crossShape(0.18), 0.02, mat(C.vermelho), 0.01), [0, 0.33, 0.34]);
  const tampa = at(cyl(0.17, 0.17, 0.16, mat(C.vermelho, { rough: 0.3, gloss: true })), [0, 0.98, 0]);
  const copinho = at(lathe([[0.1, 0], [0.13, 0.13], [0.125, 0.13], [0.095, 0.005], [0, 0.005]], vidro(0xffffff, 0.6)), [0.36, 0, 0.18]);
  return grp(corpo, rotulo, cruz, tampa, copinho);
}

/** Nv5 Pomada: bisnaga deitada com tampa e faixa verde. */
export function pomada() {
  const tubo = at(cyl(0.2, 0.16, 0.8, mat(C.branco, { rough: 0.3, gloss: true })), [0, 0, 0], [0, 0, Math.PI / 2]);
  const faixa = at(cyl(0.205, 0.19, 0.25, mat(C.verde, { rough: 0.35, gloss: true })), [0.05, 0, 0], [0, 0, Math.PI / 2]);
  const fim = at(rbox(0.12, 0.04, 0.46, 0.02, mat(C.branco, { rough: 0.3 })), [-0.44, 0, 0]);
  const bico = at(cyl(0.08, 0.1, 0.08, mat(C.metal, { metal: 0.5, rough: 0.3 })), [0.43, 0, 0], [0, 0, Math.PI / 2]);
  const tampa = at(cyl(0.11, 0.11, 0.16, mat(C.verdeEsc, { rough: 0.35 })), [0.54, 0, 0], [0, 0, Math.PI / 2]);
  const g = grp(tubo, faixa, fim, bico, tampa);
  g.rotation.set(0, 0.55, 0.12);
  g.position.y = 0.22;
  return g;
}

/** Nv6 Seringa: corpo transparente com líquido verde, êmbolo e agulha. */
export function seringa() {
  const corpo = at(cyl(0.12, 0.12, 0.72, vidro(0xffffff, 0.4)), [0, 0, 0], [0, 0, Math.PI / 2]);
  const liquido = at(cyl(0.1, 0.1, 0.42, mat(C.verde, { rough: 0.2, opacity: 0.85 })), [0.12, 0, 0], [0, 0, Math.PI / 2]);
  const aba = at(rbox(0.05, 0.42, 0.18, 0.02, mat(C.branco)), [-0.36, 0, 0]);
  const haste = at(cyl(0.035, 0.035, 0.34, mat(C.branco)), [-0.5, 0, 0], [0, 0, Math.PI / 2]);
  const botao = at(cyl(0.13, 0.13, 0.04, mat(C.branco)), [-0.68, 0, 0], [0, 0, Math.PI / 2]);
  const bico = at(cyl(0.035, 0.07, 0.1, mat(C.branco)), [0.41, 0, 0], [0, 0, -Math.PI / 2]);
  const agulha = at(cyl(0.012, 0.012, 0.32, mat(C.metal, { metal: 0.9, rough: 0.15 })), [0.6, 0, 0], [0, 0, Math.PI / 2]);
  const g = grp(corpo, liquido, aba, haste, botao, bico, agulha);
  for (let i = 0; i < 5; i++) g.add(at(rbox(0.012, 0.06, 0.012, 0.005, mat(C.cinzaEsc)), [-0.2 + i * 0.12, 0.1, 0.07]));
  g.rotation.set(0, 0.6, 0.35);
  g.position.y = 0.3;
  return g;
}

/** Nv7 Vacina: frasco com líquido roxo, tampa de alumínio e coração. */
export function vacina() {
  const corpo = lathe(smoothProfile([[0, 0], [0.24, 0.01], [0.26, 0.08], [0.26, 0.5], [0.15, 0.62], [0.13, 0.66], [0, 0.66]]), vidro(0xffffff, 0.5));
  const liquido = lathe(smoothProfile([[0, 0.02], [0.22, 0.03], [0.235, 0.08], [0.235, 0.36], [0, 0.36]]), mat(C.roxo, { rough: 0.15, gloss: true }));
  const anel = at(cyl(0.16, 0.16, 0.1, mat(C.metal, { metal: 0.85, rough: 0.2 })), [0, 0.7, 0]);
  const borracha = at(cyl(0.12, 0.13, 0.06, mat(C.roxo, { rough: 0.5 })), [0, 0.77, 0]);
  const rotulo = at(cyl(0.265, 0.265, 0.16, mat(C.branco, { rough: 0.6 }), 48), [0, 0.22, 0]);
  const coracao = at(extrude(heartShape(0.13), 0.02, mat(C.vermelho)), [0, 0.22, 0.27]);
  const g = grp(corpo, liquido, rotulo, coracao, anel, borracha);
  g.scale.setScalar(1.15);
  return g;
}

/** Nv8 Bolsa de soro: bolsa transparente com soro azul, alça e equipo. */
export function bolsaSoro() {
  const bolsa = at(rbox(0.66, 0.9, 0.2, 0.09, vidro(0xffffff, 0.5)), [0, 0.6, 0]);
  const soro = at(rbox(0.58, 0.56, 0.15, 0.06, mat(0x3fa8f5, { rough: 0.1, gloss: true, opacity: 0.9 })), [0, 0.45, 0]);
  const rotulo = at(rbox(0.4, 0.26, 0.01, 0.02, mat(C.branco)), [0, 0.66, 0.105]);
  const cruz = at(extrude(crossShape(0.12), 0.01, mat(C.vermelho), 0.005), [0, 0.68, 0.115]);
  const alca = at(torus(0.07, 0.025, mat(C.branco)), [0, 1.1, 0]);
  const saida = at(cyl(0.035, 0.035, 0.18, mat(C.branco)), [0, 0.08, 0]);
  const tubo = at(torus(0.18, 0.018, vidro(0xffffff, 0.7), Math.PI * 1.2), [0.18, 0.02, 0], [Math.PI / 2, 0, Math.PI]);
  const g = grp(bolsa, soro, rotulo, cruz, alca, saida, tubo);
  g.rotation.set(-0.15, 0, 0.12);
  return g;
}
