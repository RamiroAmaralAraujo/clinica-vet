import * as Phaser from 'phaser';
import { Game } from './core/Game';
import { clearSave, exportSave, importSave, loadSave, lockSaves, writeSave } from './core/save';
import { BoardScene, H, W } from './scenes/BoardScene';
import './style.css';

const game = new Game(loadSave());
writeSave(game.state);

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#fdf6ec',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [],
  callbacks: {
    postBoot: (pg) => pg.scene.add('board', BoardScene, true, { game }),
  },
});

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
