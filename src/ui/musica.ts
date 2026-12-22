// Toca a música de fundo por baixo dos sons do jogo: a principal é um arquivo em volta contínua
// (public/assets/som/musica.mp3); a do Combina Pet é composta na hora (src/core/musica.ts).
import { BPM, comporCompasso, type NotaMusica, type Tema } from '../core/musica';
import { endereco } from './arquivos';
import { ajustes, audio } from './som';

const VOLUME_PRINCIPAL = 0.4;
const VOLUME_MINIGAME = 0.16;
const ADIANTE = 0.7; // segundos agendados na frente

// ---------------------------------------------------------------- música principal

let faixa: HTMLAudioElement | null = null;
let volumeFaixa: GainNode | null = null;
let carregando = false;
let pausa = 0; // relógio que para a faixa depois que ela some

/** Baixa o arquivo inteiro de uma vez: assim ele fica guardado e toca também sem internet. */
async function carregarFaixa() {
  if (faixa || carregando) return;
  carregando = true;
  try {
    const r = await fetch(endereco('assets/som/musica.mp3'));
    if (!r.ok) throw new Error(String(r.status));
    const el = new Audio(URL.createObjectURL(await r.blob()));
    el.loop = true;
    faixa = el;
  } catch {
    // sem rede na primeira vez: tenta de novo daqui a pouco
    setTimeout(() => (carregando = false), 15000);
  }
}

function tocarFaixa(ctx: AudioContext) {
  if (!faixa) return void carregarFaixa();
  clearTimeout(pausa);
  pausa = 0;
  if (!volumeFaixa) {
    // o iPhone ignora o volume do próprio elemento: quem controla é o ganho
    volumeFaixa = ctx.createGain();
    volumeFaixa.gain.value = 0;
    ctx.createMediaElementSource(faixa).connect(volumeFaixa).connect(ctx.destination);
  }
  if (faixa.paused) {
    // fora de um toque na tela o iPhone pode recusar: o próximo toque tenta de novo
    faixa.play().catch(() => {});
    volumeFaixa.gain.cancelScheduledValues(ctx.currentTime);
  }
  volumeFaixa.gain.setTargetAtTime(VOLUME_PRINCIPAL, ctx.currentTime, 0.6);
}

/** Some aos poucos e pausa: na volta, continua de onde parou. */
function calarFaixa(ctx: AudioContext) {
  if (!faixa || !volumeFaixa || faixa.paused || pausa) return;
  volumeFaixa.gain.cancelScheduledValues(ctx.currentTime);
  volumeFaixa.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  pausa = window.setTimeout(() => {
    faixa?.pause();
    pausa = 0;
  }, 1000);
}

// ---------------------------------------------------------------- música do minigame

let volume: GainNode | null = null;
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

function tocarMinigame(ctx: AudioContext) {
  const agora = ctx.currentTime;
  if (!volume) {
    volume = ctx.createGain();
    volume.gain.setValueAtTime(0, agora);
    volume.gain.setTargetAtTime(VOLUME_MINIGAME, agora + 0.2, 0.8);
    volume.connect(ctx.destination);
    compasso = 0;
    proximo = agora + 0.4;
  }
  // o app dormiu e o relógio do som andou: recomeça dali em vez de despejar tudo de uma vez
  if (proximo < agora) proximo = agora + 0.05;
  const tempo = 60 / BPM;
  while (proximo < agora + ADIANTE) {
    for (const n of comporCompasso(compasso)) tocarNota(ctx, n, proximo, tempo);
    compasso++;
    proximo += 4 * tempo;
  }
}

/** O que já estava agendado some rápido. */
function calarMinigame(ctx: AudioContext) {
  if (!volume) return;
  const velho = volume;
  volume = null;
  velho.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  setTimeout(() => velho.disconnect(), 1500);
}

// ----------------------------------------------------------------

/** Chamado várias vezes por segundo e em cada toque: toca a música da tela e cala a outra. */
function passo(qual: () => Tema) {
  const ctx = audio();
  if (!ctx) return;
  const tema = ajustes.musica && !document.hidden ? qual() : null;
  if (tema !== 'principal') calarFaixa(ctx);
  if (tema !== 'minigame') calarMinigame(ctx);
  if (tema === 'principal') tocarFaixa(ctx);
  else if (tema === 'minigame' && ctx.state === 'running') tocarMinigame(ctx);
}

export function ligarMusica(qual: () => Tema) {
  if (ajustes.musica) void carregarFaixa(); // já deixa pronta para o primeiro toque
  setInterval(() => passo(qual), 200);
  // depois do acordarSom (src/ui/som.ts), que ouve os mesmos toques
  for (const e of ['pointerdown', 'touchend']) window.addEventListener(e, () => passo(qual), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) faixa?.pause(); // app fora da tela: silêncio na hora
    else passo(qual);
  });
}
