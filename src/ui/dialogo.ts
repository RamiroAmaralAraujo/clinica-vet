// Cena de conversa da história: fundo pintado, retrato de quem fala e caixa de texto com o nome numa fita.
import * as Phaser from 'phaser';
import { fundoReserva, PERSONAGENS, type CenaDef, type Fala, type FundoId } from '../data/historia';
import { COR, TXT } from './paleta';
import { comPintura } from './fundos';
import { FONT, outlinedText, ribbon } from './kit';

import { ALTURA, cobrir, FOLGA, W, H } from './tela';

/** Chuva caindo por cima do cenário: pingos finos, em laço, cada um na sua velocidade. */
export function chuva(scene: Phaser.Scene) {
  const c = scene.add.container(0, 0);
  for (let k = 0; k < 110; k++) {
    const perto = Phaser.Math.FloatBetween(0.5, 1); // os mais perto são maiores, mais claros e mais rápidos
    const x = Phaser.Math.Between(0, W + 160);
    const pingo = scene.add.rectangle(x, -80 - FOLGA, 2.5 * perto, 54 * perto, 0xdfeaff, 0.8 * perto).setAngle(7);
    c.add(pingo);
    const duration = 620 / perto;
    scene.tweens.add({ targets: pingo, x: x - 165, y: ALTURA + 80, duration, repeat: -1, delay: Phaser.Math.Between(0, duration) });
  }
  return c;
}

/**
 * Toca a cena inteira e chama `onFim` quando o jogador passa a última fala (ou toca em Pular).
 * `fachada` é a textura da clínica no estado atual, usada pelas cenas na frente da clínica.
 */
export function tocarCena(scene: Phaser.Scene, cena: CenaDef, fachada: string, onFim: () => void) {
  const layer = scene.add.container(0, 0).setDepth(500).setAlpha(0);
  scene.tweens.add({ targets: layer, alpha: 1, duration: 250 });

  // fundo (algumas falas trocam o lugar, com um esmaecer)
  const fundoLayer = scene.add.container(0, 0);
  layer.add(fundoLayer);
  let fundoAtual = '';
  let querido = '';
  // o cenário pode ainda estar chegando: a conversa segue e ele aparece quando ficar pronto
  const montarFundo = (pedido: FundoId) => {
    querido = pedido;
    comPintura(scene, pedido, () => {
      if (querido === pedido && layer.active) pintarFundo(pedido);
    });
  };
  const pintarFundo = (pedido: FundoId) => {
    // pintura que não carregou: entra outra parecida
    const fundo = pedido === 'fachada' || scene.textures.exists(pedido) ? pedido : fundoReserva(pedido);
    if (fundo === fundoAtual) return;
    const primeiro = fundoAtual === '';
    fundoAtual = fundo;
    const novo = scene.add.container(0, 0);
    const ceu = scene.add.graphics();
    ceu.fillGradientStyle(0xffc98a, 0xffc98a, 0x8e6bc4, 0x8e6bc4, 1).fillRect(0, -FOLGA, W, ALTURA);
    novo.add(ceu);
    if (fundo === 'fachada') {
      if (scene.textures.exists('fundo-bairro')) novo.add(cobrir(scene.add.image(0, 0, 'fundo-bairro')).setTint(0xcfc4e8));
      const chao = scene.add.graphics();
      chao.fillStyle(COR.noite, 0.35).fillEllipse(W / 2, 640, 900, 240);
      // a fachada pode ser quadrada (vende-se) ou a clínica do mini mundo: encaixa sem distorcer
      const img = scene.add.image(W / 2, fachada.startsWith('mundo-') ? 560 : 470, fachada).setOrigin(0.5, fachada.startsWith('mundo-') ? 1 : 0.5);
      img.setScale(Math.min(780 / img.width, 780 / img.height) * (fachada.startsWith('mundo-') ? 0.85 : 1));
      novo.add([chao, img]);
    } else if (scene.textures.exists(fundo)) {
      novo.add(cobrir(scene.add.image(0, 0, fundo)));
      if (fundo.endsWith('-chuva')) novo.add(chuva(scene));
    }
    const velhos = [...fundoLayer.list];
    fundoLayer.add(novo);
    if (primeiro) return;
    novo.setAlpha(0);
    scene.tweens.add({ targets: novo, alpha: 1, duration: 400, onComplete: () => velhos.forEach((v) => v.destroy()) });
  };
  montarFundo(cena.fundo);
  const veu = scene.add.graphics();
  veu.fillGradientStyle(COR.noite, COR.noite, COR.noite, COR.noite, 0, 0, 0.85, 0.85).fillRect(0, 560, W, H + FOLGA - 560);
  const toque = scene.add.rectangle(W / 2, H / 2, W, ALTURA, 0, 0).setInteractive();
  layer.add([veu, toque]);

  // retratos (um de cada lado; quem não está falando some)
  const retratos = scene.add.container(0, 0);
  layer.add(retratos);
  let retratoAtual: Phaser.GameObjects.Image | null = null;
  let chaveAtual = '';

  // caixa de texto
  const caixa = scene.add.container(W / 2, 1100);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillRoundedRect(-336, -116, 672, 250, 36);
  g.fillStyle(COR.roxoBorda, 1).fillRoundedRect(-336, -124, 672, 252, 36);
  g.fillStyle(COR.roxo, 1).fillRoundedRect(-336, -128, 672, 250, 36);
  g.fillStyle(0xfff8ec, 1).fillRoundedRect(-326, -118, 652, 228, 28);
  const texto = scene.add.text(-296, -70, '', { fontFamily: FONT, fontSize: '29px', color: TXT.texto, fontStyle: 'bold', wordWrap: { width: 592 }, lineSpacing: 8 });
  const fita = scene.add.container(0, -128);
  const seta = outlinedText(scene, 290, 84, '▼', 26, '#ffffff', TXT.roxoEscuro);
  scene.tweens.add({ targets: seta, y: 92, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  caixa.add([g, texto, fita, seta]);
  layer.add(caixa);

  // pular
  const pular = scene.add.container(W - 92, 60);
  const pg = scene.add.graphics();
  pg.fillStyle(COR.noite, 0.55).fillRoundedRect(-70, -26, 140, 52, 26);
  pular.add([pg, outlinedText(scene, 0, -1, 'Pular', 24, '#ffffff', TXT.contorno)]);
  pular.setSize(140, 52).setInteractive({ useHandCursor: true });
  layer.add(pular);

  let i = -1;
  let digitando: Phaser.Time.TimerEvent | null = null;
  let completo = '';
  let fim = false;

  const terminar = () => {
    if (fim) return;
    fim = true;
    digitando?.remove();
    scene.tweens.add({ targets: layer, alpha: 0, duration: 250, onComplete: () => { layer.destroy(); onFim(); } });
  };

  const retratoDe = (f: Fala) => (f.quem === 'narrador' ? '' : `${PERSONAGENS[f.quem].sprite}${f.quem === 'fabrine' && f.humor ? `-${f.humor}` : ''}`);
  // enquanto o retrato chega, fica o anterior; se a conversa já andou, vale o da fala nova
  const mostrarRetrato = (f: Fala) => {
    comPintura(scene, retratoDe(f), () => {
      if (cena.falas[i] === f && layer.active && !fim) pintarRetrato(f);
    });
  };
  const pintarRetrato = (f: Fala) => {
    if (f.quem === 'narrador') {
      if (retratoAtual) {
        const velho = retratoAtual;
        scene.tweens.add({ targets: velho, alpha: 0, duration: 200, onComplete: () => velho.destroy() });
        retratoAtual = null;
        chaveAtual = '';
      }
      return;
    }
    const p = PERSONAGENS[f.quem];
    let chave = p.sprite;
    if (f.humor && scene.textures.exists(`${p.sprite}-${f.humor}`)) chave = `${p.sprite}-${f.humor}`;
    if (!scene.textures.exists(chave)) chave = '';
    if (chave === chaveAtual && retratoAtual) {
      scene.tweens.add({ targets: retratoAtual, y: retratoAtual.y - 14, duration: 110, yoyo: true, ease: 'Quad.Out' });
      return;
    }
    if (retratoAtual) {
      const velho = retratoAtual;
      scene.tweens.add({ targets: velho, alpha: 0, duration: 160, onComplete: () => velho.destroy() });
      retratoAtual = null;
    }
    chaveAtual = chave;
    if (!chave) return;
    const esquerda = p.lado === 'esquerda';
    const x = esquerda ? 230 : W - 230;
    const img = scene.add.image(esquerda ? -300 : W + 300, 1000, chave).setOrigin(0.5, 1);
    img.setScale(780 / img.height);
    retratos.add(img);
    retratoAtual = img;
    scene.tweens.add({ targets: img, x, duration: 380, ease: 'Back.Out' });
    scene.tweens.add({ targets: img, scaleY: img.scaleY * 1.012, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 400 });
  };

  const proxima = () => {
    if (fim) return;
    if (digitando && texto.text.length < completo.length) {
      // primeiro toque completa o texto
      digitando.remove();
      digitando = null;
      texto.setText(completo);
      return;
    }
    i++;
    const f = cena.falas[i];
    if (!f) {
      terminar();
      return;
    }
    if (f.fundo) montarFundo(f.fundo);
    mostrarRetrato(f);
    fita.removeAll(true);
    if (f.quem === 'narrador') {
      texto.setFontStyle('bold italic').setColor(TXT.suave);
    } else {
      const p = PERSONAGENS[f.quem];
      texto.setFontStyle('bold').setColor(TXT.texto);
      const largura = Math.max(220, p.nome.length * 22 + 70);
      fita.setX(p.lado === 'esquerda' ? -326 + largura / 2 + 20 : 326 - largura / 2 - 20);
      fita.add([ribbon(scene, largura, 58, p.cor, Phaser.Display.Color.IntegerToColor(p.cor).darken(25).color), outlinedText(scene, 0, -2, p.nome, 30, '#ffffff', '#00000066')]);
      fita.setScale(0.6);
      scene.tweens.add({ targets: fita, scale: 1, duration: 220, ease: 'Back.Out' });
    }
    completo = f.texto;
    // fala comprida (ou letra mais larga, como a do iPhone): diminui até caber na caixa
    for (let tam = 29; tam >= 21; tam -= 2) {
      texto.setFontSize(tam).setText(completo);
      if (texto.height <= 172) break;
    }
    texto.setText('');
    let n = 0;
    digitando = scene.time.addEvent({
      delay: 22,
      repeat: completo.length - 1,
      callback: () => {
        n++;
        texto.setText(completo.slice(0, n));
      },
    });
  };

  // o resto da conversa já vai chegando
  for (const f of cena.falas) for (const id of [f.fundo ?? '', retratoDe(f)]) comPintura(scene, id, () => {});
  toque.on('pointerup', proxima);
  pular.on('pointerup', terminar);
  proxima();
}
