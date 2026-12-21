// Peças visuais reaproveitadas pelas telas: carregamento das texturas, textos com contorno, painéis e pílulas do HUD.
import * as Phaser from 'phaser';
import { CHAINS, MAX_LEVEL, itemSprite, type ChainId } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { PATIENTS } from '../data/patients';
import { COR, TXT } from './paleta';

export const FONT = '"Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif';

export function preloadAssets(scene: Phaser.Scene) {
  const base = 'assets/';
  for (const chain of Object.keys(CHAINS) as ChainId[]) {
    for (let lv = 1; lv <= MAX_LEVEL; lv++) scene.load.image(itemSprite(chain, lv), `${base}itens/${itemSprite(chain, lv)}.png`);
  }
  for (const g of GENERATORS) scene.load.image(g.sprite, `${base}geradores/${g.sprite}.png`);
  for (const p of PATIENTS) scene.load.image(p.sprite, `${base}pets/${p.sprite}.png`);
  for (const k of ['hud-moeda', 'hud-energia', 'hud-estrela']) scene.load.image(k, `${base}hud/${k}.png`);
  for (const k of ['tile-caixa', 'tile-embalagem']) scene.load.image(k, `${base}tabuleiro/${k}.png`);
  for (const k of ['cena-clinica-antes', 'cena-clinica-depois']) scene.load.image(k, `${base}cenario/${k}.png`);
  for (const k of ['fabrine', 'fabrine-rosto']) scene.load.image(k, `${base}personagens/${k}.png`);
  for (const k of ['brilho', 'faisca', 'raios', 'fumaca']) scene.load.image(k, `${base}efeitos/${k}.png`);
}

/** Texto grosso branco com contorno colorido (padrão dos jogos casuais). */
export function outlinedText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color = '#ffffff', stroke: string = TXT.contorno) {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold' })
    .setOrigin(0.5)
    .setStroke(stroke, Math.max(4, Math.round(size / 5)))
    .setShadow(0, 3, 'rgba(0,0,0,0.25)', 0, true, true);
}

/** Painel arredondado com "borda de baixo" mais escura, dando volume. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number, edge: number, r = 20) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.12).fillRoundedRect(x, y + 6, w, h, r);
  g.fillStyle(edge, 1).fillRoundedRect(x, y + 3, w, h, r);
  g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h - 2, r);
  g.fillStyle(0xffffff, 0.5).fillRoundedRect(x + 8, y + 4, w - 16, Math.min(12, h / 5), Math.min(6, r / 2));
  return g;
}

/** Pílula clara do HUD (o ícone redondo fica por cima, à esquerda). */
export function hudPill(scene: Phaser.Scene, x: number, y: number, w: number) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.15).fillRoundedRect(x, y - 20 + 4, w, 42, 21);
  g.fillStyle(COR.lavandaBorda, 1).fillRoundedRect(x, y - 20 + 2, w, 42, 21);
  g.fillStyle(COR.fundo, 1).fillRoundedRect(x, y - 20, w, 40, 20);
  return g;
}
