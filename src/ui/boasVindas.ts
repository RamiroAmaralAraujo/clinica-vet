// Apresentação curta na primeira vez que uma tela abre: um morador do bairro explica para que ela serve.
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import { writeSave } from '../core/save';
import { PERSONAGENS, type PersonagemId } from '../data/historia';
import { button, plainText, popupFrame } from './kit';
import { COR, TXT } from './paleta';

const TELAS: Record<'diversao' | 'premios', { titulo: string; quem: PersonagemId; linhas: string[] }> = {
  diversao: {
    titulo: 'Oi, doutora!',
    quem: 'teo',
    linhas: ['Aqui ficam os jogos rápidos e os desafios do bairro.', 'Escavação, receita, plantão e pescaria gastam ingressos. Cada paciente atendido rende ingressos novos.', 'Quadro amarelo é novidade esperando você!'],
  },
  premios: {
    titulo: 'Seus prêmios',
    quem: 'lurdes',
    linhas: ['Tudo o que você faz na clínica junta prêmios aqui.', 'Passe uma vez por dia: tem presente, roleta e tarefas novas.', 'Quadro amarelo quer dizer que já dá para pegar!'],
  },
};

/** Mostra a apresentação se esta for a primeira visita. Fica anotado no save. */
export function boasVindas(scene: Phaser.Scene, g: Game, tela: keyof typeof TELAS) {
  const id = `dica_${tela}`;
  if (g.state.seenChapters.includes(id)) return;
  g.state.seenChapters.push(id);
  writeSave(g.state);
  const t = TELAS[tela];
  const quem = PERSONAGENS[t.quem];
  const { card, close } = popupFrame(scene, t.titulo, 600, 700, () => {});
  const bola = scene.add.graphics();
  bola.fillStyle(quem.cor, 1).fillCircle(0, -205, 82);
  card.add(bola);
  const rosto = `${quem.sprite}-rosto`;
  if (scene.textures.exists(rosto)) card.add(scene.add.image(0, -205, rosto).setDisplaySize(150, 150));
  let y = -100;
  t.linhas.forEach((linha, k) => {
    const txt = plainText(scene, 0, y, linha, k === 0 ? 26 : 24, k === 0 ? TXT.roxoEscuro : TXT.texto, 500).setOrigin(0.5, 0);
    y += txt.height + 20;
    card.add(txt);
  });
  card.add(button(scene, 0, 252, 300, 84, 'Entendi!', COR.verde, COR.verdeEscuro, close, 32));
}
