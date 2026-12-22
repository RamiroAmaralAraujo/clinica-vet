// A Dra. Fabrine, o mascote e o Toninho do mini mundo: carregar as folhas, criar as animações e tocar sem o pé pular.
import type * as Phaser from 'phaser';
import { FOLHAS_PERSONAGENS } from '../data/folhasPersonagens';

/** Tamanho na tela por px de textura, na cidade: a Fabrine da altura de quem passa na calçada. */
export const ESCALA_FABRINE = 0.37;
export const ESCALA_MASCOTE = 0.34;

/** Quadros por segundo de cada animação; vaivém = volta pelo mesmo caminho (a respiração). */
const ANIMACOES: Record<string, { fps: number; repetir: number; vaivem?: boolean }> = {
  'fabrine-parada': { fps: 14, repetir: -1, vaivem: true },
  'fabrine-andando': { fps: 28, repetir: -1 },
  'fabrine-acenando': { fps: 28, repetir: 0 },
  'mascote-abanando': { fps: 26, repetir: -1 },
  'mascote-andando-xm': { fps: 18, repetir: -1 },
  'mascote-andando-xp': { fps: 18, repetir: -1 },
  'mascote-andando-ym': { fps: 18, repetir: -1 },
  'mascote-andando-yp': { fps: 18, repetir: -1 },
  'mascote-deitando': { fps: 14, repetir: 0 },
  'mascote-deitado': { fps: 7, repetir: -1 },
  'mascote-dormindo': { fps: 5, repetir: -1 },
  'mascote-brincando': { fps: 16, repetir: -1 },
  'toninho-abanando': { fps: 26, repetir: -1 },
  'toninho-andando-xm': { fps: 18, repetir: -1 },
  'toninho-andando-xp': { fps: 18, repetir: -1 },
  'toninho-andando-ym': { fps: 18, repetir: -1 },
  'toninho-andando-yp': { fps: 18, repetir: -1 },
  'toninho-deitando': { fps: 14, repetir: 0 },
  'toninho-deitado': { fps: 7, repetir: -1 },
  'toninho-dormindo': { fps: 5, repetir: -1 },
  'toninho-brincando': { fps: 16, repetir: -1 },
};

/** Chame no preload. */
export function carregarPersonagens(scene: Phaser.Scene, nomes = Object.keys(FOLHAS_PERSONAGENS)) {
  for (const n of nomes) {
    const f = FOLHAS_PERSONAGENS[n];
    if (!scene.textures.exists(`mundo-${n}`)) scene.load.spritesheet(`mundo-${n}`, `assets/mundo/${n}.webp`, { frameWidth: f.w, frameHeight: f.h });
  }
}

/** Cria as animações das folhas já carregadas. */
export function animarPersonagens(scene: Phaser.Scene) {
  for (const [key, a] of Object.entries(ANIMACOES)) {
    if (scene.anims.exists(key) || !scene.textures.exists(`mundo-${key}`)) continue;
    const frames = scene.anims.generateFrameNumbers(`mundo-${key}`, { end: FOLHAS_PERSONAGENS[key].quadros - 1 });
    scene.anims.create({ key, frames, frameRate: a.fps, repeat: a.repetir, yoyo: a.vaivem });
  }
}

/** Troca a animação (ou a imagem parada) de um personagem, com a sola do pé no ponto do sprite. */
export function tocar(s: Phaser.GameObjects.Sprite, nome: string) {
  if (nome in ANIMACOES) s.play(nome, true);
  else s.stop().setTexture(`mundo-${nome}`);
  return s.setOrigin(0.5, FOLHAS_PERSONAGENS[nome].pe);
}

/** Sombrinha no chão que acompanha quem anda. */
export function sombra(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite, largura: number, altura = 14) {
  const sh = scene.add.ellipse(s.x, s.y - 2, largura, altura, 0x2b1e38, 0.25).setDepth(s.depth - 0.5);
  const seguir = () => sh.setPosition(s.x, s.y - 2).setDepth(s.depth - 0.5).setVisible(s.visible && s.alpha > 0.5);
  scene.events.on('update', seguir);
  scene.events.once('shutdown', () => scene.events.off('update', seguir));
}
