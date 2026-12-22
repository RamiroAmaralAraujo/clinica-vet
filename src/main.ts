import * as Phaser from 'phaser';
import { Game } from './core/Game';
import { clearSave, exportSave, importSave, loadSave, lockSaves, nomeDaCopia, writeSave } from './core/save';
import { avisar } from './ui/aviso';
import { dinheiroDeTeste, pularParaCapitulo } from './core/teste';
import { BoardScene } from './scenes/BoardScene';
import { usarImagensLeves } from './ui/arquivos';
import { ligarCarregamento } from './ui/carregamento';
import { ALTURA, NITIDEZ, W, textosNitidos } from './ui/tela';
import { CombinaScene } from './scenes/CombinaScene';
import { abrirDiversao, DiversaoScene } from './scenes/DiversaoScene';
import { DomicilioScene } from './scenes/DomicilioScene';
import { CENAS_DE_MINIGAME } from './scenes/minigames';
import { MundoScene } from './scenes/MundoScene';
import { telaInicial } from './core/mundo';
import { CAPITULOS } from './data/historia';
import { PremiosScene } from './scenes/PremiosScene';
import { temaDaTela } from './core/musica';
import { ligarMusica } from './ui/musica';
import { ajustes, mudarAjuste, som, temVibracao } from './ui/som';
import './style.css';

const aberto = loadSave();
const game = new Game(aberto.data);
dinheiroDeTeste(game.state);
writeSave(game.state);

textosNitidos();
usarImagensLeves();
ligarCarregamento(() => game.chapter());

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
  // imagem que faltou (sem internet, por exemplo) não vira o quadrado preto e verde do Phaser: fica invisível
  ...(import.meta.env.PROD ? { images: { missing: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' } } : {}),
  callbacks: {
    // o estado do jogo (moedas, progresso de cada minigame) é um só, compartilhado por todas as telas
    postBoot: (pg) => {
      pg.registry.set('game', game);
      pg.scene.add('board', BoardScene, false);
      pg.scene.add('combina', CombinaScene, false);
      for (const [k, Cena] of Object.entries(CENAS_DE_MINIGAME)) pg.scene.add(k, Cena, false);
      const inicio = telaInicial(game.chapter());
      pg.scene.add('domicilio', DomicilioScene, inicio === 'domicilio');
      pg.scene.add('mundo', MundoScene, inicio === 'mundo');
      // por último: abrem por cima das outras
      pg.scene.add('premios', PremiosScene, false);
      pg.scene.add('diversao', DiversaoScene, false);
    },
  },
});

// música de fundo: muda com a tela aberta (Prêmios e Diversão abrem por cima e não trocam a música)
let telaDaMusica = 'mundo';
ligarMusica(() => {
  const cena = phaserGame.scene.getScenes(true).find((c) => ['board', 'combina', 'domicilio', 'mundo'].includes(c.scene.key) || c.scene.key.startsWith('mg-'));
  if (cena) telaDaMusica = cena.scene.key;
  return temaDaTela(telaDaMusica);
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
document.getElementById('btn-novidades')!.onclick = () => {
  const tela = phaserGame.scene.getScenes(true).find((s) => ['mundo', 'domicilio', 'board'].includes(s.scene.key));
  if (!tela) return;
  menu.hidden = true;
  abrirDiversao(tela, 'novidades');
};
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
// cópia do progresso em arquivo: no iPhone abre a folha de compartilhar (Arquivos, mensagem, e-mail)
document.getElementById('btn-copia')!.onclick = async () => {
  const arquivo = new File([exportSave(game.state)], nomeDaCopia(), { type: 'text/plain' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo] });
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(arquivo);
      a.download = arquivo.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    }
    status.textContent = 'Cópia pronta. Guarde o arquivo em um lugar seguro.';
  } catch {
    status.textContent = 'A cópia não foi guardada.';
  }
};
/** Troca o progresso deste aparelho pelo da cópia. */
function usarCopia(codigo: string, falhou: string) {
  const data = importSave(codigo);
  if (!data) {
    status.textContent = falhou;
    return;
  }
  lockSaves();
  writeSave(data, true);
  location.reload();
}
const arquivoDaCopia = document.getElementById('arquivo-copia') as HTMLInputElement;
document.getElementById('btn-abrir-copia')!.onclick = () => arquivoDaCopia.click();
arquivoDaCopia.onchange = async () => {
  const arquivo = arquivoDaCopia.files?.[0];
  arquivoDaCopia.value = '';
  if (arquivo) usarCopia(await arquivo.text(), 'Este arquivo não é uma cópia do jogo, ou é de uma versão mais nova.');
};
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
document.getElementById('btn-import')!.onclick = () => usarCopia(saveBox.value, 'Código inválido. Cole o código completo na caixa.');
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
// fuga do cachorro (teste): a cidade abre com um deles pronto para escapar
document.getElementById('btn-fuga')!.onclick = () => {
  if (game.chapter() < 2) return void (status.textContent = 'Os cães moram na cidade: compre a clínica primeiro.');
  game.state.fuga.proxima = 1;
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

if (aberto.aviso === 'futuro') {
  avisar('O jogo abriu em uma versão antiga. O seu progresso está guardado: atualize para continuar.', 'Atualizar', async () => {
    for (const r of (await navigator.serviceWorker?.getRegistrations?.()) ?? []) await r.unregister();
    location.reload();
  });
} else if (aberto.aviso === 'recuperado') avisar('O último salvamento não abriu, então o jogo voltou para a cópia de reserva.', 'Continuar');

// pede ao aparelho para não apagar o progresso quando faltar espaço
void navigator.storage?.persist?.();

// ---------- PWA: funciona offline depois da primeira abertura ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
