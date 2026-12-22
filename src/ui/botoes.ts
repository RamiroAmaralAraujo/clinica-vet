// Balões e botões que aparecem por cima dos mapas (a cidade e as visitas a domicílio).
import * as Phaser from 'phaser';
import type { PontoDeInteresse } from '../data/mundo';
import { outlinedText } from './kit';
import { COR } from './paleta';

/** Balão de um minigame com a ponta em (x, y): ícone redondo, fita com o nome, cadeado e aviso. */
export function balaoDoMapa(scene: Phaser.Scene, x: number, y: number, p: Pick<PontoDeInteresse, 'icone' | 'rotulo' | 'acao' | 'trancado' | 'alerta'>) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const r = 50;
  const cy = -r - 34;
  g.fillStyle(0x000000, 0.18).fillCircle(0, cy + 6, r + 6);
  g.fillStyle(COR.roxoBorda, 1).fillTriangle(-16, cy + r - 6, 16, cy + r - 6, 0, 0);
  g.fillStyle(p.trancado ? 0x9b8fb0 : COR.roxo, 1).fillCircle(0, cy, r + 6);
  g.fillStyle(p.trancado ? 0xe1dbe9 : 0xfff8ec, 1).fillCircle(0, cy, r - 2);
  c.add(g);
  const ic = scene.add.image(0, cy + 2, p.icone);
  const lado = r * 1.45;
  ic.setScale(Math.min(lado / ic.width, lado / ic.height));
  if (p.trancado) ic.setTint(0x8a8398);
  c.add(ic);
  if (p.trancado) {
    const cad = scene.add.graphics();
    cad.lineStyle(6, 0x6a5e80, 1).beginPath().arc(26, cy + 18, 10, Math.PI, 0).strokePath();
    cad.fillStyle(0xffc83c, 1).fillRoundedRect(12, cy + 18, 28, 24, 6);
    c.add(cad);
  }
  if (p.alerta) {
    const al = scene.add.container(r - 4, cy - r + 6);
    const ag = scene.add.graphics();
    ag.fillStyle(0xffffff, 1).fillCircle(0, 0, 18);
    ag.fillStyle(0xe2463f, 1).fillCircle(0, 0, 14);
    al.add([ag, outlinedText(scene, 0, -1, '!', 22, '#ffffff', '#a02020')]);
    c.add(al);
    scene.tweens.add({ targets: al, scale: 1.2, duration: 500, yoyo: true, repeat: -1 });
  }
  // fita com o nome embaixo do balão
  const obra = p.acao === 'reforma' || p.acao === 'comprar';
  const cor = p.trancado ? 0xaaa0b9 : p.acao === 'combina' ? 0xff7aa8 : obra ? 0xffb020 : COR.ciano;
  const borda = p.trancado ? 0x7d7390 : p.acao === 'combina' ? 0xc2456f : obra ? 0xb36b00 : COR.cianoEscuro;
  const nome = outlinedText(scene, 0, 18, p.rotulo, 21, '#ffffff', '#' + borda.toString(16).padStart(6, '0'));
  const fita = scene.add.graphics();
  fita.fillStyle(0xffffff, 1).fillRoundedRect(-nome.width / 2 - 16, 0, nome.width + 32, 38, 14);
  fita.fillStyle(cor, 1).fillRoundedRect(-nome.width / 2 - 13, 3, nome.width + 26, 32, 12);
  c.add([fita, nome]);
  // a área de toque de um container conta a partir do canto (0,0 = -largura/2, -altura/2)
  const larg = Math.max(2 * r + 20, nome.width + 40);
  const alt = 2 * r + 80;
  c.setSize(larg, alt);
  c.setInteractive(new Phaser.Geom.Rectangle(0, cy - r - 8 + alt / 2, larg, 2 * r + 70), Phaser.Geom.Rectangle.Contains);
  return c;
}

/** Presente no canto: abre a central de prêmios. */
export const botaoPremios = (scene: Phaser.Scene, x: number, y: number, aoTocar: () => void) =>
  botaoDeCanto(scene, x, y, { icone: 'tile-presente', nome: 'Prêmios', cor: 0xff7aa8, borda: 0xc23a6e, traco: '#8a1d4c' }, aoTocar);

/** Ingresso no canto: abre a central de jogos. */
export const botaoDiversao = (scene: Phaser.Scene, x: number, y: number, aoTocar: () => void) =>
  botaoDeCanto(scene, x, y, { icone: 'ingresso', nome: 'Diversão', cor: 0x9b6be0, borda: 0x6a3fa0, traco: '#4a2d78' }, aoTocar);

/** Enfeite da época no canto: abre a festa do bairro. */
export const botaoFesta = (scene: Phaser.Scene, x: number, y: number, icone: string, cor: number, aoTocar: () => void) =>
  botaoDeCanto(scene, x, y, { icone, nome: 'Festa', cor: 0xfff1d6, borda: cor, traco: '#4a2d78' }, aoTocar);

/** Envelope no canto: abre o correio do bairro. */
export const botaoCartas = (scene: Phaser.Scene, x: number, y: number, aoTocar: () => void) =>
  botaoDeCanto(scene, x, y, { icone: 'carta', nome: 'Cartas', cor: 0xffe9c4, borda: 0xd08a34, traco: '#7a4a12' }, aoTocar);

/** Bússola no canto: o guia que apresenta as telas do jogo. */
export const botaoGuia = (scene: Phaser.Scene, x: number, y: number, aoTocar: () => void) =>
  botaoDeCanto(scene, x, y, { icone: 'guia', nome: 'Guia', cor: 0xfff1d6, borda: 0x2a9fb6, traco: '#155a6a' }, aoTocar);

/** Rosto da doutora com o nível: abre a carteirinha. */
export function retratoDaDoutora(scene: Phaser.Scene, x: number, y: number, nivel: number, aoTocar: () => void) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillCircle(0, 5, 42).fillStyle(COR.roxoBorda, 1).fillCircle(0, 0, 42).fillStyle(0xf3e7fe, 1).fillCircle(0, 0, 37);
  const rosto = scene.add.image(0, 0, 'fabrine-rosto').setDisplaySize(72, 72);
  const n = scene.add.graphics();
  n.fillStyle(0xffffff, 1).fillCircle(32, 28, 20).fillStyle(0xffb020, 1).fillCircle(32, 28, 17);
  c.add([g, rosto, n, outlinedText(scene, 32, 27, String(nivel), 20, '#ffffff', '#8a4a00')]);
  c.setSize(92, 92).setInteractive({ useHandCursor: true });
  c.on('pointerup', aoTocar);
  return c;
}

/** Botão quadrado com nome embaixo. A bolinha vermelha avisa que tem algo para pegar. */
function botaoDeCanto(scene: Phaser.Scene, x: number, y: number, v: { icone: string; nome: string; cor: number; borda: number; traco: string }, aoTocar: () => void) {
  const botao = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillRoundedRect(-44, -38, 88, 88, 26);
  g.fillStyle(v.borda, 1).fillRoundedRect(-44, -42, 88, 88, 26);
  g.fillStyle(v.cor, 1).fillRoundedRect(-44, -44, 88, 82, 26);
  g.fillStyle(0xffffff, 0.3).fillRoundedRect(-34, -39, 68, 12, 6);
  const ic = scene.add.image(0, -6, v.icone).setDisplaySize(72, 72);
  const alerta = scene.add.container(36, -36);
  const ag = scene.add.graphics();
  ag.fillStyle(0xffffff, 1).fillCircle(0, 0, 18).fillStyle(0xd7263d, 1).fillCircle(0, 0, 14);
  alerta.add([ag, outlinedText(scene, 0, -1, '!', 22, '#ffffff', '#8a1020')]);
  scene.tweens.add({ targets: alerta, scale: 1.2, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  botao.add([g, ic, outlinedText(scene, 0, 44, v.nome, 20, '#ffffff', v.traco), alerta]);
  botao.setSize(92, 96).setInteractive({ useHandCursor: true });
  botao.on('pointerup', aoTocar);
  return { botao, alerta };
}

/** Bolinha vermelha com "!" que pulsa, para pôr ao lado de um contador. */
export function alertaVermelho(scene: Phaser.Scene, x: number, y: number) {
  const g = scene.add.graphics();
  g.fillStyle(0xffffff, 1).fillCircle(0, 0, 17).fillStyle(0xd7263d, 1).fillCircle(0, 0, 13);
  const c = scene.add.container(x, y, [g, outlinedText(scene, 0, -1, '!', 21, '#ffffff', '#8a1020')]);
  scene.tweens.add({ targets: c, scale: 1.2, duration: 500, yoyo: true, repeat: -1 });
  return c;
}
