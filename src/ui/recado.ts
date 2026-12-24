// Recado curto no topo da tela, por cima de qualquer cena do jogo. Some sozinho e não atrapalha o toque.
let caixa: HTMLDivElement | null = null;
let some = 0;

export function recado(texto: string, ms = 3400) {
  if (!caixa) {
    caixa = document.createElement('div');
    caixa.id = 'recado';
    caixa.setAttribute('role', 'status');
    document.body.append(caixa);
  }
  caixa.textContent = texto;
  caixa.classList.add('aberto');
  clearTimeout(some);
  some = window.setTimeout(() => caixa?.classList.remove('aberto'), ms);
}
