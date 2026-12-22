// Como cada prêmio aparece na tela: ícones, textos e a comemoração de quando ele chega.
import * as Phaser from 'phaser';
import type { Premio } from '../data/premios';
import { confettiFx } from './fx';
import { outlinedText } from './kit';
import { COR, TXT } from './paleta';
import { som, vibrar } from './som';
import { ALTURA, H, W } from './tela';

/** Encaixa a imagem num quadrado sem distorcer. */
export function encaixada(scene: Phaser.Scene, x: number, y: number, textura: string, lado: number) {
  const img = scene.add.image(x, y, scene.textures.exists(textura) ? textura : 'hud-figurinhas');
  return img.setScale(Math.min(lado / img.width, lado / img.height));
}

/** [textura, texto] de cada parte do prêmio. */
export function partesDoPremio(p: Premio): [string, string][] {
  const out: [string, string][] = [];
  if (p.moedas) out.push(['hud-moeda', `+${p.moedas}`]);
  if (p.energia) out.push(['hud-energia', `+${p.energia}`]);
  if (p.patinhas) out.push(['combina-patinha', `+${p.patinhas}`]);
  if (p.figurinhas) out.push(['hud-figurinhas', p.figurinhas > 1 ? `x${p.figurinhas}` : 'Pacote']);
  if (p.fichas) out.push(['hud-roleta', p.fichas > 1 ? `x${p.fichas}` : 'Giro']);
  if (p.ingressos) out.push(['ingresso', `+${p.ingressos}`]);
  if (p.presente) out.push(['tile-presente', 'Presente']);
  if (p.bau) out.push(['tile-bau', 'Baú']);
  if (p.tesoura) out.push(['item-tesoura', 'Tesoura']);
  if (p.coringa) out.push(['item-coringa', p.coringa > 1 ? `x${p.coringa}` : 'Coringa']);
  return out;
}

/** Fileira pequena de ícones com o texto embaixo, centrada em (x, y). */
export function fileiraDePremio(scene: Phaser.Scene, x: number, y: number, p: Premio, lado = 44, passo = lado * 1.55) {
  const c = scene.add.container(x, y);
  const partes = partesDoPremio(p);
  partes.forEach(([tex, txt], k) => {
    const px = (k - (partes.length - 1) / 2) * passo;
    const t = outlinedText(scene, px, lado * 0.62, txt, Math.round(lado * 0.38), '#7a4a12', '#ffffff');
    if (partes.length > 1) t.setScale(Math.min(1, (passo - 6) / t.width)); // rótulos vizinhos não se encostam
    c.add([encaixada(scene, px, 0, tex, lado), t]);
  });
  return c;
}

/** "Você ganhou!": as partes do prêmio pulam na tela. Fecha com um toque. */
export function mostrarGanho(scene: Phaser.Scene, p: Premio, titulo = 'Você ganhou!', aoFechar: () => void = () => {}) {
  som('premio');
  vibrar(25);
  const layer = scene.add.container(0, 0).setDepth(320);
  const dim = scene.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, 0.78).setInteractive();
  const raios = scene.add.image(W / 2, 600, 'raios').setDisplaySize(900, 900).setAlpha(0.8);
  scene.tweens.add({ targets: raios, angle: 360, duration: 12000, repeat: -1 });
  const t = outlinedText(scene, W / 2, 380, titulo, 56, TXT.dourado, TXT.roxoEscuro).setScale(0);
  scene.tweens.add({ targets: t, scale: 1, duration: 380, ease: 'Back.Out' });
  layer.add([dim, raios, t]);
  const partes = partesDoPremio(p);
  const passo = Math.min(190, 640 / partes.length);
  partes.forEach(([tex, txt], k) => {
    const c = scene.add.container(W / 2 + (k - (partes.length - 1) / 2) * passo, 600);
    c.add([scene.add.image(0, 0, 'brilho').setDisplaySize(passo * 1.3, passo * 1.3).setTint(0xfff0a0), encaixada(scene, 0, 0, tex, passo * 0.72), outlinedText(scene, 0, passo * 0.52, txt, 34, '#ffffff', TXT.contorno)]);
    c.setScale(0);
    layer.add(c);
    scene.tweens.add({ targets: c, scale: 1, duration: 420, delay: 160 + k * 130, ease: 'Back.Out' });
  });
  layer.add(outlinedText(scene, W / 2, 860, 'Toque para continuar', 26, '#ffffff', TXT.contorno).setAlpha(0.8));
  confettiFx(scene, W / 2, 470, 50, 330);
  scene.time.delayedCall(350, () =>
    dim.once('pointerup', () => {
      scene.tweens.add({ targets: layer, alpha: 0, duration: 160, onComplete: () => { layer.destroy(); aoFechar(); } });
    }),
  );
}
