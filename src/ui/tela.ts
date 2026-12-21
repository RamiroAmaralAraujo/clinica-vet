import * as Phaser from 'phaser';

/** Tamanho lógico da tela: todas as posições do jogo usam estes números. */
export const W = 720;
export const H = 1280;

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

/** Chamar no começo do create() de cada tela. */
export function prepararCamera(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(NITIDEZ);
}

/** Posição do toque em coordenadas lógicas da tela (sem a rolagem da câmera). */
export function toque(p: Phaser.Input.Pointer) {
  return { x: p.x / NITIDEZ, y: p.y / NITIDEZ };
}

/** Todo texto criado com this.add.text já nasce com a resolução da tela. */
export function textosNitidos() {
  const proto = Phaser.GameObjects.GameObjectFactory.prototype as unknown as { text: (...a: unknown[]) => Phaser.GameObjects.Text };
  const original = proto.text;
  proto.text = function (this: unknown, ...a: unknown[]) {
    return original.apply(this, a).setResolution(NITIDEZ);
  };
}
