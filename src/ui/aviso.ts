/** Um recado por cima do jogo inteiro, com um botão só. */
export function avisar(texto: string, botao: string, aoTocar?: () => void) {
  const fundo = document.createElement('div');
  fundo.id = 'aviso';
  const caixa = document.createElement('div');
  const p = document.createElement('p');
  p.textContent = texto;
  const b = document.createElement('button');
  b.textContent = botao;
  b.onclick = () => {
    if (aoTocar) aoTocar();
    else fundo.remove();
  };
  caixa.append(p, b);
  fundo.append(caixa);
  document.body.append(fundo);
}
