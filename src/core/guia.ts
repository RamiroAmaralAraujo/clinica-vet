import { GUIA_DA_CLINICA, type PassoDoGuia } from '../data/guia';
import type { Premio } from '../data/premios';
import type { Game } from './Game';

const marca = (id: string) => `guia_${id}`;

/** O passo já foi experimentado? Sai do próprio save: quem já jogava recebe na hora. */
export function passoFeito(g: Game, id: PassoDoGuia): boolean {
  const { diversao: d, premios: p } = g.state;
  switch (id) {
    case 'carta': return d.cartas.length > 0;
    case 'roleta': return p.roleta.dia !== '';
    case 'memoria': return d.memoria !== '';
    case 'figurinha': return Object.keys(p.album.tem).length > 0;
    case 'canteiro': return d.cavar.nivel > 0;
    case 'receita': return d.receita.acertos > 0;
    case 'plantao': return d.plantao.recorde >= 5;
    case 'fases': return g.state.combina.estrelas.filter((e) => e > 0).length >= 3;
    case 'ajudante': return Object.values(g.state.ajudantes).some((n) => n > 0);
    case 'van': return d.van.viagem > 1 || d.van.voltaEm > 0; // a primeira van já chega como viagem 1
    case 'prontuario': return g.state.seenChapters.some((c) => c.startsWith('prontuario_'));
    case 'corrida': return (p.conta.corridas ?? 0) > 0;
  }
}

export const passoPego = (g: Game, id: PassoDoGuia): boolean => g.state.seenChapters.includes(marca(id));
export const etapaPega = (g: Game, i: number): boolean => g.state.seenChapters.includes(marca(`etapa${i}`));
export const etapaAberta = (g: Game, i: number): boolean => g.chapter() >= GUIA_DA_CLINICA[i].desdeCapitulo;
/** Os quatro presentes já foram pegos: falta só o da etapa. */
export const etapaCheia = (g: Game, i: number): boolean => GUIA_DA_CLINICA[i].passos.every((p) => passoPego(g, p.id));

/** A primeira etapa que ainda tem presente; -1 quando o guia acabou. */
export const etapaAtual = (g: Game): number => GUIA_DA_CLINICA.findIndex((_, i) => !etapaPega(g, i));

/** Tem presente esperando na etapa atual? */
export function guiaPronto(g: Game): boolean {
  const i = etapaAtual(g);
  if (i < 0 || !etapaAberta(g, i)) return false;
  return etapaCheia(g, i) || GUIA_DA_CLINICA[i].passos.some((p) => passoFeito(g, p.id) && !passoPego(g, p.id));
}

export function pegarPasso(g: Game, id: PassoDoGuia): Premio | null {
  const i = GUIA_DA_CLINICA.findIndex((e) => e.passos.some((p) => p.id === id));
  if (!etapaAberta(g, i) || passoPego(g, id) || !passoFeito(g, id)) return null;
  const { premio } = GUIA_DA_CLINICA[i].passos.find((p) => p.id === id)!;
  g.state.seenChapters.push(marca(id));
  g.darPremio(premio);
  return premio;
}

export function pegarEtapaDoGuia(g: Game, i: number): Premio | null {
  if (!etapaAberta(g, i) || etapaPega(g, i) || !etapaCheia(g, i)) return null;
  g.state.seenChapters.push(marca(`etapa${i}`));
  g.darPremio(GUIA_DA_CLINICA[i].premio);
  return GUIA_DA_CLINICA[i].premio;
}
