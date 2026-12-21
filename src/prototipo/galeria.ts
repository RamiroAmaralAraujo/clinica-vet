// Galeria: cada entidade 3D separada, com visualização girando ao vivo.
import { ENTIDADES, type Grupo } from './modelos/catalogo';
import { girar } from './estudio';
import { icone } from './icones';

export function montarGaleria(raiz: HTMLElement) {
  raiz.innerHTML = '';
  const topo = document.createElement('div');
  topo.className = 'gal-topo';
  topo.innerHTML = `<h2>Modelos 3D</h2><p>${ENTIDADES.length} entidades, cada uma feita em separado. Toque em uma para ver girando.</p>`;
  raiz.appendChild(topo);

  const grupos = [...new Set(ENTIDADES.map((e) => e.grupo))] as Grupo[];
  for (const g of grupos) {
    const h = document.createElement('h3');
    h.textContent = g;
    raiz.appendChild(h);
    const grade = document.createElement('div');
    grade.className = 'gal-grade';
    for (const e of ENTIDADES.filter((x) => x.grupo === g)) {
      const card = document.createElement('button');
      card.className = 'gal-card';
      card.innerHTML = `<img src="${icone(e.id)}" alt=""><span>${e.nome}</span>`;
      card.onclick = () => abrirVisor(e.id, e.nome);
      grade.appendChild(card);
    }
    raiz.appendChild(grade);
  }
}

function abrirVisor(id: string, nome: string) {
  const e = ENTIDADES.find((x) => x.id === id)!;
  const fundo = document.createElement('div');
  fundo.className = 'visor';
  fundo.innerHTML = `<div class="visor-caixa"><div class="raios"></div><canvas width="560" height="560"></canvas><div class="visor-nome">${nome}</div><div class="visor-dica">Toque para fechar</div></div>`;
  document.body.appendChild(fundo);
  const parar = girar(e.build, fundo.querySelector('canvas')!, { rotY: e.rotY, elev: 0.4 });
  fundo.onclick = () => {
    parar();
    fundo.remove();
  };
}
