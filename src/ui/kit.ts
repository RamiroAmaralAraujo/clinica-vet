// Peças visuais reaproveitadas pelas telas: carregamento das texturas, textos com contorno, painéis e pílulas do HUD.
import * as Phaser from 'phaser';
import { CHAINS, MAX_LEVEL, itemSprite, type ChainId } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { PATIENTS } from '../data/patients';
import { NOVELO, PECAS } from '../data/combina';
import { HUMORES, PERSONAGENS } from '../data/historia';
import { FIGURINHAS, VALOR_MOEDA } from '../data/premios';
import { COR, TXT } from './paleta';
import { som } from './som';
import { FUNDOS_FIXOS } from './fundos';
import { FESTAS } from '../data/festas';
import { ALTURA, W, H } from './tela';

export const FONT = '"Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif';

const HUD_PREMIOS = ['hud-cofre', 'hud-figurinhas', 'hud-trofeu', 'hud-calendario', 'hud-roleta', 'hud-bandeira', 'hud-passe', 'hud-turbo'];

export function preloadAssets(scene: Phaser.Scene) {
  const base = 'assets/';
  for (const chain of Object.keys(CHAINS) as ChainId[]) {
    for (let lv = 1; lv <= MAX_LEVEL; lv++) scene.load.image(itemSprite(chain, lv), `${base}itens/${itemSprite(chain, lv)}.png`);
  }
  for (const k of ['item-tesoura', 'item-coringa']) scene.load.image(k, `${base}itens/${k}.png`);
  for (let lv = 1; lv <= VALOR_MOEDA.length; lv++) scene.load.image(`moedas-${lv}`, `${base}itens/moedas-${lv}.png`);
  for (const k of ['ingresso', 'foto', 'livro', 'paleta', 'bingo', 'pa', 'pergunta', 'memoria', 'carta', 'plantao', 'prontuario', 'guia', 'adocao', 'medalha-azul', ...FESTAS.flatMap((f) => (f.peca ? [f.icone, f.peca] : [f.icone]))]) scene.load.image(k, `${base}diversao/${k}.png`);
  scene.load.image('pulga', `${base}combina/pulga.png`);
  scene.load.image('gerador-cesta', `${base}geradores/gerador-cesta.png`);
  for (const f of FIGURINHAS) if (f.textura.startsWith('fig-')) scene.load.image(f.textura, `${base}figurinhas/${f.textura}.webp`);
  for (const g of GENERATORS) scene.load.image(g.sprite, `${base}geradores/${g.sprite}.png`);
  for (const p of PATIENTS) scene.load.image(p.sprite, `${base}pets/${p.sprite}.png`);
  for (const k of ['hud-moeda', 'hud-energia', 'hud-estrela', 'hud-maleta', 'hud-martelo', 'hud-chave', ...HUD_PREMIOS]) scene.load.image(k, `${base}hud/${k}.png`);
  for (const k of ['tile-caixa', 'tile-embalagem', 'tile-presente', 'tile-bau']) scene.load.image(k, `${base}tabuleiro/${k}.png`);
  scene.load.image('cena-clinica-venda', `${base}cenario/cena-clinica-venda.png`);
  for (const k of FUNDOS_FIXOS) scene.load.image(k, `${base}cenario/${k}.jpg`);
  for (const p of Object.values(PERSONAGENS)) {
    scene.load.image(p.sprite, `${base}personagens/${p.sprite}.png`);
    scene.load.image(`${p.sprite}-rosto`, `${base}personagens/${p.sprite}-rosto.png`);
  }
  for (const h of HUMORES) scene.load.image(`fabrine-${h}`, `${base}personagens/fabrine-${h}.png`);
  for (const k of ['brilho', 'faisca', 'raios', 'fumaca']) scene.load.image(k, `${base}efeitos/${k}.png`);
  for (const k of [...PECAS.map((p) => p.sprite), NOVELO.sprite]) scene.load.image(k, `${base}combina/${k}.png`);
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
    som('toque');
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
    som('toque');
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

/** Saldo de moedas com pontos nos milhares, encolhido para caber na pílula do topo. */
export function mostrarMoedas(t: Phaser.GameObjects.Text, moedas: number, largura: number) {
  t.setText(String(moedas).replace(/\B(?=(\d{3})+$)/g, '.'));
  t.setScale(Math.min(1, largura / t.width));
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

/** Faixa de título (fita) com as pontas dobradas, como nos pop-ups dos jogos casuais. */
export function ribbon(scene: Phaser.Scene, w: number, h: number, fill: number, edge: number) {
  const g = scene.add.graphics();
  const d = 26; // quanto as pontas saem para fora
  // pontas de trás (mais escuras, um pouco abaixo)
  g.fillStyle(edge, 1);
  const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
  g.fillPoints([v(-w / 2 - d, -h / 2 + 12), v(-w / 2 + 30, -h / 2 + 12), v(-w / 2 + 30, h / 2 + 12), v(-w / 2 - d, h / 2 + 12), v(-w / 2 - d + 16, 12)], true);
  g.fillPoints([v(w / 2 + d, -h / 2 + 12), v(w / 2 - 30, -h / 2 + 12), v(w / 2 - 30, h / 2 + 12), v(w / 2 + d, h / 2 + 12), v(w / 2 + d - 16, 12)], true);
  g.fillStyle(0x000000, 0.18).fillRoundedRect(-w / 2, -h / 2 + 7, w, h, 16);
  g.fillStyle(edge, 1).fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 16);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.fillStyle(0xffffff, 0.28).fillRoundedRect(-w / 2 + 14, -h / 2 + 5, w - 28, h / 4, h / 8);
  return g;
}

/** Botão redondo vermelho de fechar (X). */
export function closeButton(scene: Phaser.Scene, x: number, y: number, onTap: () => void) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0xb8233b, 1).fillCircle(0, 4, 30);
  g.fillStyle(0xff4d6d, 1).fillCircle(0, 0, 30);
  g.fillStyle(0xffffff, 0.3).fillEllipse(-6, -14, 30, 12);
  g.lineStyle(7, 0xffffff, 1).lineBetween(-10, -10, 10, 10).lineBetween(10, -10, -10, 10);
  c.add(g).setSize(72, 72).setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => c.setScale(0.9));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => {
    c.setScale(1);
    som('toque');
    onTap();
  });
  return c;
}

export interface Popup {
  layer: Phaser.GameObjects.Container;
  card: Phaser.GameObjects.Container; // centro do cartão em (0, 0)
  close: () => void;
}

/**
 * Pop-up padrão: fundo escurecido, cartão creme com borda, fita de título no alto e X para fechar.
 * `onClosed` roda depois que o pop-up some.
 */
export function popupFrame(scene: Phaser.Scene, title: string, w: number, h: number, onClosed: () => void, opts: { closable?: boolean; cy?: number; fill?: number; edge?: number } = {}): Popup {
  const layer = scene.add.container(0, 0).setDepth(200);
  const dim = scene.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, 0.72).setInteractive();
  const card = scene.add.container(W / 2, opts.cy ?? H / 2);
  layer.add([dim, card]);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillRoundedRect(-w / 2, -h / 2 + 12, w, h, 44);
  g.fillStyle(COR.roxoBorda, 1).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 44);
  g.fillStyle(COR.roxo, 1).fillRoundedRect(-w / 2, -h / 2, w, h - 2, 44);
  g.fillStyle(0xfff8ec, 1).fillRoundedRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 28, 34);
  g.fillStyle(0xf3e6d2, 1).fillRoundedRect(-w / 2 + 12, h / 2 - 60, w - 24, 44, { tl: 0, tr: 0, bl: 34, br: 34 });
  card.add(g);
  const fita = scene.add.container(0, -h / 2 + 4);
  const tw = Math.min(w - 40, Math.max(320, title.length * 27 + 120));
  fita.add([ribbon(scene, tw, 76, opts.fill ?? COR.ciano, opts.edge ?? COR.cianoEscuro), outlinedText(scene, 0, -2, title, 40, '#ffffff', TXT.cianoEscuro)]);
  card.add(fita);
  let closing = false;
  const close = () => {
    if (closing) return;
    closing = true;
    scene.tweens.add({ targets: layer, alpha: 0, duration: 180, onComplete: () => { layer.destroy(); onClosed(); } });
  };
  if (opts.closable !== false) card.add(closeButton(scene, w / 2 - 22, -h / 2 + 10, close));
  card.setScale(0.7);
  scene.tweens.add({ targets: card, scale: 1, duration: 300, ease: 'Back.Out' });
  return { layer, card, close };
}

/** Texto comum (sem contorno) para descrições dentro dos pop-ups. */
export function plainText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color: string = TXT.texto, wrap = 0) {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold', align: 'center', wordWrap: wrap ? { width: wrap } : undefined, lineSpacing: 4 })
    .setOrigin(0.5);
}
