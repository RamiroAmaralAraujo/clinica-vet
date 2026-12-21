// "Estúdio": renderiza os modelos 3D com luz suave e sombra no chão.
// Usa um único WebGL (o iPhone limita quantos podem existir) para:
//  - gerar os ícones 2.5D dos itens (imagem PNG com fundo transparente);
//  - mostrar um modelo girando ao vivo (pop-up de item novo e galeria).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let palco: THREE.Group;
let chao: THREE.Mesh;
let luz: THREE.DirectionalLight;

function init() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  scene.add(new THREE.HemisphereLight(0xfff6e8, 0xb9c6e0, 0.9));
  luz = new THREE.DirectionalLight(0xfff3dd, 2.2);
  luz.position.set(-2.5, 5, 3.5);
  luz.castShadow = true;
  luz.shadow.mapSize.set(1024, 1024);
  luz.shadow.radius = 6;
  luz.shadow.bias = -0.0005;
  const sc = luz.shadow.camera;
  sc.left = sc.bottom = -2;
  sc.right = sc.top = 2;
  scene.add(luz);
  const contra = new THREE.DirectionalLight(0xd8e8ff, 0.7);
  contra.position.set(3, 2, -3);
  scene.add(contra);

  chao = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.22 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  scene.add(chao);

  palco = new THREE.Group();
  scene.add(palco);
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
}

interface Enquadrar {
  rotY?: number;
  elev?: number; // ângulo da câmera acima do horizonte (radianos)
  margem?: number;
  sombra?: boolean;
}

/** Coloca o objeto no palco, centralizado e com a base no chão; ajusta a câmera. */
function montar(obj: THREE.Object3D, o: Enquadrar) {
  palco.clear();
  const holder = new THREE.Group();
  holder.add(obj);
  holder.rotation.y = o.rotY ?? -0.45;
  palco.add(holder);
  palco.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const centro = box.getCenter(new THREE.Vector3());
  holder.position.set(-centro.x, -box.min.y, -centro.z);
  palco.updateMatrixWorld(true);
  box.setFromObject(holder);
  const esfera = box.getBoundingSphere(new THREE.Sphere());
  const elev = o.elev ?? 0.5;
  const dist = (esfera.radius * (o.margem ?? 1.12)) / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2));
  const alvo = esfera.center.clone();
  const posicionar = (d: number) => {
    camera.position.set(alvo.x, alvo.y + Math.sin(elev) * d, alvo.z + Math.cos(elev) * d);
    camera.lookAt(alvo);
    camera.updateMatrixWorld(true);
  };
  posicionar(dist);
  // Aproxima a câmera até o modelo ocupar ~84% do quadro (pela caixa projetada).
  const preencher = o.margem ? 0.9 / o.margem : 0.9;
  let d = dist;
  for (let k = 0; k < 3; k++) {
    let ext = 0;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      ext = Math.max(ext, Math.abs(p.x), Math.abs(p.y));
    }
    d *= ext / preencher;
    posicionar(d);
  }
  chao.visible = o.sombra ?? true;
  return holder;
}

/** Gera a imagem (PNG em data URL) de um modelo. */
export function foto(build: () => THREE.Object3D, tamanho = 256, o: Enquadrar = {}): string {
  init();
  renderer!.setSize(tamanho, tamanho, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  montar(build(), o);
  renderer!.render(scene, camera);
  const url = renderer!.domElement.toDataURL('image/png');
  palco.clear();
  return url;
}

/** Mostra um modelo girando dentro de um <canvas> 2D. Devolve função para parar. */
export function girar(build: () => THREE.Object3D, alvo: HTMLCanvasElement, o: Enquadrar = {}): () => void {
  init();
  const ctx = alvo.getContext('2d')!;
  camera.aspect = alvo.width / alvo.height;
  camera.updateProjectionMatrix();
  const holder = montar(build(), o);
  let ativo = true;
  const t0 = performance.now();
  const base = holder.rotation.y;
  const loop = () => {
    if (!ativo) return;
    renderer!.setSize(alvo.width, alvo.height, false);
    camera.aspect = alvo.width / alvo.height;
    camera.updateProjectionMatrix();
    const t = (performance.now() - t0) / 1000;
    holder.rotation.y = base + t * 0.9;
    holder.position.y = Math.sin(t * 2.2) * 0.02;
    renderer!.render(scene, camera);
    ctx.clearRect(0, 0, alvo.width, alvo.height);
    ctx.drawImage(renderer!.domElement, 0, 0);
    requestAnimationFrame(loop);
  };
  loop();
  return () => {
    ativo = false;
    palco.clear();
  };
}
