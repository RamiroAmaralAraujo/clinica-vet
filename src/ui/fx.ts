// Efeitos visuais reaproveitados pelas telas: voo em arco, confete, corações, fumaça e textos que sobem.
import * as Phaser from 'phaser';
import { TXT } from './paleta';
import { outlinedText } from './kit';

type Movel = Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject;

/** Leva um objeto até (tx, ty) num arco (como os itens que saem do gerador). */
export function flyArc(scene: Phaser.Scene, obj: Movel, tx: number, ty: number, ms: number, done: () => void, delay = 0) {
  const sx = obj.x;
  const sy = obj.y;
  const cx = (sx + tx) / 2;
  const cy = Math.min(sy, ty) - 120;
  const t = { v: 0 };
  scene.tweens.add({
    targets: t, v: 1, duration: ms, delay, ease: 'Sine.InOut',
    onUpdate: () => {
      const u = 1 - t.v;
      obj.x = u * u * sx + 2 * u * t.v * cx + t.v * t.v * tx;
      obj.y = u * u * sy + 2 * u * t.v * cy + t.v * t.v * ty;
    },
    onComplete: done,
  });
}

/** Pulinho de escala (ícone do HUD que recebeu moeda, energia etc.). */
export function punch(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject & { scale: number }) {
  if (scene.tweens.isTweening(target)) return;
  scene.tweens.add({ targets: target, scale: target.scale * 1.25, duration: 90, yoyo: true, ease: 'Quad.Out' });
}

/** Confete colorido (reforma concluída, presente aberto, capítulo novo). */
export function confettiFx(scene: Phaser.Scene, x: number, y: number, n = 40, depth = 260) {
  const cores = [0x8859b1, 0x42c9e0, 0xffd23f, 0xff7aa8, 0x25d366, 0xffffff];
  for (let k = 0; k < n; k++) {
    const r = scene.add.rectangle(x, y, Phaser.Math.Between(8, 14), Phaser.Math.Between(5, 9), cores[k % cores.length]).setDepth(depth);
    const a = Phaser.Math.FloatBetween(-Math.PI, 0);
    const v = Phaser.Math.Between(160, 420);
    scene.tweens.add({
      targets: r, x: x + Math.cos(a) * v, y: y + Math.sin(a) * v + 260, angle: Phaser.Math.Between(-540, 540), alpha: { from: 1, to: 0 },
      duration: Phaser.Math.Between(900, 1400), ease: 'Quad.Out', onComplete: () => r.destroy(),
    });
  }
}

/** Corações subindo (paciente feliz). */
export function heartsFx(scene: Phaser.Scene, x: number, y: number, n = 6) {
  for (let k = 0; k < n; k++) {
    const h = scene.add.image(x + Phaser.Math.Between(-40, 40), y, 'combina-coracao').setDisplaySize(30, 30).setDepth(70).setAlpha(0);
    scene.tweens.add({
      targets: h, y: y - Phaser.Math.Between(70, 130), x: h.x + Phaser.Math.Between(-30, 30), alpha: { from: 1, to: 0 }, scale: h.scale * 1.4,
      duration: 900, delay: k * 70, ease: 'Sine.Out', onComplete: () => h.destroy(),
    });
  }
}

export function smokeFx(scene: Phaser.Scene, x: number, y: number, depth = 56) {
  for (let k = 0; k < 5; k++) {
    const s = scene.add.image(x + Phaser.Math.Between(-30, 30), y + Phaser.Math.Between(-20, 20), 'fumaca').setScale(0.4).setDepth(depth).setAlpha(0.9);
    scene.tweens.add({ targets: s, scale: 1.1, alpha: 0, y: s.y - 40, duration: 700, delay: k * 50, onComplete: () => s.destroy() });
  }
}

export function floatText(scene: Phaser.Scene, x: number, y: number, msg: string, color = '#ffffff', depth = 80) {
  const t = outlinedText(scene, x, y, msg, 34, color, TXT.contorno).setDepth(depth);
  scene.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 900, ease: 'Quad.Out', onComplete: () => t.destroy() });
}
