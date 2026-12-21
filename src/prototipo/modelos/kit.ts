// Kit de construção dos modelos 3D do protótipo.
// Todos os modelos são feitos por código com formas simples e arredondadas,
// no estilo "brinquedo renderizado" (2.5D): volume suave, brilho, sombra no chão.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Obj = THREE.Object3D;

interface MatOpts {
  rough?: number;
  metal?: number;
  gloss?: boolean; // verniz de plástico (clearcoat)
  opacity?: number;
  emissive?: number;
  side?: THREE.Side;
}

const cache = new Map<string, THREE.Material>();

/** Material com cache (mesma cor e opções = mesmo material). */
export function mat(color: number, o: MatOpts = {}): THREE.MeshPhysicalMaterial {
  const key = `${color}|${JSON.stringify(o)}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.MeshPhysicalMaterial;
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: o.rough ?? 0.5,
    metalness: o.metal ?? 0,
    clearcoat: o.gloss ? 0.8 : 0,
    clearcoatRoughness: 0.25,
    transparent: o.opacity !== undefined,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissive ? 0.6 : 0,
  });
  if (o.opacity !== undefined) m.depthWrite = o.opacity > 0.8;
  cache.set(key, m);
  return m;
}

// Paleta do projeto (ver arte/GUIA-DE-ESTILO.md).
export const C = {
  branco: 0xfbfaf6,
  creme: 0xfff1d6,
  vermelho: 0xef4458,
  vermelhoEsc: 0xc22a3e,
  azul: 0x4b9df2,
  azulClaro: 0x9fd4ff,
  verde: 0x7cd23a,
  verdeEsc: 0x3f9a2a,
  ambar: 0xf2a23a,
  roxo: 0xa66cf0,
  dourado: 0xffc932,
  madeira: 0xd9a066,
  madeiraEsc: 0xa8703f,
  papelao: 0xd6a86a,
  pele: 0xffd2b0,
  marrom: 0x8a4f24,
  caramelo: 0xd98b4a,
  cinza: 0xb8c0cc,
  cinzaEsc: 0x5b6270,
  preto: 0x2a2026,
  rosa: 0xff9fb8,
  metal: 0xdfe5ee,
};

export function mesh(geo: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  me.castShadow = true;
  me.receiveShadow = true;
  return me;
}

/** Coloca posição/rotação/escala de uma vez e devolve o objeto. */
export function at<T extends Obj>(o: T, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s?: number | [number, number, number]): T {
  o.position.set(...p);
  o.rotation.set(...r);
  if (s !== undefined) {
    if (typeof s === 'number') o.scale.setScalar(s);
    else o.scale.set(...s);
  }
  return o;
}

export function grp(...children: Obj[]): THREE.Group {
  const g = new THREE.Group();
  for (const c of children) g.add(c);
  return g;
}

export const rbox = (w: number, h: number, d: number, r: number, m: THREE.Material) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) * 0.999), m);
export const cyl = (rt: number, rb: number, h: number, m: THREE.Material, seg = 32) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
export const sph = (r: number, m: THREE.Material, seg = 32) => mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m);
export const torus = (R: number, r: number, m: THREE.Material, arc = Math.PI * 2) =>
  mesh(new THREE.TorusGeometry(R, r, 20, 48, arc), m);
export const cap = (r: number, len: number, m: THREE.Material) => mesh(new THREE.CapsuleGeometry(r, len, 8, 24), m);
export const cone = (r: number, h: number, m: THREE.Material, seg = 32) => mesh(new THREE.ConeGeometry(r, h, seg), m);

/** Sólido de revolução a partir de pares [raio, altura]. */
export const lathe = (pts: [number, number][], m: THREE.Material, seg = 48) =>
  mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m);

/** Perfil arredondado: suaviza uma linha poligonal para o torno. */
export function smoothProfile(pts: [number, number][], steps = 6): [number, number][] {
  const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return curve.getPoints(pts.length * steps).map((v) => [Math.max(0, v.x), v.y] as [number, number]);
}

/** Forma extrudada com borda chanfrada (para corações, cruzes, placas). */
export function extrude(shape: THREE.Shape, depth: number, m: THREE.Material, bevel = 0.03): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 });
  geo.center();
  return mesh(geo, m);
}

export function heartShape(s = 1): THREE.Shape {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5 * s);
  h.bezierCurveTo(-0.15 * s, -0.35 * s, -0.55 * s, -0.1 * s, -0.5 * s, 0.18 * s);
  h.bezierCurveTo(-0.45 * s, 0.45 * s, -0.1 * s, 0.5 * s, 0, 0.25 * s);
  h.bezierCurveTo(0.1 * s, 0.5 * s, 0.45 * s, 0.45 * s, 0.5 * s, 0.18 * s);
  h.bezierCurveTo(0.55 * s, -0.1 * s, 0.15 * s, -0.35 * s, 0, -0.5 * s);
  return h;
}

export function crossShape(s = 1, t = 0.34): THREE.Shape {
  const a = (t * s) / 2;
  const b = s / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-a, b);
  sh.lineTo(a, b);
  sh.lineTo(a, a);
  sh.lineTo(b, a);
  sh.lineTo(b, -a);
  sh.lineTo(a, -a);
  sh.lineTo(a, -b);
  sh.lineTo(-a, -b);
  sh.lineTo(-a, -a);
  sh.lineTo(-b, -a);
  sh.lineTo(-b, a);
  sh.lineTo(-a, a);
  sh.closePath();
  return sh;
}

export function roundRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function pawShape(s = 1): THREE.Shape[] {
  const pad = new THREE.Shape();
  pad.absellipse(0, -0.12 * s, 0.22 * s, 0.18 * s, 0, Math.PI * 2, false, 0);
  const toes = [
    [-0.24, 0.12],
    [-0.08, 0.24],
    [0.08, 0.24],
    [0.24, 0.12],
  ].map(([x, y]) => {
    const t = new THREE.Shape();
    t.absellipse(x * s, y * s, 0.075 * s, 0.09 * s, 0, Math.PI * 2, false, 0);
    return t;
  });
  return [pad, ...toes];
}

/** Pata em relevo (grupo de peças extrudadas), virada para +Z. */
export function paw(s: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const sh of pawShape(s)) {
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
    g.add(mesh(geo, m));
  }
  return g;
}

/** Olho brilhante de personagem: bola escura + dois brilhos. */
export function eye(r: number, iris = C.preto): THREE.Group {
  const g = grp(sph(r, mat(iris, { rough: 0.15, gloss: true })));
  g.add(at(sph(r * 0.32, mat(0xffffff, { rough: 0.1, emissive: 0xffffff })), [-r * 0.32, r * 0.35, r * 0.8]));
  g.add(at(sph(r * 0.15, mat(0xffffff, { rough: 0.1, emissive: 0xffffff })), [r * 0.35, -r * 0.3, r * 0.85]));
  g.scale.set(1, 1.15, 0.6);
  return g;
}

/** Espalha bolinhas (ração, algodão...) num monte arredondado. */
export function heap(n: number, radius: number, height: number, r: number, colors: number[], seed = 1): THREE.Group {
  const g = new THREE.Group();
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * radius;
    const y = height * (1 - (d / radius) ** 2) * (0.6 + rnd() * 0.4);
    const c = colors[Math.floor(rnd() * colors.length)];
    const k = sph(r * (0.8 + rnd() * 0.4), mat(c, { rough: 0.7 }), 12);
    at(k, [Math.cos(a) * d, y, Math.sin(a) * d], [rnd(), rnd(), rnd()], [1, 0.8, 1]);
    g.add(k);
  }
  return g;
}
