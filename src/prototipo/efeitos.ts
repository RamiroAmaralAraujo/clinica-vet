// Efeitos visuais do tabuleiro: partículas (canvas por cima de tudo),
// voos de itens/moedas e textos flutuantes.

interface Particula {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  vida: number;
  max: number;
  tam: number;
  cor: string;
  tipo: 'estrela' | 'bola' | 'anel' | 'confete' | 'flash' | 'tabua';
  rot: number;
  vr: number;
}

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D;
const parts: Particula[] = [];
let rodando = false;

function garantir() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.id = 'particulas';
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d')!;
  const ajustar = () => {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas!.width = innerWidth * dpr;
    canvas!.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  ajustar();
  addEventListener('resize', ajustar);
}

function add(p: Partial<Particula> & Pick<Particula, 'x' | 'y'>) {
  parts.push({ vx: 0, vy: 0, g: 0, vida: 0, max: 0.8, tam: 6, cor: '#fff', tipo: 'bola', rot: 0, vr: 0, ...p });
  if (!rodando) {
    rodando = true;
    let antes = performance.now();
    const passo = (agora: number) => {
      const dt = Math.min(0.05, (agora - antes) / 1000);
      antes = agora;
      desenhar(dt);
      if (parts.length) requestAnimationFrame(passo);
      else {
        rodando = false;
        ctx.clearRect(0, 0, innerWidth, innerHeight);
      }
    };
    requestAnimationFrame(passo);
  }
}

function estrelaPath(r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? r * 0.28 : r;
    const a = (i * Math.PI) / 4;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

function desenhar(dt: number) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.vida += dt;
    if (p.vida >= p.max) {
      parts.splice(i, 1);
      continue;
    }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.rot += p.vr * dt;
    const k = p.vida / p.max;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.tipo === 'anel' || p.tipo === 'flash' ? 1 - k : Math.min(1, (1 - k) * 2);
    ctx.fillStyle = p.cor;
    ctx.strokeStyle = p.cor;
    switch (p.tipo) {
      case 'estrela': {
        const s = p.tam * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) * 0.6);
        ctx.shadowColor = p.cor;
        ctx.shadowBlur = 10;
        estrelaPath(s);
        ctx.fill();
        break;
      }
      case 'bola':
        ctx.beginPath();
        ctx.arc(0, 0, p.tam * (1 - k * 0.5), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'anel':
        ctx.lineWidth = 6 * (1 - k) + 1;
        ctx.beginPath();
        ctx.arc(0, 0, p.tam + k * p.tam * 2.2, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'flash': {
        const r = p.tam * (0.6 + k);
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(0.4, 'rgba(255,246,200,0.8)');
        gr.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'confete':
        ctx.fillRect(-p.tam / 2, -p.tam / 4, p.tam, p.tam / 2);
        break;
      case 'tabua':
        ctx.fillRect(-p.tam, -p.tam / 4, p.tam * 2, p.tam / 2);
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fillRect(-p.tam, p.tam / 8, p.tam * 2, p.tam / 8);
        break;
    }
    ctx.restore();
  }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Estouro de junção: flash, anel e estrelinhas. */
export function estouroMerge(x: number, y: number) {
  garantir();
  add({ x, y, tipo: 'flash', tam: 60, max: 0.45 });
  add({ x, y, tipo: 'anel', tam: 22, max: 0.5, cor: '#fff4b0' });
  const cores = ['#fff6a8', '#ffffff', '#ffd23a', '#9ff0ff'];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand(-0.2, 0.2);
    const v = rand(120, 260);
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, tipo: i % 2 ? 'estrela' : 'bola', tam: i % 2 ? rand(7, 11) : rand(2.5, 4), max: rand(0.5, 0.8), cor: cores[i % cores.length], vr: rand(-6, 6) });
  }
}

/** Brilho pequeno (toque em gerador, item que aparece). */
export function brilho(x: number, y: number, n = 6, cor = '#fffbd0') {
  garantir();
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const v = rand(40, 110);
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 60, tipo: 'estrela', tam: rand(5, 8), max: rand(0.4, 0.7), cor, vr: rand(-4, 4) });
  }
}

/** Confete colorido (pedido atendido, nível novo). */
export function confete(x: number, y: number, n = 40) {
  garantir();
  const cores = ['#ef4458', '#4b9df2', '#7cd23a', '#ffc932', '#a66cf0', '#ff9fb8'];
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
    const v = rand(220, 480);
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 650, tipo: 'confete', tam: rand(8, 13), max: rand(1.0, 1.6), cor: cores[i % cores.length], vr: rand(-10, 10) });
  }
}

/** Tábuas voando (caixa de papelão aberta). */
export function quebrarCaixa(x: number, y: number) {
  garantir();
  add({ x, y, tipo: 'flash', tam: 50, max: 0.35 });
  for (let i = 0; i < 10; i++) {
    const a = rand(0, Math.PI * 2);
    const v = rand(120, 280);
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 700, tipo: 'tabua', tam: rand(6, 11), max: rand(0.6, 0.9), cor: i % 2 ? '#d6a86a' : '#c4945a', vr: rand(-12, 12) });
  }
  for (let i = 0; i < 8; i++) add({ x: x + rand(-20, 20), y: y + rand(-20, 20), vx: rand(-30, 30), vy: rand(-60, -20), tipo: 'bola', tam: rand(6, 12), max: rand(0.5, 0.9), cor: 'rgba(230,215,190,0.8)' });
}

/** Poeira (reforma na cena). */
export function poeira(x: number, y: number, n = 14) {
  garantir();
  for (let i = 0; i < n; i++) add({ x: x + rand(-40, 40), y: y + rand(-15, 15), vx: rand(-60, 60), vy: rand(-70, -10), g: -10, tipo: 'bola', tam: rand(8, 18), max: rand(0.7, 1.2), cor: 'rgba(235,225,205,0.85)' });
}

/** Faz um elemento (cópia de uma imagem) voar em arco de A até B. */
export function voar(src: string, de: DOMRect, para: DOMRect, opts: { tam?: number; dur?: number; atraso?: number } = {}): Promise<void> {
  return new Promise((ok) => {
    const img = document.createElement('img');
    img.src = src;
    img.className = 'voador';
    const tam = opts.tam ?? de.width;
    img.style.width = img.style.height = `${tam}px`;
    document.body.appendChild(img);
    const x0 = de.left + de.width / 2 - tam / 2;
    const y0 = de.top + de.height / 2 - tam / 2;
    const x1 = para.left + para.width / 2 - tam / 2;
    const y1 = para.top + para.height / 2 - tam / 2;
    const dur = opts.dur ?? 550;
    const t0 = performance.now() + (opts.atraso ?? 0);
    const alt = Math.min(140, Math.abs(x1 - x0) * 0.3 + 60);
    const passo = (agora: number) => {
      const t = Math.max(0, Math.min(1, (agora - t0) / dur));
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const x = x0 + (x1 - x0) * e;
      const y = y0 + (y1 - y0) * e - Math.sin(Math.PI * e) * alt;
      const s = 1 + Math.sin(Math.PI * t) * 0.25 - (t > 0.85 ? (t - 0.85) * 2 : 0);
      img.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
      img.style.opacity = agora < t0 ? '0' : '1';
      if (t < 1) requestAnimationFrame(passo);
      else {
        img.remove();
        ok();
      }
    };
    requestAnimationFrame(passo);
  });
}

/** Texto que sobe e some ("+1 ⭐", "+12"). */
export function textoFlutuante(x: number, y: number, texto: string, classe = '') {
  const el = document.createElement('div');
  el.className = `flutuante ${classe}`;
  el.textContent = texto;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/** Pulinho de "recebi" num elemento (contador do HUD, gerador). */
export function pulinho(el: Element, classe = 'pulo') {
  el.classList.remove(classe);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(classe);
}
