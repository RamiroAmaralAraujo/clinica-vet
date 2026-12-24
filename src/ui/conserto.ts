// Conserto do Grande Apagão na cidade: a luz de cada poste e o balão em cima do poste da vez.
import * as Phaser from 'phaser';
import { mundoNaTela } from '../core/cidade';
import type { PosteDef } from '../data/apagao';
import { POSTES } from '../data/cidadeLugares';
import { outlinedText } from './kit';
import { COR } from './paleta';

/** Onde fica a lâmpada de um poste, na tela da cidade. */
export function lampadaDo(poste: string, altura: number) {
  const p = mundoNaTela(POSTES[poste]);
  return { x: p.x, y: p.y - altura };
}

/** Clarão de um poste consertado: ilumina o quarteirão. Com `aoAcender`, ele pisca antes de firmar. */
export function clarao(scene: Phaser.Scene, x: number, y: number, prof: number, aoAcender = false) {
  const luzes = ([[620, 0xffc46a, 0.5], [300, 0xffd98a, 0.7], [90, 0xfff6d8, 1]] as const).map(([lado, cor, alfa]) =>
    scene.add.image(x, y + (lado > 100 ? lado * 0.12 : 0), 'brilho').setDisplaySize(lado, lado * (lado > 100 ? 0.85 : 1)).setTint(cor).setAlpha(alfa).setDepth(prof).setBlendMode(Phaser.BlendModes.ADD));
  if (aoAcender) for (const l of luzes) {
    const alfa = l.alpha;
    l.setAlpha(0);
    scene.tweens.chain({ targets: l, tweens: [{ alpha: alfa, duration: 70 }, { alpha: 0.05, duration: 90 }, { alpha: alfa * 0.8, duration: 70 }, { alpha: 0.1, duration: 140 }, { alpha: alfa, duration: 420, ease: 'Quad.Out' }] });
  }
  return luzes;
}

/** Balão com o raio em cima do poste da vez: quanto falta, ou "Acender!". */
export function balaoDoPoste(scene: Phaser.Scene, x: number, y: number, p: PosteDef, pontos: number, aoTocar: () => void) {
  const pronto = pontos >= p.meta;
  const c = scene.add.container(x, y);
  const cor = pronto ? COR.verde : COR.roxo;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillCircle(0, 5, 50);
  g.fillStyle(0xffffff, 1).fillTriangle(-18, 40, 18, 40, 0, 72).fillCircle(0, 0, 50);
  g.fillStyle(cor, 1).fillCircle(0, 0, 44);
  const texto = pronto ? 'Acender!' : `${pontos} de ${p.meta}`;
  const t = outlinedText(scene, 0, 46, texto, 25, '#ffffff', '#3b2a55');
  c.add([g, scene.add.image(0, -4, 'hud-energia').setDisplaySize(72, 72), t]);
  c.setSize(120, 130).setInteractive({ useHandCursor: true }).on('pointerup', aoTocar);
  scene.tweens.add({ targets: c, y: y - 10, duration: pronto ? 480 : 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  return c;
}

