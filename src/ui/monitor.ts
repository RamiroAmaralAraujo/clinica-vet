// O computador do Ramiro: a janela escura em que os minigames de tecnologia acontecem.
import type * as Phaser from 'phaser';
import { FONT } from './kit';

/** Moldura do monitor e a barra de título. O miolo começa em y + 52. */
export function monitor(scene: Phaser.Scene, x: number, y: number, w: number, h: number, titulo: string, profundidade = 1) {
  const g = scene.add.graphics().setDepth(profundidade);
  g.fillStyle(0x1b1038, 0.35).fillRoundedRect(x - 8, y + 6, w + 16, h + 16, 34);
  g.fillStyle(0x4a2a6a, 1).fillRoundedRect(x - 12, y - 12, w + 24, h + 24, 34);
  g.fillStyle(0x8859b1, 1).fillRoundedRect(x - 7, y - 7, w + 14, h + 14, 30);
  g.fillStyle(0x1c1838, 1).fillRoundedRect(x, y, w, h, 24);
  g.fillStyle(0x2e2857, 1).fillRoundedRect(x, y, w, 46, { tl: 24, tr: 24, bl: 0, br: 0 });
  for (const [k, cor] of [0xff6b6b, 0xffc93c, 0x3ddc84].entries()) g.fillStyle(cor, 1).fillCircle(x + 28 + k * 25, y + 23, 8);
  scene.add.text(x + w / 2, y + 23, titulo, { fontFamily: FONT, fontSize: '22px', color: '#cfc6f2', fontStyle: 'bold' }).setOrigin(0.5).setDepth(profundidade);
  return g;
}
