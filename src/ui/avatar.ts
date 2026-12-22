// Rosto redondo de um personagem: moldura, fundo e o rosto já cortado em círculo (arte/ia/avatares.py), sempre no centro.
// Todo rosto dentro de uma bolinha passa por aqui, para nenhum lugar encaixar a imagem do seu próprio jeito.
import type * as Phaser from 'phaser';
import { PERSONAGENS, type PersonagemId } from '../data/historia';
import { comPintura } from './fundos';

export interface OpcoesDoAvatar {
  borda?: number; // cor da moldura (sem ela, a cor do personagem)
  fundo?: number;
  apagado?: boolean; // quem ainda não chegou: só a silhueta
}

/** `lado` é o diâmetro com a moldura. */
export function avatar(scene: Phaser.Scene, x: number, y: number, quem: PersonagemId, lado: number, o: OpcoesDoAvatar = {}) {
  const c = scene.add.container(x, y);
  const aro = Math.max(3, Math.round(lado * 0.055));
  const g = scene.add.graphics();
  g.fillStyle(o.apagado ? 0x9b93a8 : (o.borda ?? PERSONAGENS[quem].cor), 1).fillCircle(0, 0, lado / 2);
  g.fillStyle(o.fundo ?? 0xf3e7fe, 1).fillCircle(0, 0, lado / 2 - aro);
  c.add(g);
  const textura = `${PERSONAGENS[quem].sprite}-rosto`;
  if (!scene.textures.exists(textura)) return c; // não carregou: fica a bolinha
  const rosto = scene.add.image(0, 0, textura).setDisplaySize(lado - aro * 2, lado - aro * 2);
  if (o.apagado) rosto.setTint(0x5a4a78).setTintMode(1).setAlpha(0.45);
  c.add(rosto);
  return c;
}

/** Retrato grande (só carrega quando uma tela pede): entra no lugar assim que chega, com o pé em (x, y). */
export function retratoGrande(scene: Phaser.Scene, x: number, y: number, quem: PersonagemId, altura: number) {
  const c = scene.add.container(x, y);
  const id = PERSONAGENS[quem].sprite;
  const jaTinha = scene.textures.exists(id);
  comPintura(scene, id, () => {
    if (!c.active || !scene.textures.exists(id)) return;
    const img = scene.add.image(0, 0, id).setOrigin(0.5, 1);
    img.setScale(altura / img.height);
    c.add(img);
    if (jaTinha) return;
    img.setAlpha(0);
    scene.tweens.add({ targets: img, alpha: 1, duration: 180 });
  });
  return c;
}
