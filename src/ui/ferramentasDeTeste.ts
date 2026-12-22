// Atalhos de quem desenvolve o jogo (energia, pular capítulo, fuga na hora), no menu de configurações.
// Só existem em `npm run dev`: src/main.ts importa este arquivo atrás de `import.meta.env.DEV`, e a versão publicada nem o carrega.
import type { Game } from '../core/Game';
import { lockSaves, writeSave } from '../core/save';
import { pularParaCapitulo } from '../core/teste';
import { CAPITULOS } from '../data/historia';

export function ligarFerramentasDeTeste(game: Game, dizer: (texto: string) => void) {
  const caixa = document.createElement('fieldset');
  caixa.innerHTML = `
    <legend>Para testar</legend>
    <button id="btn-energy" class="secondary">+50 de energia</button>
    <select id="sel-capitulo" aria-label="Capítulo"></select>
    <button id="btn-capitulo" class="secondary">Pular para este capítulo</button>
    <button id="btn-fuga" class="secondary">Fazer um cachorro fugir agora</button>`;
  document.getElementById('btn-reset')!.before(caixa);
  const recarregar = () => {
    lockSaves();
    writeSave(game.state, true);
    location.reload();
  };

  caixa.querySelector<HTMLButtonElement>('#btn-energy')!.onclick = () => {
    game.state.energy += 50;
    writeSave(game.state);
    dizer('+50 de energia (teste).');
  };
  // pular a história: só para a frente
  const sel = caixa.querySelector<HTMLSelectElement>('#sel-capitulo')!;
  const pular = caixa.querySelector<HTMLButtonElement>('#btn-capitulo')!;
  window.addEventListener('open-menu', () => {
    const adiante = CAPITULOS.filter((c) => c.numero > game.chapter());
    sel.replaceChildren(...adiante.map((c) => new Option(`${c.numero}. ${c.titulo}`, String(c.numero))));
    sel.hidden = pular.hidden = !adiante.length;
  });
  pular.onclick = () => {
    if (pularParaCapitulo(game, Number(sel.value))) recarregar();
  };
  // a cidade abre com um dos cães pronto para escapar
  caixa.querySelector<HTMLButtonElement>('#btn-fuga')!.onclick = () => {
    if (game.chapter() < 2) return dizer('Os cães moram na cidade: compre a clínica primeiro.');
    game.state.fuga.proxima = 1;
    recarregar();
  };
}
