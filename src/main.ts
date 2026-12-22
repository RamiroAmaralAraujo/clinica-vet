import * as Phaser from 'phaser';
import { Game } from './core/Game';
import { clearSave, exportSave, importSave, loadSave, lockSaves, writeSave } from './core/save';
import { dinheiroDeTeste } from './core/teste';
import { BoardScene } from './scenes/BoardScene';
import { H, NITIDEZ, W, textosNitidos } from './ui/tela';
import { CombinaScene } from './scenes/CombinaScene';
import { MundoScene } from './scenes/MundoScene';
import { PremiosScene } from './scenes/PremiosScene';
import { ajustes, mudarAjuste, som, temVibracao } from './ui/som';
import './style.css';

const game = new Game(loadSave());
dinheiroDeTeste(game.state);
writeSave(game.state);

textosNitidos();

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
  height: Math.round(H * NITIDEZ),
  transparent: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [],
  callbacks: {
    // o estado do jogo (moedas, progresso de cada minigame) é um só, compartilhado por todas as telas
    postBoot: (pg) => {
      pg.registry.set('game', game);
      pg.scene.add('board', BoardScene, false);
      pg.scene.add('combina', CombinaScene, false);
      pg.scene.add('mundo', MundoScene, true);
      pg.scene.add('premios', PremiosScene, false); // por último: abre por cima das outras
    },
  },
});

// acesso para os testes automáticos de tela (não muda nada no jogo)
(window as unknown as { clinicaVet: Phaser.Game }).clinicaVet = phaserGame;

// ---------- Menu (HTML por cima do jogo) ----------
const menu = document.getElementById('menu')!;
const saveBox = document.getElementById('save-code') as HTMLTextAreaElement;
const status = document.getElementById('menu-status')!;

window.addEventListener('open-menu', () => {
  status.textContent = '';
  saveBox.value = '';
  menu.hidden = false;
});
document.getElementById('menu-close')!.onclick = () => (menu.hidden = true);
// som e vibração: valem na hora e ficam guardados neste aparelho
for (const [id, chave, nome] of [['btn-som', 'som', 'Som'], ['btn-vibrar', 'vibrar', 'Vibração']] as const) {
  const b = document.getElementById(id)!;
  const pintar = () => {
    const fim = chave === 'vibrar' ? 'a' : 'o';
    b.textContent = `${nome}: ${ajustes[chave] ? 'ligad' : 'desligad'}${fim}`;
    b.setAttribute('aria-pressed', String(ajustes[chave]));
  };
  b.onclick = () => {
    mudarAjuste(chave, !ajustes[chave]);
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

// ---------- PWA: funciona offline depois da primeira abertura ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
