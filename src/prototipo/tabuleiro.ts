// Tabuleiro 2.5D animado: gerar itens, arrastar, juntar, atender pedidos.
// É um protótipo visual: as regras definitivas ficam em src/core/ (Game.ts).
import { CHAINS, MAX_LEVEL, type ChainId } from '../data/chains';
import { GENERATORS } from '../data/generators';
import { icone } from './icones';
import { girar } from './estudio';
import { CADEIA_MODELOS } from './modelos/catalogo';
import { brilho, confete, estouroMerge, pulinho, quebrarCaixa, textoFlutuante, voar } from './efeitos';

const COLS = 7;
const ROWS = 9;

type Cel =
  | { t: 'vazio' }
  | { t: 'item'; c: ChainId; n: number }
  | { t: 'gerador'; id: string }
  | { t: 'caixa'; nivel: number };

type Pet = 'cao' | 'gato' | 'coelho';
interface Pedido {
  uid: number;
  pet: Pet;
  itens: { c: ChainId; n: number }[];
  moedas: number;
}

const GER_ICONE: Record<string, string> = {
  armario_curativos: 'gerador-armario',
  farmacia: 'gerador-farmacia',
  prateleira_petshop: 'gerador-petshop',
};
const NOME_PET: Record<Pet, string[]> = {
  cao: ['Thor', 'Paçoca', 'Bob'],
  gato: ['Luna', 'Mel', 'Nina'],
  coelho: ['Pipoca', 'Amora', 'Fred'],
};

const idIcone = (c: ChainId, n: number) => `${c}-${n}`;
const nomeItem = (c: ChainId, n: number) => CHAINS[c].items[n - 1].name;

// ---------- estado ----------
const cels: Cel[] = [];
const jog = { nivel: 1, xp: 0, xpMax: 10, energia: 100, moedas: 120, gemas: 25 };
const descobertos = new Set<string>();
let pedidos: Pedido[] = [];
let uid = 1;
let selecionada = -1;
let ultimoToque = performance.now();
let tutorial = true;

// ---------- elementos ----------
let raizEl: HTMLElement;
let gradeEl: HTMLElement;
let pedidosEl: HTMLElement;
let infoEl: HTMLElement;
const celEls: HTMLElement[] = [];

function estadoInicial() {
  for (let i = 0; i < COLS * ROWS; i++) cels.push({ t: 'vazio' });
  const caixa = (r: number, c: number, nivel: number) => (cels[r * COLS + c] = { t: 'caixa', nivel });
  for (let c = 0; c < COLS; c++) caixa(0, c, c < 2 || c > 4 ? 3 : 2);
  for (const c of [0, 6]) caixa(1, c, 2);
  for (let c = 0; c < COLS; c++) caixa(8, c, c === 3 ? 4 : 5);
  for (const c of [0, 6]) caixa(7, c, 4);
  cels[7 * COLS + 1] = { t: 'gerador', id: 'armario_curativos' };
  cels[7 * COLS + 3] = { t: 'gerador', id: 'farmacia' };
  cels[7 * COLS + 5] = { t: 'gerador', id: 'prateleira_petshop' };
  const itens: [number, number, ChainId, number][] = [
    [2, 1, 'curativos', 1], [2, 2, 'curativos', 1], [3, 4, 'curativos', 2], [4, 1, 'curativos', 2],
    [2, 4, 'remedios', 1], [3, 2, 'remedios', 1], [4, 3, 'remedios', 2], [5, 2, 'remedios', 2], [1, 3, 'remedios', 1],
    [2, 5, 'petshop', 1], [3, 5, 'petshop', 1], [4, 5, 'petshop', 2], [5, 1, 'petshop', 2], [6, 3, 'petshop', 1],
    [6, 5, 'curativos', 4],
  ];
  for (const [r, c, ch, n] of itens) {
    cels[r * COLS + c] = { t: 'item', c: ch, n };
    descobertos.add(idIcone(ch, n));
  }
  pedidos = [novoPedido('cao', [{ c: 'curativos', n: 3 }], 18), novoPedido('gato', [{ c: 'remedios', n: 3 }], 24), novoPedido('coelho', [{ c: 'petshop', n: 3 }, { c: 'curativos', n: 1 }], 30)];
}

function novoPedido(pet?: Pet, itens?: { c: ChainId; n: number }[], moedas?: number): Pedido {
  const pets: Pet[] = ['cao', 'gato', 'coelho'];
  const p = pet ?? pets[Math.floor(Math.random() * 3)];
  let lista = itens;
  if (!lista) {
    const chains: ChainId[] = ['curativos', 'remedios', 'petshop'];
    const qtd = Math.random() < 0.35 ? 2 : 1;
    const maxN = Math.min(6, 3 + jog.nivel);
    lista = Array.from({ length: qtd }, () => ({ c: chains[Math.floor(Math.random() * 3)], n: 2 + Math.floor(Math.random() * (maxN - 1)) }));
  }
  return { uid: uid++, pet: p, itens: lista, moedas: moedas ?? lista.reduce((s, x) => s + x.n * 6, 0) };
}

// ---------- desenho ----------
function desenharCel(i: number) {
  const el = celEls[i];
  const c = cels[i];
  el.className = 'cel';
  el.innerHTML = '';
  if (c.t === 'caixa') {
    el.classList.add('caixa');
    el.innerHTML = `<div class="fita"></div><div class="selo">${c.nivel}</div>`;
  } else if (c.t === 'item') {
    el.innerHTML = `<img class="item" draggable="false" src="${icone(idIcone(c.c, c.n))}" alt="">`;
    if (c.n === MAX_LEVEL) el.classList.add('max');
  } else if (c.t === 'gerador') {
    el.classList.add('gerador');
    el.innerHTML = `<div class="base"></div><img class="item" draggable="false" src="${icone(GER_ICONE[c.id])}" alt=""><div class="raio">⚡</div>`;
  }
  if (i === selecionada) el.classList.add('sel');
}

function desenharHud() {
  raizEl.querySelector('#hud-nivel')!.textContent = String(jog.nivel);
  (raizEl.querySelector('#hud-xp') as HTMLElement).style.setProperty('--p', String(Math.min(1, jog.xp / jog.xpMax)));
  raizEl.querySelector('#hud-energia')!.textContent = String(jog.energia);
  raizEl.querySelector('#hud-moedas')!.textContent = String(jog.moedas);
  raizEl.querySelector('#hud-gemas')!.textContent = String(jog.gemas);
}

function temNoTabuleiro(c: ChainId, n: number, excluir: Set<number> = new Set()) {
  return cels.findIndex((x, i) => !excluir.has(i) && x.t === 'item' && x.c === c && x.n === n);
}

function pedidoPronto(p: Pedido) {
  const usados = new Set<number>();
  return p.itens.every((it) => {
    const i = temNoTabuleiro(it.c, it.n, usados);
    if (i >= 0) usados.add(i);
    return i >= 0;
  });
}

function cartaoPedido(p: Pedido) {
  const el = document.createElement('div');
  el.className = 'pedido';
  el.dataset.uid = String(p.uid);
  const nome = NOME_PET[p.pet][p.uid % 3];
  el.innerHTML = `
    <div class="ped-retrato"><img class="pet" src="${icone(`pet-${p.pet}-doente`)}" alt=""><div class="ped-nome">${nome}</div></div>
    <div class="ped-itens">${p.itens.map((it) => `<div class="ped-item" data-c="${it.c}" data-n="${it.n}"><img src="${icone(idIcone(it.c, it.n))}" alt=""><i>✓</i></div>`).join('')}</div>
    <div class="ped-rodape"><span class="recomp"><img src="${icone('ui-moeda')}" alt="">${p.moedas}</span><button class="atender">Atender</button></div>`;
  el.querySelector<HTMLButtonElement>('.atender')!.onclick = (ev) => {
    ev.stopPropagation();
    atender(p, el);
  };
  return el;
}

function atualizarPedidos() {
  for (const el of pedidosEl.querySelectorAll<HTMLElement>('.pedido')) {
    const p = pedidos.find((x) => String(x.uid) === el.dataset.uid);
    if (!p) continue;
    const usados = new Set<number>();
    for (const it of el.querySelectorAll<HTMLElement>('.ped-item')) {
      const i = temNoTabuleiro(it.dataset.c as ChainId, Number(it.dataset.n), usados);
      if (i >= 0) usados.add(i);
      it.classList.toggle('ok', i >= 0);
    }
    el.classList.toggle('pronto', pedidoPronto(p));
  }
}

function desenharInfo() {
  const c = selecionada >= 0 ? cels[selecionada] : null;
  if (c?.t === 'item') {
    const def = CHAINS[c.c].items[c.n - 1];
    const prox = c.n < MAX_LEVEL ? `Junte 2 para criar: <b>${nomeItem(c.c, c.n + 1)}</b>` : 'Nível máximo da cadeia!';
    infoEl.innerHTML = `<img src="${icone(idIcone(c.c, c.n))}" alt=""><div class="info-txt"><b>${def.name}</b> · nível ${c.n}<br><small>${prox}</small></div><button class="vender">Vender<br><span><img src="${icone('ui-moeda')}" alt="">${def.sellValue}</span></button>`;
    infoEl.querySelector<HTMLButtonElement>('.vender')!.onclick = () => vender(selecionada);
  } else if (c?.t === 'gerador') {
    const g = GENERATORS.find((x) => x.id === c.id)!;
    infoEl.innerHTML = `<img src="${icone(GER_ICONE[c.id])}" alt=""><div class="info-txt"><b>${g.name}</b><br><small>Toque para produzir itens de ${CHAINS[g.chain].name}. Gasta 1 ⚡</small></div>`;
  } else {
    infoEl.innerHTML = `<img src="${icone('ui-maleta')}" alt=""><div class="info-txt"><b>Clínica Vet</b><br><small>Toque num item para ver detalhes. Arraste dois iguais para juntar.</small></div>`;
  }
}

// ---------- ações ----------
function rectCel(i: number) {
  return celEls[i].getBoundingClientRect();
}
function centro(r: DOMRect): [number, number] {
  return [r.left + r.width / 2, r.top + r.height / 2];
}

function selecionar(i: number) {
  const antes = selecionada;
  selecionada = i;
  if (antes >= 0) desenharCel(antes);
  if (i >= 0) desenharCel(i);
  desenharInfo();
}

function vazioMaisPerto(origem: number) {
  const r0 = Math.floor(origem / COLS);
  const c0 = origem % COLS;
  let melhor = -1;
  let dist = Infinity;
  cels.forEach((c, i) => {
    if (c.t !== 'vazio') return;
    const d = Math.hypot(Math.floor(i / COLS) - r0, (i % COLS) - c0) + Math.random() * 0.01;
    if (d < dist) {
      dist = d;
      melhor = i;
    }
  });
  return melhor;
}

async function produzir(i: number) {
  const c = cels[i];
  if (c.t !== 'gerador') return;
  const g = GENERATORS.find((x) => x.id === c.id)!;
  const el = celEls[i];
  if (jog.energia < g.energyCost) {
    aviso('Sem energia! ⚡');
    return;
  }
  const destino = vazioMaisPerto(i);
  if (destino < 0) {
    pulinho(el, 'treme');
    aviso('Tabuleiro cheio!');
    return;
  }
  jog.energia -= g.energyCost;
  desenharHud();
  pulinho(el, 'aperta');
  pulinho(raizEl.querySelector('#pill-energia')!);
  const [x, y] = centro(rectCel(i));
  brilho(x, y - 10, 5);
  let sorte = Math.random();
  const nivel = g.drops.find((d) => (sorte -= d.chance) <= 0)?.level ?? 1;
  cels[destino] = { t: 'item', c: g.chain, n: nivel };
  celEls[destino].classList.add('reservada');
  await voar(icone(idIcone(g.chain, nivel)), rectCel(i), rectCel(destino), { dur: 420 });
  desenharCel(destino);
  pulinho(celEls[destino], 'surge');
  descobrir(g.chain, nivel);
  atualizarPedidos();
}

function aviso(txt: string) {
  const el = raizEl.querySelector('#aviso') as HTMLElement;
  el.textContent = txt;
  pulinho(el, 'mostra');
}

function ganharXp(qtd: number, x: number, y: number) {
  jog.xp += qtd;
  textoFlutuante(x, y - 30, `+${qtd} ⭐`, 'xp');
  if (jog.xp >= jog.xpMax) {
    jog.xp -= jog.xpMax;
    jog.nivel++;
    jog.xpMax = Math.round(jog.xpMax * 1.6);
    setTimeout(subiuNivel, 500);
  }
  desenharHud();
  pulinho(raizEl.querySelector('#hud-badge')!);
}

function subiuNivel() {
  const pop = document.createElement('div');
  pop.className = 'popup';
  pop.innerHTML = `<div class="pop-caixa nivel"><div class="raios"></div><div class="pop-titulo">Nível ${jog.nivel}!</div><img class="pop-img" src="${icone('ui-estrela')}" alt=""><p>Caixas com o número ${jog.nivel} foram liberadas.</p><button>Continuar</button></div>`;
  document.body.appendChild(pop);
  const [x, y] = [innerWidth / 2, innerHeight * 0.35];
  confete(x, y, 60);
  pop.querySelector('button')!.onclick = () => {
    pop.remove();
    abrirCaixas();
  };
}

function abrirCaixas() {
  const abrir = cels.map((c, i) => (c.t === 'caixa' && c.nivel <= jog.nivel ? i : -1)).filter((i) => i >= 0);
  abrir.forEach((i, k) => {
    setTimeout(() => {
      const [x, y] = centro(rectCel(i));
      quebrarCaixa(x, y);
      cels[i] = { t: 'vazio' };
      desenharCel(i);
      pulinho(celEls[i], 'surge');
    }, k * 120);
  });
}

function descobrir(c: ChainId, n: number) {
  const id = idIcone(c, n);
  if (descobertos.has(id)) return;
  descobertos.add(id);
  setTimeout(() => popupItemNovo(c, n), 350);
}

function popupItemNovo(c: ChainId, n: number) {
  const pop = document.createElement('div');
  pop.className = 'popup';
  const trilha = CHAINS[c].items
    .map((it) => {
      const conhecido = descobertos.has(idIcone(c, it.level));
      return `<div class="trilha-it ${conhecido ? '' : 'oculto'} ${it.level === n ? 'atual' : ''}"><img src="${icone(idIcone(c, it.level))}" alt=""><span>${conhecido ? it.level : '?'}</span></div>`;
    })
    .join('');
  pop.innerHTML = `<div class="pop-caixa"><div class="raios"></div><div class="pop-titulo">Item novo!</div><canvas width="420" height="420"></canvas><div class="pop-nome">${nomeItem(c, n)} · nível ${n}</div><div class="trilha">${trilha}</div><button>Continuar</button></div>`;
  document.body.appendChild(pop);
  const parar = girar((CADEIA_MODELOS as Record<string, (() => ReturnType<typeof CADEIA_MODELOS.curativos[0]>)[]>)[c][n - 1], pop.querySelector('canvas')!, { elev: 0.42 });
  confete(innerWidth / 2, innerHeight * 0.3, 30);
  pop.querySelector('button')!.onclick = () => {
    parar();
    pop.remove();
  };
}

function juntar(de: number, para: number, clone: HTMLElement) {
  const a = cels[de] as { t: 'item'; c: ChainId; n: number };
  const novo = { t: 'item' as const, c: a.c, n: a.n + 1 };
  cels[de] = { t: 'vazio' };
  desenharCel(de);
  const r = rectCel(para);
  clone.style.transition = 'transform 120ms ease-in';
  clone.style.transform = `translate(${r.left}px, ${r.top}px) scale(0.6)`;
  pulinho(celEls[para], 'suga');
  setTimeout(() => {
    clone.remove();
    cels[para] = novo;
    desenharCel(para);
    pulinho(celEls[para], 'nasce');
    const [x, y] = centro(r);
    estouroMerge(x, y);
    ganharXp(novo.n, x, y);
    selecionar(para);
    descobrir(novo.c, novo.n);
    atualizarPedidos();
  }, 130);
}

function vender(i: number) {
  const c = cels[i];
  if (c.t !== 'item') return;
  const valor = CHAINS[c.c].items[c.n - 1].sellValue;
  const r = rectCel(i);
  cels[i] = { t: 'vazio' };
  selecionada = -1;
  desenharCel(i);
  desenharInfo();
  voar(icone('ui-moeda'), r, raizEl.querySelector('#pill-moedas img')!.getBoundingClientRect(), { tam: 36 }).then(() => {
    jog.moedas += valor;
    desenharHud();
    pulinho(raizEl.querySelector('#pill-moedas')!);
  });
  atualizarPedidos();
}

async function atender(p: Pedido, el: HTMLElement) {
  if (!pedidoPronto(p) || el.classList.contains('saindo')) return;
  el.classList.add('saindo-prep');
  const alvo = el.querySelector('.pet')!.getBoundingClientRect();
  const voos: Promise<void>[] = [];
  for (const it of p.itens) {
    const i = temNoTabuleiro(it.c, it.n);
    const r = rectCel(i);
    cels[i] = { t: 'vazio' };
    if (selecionada === i) selecionada = -1;
    desenharCel(i);
    voos.push(voar(icone(idIcone(it.c, it.n)), r, alvo, { dur: 520 }));
  }
  desenharInfo();
  await Promise.all(voos);
  // o paciente fica feliz
  const pet = el.querySelector('.pet') as HTMLImageElement;
  pet.src = icone(`pet-${p.pet}-feliz`);
  pulinho(el, 'feliz');
  const [x, y] = centro(alvo);
  for (let k = 0; k < 3; k++) setTimeout(() => textoFlutuante(x + (k - 1) * 18, y - 10, '❤', 'coracao'), k * 120);
  confete(x, y, 30);
  // moedas voam até o contador
  const moedaEl = raizEl.querySelector('#pill-moedas img')!.getBoundingClientRect();
  const n = Math.min(6, Math.ceil(p.moedas / 6));
  for (let k = 0; k < n; k++) {
    voar(icone('ui-moeda'), alvo, moedaEl, { tam: 34, atraso: 250 + k * 90, dur: 600 }).then(() => {
      jog.moedas += Math.round(p.moedas / n);
      desenharHud();
      pulinho(raizEl.querySelector('#pill-moedas')!);
    });
  }
  ganharXp(p.itens.length * 2, x, y);
  setTimeout(() => {
    el.classList.add('saindo');
    setTimeout(() => {
      const idx = pedidos.indexOf(p);
      const novo = novoPedido();
      pedidos[idx] = novo;
      const novoEl = cartaoPedido(novo);
      novoEl.classList.add('chegando');
      el.replaceWith(novoEl);
      atualizarPedidos();
    }, 380);
  }, 1100);
}

// ---------- arrastar ----------
function ligarArraste() {
  let origem = -1;
  let clone: HTMLImageElement | null = null;
  let x0 = 0;
  let y0 = 0;
  let arrastando = false;
  let offX = 0;
  let offY = 0;

  gradeEl.addEventListener('pointerdown', (ev) => {
    const cel = (ev.target as HTMLElement).closest<HTMLElement>('.cel');
    if (!cel) return;
    ultimoToque = performance.now();
    origem = Number(cel.dataset.i);
    x0 = ev.clientX;
    y0 = ev.clientY;
    arrastando = false;
    gradeEl.setPointerCapture(ev.pointerId);
    pararTutorial();
  });

  gradeEl.addEventListener('pointermove', (ev) => {
    if (origem < 0) return;
    const c = cels[origem];
    if (c.t !== 'item') return;
    if (!arrastando && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
      arrastando = true;
      const r = rectCel(origem);
      offX = x0 - r.left;
      offY = y0 - r.top;
      clone = document.createElement('img');
      clone.src = icone(idIcone(c.c, c.n));
      clone.className = 'arrastado';
      clone.style.width = clone.style.height = `${r.width}px`;
      document.body.appendChild(clone);
      celEls[origem].classList.add('origem');
      cels.forEach((o, i) => {
        if (i !== origem && o.t === 'item' && o.c === c.c && o.n === c.n && c.n < MAX_LEVEL) celEls[i].classList.add('combina');
      });
    }
    if (arrastando && clone) {
      clone.style.transform = `translate(${ev.clientX - offX}px, ${ev.clientY - offY - 14}px) scale(1.18)`;
      const alvo = celSob(ev.clientX, ev.clientY);
      celEls.forEach((e, i) => e.classList.toggle('mira', i === alvo && i !== origem));
    }
  });

  const soltar = (ev: PointerEvent) => {
    if (origem < 0) return;
    const de = origem;
    origem = -1;
    celEls.forEach((e) => e.classList.remove('combina', 'mira', 'origem'));
    if (!arrastando) {
      const c = cels[de];
      if (c.t === 'gerador') {
        selecionar(de);
        produzir(de);
      } else if (c.t === 'item') selecionar(de);
      else if (c.t === 'caixa') {
        pulinho(celEls[de], 'treme');
        aviso(`Abre no nível ${c.nivel}`);
      } else selecionar(-1);
      return;
    }
    const para = celSob(ev.clientX, ev.clientY);
    const a = cels[de] as { t: 'item'; c: ChainId; n: number };
    const b = para >= 0 ? cels[para] : null;
    const cl = clone!;
    clone = null;
    if (para < 0 || para === de || !b || b.t === 'caixa' || b.t === 'gerador') {
      voltar(cl, de);
      return;
    }
    if (b.t === 'item' && b.c === a.c && b.n === a.n && a.n < MAX_LEVEL) {
      juntar(de, para, cl);
      return;
    }
    cl.remove();
    if (b.t === 'vazio') {
      cels[para] = a;
      cels[de] = { t: 'vazio' };
    } else {
      cels[para] = a;
      cels[de] = b;
      pulinho(celEls[de], 'surge');
    }
    desenharCel(de);
    desenharCel(para);
    pulinho(celEls[para], 'pousa');
    selecionar(para);
  };
  gradeEl.addEventListener('pointerup', soltar);
  gradeEl.addEventListener('pointercancel', soltar);
}

function voltar(clone: HTMLElement, i: number) {
  const r = rectCel(i);
  clone.style.transition = 'transform 180ms cubic-bezier(.3,1.4,.6,1)';
  clone.style.transform = `translate(${r.left}px, ${r.top}px) scale(1)`;
  setTimeout(() => {
    clone.remove();
    desenharCel(i);
  }, 190);
}

function celSob(x: number, y: number) {
  for (let i = 0; i < celEls.length; i++) {
    const r = celEls[i].getBoundingClientRect();
    if (x >= r.left && x < r.right && y >= r.top && y < r.bottom) return i;
  }
  return -1;
}

// ---------- dicas ----------
function dicaOcioso() {
  if (performance.now() - ultimoToque < 6000 || document.querySelector('.popup')) return;
  for (let i = 0; i < cels.length; i++) {
    const a = cels[i];
    if (a.t !== 'item' || a.n >= MAX_LEVEL) continue;
    const j = cels.findIndex((b, k) => k !== i && b.t === 'item' && b.c === a.c && b.n === a.n);
    if (j >= 0) {
      pulinho(celEls[i], 'dica');
      pulinho(celEls[j], 'dica');
      ultimoToque = performance.now() - 2500;
      return;
    }
  }
}

function pararTutorial() {
  if (!tutorial) return;
  tutorial = false;
  raizEl.querySelector('.mao')?.remove();
}

// ---------- montagem ----------
export function montarTabuleiro(raiz: HTMLElement) {
  raizEl = raiz;
  estadoInicial();
  raiz.innerHTML = `
  <div class="tab">
    <div class="ceu">
      <div class="nuvem n1"></div><div class="nuvem n2"></div><div class="nuvem n3"></div>
      <img class="deco d1" src="${icone('cen-arbusto')}" alt=""><img class="deco d2" src="${icone('cen-arvore')}" alt=""><img class="deco d3" src="${icone('cen-arbusto')}" alt="">
    </div>
    <header class="hud">
      <div id="hud-badge" class="badge"><div id="hud-xp" class="xp"></div><span id="hud-nivel">1</span></div>
      <div id="pill-energia" class="pill"><img src="${icone('ui-energia')}" alt=""><span id="hud-energia"></span><b>+</b></div>
      <div id="pill-moedas" class="pill"><img src="${icone('ui-moeda')}" alt=""><span id="hud-moedas"></span><b>+</b></div>
      <div id="pill-gemas" class="pill"><img src="${icone('ui-gema')}" alt=""><span id="hud-gemas"></span><b>+</b></div>
    </header>
    <div class="pedidos"></div>
    <div class="moldura"><div class="grade"></div></div>
    <div class="info"></div>
    <div id="aviso"></div>
  </div>`;
  pedidosEl = raiz.querySelector('.pedidos')!;
  gradeEl = raiz.querySelector('.grade')!;
  infoEl = raiz.querySelector('.info')!;
  for (let i = 0; i < cels.length; i++) {
    const el = document.createElement('div');
    el.dataset.i = String(i);
    gradeEl.appendChild(el);
    celEls.push(el);
    desenharCel(i);
  }
  for (const p of pedidos) pedidosEl.appendChild(cartaoPedido(p));
  desenharHud();
  desenharInfo();
  atualizarPedidos();
  ligarArraste();
  // mãozinha do tutorial apontando o primeiro gerador
  const mao = document.createElement('div');
  mao.className = 'mao';
  mao.textContent = '👆';
  celEls[7 * COLS + 1].appendChild(mao);
  setInterval(dicaOcioso, 1500);
}
