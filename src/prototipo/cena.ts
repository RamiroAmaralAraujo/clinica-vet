// Cena 3D da clínica (vista isométrica): o jogador reforma áreas com as moedas do tabuleiro.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as cen from './modelos/cenario';
import { cao, gato, veterinaria } from './modelos/personagens';
import { icone } from './icones';
import { confete, poeira, brilho, pulinho } from './efeitos';

let iniciada = false;
let ativo = false;
let raizEl: HTMLElement;
let renderer: THREE.WebGLRenderer;
let scene: THREE.Scene;
let camera: THREE.OrthographicCamera;
const alvoCam = new THREE.Vector3(0.1, 0, -0.5);
const animados: ((t: number) => void)[] = [];
let tarefa = { progresso: 0, feita: false };
let entulhoObj: THREE.Object3D;
let areaObj: THREE.Object3D;
let bolha: HTMLElement;
const POS_REFORMA = new THREE.Vector3(3.2, 0, 1.6);

const easeBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

function animar(dur: number, fn: (k: number) => void): Promise<void> {
  return new Promise((ok) => {
    const t0 = performance.now();
    const passo = (agora: number) => {
      const k = Math.min(1, (agora - t0) / dur);
      fn(k);
      if (k < 1) requestAnimationFrame(passo);
      else ok();
    };
    requestAnimationFrame(passo);
  });
}

function sombra(o: THREE.Object3D) {
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return o;
}

function montarMundo() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe6f5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x9fb6d8, 1.0));
  const sol = new THREE.DirectionalLight(0xfff0d0, 2.4);
  sol.position.set(-6, 10, 7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.radius = 4;
  sol.shadow.bias = -0.0006;
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 });
  scene.add(sol);

  // chão: grama, calçada e rua
  const grama = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x8fd16a, roughness: 1 }));
  grama.rotation.x = -Math.PI / 2;
  grama.position.y = -0.12;
  grama.receiveShadow = true;
  scene.add(grama);
  scene.add(sombra(cen.calcada(12, 9, 0.8)));
  const rua = cen.rua(16);
  rua.position.set(0, 0, 4.6);
  scene.add(sombra(rua));

  const predio = cen.predioClinica();
  predio.position.set(-0.6, 0, -1.2);
  scene.add(sombra(predio));

  const objs: [THREE.Object3D, number, number, number?][] = [
    [cen.arvore(3), -4.2, -1.8],
    [cen.arvore(9), 3.9, -2.6],
    [cen.arvore(21), -4.6, 2.4],
    [cen.poste(), -2.8, 2.9],
    [cen.banco(), -2.6, 1.0, 0.4],
    [cen.arbustoFlorido(4, 1.4), -2.6, 0.2],
    [cen.arbustoFlorido(13, 1.2), 1.9, -0.2],
    [cen.arbustoFlorido(17, 1.0), -4.1, -0.2],
  ];
  for (const [o, x, z, ry] of objs) {
    o.position.set(x, 0, z);
    o.rotation.y = ry ?? 0;
    scene.add(sombra(o));
  }

  // personagens
  const vet = veterinaria();
  vet.scale.setScalar(0.55);
  vet.position.set(0.2, 0, 1.25);
  vet.rotation.y = 0.3;
  scene.add(sombra(vet));
  animados.push((t) => {
    vet.position.y = Math.abs(Math.sin(t * 2.2)) * 0.03;
    vet.rotation.y = 0.3 + Math.sin(t * 0.8) * 0.25;
  });
  const dog = cao('feliz');
  dog.scale.setScalar(0.42);
  dog.position.set(-1.9, 0, 1.4);
  dog.rotation.y = 0.5;
  scene.add(sombra(dog));
  animados.push((t) => {
    dog.position.y = Math.max(0, Math.sin(t * 3.1)) * 0.08;
    dog.scale.y = 0.42 * (1 - Math.max(0, -Math.sin(t * 3.1)) * 0.06);
  });

  // vagalumes de brilho perto das flores
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff7b0, transparent: true }));
    const bx = -4 + Math.random() * 7;
    const bz = -0.5 + Math.random() * 3;
    const fase = Math.random() * 10;
    scene.add(b);
    animados.push((t) => {
      b.position.set(bx + Math.sin(t * 0.7 + fase) * 0.3, 0.6 + Math.sin(t * 1.3 + fase) * 0.3, bz + Math.cos(t * 0.5 + fase) * 0.3);
      (b.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + fase));
    });
  }

  // área a reformar
  entulhoObj = sombra(cen.entulho());
  entulhoObj.position.copy(POS_REFORMA);
  const fita = sombra(cen.isolamento(2.4));
  fita.position.set(POS_REFORMA.x, 0, POS_REFORMA.z + 1.1);
  fita.name = 'fita';
  scene.add(entulhoObj, fita);
  areaObj = sombra(cen.areaEspera());
  areaObj.position.copy(POS_REFORMA);
  areaObj.rotation.y = -0.2;
  areaObj.scale.setScalar(0.001);
  areaObj.visible = false;
  scene.add(areaObj);
}

function ajustar() {
  const w = raizEl.clientWidth;
  const h = raizEl.clientHeight;
  renderer.setSize(w, h, false);
  const zoom = w < 500 ? 6.4 : 7;
  const asp = w / h;
  camera.left = -zoom * asp;
  camera.right = zoom * asp;
  camera.top = zoom;
  camera.bottom = -zoom;
  camera.updateProjectionMatrix();
}

function posicionarCamera() {
  const d = 20;
  camera.position.set(alvoCam.x + d * 0.62, alvoCam.y + d * 0.62, alvoCam.z + d * 0.62);
  camera.lookAt(alvoCam);
}

function atualizarBolha() {
  if (!bolha) return;
  const p = POS_REFORMA.clone().add(new THREE.Vector3(0, 1.9, 0)).project(camera);
  const x = (p.x * 0.5 + 0.5) * raizEl.clientWidth;
  const y = (-p.y * 0.5 + 0.5) * raizEl.clientHeight;
  bolha.style.transform = `translate(${x}px, ${y}px)`;
}

async function trabalhar() {
  if (tarefa.feita) return;
  tarefa.progresso = Math.min(100, tarefa.progresso + 25);
  const r = bolha.getBoundingClientRect();
  bolha.querySelector('.pct')!.textContent = `${tarefa.progresso}%`;
  (bolha.querySelector('.anel') as HTMLElement).style.setProperty('--p', String(tarefa.progresso / 100));
  pulinho(bolha, 'pulo');
  brilho(r.left + r.width / 2, r.top + 10, 8);
  const e = entulhoObj;
  await animar(260, (k) => {
    e.rotation.z = Math.sin(k * Math.PI * 4) * 0.05 * (1 - k);
    e.scale.y = 1 - Math.sin(k * Math.PI) * 0.08;
  });
  const p = POS_REFORMA.clone().project(camera);
  const sx = (p.x * 0.5 + 0.5) * raizEl.clientWidth + raizEl.getBoundingClientRect().left;
  const sy = (-p.y * 0.5 + 0.5) * raizEl.clientHeight + raizEl.getBoundingClientRect().top;
  poeira(sx, sy, 10);
  if (tarefa.progresso >= 100) concluir(sx, sy);
}

async function concluir(sx: number, sy: number) {
  tarefa.feita = true;
  bolha.classList.add('some');
  poeira(sx, sy, 30);
  const fita = scene.getObjectByName('fita')!;
  await animar(450, (k) => {
    const s = 1 - k;
    entulhoObj.scale.setScalar(Math.max(0.001, s));
    fita.scale.setScalar(Math.max(0.001, s));
  });
  entulhoObj.visible = false;
  fita.visible = false;
  areaObj.visible = true;
  await animar(700, (k) => areaObj.scale.setScalar(Math.max(0.001, easeBack(k))));
  confete(sx, sy - 40, 70);
  const faixa = raizEl.querySelector('.faixa-ok') as HTMLElement;
  pulinho(faixa, 'mostra');
  const gatinho = sombra(gato('feliz'));
  gatinho.scale.setScalar(0.001);
  gatinho.position.set(POS_REFORMA.x + 0.1, 0.42, POS_REFORMA.z - 0.3);
  gatinho.rotation.y = 0.5;
  scene.add(gatinho);
  await animar(500, (k) => gatinho.scale.setScalar(Math.max(0.001, easeBack(k) * 0.32)));
  animados.push((t) => (gatinho.rotation.y = 0.5 + Math.sin(t * 1.5) * 0.2));
}

function ligarArraste(canvas: HTMLCanvasElement) {
  let px = 0;
  let py = 0;
  let ativoDrag = false;
  canvas.addEventListener('pointerdown', (e) => {
    ativoDrag = true;
    px = e.clientX;
    py = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ativoDrag) return;
    const dx = e.clientX - px;
    const dy = e.clientY - py;
    px = e.clientX;
    py = e.clientY;
    const k = (camera.top * 2) / raizEl.clientHeight;
    // move no plano do chão (eixos isométricos)
    alvoCam.x += (-dx * 0.7 - dy * 1.0) * k;
    alvoCam.z += (dx * 0.7 - dy * 1.0) * k;
    alvoCam.x = THREE.MathUtils.clamp(alvoCam.x, -4, 5);
    alvoCam.z = THREE.MathUtils.clamp(alvoCam.z, -3, 5);
    posicionarCamera();
  });
  const fim = () => (ativoDrag = false);
  canvas.addEventListener('pointerup', fim);
  canvas.addEventListener('pointercancel', fim);
}

/** Monta (uma vez) e mostra a cena. Devolve a função que pausa ao sair da aba. */
export function montarCena(raiz: HTMLElement): () => void {
  raizEl = raiz;
  if (!iniciada) {
    iniciada = true;
    raiz.innerHTML = `
      <canvas class="cena3d"></canvas>
      <div class="cena-hud">
        <div class="pill"><img src="${icone('ui-moeda')}" alt=""><span>120</span></div>
        <div class="pill"><img src="${icone('ui-gema')}" alt=""><span>25</span></div>
      </div>
      <button class="bolha-tarefa"><div class="anel"><img src="${icone('cen-entulho')}" alt=""></div><span class="pct">0%</span><small>Reformar a área de espera</small></button>
      <div class="faixa-ok">Área de espera reformada! 🎉</div>
      <div class="cena-dica">Arraste para olhar a rua · toque no balão para reformar</div>`;
    const canvas = raiz.querySelector('canvas')!;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    montarMundo();
    bolha = raiz.querySelector('.bolha-tarefa')!;
    bolha.onclick = trabalhar;
    ligarArraste(canvas);
    addEventListener('resize', () => ajustar());
    tarefa = { progresso: 0, feita: false };
  }
  ativo = true;
  ajustar();
  posicionarCamera();
  const t0 = performance.now();
  const loop = () => {
    if (!ativo) return;
    const t = (performance.now() - t0) / 1000;
    for (const f of animados) f(t);
    renderer.render(scene, camera);
    atualizarBolha();
    requestAnimationFrame(loop);
  };
  loop();
  return () => (ativo = false);
}
