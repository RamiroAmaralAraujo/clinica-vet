// Toca a música de fundo (src/core/musica.ts) bem baixinho, por baixo dos sons do jogo.
import { TEMAS, comporCompasso, type NotaMusica, type Tema } from '../core/musica';
import { ajustes, audio } from './som';

const VOLUME = 0.16;
const ADIANTE = 0.7; // segundos agendados na frente

let volume: GainNode | null = null;
let tema: Tema | null = null;
let compasso = 0;
let proximo = 0; // quando começa o próximo compasso

function tocarNota(ctx: AudioContext, n: NotaMusica, inicio: number, tempo: number) {
  const t = inicio + n.em * tempo;
  const dur = n.dur * tempo;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = n.voz === 'arpejo' ? 'sine' : 'triangle';
  osc.frequency.value = 440 * 2 ** ((n.midi - 69) / 12);
  const forca = { baixo: 0.5, arpejo: 0.26, melodia: 0.34 }[n.voz];
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(forca, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
  osc.connect(g).connect(volume!);
  osc.start(t);
  osc.stop(t + dur + 0.3);
}

/** Chamado várias vezes por segundo: troca de tema com a tela e agenda o próximo compasso. */
function passo(qual: () => Tema) {
  const ctx = audio();
  if (!ctx || ctx.state !== 'running') return;
  const agora = ctx.currentTime;
  if (!ajustes.musica || document.hidden) {
    // desligou: o que já estava agendado some rápido
    if (volume) {
      const velho = volume;
      velho.gain.setTargetAtTime(0, agora, 0.12);
      setTimeout(() => velho.disconnect(), 900);
    }
    volume = null;
    tema = null;
    return;
  }
  const novo = qual();
  if (novo !== tema) {
    if (volume) {
      const velho = volume;
      velho.gain.setTargetAtTime(0, agora, 0.35);
      setTimeout(() => velho.disconnect(), 2500);
    }
    volume = ctx.createGain();
    volume.gain.setValueAtTime(0, agora);
    volume.gain.setTargetAtTime(VOLUME, agora + 0.2, 0.8);
    volume.connect(ctx.destination);
    tema = novo;
    compasso = 0;
    proximo = agora + 0.4;
  }
  // o app dormiu e o relógio do som andou: recomeça dali em vez de despejar tudo de uma vez
  if (proximo < agora) proximo = agora + 0.05;
  const tempo = 60 / TEMAS[novo].bpm;
  while (proximo < agora + ADIANTE) {
    for (const n of comporCompasso(novo, compasso)) tocarNota(ctx, n, proximo, tempo);
    compasso++;
    proximo += 4 * tempo;
  }
}

export function ligarMusica(qual: () => Tema) {
  setInterval(() => passo(qual), 200);
}
