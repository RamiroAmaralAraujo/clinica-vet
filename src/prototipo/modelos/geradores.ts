// Geradores: móveis que, ao serem tocados, soltam itens de nível 1 ou 2.
import { C, at, cap, crossShape, cyl, extrude, grp, lathe, mat, rbox, sph } from './kit';
import { atadura } from './curativos';
import { osso } from './petshop';

/** Armário de curativos: armário branco com cruz vermelha e rolo em cima. */
export function armarioCurativos() {
  const corpo = at(rbox(0.86, 0.95, 0.55, 0.08, mat(C.branco, { rough: 0.35, gloss: true })), [0, 0.55, 0]);
  const g = grp(corpo);
  for (const x of [-0.21, 0.21]) {
    g.add(at(rbox(0.38, 0.82, 0.04, 0.04, mat(0xeef3f7, { rough: 0.35 })), [x, 0.55, 0.28]));
    g.add(at(cap(0.02, 0.12, mat(C.cinzaEsc, { metal: 0.6, rough: 0.3 })), [x > 0 ? 0.05 : -0.05, 0.55, 0.31]));
  }
  g.add(at(extrude(crossShape(0.32), 0.03, mat(C.vermelho, { rough: 0.3, gloss: true }), 0.012), [0, 0.8, 0.31]));
  for (const x of [-0.35, 0.35]) g.add(at(cyl(0.04, 0.03, 0.1, mat(C.cinzaEsc)), [x, 0.05, 0.18]));
  g.add(at(atadura(), [0.05, 1.03, 0], [0, 0.3, 0], 0.4));
  return g;
}

/** Farmácia: estante de madeira com frascos coloridos. */
export function farmacia() {
  const mad = mat(C.madeira, { rough: 0.55 });
  const g = grp(
    at(rbox(0.95, 1.05, 0.08, 0.03, mat(C.madeiraEsc, { rough: 0.6 })), [0, 0.55, -0.24]),
    at(rbox(0.08, 1.05, 0.55, 0.03, mad), [-0.45, 0.55, 0]),
    at(rbox(0.08, 1.05, 0.55, 0.03, mad), [0.45, 0.55, 0]),
  );
  for (const y of [0.06, 0.5, 1.05]) g.add(at(rbox(0.98, 0.07, 0.58, 0.03, mad), [0, y, 0]));
  const cores = [C.vermelho, C.azul, C.verde, C.roxo, C.ambar, C.azul];
  cores.forEach((c, i) => {
    const prat = i < 3 ? 0.1 : 0.54;
    const x = -0.26 + (i % 3) * 0.26;
    const fr = lathe([[0, 0], [0.09, 0], [0.1, 0.04], [0.1, 0.2], [0.05, 0.27], [0, 0.27]], mat(c, { rough: 0.12, gloss: true, opacity: 0.9 }));
    g.add(at(fr, [x, prat, 0.04 + (i % 2) * 0.05]));
    g.add(at(cyl(0.05, 0.05, 0.06, mat(C.branco)), [x, prat + 0.3, 0.04 + (i % 2) * 0.05]));
  });
  g.add(at(rbox(0.56, 0.16, 0.04, 0.04, mat(C.verde, { rough: 0.4, gloss: true })), [0, 1.2, 0.05]));
  g.add(at(extrude(crossShape(0.12), 0.015, mat(C.branco), 0.008), [0, 1.2, 0.08]));
  return g;
}

/** Prateleira do pet shop: estante verde com sacos, bolas e ossos. */
export function prateleiraPetshop() {
  const verde = mat(0x5cc489, { rough: 0.5 });
  const g = grp(
    at(rbox(0.95, 0.95, 0.08, 0.03, mat(0x3fa56c, { rough: 0.6 })), [0, 0.5, -0.24]),
    at(rbox(0.08, 0.95, 0.55, 0.03, verde), [-0.45, 0.5, 0]),
    at(rbox(0.08, 0.95, 0.55, 0.03, verde), [0.45, 0.5, 0]),
  );
  for (const y of [0.06, 0.48, 0.95]) g.add(at(rbox(0.98, 0.07, 0.58, 0.03, verde), [0, y, 0]));
  g.add(at(rbox(0.26, 0.32, 0.16, 0.06, mat(C.ambar, { rough: 0.45 })), [-0.22, 0.27, 0.02]));
  g.add(at(rbox(0.26, 0.28, 0.16, 0.06, mat(C.vermelho, { rough: 0.45 })), [0.12, 0.25, 0.02]));
  g.add(at(sph(0.11, mat(0xcde84a, { rough: 0.95 })), [0.3, 0.62, 0.05]));
  g.add(at(sph(0.11, mat(C.azul, { rough: 0.5 })), [0.08, 0.62, 0.1]));
  g.add(at(osso(0xf3d6a6, 0.38), [-0.22, 0.58, 0.05], [0, 0.3, 0]));
  g.add(at(rbox(0.3, 0.12, 0.2, 0.05, mat(C.roxo, { rough: 0.5 })), [0.2, 1.05, 0]));
  return g;
}
