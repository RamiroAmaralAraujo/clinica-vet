// Peças dos painéis (prêmios e diversão): caixas, barras de progresso, botões que pulsam e a marca de feito.
import type * as Phaser from 'phaser';
import { button } from './kit';
import { COR } from './paleta';
import { som } from './som';

/** Tempo em "2 d 3 h", "3 h 10 min" ou "5 min". */
export function prazo(ms: number) {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(min / 60);
  if (h >= 24) return `${Math.floor(h / 24)} d ${h % 24} h`;
  return h ? `${h} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`;
}

/** Botão verde que pulsa quando dá para usar; cinza e com som de erro quando não dá. */
export function botao(scene: Phaser.Scene, x: number, y: number, w: number, h: number, texto: string, ativo: boolean, fn: () => void, tam = 28) {
  const b = button(scene, x, y, w, h, texto, ativo ? COR.verde : 0xb9a9c9, ativo ? COR.verdeEscuro : 0x8e7ca3, () => (ativo ? fn() : som('erro')), tam);
  if (ativo) scene.tweens.add({ targets: b, scale: 1.05, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  return b;
}

export function caixa(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number, borda: number, r = 22) {
  const g = scene.add.graphics();
  g.fillStyle(borda, 1).fillRoundedRect(x - w / 2, y - h / 2 + 4, w, h, r);
  g.fillStyle(fill, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, r);
  return g;
}

export function barra(scene: Phaser.Scene, x: number, y: number, w: number, h: number, parte: number, cor: number = COR.verde) {
  const g = scene.add.graphics();
  g.fillStyle(0xd9c9ef, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
  if (parte > 0) g.fillStyle(cor, 1).fillRoundedRect(x - w / 2, y - h / 2, Math.max(h, w * Math.min(1, parte)), h, h / 2);
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(x - w / 2 + 6, y - h / 2 + 3, w - 12, h / 4, h / 8);
  return g;
}

/** Bolinha verde com o sinal de feito. */
export function visto(scene: Phaser.Scene, x: number, y: number, r: number) {
  const g = scene.add.graphics();
  g.fillStyle(0xffffff, 1).fillCircle(x, y, r + 3);
  g.fillStyle(COR.verdeEscuro, 1).fillCircle(x, y, r);
  g.lineStyle(Math.max(3, r / 3), 0xffffff, 1).beginPath();
  g.moveTo(x - r * 0.45, y).lineTo(x - r * 0.1, y + r * 0.38).lineTo(x + r * 0.5, y - r * 0.35).strokePath();
  return g;
}
