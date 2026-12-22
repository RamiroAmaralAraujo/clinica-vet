// A capa de abertura e a tela de carregamento: ficam em HTML por cima do jogo (index.html, #carga), para a capa
// aparecer antes mesmo de o Phaser chegar. A barra acompanha o carregamento de verdade de cada tela.
import * as Phaser from 'phaser';
import { dicasDoCapitulo } from '../data/dicas';
import { endereco } from './arquivos';

/** Carregou mais rápido que isto (ms): troca direto, sem piscar a tela de carregamento. */
const ESPERA = 300;
/** Uma vez na tela, fica pelo menos isto (ms). */
const MINIMO = { capa: 1600, espera: 700 };
/** Parte da barra da capa que o próprio programa do jogo já gastou para chegar. */
const PROGRAMA = 0.12;

export function ligarCarregamento(capitulo: () => number) {
  const tela = document.getElementById('carga')!;
  const passo = tela.querySelector<HTMLElement>('.passo')!;
  const dica = tela.querySelector<HTMLElement>('.dica span')!;
  let capa = true; // a primeira carga é a da capa
  let aberta = performance.now(); // quando a tela apareceu; 0 = escondida
  let atual = 0; // carga da vez: uma nova cancela o que a antiga ia fazer
  let v = 0;

  const pintar = (n: number) => {
    v = Math.max(v, n);
    tela.style.setProperty('--v', String(v));
    passo.textContent = `${capa ? 'Abrindo a clínica...' : 'Chamando os pacientes...'} ${Math.round(v * 100)}%`;
  };
  const mostrar = () => {
    const dicas = dicasDoCapitulo(capitulo());
    dica.textContent = dicas[Math.floor(Math.random() * dicas.length)].texto;
    tela.classList.remove('saindo');
    tela.hidden = false;
    aberta = performance.now();
  };
  const esconder = (vez: number) => {
    if (vez !== atual || !aberta) return;
    tela.classList.add('saindo');
    aberta = 0;
    setTimeout(() => {
      if (aberta) return; // outra carga começou enquanto esta sumia
      tela.hidden = true;
      if (!capa) return;
      capa = false;
      tela.classList.replace('capa', 'espera');
      for (const img of tela.querySelectorAll<HTMLImageElement>('img[data-espera]')) img.src = endereco(img.dataset.espera!);
    }, 320);
  };

  const comecou = (load: Phaser.Loader.LoaderPlugin) => {
    const vez = ++atual;
    if (!capa) v = 0;
    pintar(capa ? PROGRAMA : 0);
    const demora = aberta ? 0 : window.setTimeout(mostrar, ESPERA);
    const andou = (p: number) => vez === atual && pintar(capa ? PROGRAMA + (1 - PROGRAMA) * p : p);
    load.on('progress', andou);
    // chega logo antes de a tela nova ser montada; o resto espera ela ficar pronta (e roda mesmo se ela falhar)
    load.once('postprocess', () => setTimeout(() => {
      load.off('progress', andou);
      clearTimeout(demora);
      if (vez !== atual || !aberta) return;
      pintar(1);
      const falta = MINIMO[capa ? 'capa' : 'espera'] - (performance.now() - aberta);
      setTimeout(() => esconder(vez), Math.max(250, falta));
    }));
  };

  pintar(PROGRAMA / 2);
  // toda tela passa por aqui ao carregar o que precisa; imagens pedidas no meio do jogo não abrem nada
  const p = Phaser.Loader.LoaderPlugin.prototype;
  const original = p.start;
  p.start = function () {
    if (!this.isLoading() && this.scene.sys.settings.status === Phaser.Scenes.LOADING) comecou(this);
    original.call(this);
  };
}
