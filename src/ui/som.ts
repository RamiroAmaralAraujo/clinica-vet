// Sons do jogo, feitos na hora com o WebAudio (nenhum arquivo para baixar), e a vibração.
// Os ajustes ficam no aparelho, fora do save.

interface Ajustes {
  som: boolean;
  musica: boolean;
  vibrar: boolean;
  economia: boolean; // metade dos quadros por segundo: gasta menos bateria e esquenta menos
}
const CHAVE = 'clinica-vet-ajustes';
export const ajustes: Ajustes = (() => {
  const padrao = { som: true, musica: true, vibrar: true, economia: false };
  try {
    return { ...padrao, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    return padrao;
  }
})();

export function mudarAjuste(k: keyof Ajustes, v: boolean) {
  ajustes[k] = v;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(ajustes));
  } catch {
    // sem espaço ou modo privado: vale só até fechar
  }
}

/** O Safari do iPhone não tem vibração; lá o ajuste nem aparece. */
export const temVibracao = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

let ctx: AudioContext | null = null;
let saida: GainNode | null = null;
/** O som do aparelho, já acordado (a música usa o mesmo). */
export const audio = () => ctx;

/** O iPhone só deixa tocar som depois de um toque na tela: chamado em todo toque. */
export function acordarSom() {
  if (!ajustes.som && !ajustes.musica) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const limite = ctx.createDynamicsCompressor(); // vários sons juntos não estouram
      saida = ctx.createGain();
      saida.gain.value = 0.35;
      saida.connect(limite).connect(ctx.destination);
    }
    if (ctx.state !== 'running') void ctx.resume();
  } catch {
    ctx = null;
  }
}
if (typeof window !== 'undefined') for (const e of ['pointerdown', 'touchend']) window.addEventListener(e, acordarSom, { passive: true });

function nota(freq: number, dur: number, o: { tipo?: OscillatorType; vol?: number; em?: number; ate?: number } = {}) {
  if (!ctx || !saida) return;
  const t = ctx.currentTime + (o.em ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.tipo ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.ate) osc.frequency.exponentialRampToValueAtTime(o.ate, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.5, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

let ruidoPronto: AudioBuffer | null = null;
/** Sopro de ruído filtrado: água, vento, passos. */
function chiado(freq: number, dur: number, o: { vol?: number; ate?: number; em?: number } = {}) {
  if (!ctx || !saida) return;
  if (!ruidoPronto) {
    ruidoPronto = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruidoPronto.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + (o.em ?? 0);
  const fonte = ctx.createBufferSource();
  fonte.buffer = ruidoPronto;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.setValueAtTime(freq, t);
  if (o.ate) filtro.frequency.exponentialRampToValueAtTime(o.ate, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.3, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  fonte.connect(filtro).connect(g).connect(saida);
  fonte.start(t, Math.random() * 0.5, dur + 0.02);
}

/** Voz de bicho: uma corda vocal (serra) passando por uma "boca" que abre e fecha. `f` e `boca` são os caminhos do tom e do filtro. */
function grito(f: number[], boca: number[], dur: number, vol: number, em = 0, tipo: OscillatorType = 'sawtooth') {
  if (!ctx || !saida) return;
  const t = ctx.currentTime + em;
  const osc = ctx.createOscillator();
  osc.type = tipo;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.Q.value = 1.4;
  const g = ctx.createGain();
  const caminho = (p: AudioParam, v: number[]) => v.forEach((x, k) => (k ? p.linearRampToValueAtTime(x, t + (dur * k) / (v.length - 1)) : p.setValueAtTime(x, t)));
  caminho(osc.frequency, f);
  caminho(filtro.frequency, boca);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2));
  g.gain.setValueAtTime(vol, t + dur * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(filtro).connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Cada bicho do coral tem um tom só dele, da mesma escala, para a música soar bem. */
export function voz(b: 'cachorro' | 'gato' | 'coelho' | 'hamster' | 'salsicha' | 'yorkshire') {
  if (!ajustes.som || !ctx || ctx.state !== 'running') return;
  switch (b) {
    case 'cachorro':
      chiado(500, 0.07, { vol: 0.5 });
      return grito([230, 294, 262, 190], [500, 1000, 800, 400], 0.24, 1.3);
    case 'salsicha':
      chiado(700, 0.06, { vol: 0.4 });
      return grito([270, 392, 392, 300], [450, 900, 1300, 600], 0.3, 1.2);
    case 'gato': return grito([400, 540, 523, 430], [800, 1900, 1500, 700], 0.36, 1.2);
    case 'yorkshire':
      for (const em of [0, 0.13]) grito([560, 700, 659, 480], [1200, 2200, 1700, 1000], 0.11, 1.2, em);
      return;
    case 'hamster':
      nota(1318, 0.12, { vol: 0.4, ate: 1568 });
      return nota(1568, 0.14, { vol: 0.4, ate: 1318, em: 0.12 });
    case 'coelho':
      grito([784, 880, 784], [1500, 2600, 1300], 0.12, 0.9, 0, 'triangle');
      return grito([784, 988, 784], [1500, 2800, 1300], 0.13, 0.9, 0.13, 'triangle');
  }
}

const ESCALA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5]; // dó maior sem fá e si: sempre soa bem

export type Som = 'toque' | 'gerar' | 'juntar' | 'moeda' | 'entregar' | 'erro' | 'estouro' | 'premio' | 'festa' | 'tique' | 'desfazer' | 'agua' | 'vento';

/** `grau` sobe o tom (nível do item juntado, cascata...). */
export function som(s: Som, grau = 0) {
  if (!ajustes.som || !ctx || ctx.state !== 'running') return;
  const n = (i: number) => ESCALA[Math.max(0, Math.min(ESCALA.length - 1, i))];
  switch (s) {
    case 'toque': return nota(620, 0.06, { vol: 0.2, ate: 480 });
    case 'gerar': return nota(300, 0.12, { vol: 0.35, ate: 620, tipo: 'triangle' });
    case 'juntar':
      nota(n(grau), 0.16, { tipo: 'triangle' });
      return nota(n(grau + 2), 0.24, { tipo: 'triangle', em: 0.07 });
    case 'moeda':
      nota(1318.5, 0.07, { vol: 0.25 });
      return nota(1760, 0.22, { vol: 0.25, em: 0.06 });
    case 'entregar': return [0, 2, 3, 5].forEach((i, k) => nota(n(i), 0.22, { em: k * 0.07, tipo: 'triangle', vol: 0.4 }));
    case 'erro': return nota(220, 0.16, { vol: 0.3, ate: 150, tipo: 'triangle' });
    case 'estouro': return nota(500 + grau * 60, 0.1, { vol: 0.3, ate: 900 + grau * 80 });
    case 'premio': return [0, 2, 3, 5, 7].forEach((i, k) => nota(n(i), 0.3, { em: k * 0.08, vol: 0.4, tipo: 'triangle' }));
    case 'festa': return [0, 2, 3, 5, 3, 5, 7].forEach((i, k) => nota(n(i), k === 6 ? 0.6 : 0.2, { em: k * 0.11, vol: 0.45, tipo: 'triangle' }));
    case 'tique': return nota(1500, 0.025, { vol: 0.15, tipo: 'square' });
    case 'agua': return chiado(2600, 0.24, { vol: 0.35, ate: 1700 });
    case 'vento': return chiado(700, 0.24, { vol: 0.4, ate: 900 });
    case 'desfazer': return nota(700, 0.16, { vol: 0.3, ate: 350, tipo: 'triangle' });
  }
}

export function vibrar(ms = 12) {
  if (ajustes.vibrar && temVibracao) navigator.vibrate(ms);
}
