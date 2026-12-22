// A Dra. Fabrine e o mascote do mini mundo: carregar as folhas, criar as animações e tocar sem o pé pular.
import type * as Phaser from 'phaser';
import { FOLHAS_PERSONAGENS } from '../data/folhasPersonagens';

/** Tamanho na tela por px de textura, na cidade. */
export const ESCALA_FABRINE = 0.5;
export const ESCALA_MASCOTE = 0.41;

/** Quadros por segundo de cada animação; vaivém = volta pelo mesmo caminho (a respiração). */
const ANIMACOES: Record<string, { fps: number; repetir: number; vaivem?: boolean }> = {
  'fabrine-parada': { fps: 14, repetir: -1, vaivem: true },
  'fabrine-andando': { fps: 28, repetir: -1 },
  'fabrine-acenando': { fps: 28, repetir: 0 },
  'mascote-abanando': { fps: 26, repetir: -1 },
  'mascote-andando': { fps: 24, repetir: -1 },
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
