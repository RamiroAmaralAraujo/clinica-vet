// Protótipo visual 2.5D: tabuleiro animado, cena 3D da clínica e galeria de modelos.
import './estilo.css';
import { gerarIcones, todosIcones } from './icones';
import { montarGaleria } from './galeria';

type Aba = 'tabuleiro' | 'clinica' | 'modelos';

async function iniciar() {
  const barra = document.getElementById('progresso')!;
  await gerarIcones((p) => (barra.style.width = `${Math.round(p * 100)}%`));
  // Usado pelo script de exportação de arte (scripts/exportar-arte.mjs).
  (window as unknown as { __icones: () => Record<string, string> }).__icones = todosIcones;

  const app = document.getElementById('app')!;
  app.innerHTML = `
    <div id="telas">
      <section id="tela-tabuleiro" class="tela"></section>
      <section id="tela-clinica" class="tela"></section>
      <section id="tela-modelos" class="tela rolar"></section>
    </div>
    <nav id="abas">
      <button data-aba="clinica"><span class="ico">🏥</span>Clínica</button>
      <button data-aba="tabuleiro"><span class="ico">🧩</span>Tabuleiro</button>
      <button data-aba="modelos"><span class="ico">🧸</span>Modelos</button>
    </nav>`;

  const montadas = new Set<Aba>();
  const sair = new Map<Aba, () => void>();
  const entrar = async (aba: Aba) => {
    document.querySelectorAll<HTMLElement>('.tela').forEach((t) => t.classList.toggle('ativa', t.id === `tela-${aba}`));
    document.querySelectorAll<HTMLButtonElement>('#abas button').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === aba));
    for (const [k, f] of sair) if (k !== aba) f();
    const raiz = document.getElementById(`tela-${aba}`)!;
    if (aba === 'modelos' && !montadas.has(aba)) montarGaleria(raiz);
    if (aba === 'tabuleiro' && !montadas.has(aba)) {
      const { montarTabuleiro } = await import('./tabuleiro');
      montarTabuleiro(raiz);
    }
    if (aba === 'clinica') {
      const { montarCena } = await import('./cena');
      sair.set('clinica', montarCena(raiz));
    }
    montadas.add(aba);
  };
  document.querySelectorAll<HTMLButtonElement>('#abas button').forEach((b) => (b.onclick = () => entrar(b.dataset.aba as Aba)));
  const inicial = (new URLSearchParams(location.search).get('aba') as Aba) || 'tabuleiro';
  entrar(inicial);
}

iniciar();
