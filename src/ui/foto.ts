// Foto da clínica: pega o quadro do jogo, põe uma moldura e mostra por cima da tela para compartilhar ou guardar.
import type * as Phaser from 'phaser';

export function tirarFoto(scene: Phaser.Scene, legenda: string, aoFechar: () => void) {
  scene.game.renderer.snapshot((img) => {
    if (!(img instanceof HTMLImageElement)) return aoFechar();
    const c = document.createElement('canvas');
    const m = Math.round(img.width * 0.05);
    const pe = Math.round(img.width * 0.2);
    c.width = img.width + m * 2;
    c.height = img.height + m + pe;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fffdf8';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, m, m);
    g.textAlign = 'center';
    g.fillStyle = '#6a3fa0';
    g.font = `800 ${Math.round(pe * 0.3)}px Inter, system-ui, sans-serif`;
    g.fillText('Clínica Vet da Dra. Fabrine', c.width / 2, img.height + m + pe * 0.42);
    g.fillStyle = '#8e7ca3';
    g.font = `600 ${Math.round(pe * 0.2)}px Inter, system-ui, sans-serif`;
    g.fillText(legenda, c.width / 2, img.height + m + pe * 0.74);
    c.toBlob((blob) => (blob ? mostrar(blob, aoFechar) : aoFechar()), 'image/jpeg', 0.92);
  });
}

function mostrar(blob: Blob, aoFechar: () => void) {
  const url = URL.createObjectURL(blob);
  const arquivo = new File([blob], 'clinica-vet.jpg', { type: 'image/jpeg' });
  const caixa = document.createElement('div');
  caixa.id = 'foto';
  const img = document.createElement('img');
  img.src = url;
  img.alt = 'Foto da clínica';
  const dica = document.createElement('p');
  dica.textContent = 'Segure o dedo na foto para guardar no aparelho.';
  const linha = document.createElement('div');
  const botao = (texto: string, classe: string, fn: () => void) => {
    const b = document.createElement('button');
    b.textContent = texto;
    b.className = classe;
    b.onclick = fn;
    linha.append(b);
  };
  const dados = { files: [arquivo] };
  if (navigator.canShare?.(dados)) botao('Compartilhar', '', () => void navigator.share(dados).catch(() => {})); // cancelar não é erro
  botao('Fechar', 'secondary', () => {
    caixa.remove();
    URL.revokeObjectURL(url);
    aoFechar();
  });
  caixa.append(img, dica, linha);
  document.body.append(caixa);
}
