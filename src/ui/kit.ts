// Peças visuais reaproveitadas pelas telas: carregamento das texturas, textos com contorno, painéis e pílulas do HUD.
import * as Phaser from 'phaser';
import { CHAINS, MAX_LEVEL, itemSprite, type ChainId } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { PATIENTS } from '../data/patients';
import { NOVELO, PECAS } from '../data/combina';
import { TAREFAS_REFORMA, texturaDaClinica } from '../data/reforma';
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
  for (const k of ['tile-caixa', 'tile-embalagem', 'tile-presente', 'tile-bau']) scene.load.image(k, `${base}tabuleiro/${k}.png`);
  for (let k = 0; k <= TAREFAS_REFORMA.length; k++) scene.load.image(texturaDaClinica(k), `${base}cenario/${texturaDaClinica(k)}.png`);
  for (const k of ['fabrine', 'fabrine-rosto']) scene.load.image(k, `${base}personagens/${k}.png`);
  for (const k of ['brilho', 'faisca', 'raios', 'fumaca']) scene.load.image(k, `${base}efeitos/${k}.png`);
  for (const k of [...PECAS.map((p) => p.sprite), NOVELO.sprite]) scene.load.image(k, `${base}combina/${k}.png`);
  for (const k of ['mascote-parado', 'mascote-feliz']) scene.load.spritesheet(k, `${base}mascote/${k}.png`, { frameWidth: 256, frameHeight: 256 });
  for (const k of ['icone-clinica', 'icone-combina']) scene.load.image(k, `${base}menu/${k}.png`);
}

/** Botão arredondado com volume (cor de cima + borda escura embaixo) que afunda ao tocar. */
export function button(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, fill: number, edge: number, onTap: () => void, size = 30) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.18).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, h / 2.6);
  g.fillStyle(edge, 1).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, h / 2.6);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2.6);
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(-w / 2 + 12, -h / 2 + 5, w - 24, h / 4, h / 8);
  const t = outlinedText(scene, 0, -1, label, size, '#ffffff', '#00000055');
  c.add([g, t]);
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => c.setScale(0.94));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => {
    c.setScale(1);
    onTap();
  });
  return c;
}

/** Botão quadrado pequeno do topo da tela, com o desenho de uma casinha (volta ao menu) ou engrenagem (ajustes). */
export function iconButton(scene: Phaser.Scene, x: number, y: number, kind: 'casa' | 'engrenagem', onTap: () => void) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(COR.roxoEscuro, 1).fillRoundedRect(-30, -30, 60, 60, 17);
  g.fillStyle(COR.roxo, 1).fillRoundedRect(-30, -30, 60, 52, 17);
  g.fillStyle(0xffffff, 0.25).fillRoundedRect(-22, -26, 44, 10, 5);
  const d = scene.add.graphics();
  const desenhar = (cor: number, dy: number) => {
    d.fillStyle(cor, 1);
    if (kind === 'casa') {
      d.fillTriangle(-17, -2 + dy, 0, -17 + dy, 17, -2 + dy);
      d.fillRoundedRect(-12, -4 + dy, 24, 18, 3);
    } else {
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        d.fillCircle(Math.cos(a) * 13, -4 + dy + Math.sin(a) * 13, 5);
      }
      d.fillCircle(0, -4 + dy, 13);
    }
  };
  desenhar(COR.roxoBorda, 3); // sombra
  desenhar(0xffffff, 0);
  if (kind === 'casa') d.fillStyle(COR.roxo, 1).fillRoundedRect(-4, 3, 8, 11, 2);
  else d.fillStyle(COR.roxo, 1).fillCircle(0, -4, 5);
  c.add([g, d]);
  c.setSize(60, 60).setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => c.setScale(0.92));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => {
    c.setScale(1);
    onTap();
  });
  return c;
}

/** Troca de tela com um esmaecer rápido. */
export function goTo(scene: Phaser.Scene, key: string, data?: object) {
  if (scene.registry.get('trocandoTela')) return;
  scene.registry.set('trocandoTela', true);
  scene.cameras.main.fadeOut(180, 243, 231, 254);
  scene.cameras.main.once('camerafadeoutcomplete', () => {
    scene.registry.set('trocandoTela', false);
    scene.scene.start(key, data);
  });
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
