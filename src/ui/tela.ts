import * as Phaser from 'phaser';
import { aproximar } from '../core/camera';

/** Tamanho lógico da tela: todas as posições do jogo usam estes números. */
export const W = 720;
export const H = 1280;

/**
 * Celular mais alto que 9:16 (todo iPhone com notch): a tela ganha altura em vez de faixas vazias.
 * ALTURA é a altura lógica inteira; FOLGA é o que sobra acima e abaixo da área de H, que fica no meio.
 */
export const ALTURA = (() => {
  if (typeof window === 'undefined') return H;
  const r = document.getElementById('game')?.getBoundingClientRect();
  const [w, h] = r && r.width && r.height ? [r.width, r.height] : [window.innerWidth, window.innerHeight];
  return Math.round(Phaser.Math.Clamp((W * h) / w, H, 1540));
})();
export const FOLGA = (ALTURA - H) / 2;

/**
 * Nitidez: o canvas é desenhado com a quantidade real de pixels do aparelho (até 2,5x o tamanho lógico)
 * e cada câmera amplia o mundo nessa mesma proporção. Assim textos, ícones e contornos saem nítidos
 * no iPhone em vez de esticados pelo navegador.
 */
export const NITIDEZ = (() => {
  if (typeof window === 'undefined') return 1;
  const dpr = window.devicePixelRatio || 1;
  const k = Math.min((window.innerWidth * dpr) / W, (window.innerHeight * dpr) / H);
  return Math.round(Phaser.Math.Clamp(k, 1, 2.5) * 4) / 4;
})();

/** Chamar no começo do create() de cada tela: a área de W x H fica no meio da tela, com FOLGA em cima e embaixo. */
export function prepararCamera(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(NITIDEZ).setScroll(0, -FOLGA);
}

const trancos = new WeakMap<Phaser.Cameras.Scene2D.Camera, Phaser.Tweens.Tween>();

/** Tranco de combo: a tela aproxima um pouquinho, sem sair do centro, e volta. Um tranco novo substitui o anterior. */
export function tranco(scene: Phaser.Scene, forca: number) {
  if (forca <= 0) return;
  const cam = scene.cameras.main;
  const por = (f: number) => {
    const c = aproximar({ zoom: NITIDEZ, largura: W, altura: ALTURA, folga: FOLGA }, f);
    cam.setZoom(c.zoom).setScroll(c.x, c.y);
  };
  trancos.get(cam)?.remove();
  trancos.set(cam, scene.tweens.addCounter({ from: 0, to: forca, duration: 110, yoyo: true, ease: 'Quad.Out', onUpdate: (tw) => por(tw.getValue() ?? 0), onComplete: () => por(0) }));
}

/** Posição do toque em coordenadas lógicas da área de W x H. */
export function toque(p: Phaser.Input.Pointer) {
  return { x: p.x / NITIDEZ, y: p.y / NITIDEZ - FOLGA };
}

/** Só a cidade: ela tem a própria rolagem e usa a tela toda (0 a ALTURA). */
export function prepararCameraDoMapa(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(NITIDEZ);
}
export function toqueNoMapa(p: Phaser.Input.Pointer) {
  return { x: p.x / NITIDEZ, y: p.y / NITIDEZ };
}

/** Imagem de fundo que cobre a tela toda, folga incluída, sem distorcer. */
export function cobrir(img: Phaser.GameObjects.Image) {
  return img.setPosition(W / 2, H / 2).setScale(Math.max(W / img.width, ALTURA / img.height));
}

/** Todo texto criado com this.add.text já nasce com a resolução da tela. */
export function textosNitidos() {
  const proto = Phaser.GameObjects.GameObjectFactory.prototype as unknown as { text: (...a: unknown[]) => Phaser.GameObjects.Text };
  const original = proto.text;
  proto.text = function (this: unknown, ...a: unknown[]) {
    return original.apply(this, a).setResolution(NITIDEZ);
  };
}
