import * as Phaser from 'phaser';
import { Game } from './core/Game';
import { clearSave, exportSave, importSave, loadSave, lockSaves, writeSave } from './core/save';
import { dinheiroDeTeste, pularParaCapitulo } from './core/teste';
import { BoardScene } from './scenes/BoardScene';
import { usarImagensLeves } from './ui/arquivos';
import { ALTURA, NITIDEZ, W, textosNitidos } from './ui/tela';
import { CombinaScene } from './scenes/CombinaScene';
import { DiversaoScene } from './scenes/DiversaoScene';
import { DomicilioScene } from './scenes/DomicilioScene';
import { MundoScene } from './scenes/MundoScene';
import { luzDaHora, telaInicial } from './core/mundo';
import { CAPITULOS } from './data/historia';
import { PremiosScene } from './scenes/PremiosScene';
import { temaDaTela } from './core/musica';
import { ligarMusica } from './ui/musica';
import { ajustes, mudarAjuste, som, temVibracao } from './ui/som';
import './style.css';

const game = new Game(loadSave());
dinheiroDeTeste(game.state);
writeSave(game.state);

textosNitidos();
usarImagensLeves();

// presença: com o app aberto o relógio anda; ficou fora um tempo, a clínica rende (ver Premios.marcarPresenca)
game.premios.marcarPresenca();
setInterval(() => {
  if (!document.hidden) game.premios.marcarPresenca();
}, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) writeSave(game.state);
});

const phaserGame = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: Math.round(W * NITIDEZ),
  height: Math.round(ALTURA * NITIDEZ),
  transparent: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [],
  callbacks: {
    // o estado do jogo (moedas, progresso de cada minigame) é um só, compartilhado por todas as telas
    postBoot: (pg) => {
      pg.registry.set('game', game);
      pg.scene.add('board', BoardScene, false);
      pg.scene.add('combina', CombinaScene, false);
      const inicio = telaInicial(game.chapter());
      pg.scene.add('domicilio', DomicilioScene, inicio === 'domicilio');
      pg.scene.add('mundo', MundoScene, inicio === 'mundo');
      // por último: abrem por cima das outras
      pg.scene.add('premios', PremiosScene, false);
      pg.scene.add('diversao', DiversaoScene, false);
    },
  },
});

// música de fundo: muda com a tela aberta e com a hora (Prêmios e Diversão abrem por cima e não trocam a música)
let telaDaMusica = 'mundo';
ligarMusica(() => {
  const cena = phaserGame.scene.getScenes(true).find((c) => ['board', 'combina', 'domicilio', 'mundo'].includes(c.scene.key));
  if (cena) telaDaMusica = cena.scene.key;
  return temaDaTela(telaDaMusica, luzDaHora(new Date().getHours())?.postes ?? false);
});

// acesso para os testes automáticos de tela (não muda nada no jogo)
(window as unknown as { clinicaVet: Phaser.Game }).clinicaVet = phaserGame;

// economia de bateria: 30 quadros por segundo em vez de 60 ou mais
function limitarQuadros() {
  phaserGame.loop.setFPSLimit(ajustes.economia ? 30 : 0);
}
phaserGame.events.once('ready', limitarQuadros);

// ---------- Menu (HTML por cima do jogo) ----------
const menu = document.getElementById('menu')!;
const saveBox = document.getElementById('save-code') as HTMLTextAreaElement;
const status = document.getElementById('menu-status')!;

window.addEventListener('open-menu', () => {
  status.textContent = '';
  saveBox.value = '';
  opcoesDeCapitulo();
  menu.hidden = false;
});
document.getElementById('menu-close')!.onclick = () => (menu.hidden = true);
// som e vibração: valem na hora e ficam guardados neste aparelho
for (const [id, chave, nome] of [['btn-som', 'som', 'Som'], ['btn-musica', 'musica', 'Música'], ['btn-vibrar', 'vibrar', 'Vibração'], ['btn-economia', 'economia', 'Economia de bateria']] as const) {
  const b = document.getElementById(id)!;
  const pintar = () => {
    const fim = chave === 'som' ? 'o' : 'a';
    b.textContent = `${nome}: ${ajustes[chave] ? 'ligad' : 'desligad'}${fim}`;
    b.setAttribute('aria-pressed', String(ajustes[chave]));
  };
  b.onclick = () => {
    mudarAjuste(chave, !ajustes[chave]);
    if (chave === 'economia') limitarQuadros();
    pintar();
    som('moeda');
  };
  if (chave === 'vibrar') b.hidden = !temVibracao;
  pintar();
}
document.getElementById('btn-export')!.onclick = async () => {
  saveBox.value = exportSave(game.state);
  saveBox.select();
  try {
    await navigator.clipboard.writeText(saveBox.value);
    status.textContent = 'Código copiado. Guarde em um lugar seguro.';
  } catch {
    status.textContent = 'Copie o código acima e guarde em um lugar seguro.';
  }
};
document.getElementById('btn-import')!.onclick = () => {
  const data = importSave(saveBox.value);
  if (!data) {
    status.textContent = 'Código inválido. Cole o código completo na caixa.';
    return;
  }
  lockSaves();
  writeSave(data, true);
  location.reload();
};
document.getElementById('btn-energy')!.onclick = () => {
  game.state.energy += 50;
  writeSave(game.state);
  status.textContent = '+50 de energia (teste).';
};
// pular a história (teste): só para a frente
const selCapitulo = document.getElementById('sel-capitulo') as HTMLSelectElement;
const btnCapitulo = document.getElementById('btn-capitulo') as HTMLButtonElement;
function opcoesDeCapitulo() {
  const adiante = CAPITULOS.filter((c) => c.numero > game.chapter());
  selCapitulo.replaceChildren(...adiante.map((c) => new Option(`${c.numero}. ${c.titulo}`, String(c.numero))));
  selCapitulo.hidden = btnCapitulo.hidden = !adiante.length;
}
btnCapitulo.onclick = () => {
  if (!pularParaCapitulo(game, Number(selCapitulo.value))) return;
  lockSaves();
  writeSave(game.state, true);
  location.reload();
};
const resetBtn = document.getElementById('btn-reset')!;
resetBtn.onclick = () => {
  if (resetBtn.dataset.confirm !== '1') {
    resetBtn.dataset.confirm = '1';
    resetBtn.textContent = 'Toque de novo para apagar tudo';
    return;
  }
  lockSaves();
  clearSave();
  location.reload();
};

// pede ao aparelho para não apagar o progresso quando faltar espaço
void navigator.storage?.persist?.();

// ---------- PWA: funciona offline depois da primeira abertura ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
