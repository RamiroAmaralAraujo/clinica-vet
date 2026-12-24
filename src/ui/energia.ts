// Energia fora do tabuleiro: o cartão "acabou a energia", com a espera, o lanche e o que dá para fazer sem ela.
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import { writeSave } from '../core/save';
import { BALANCE } from '../data/balance';
import { button, outlinedText, plainText, popupFrame } from './kit';
import { COR, TXT } from './paleta';
import { barra } from './quadros';
import { som } from './som';

/** Tempo em "4:05" ou "1:12:30". */
export function relogioDaEnergia(segundos: number) {
  const s = Math.max(0, Math.ceil(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
}

/** "2 minutos", "1 min 48 s". */
export function ritmoDaEnergia(segundos: number) {
  const m = Math.floor(segundos / 60);
  const s = Math.round(segundos % 60);
  return s ? `${m ? `${m} min ` : ''}${s} s` : m === 1 ? '1 minuto' : `${m} minutos`;
}

/** Quanto falta para encher, em "3 h 20 min". */
function tempoLongo(segundos: number) {
  const min = Math.max(1, Math.ceil(segundos / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

/** As regras de agora em duas linhas: ritmo, limite e quando enche. */
export function textoDaRecarga(g: Game) {
  const max = g.energiaMax();
  const cheia = g.state.energy >= max;
  const enche = cheia ? 'A bateria está cheia' : `Enche em ${tempoLongo(g.segundosParaEnergia(max))}`;
  return `Volta 1 a cada ${ritmoDaEnergia(g.segundosPorEnergia())}, até ${max}.\n${enche}${g.apagao.escuro ? '. Os postes aumentam o limite!' : cheia ? '!' : ', até com o jogo fechado.'}`;
}

export function lanchesDeHoje(g: Game) {
  const n = g.lanchesHoje();
  return n === 0 ? 'Os lanches de hoje acabaram. Amanhã tem mais!' : n === 1 ? 'Resta 1 lanche hoje' : `Restam ${n} lanches hoje`;
}

/** Rótulo "texto + raio + custo" centrado num botão (criado com o texto vazio). */
export function rotuloDeEnergia(scene: Phaser.Scene, b: Phaser.GameObjects.Container, texto: string, custo: number, tam: number) {
  const t = outlinedText(scene, 0, -1, texto, tam, '#ffffff', '#00000055').setOrigin(0, 0.5);
  const n = outlinedText(scene, 0, -1, String(custo), tam, '#ffffff', '#00000055').setOrigin(0, 0.5);
  const lado = tam * 1.45;
  const x = -(t.width + lado + n.width + 12) / 2;
  t.setX(x);
  n.setX(x + t.width + lado + 12);
  b.add([t, scene.add.image(x + t.width + 8 + lado / 2, -3, 'hud-energia').setDisplaySize(lado, lado), n]);
  return b;
}

/** Botão do lanche, com o preço de agora. `aoComprar` roda depois da compra. */
export function botaoDoLanche(scene: Phaser.Scene, g: Game, x: number, y: number, aoComprar: () => void) {
  const preco = g.precoDaEnergia();
  const tem = g.lanchesHoje() > 0;
  const pode = g.state.coins >= preco && tem && g.state.energy < g.energiaMax();
  const b = button(scene, x, y, 420, 88, tem ? `+${BALANCE.energyPack} de energia   ${preco}` : 'Mais lanche amanhã', pode ? COR.verde : 0xb9a9c9, pode ? COR.verdeEscuro : 0x8e7ca3, () => {
    if (!g.buyEnergy()) return som('erro');
    writeSave(g.state);
    som('premio');
    aoComprar();
  }, 29);
  if (tem) b.add(scene.add.image(176, -3, 'hud-moeda').setDisplaySize(44, 44));
  return b;
}

/**
 * Faltou energia para `custo`. Quando ela chega (esperando ou comprando), o cartão fecha e `aoTer` roda.
 * `aoSair` é o X; `aoBrincar` abre os jogos rápidos, que usam ingressos.
 */
export function semEnergia(scene: Phaser.Scene, g: Game, custo: number, aoTer: () => void, aoSair: () => void, aoBrincar?: () => void) {
  som('erro');
  const brinca = aoBrincar && g.diversao.aberta();
  let feito = false;
  const p = popupFrame(scene, 'Acabou a energia', 620, brinca ? 760 : 660, () => { if (!feito) aoSair(); }, { cy: 640 });
  const { card } = p;
  const topo = brinca ? -380 : -330;
  const ic = scene.add.image(0, topo + 170, 'hud-energia').setDisplaySize(150, 150);
  scene.tweens.add({ targets: ic, scale: ic.scale * 1.07, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  card.add([scene.add.image(0, topo + 170, 'brilho').setDisplaySize(290, 290).setTint(0x9be3f0), ic]);
  const tem = outlinedText(scene, 0, topo + 285, '', 30, '#ffffff', TXT.roxoEscuro);
  const espera = plainText(scene, 0, topo + 352, '', 27, TXT.texto, 520);
  let enche: Phaser.GameObjects.Graphics | null = null;
  card.add([tem, espera, plainText(scene, 0, topo + 406, textoDaRecarga(g), 20, TXT.suave, 560)]);
  const pronto = () => {
    if (feito) return;
    feito = true;
    p.layer.destroy();
    aoTer();
  };
  const olhar = () => {
    g.tickEnergy();
    if (g.state.energy >= custo) return pronto();
    tem.setText(`${g.state.energy} de ${custo}`);
    espera.setText(`Próxima partida em ${relogioDaEnergia(g.segundosParaEnergia(custo))}`);
    enche?.destroy();
    enche = barra(scene, 0, topo + 316, 320, 20, g.state.energy / custo, COR.ciano);
    card.add(enche);
  };
  olhar();
  if (feito) return;
  const t = scene.time.addEvent({ delay: 1000, loop: true, callback: olhar });
  p.layer.once(Phaser.GameObjects.Events.DESTROY, () => t.remove());
  // o botão se refaz a cada compra: preço novo e um lanche a menos
  let lanche: Phaser.GameObjects.GameObject[] = [];
  const porLanche = () => {
    for (const o of lanche) o.destroy();
    lanche = [botaoDoLanche(scene, g, 0, topo + 496, () => {
      if (g.state.energy >= custo) return pronto();
      olhar();
      porLanche();
    }), plainText(scene, 0, topo + 556, lanchesDeHoje(g), 19, TXT.suave, 520)];
    card.add(lanche);
  };
  porLanche();
  if (!brinca) return;
  const n = g.state.diversao.ingressos;
  const b = button(scene, 0, topo + 620, 420, 74, n ? `     Jogar com ${n} ingresso${n === 1 ? '' : 's'}` : '     Ver os jogos rápidos', COR.roxo, COR.roxoBorda, () => {
    feito = true;
    p.layer.destroy();
    aoBrincar();
  }, 26);
  b.add(scene.add.image(-168, -3, 'ingresso').setDisplaySize(50, 50));
  card.add(b);
}
