import { MEDALHAS, PASSO_DA_MEDALHA, PREMIO_DA_MEDALHA, PREMIO_TODAS_AS_MEDALHAS, TOTAL_DE_MEDALHAS, type MedalhaDef } from '../data/medalhas';
import { CASOS, casosDoCapitulo } from '../data/casos';
import type { Premio } from '../data/premios';
import type { Game } from './Game';

const marca = (m: MedalhaDef) => `medalha_${m.numero}`;

/** As medalhas entram na história no capítulo 9. */
export const medalhasAbertas = (g: Game): boolean => g.chapter() >= 9;

/**
 * Quantas das 999 o bairro já juntou. Acompanha as cenas: 997 quando o terceiro caso do capítulo 9 termina,
 * a número 1 na véspera da votação e a 412 no final da história.
 */
export function medalhasDoBairro(g: Game): number {
  if (!medalhasAbertas(g)) return 0;
  if (g.historiaCompleta()) return TOTAL_DE_MEDALHAS;
  const casos = g.state.historia.casos;
  if (g.chapter() > 9) return casosDoCapitulo(10).filter((c) => casos.includes(c.id)).length >= 5 ? 998 : 997;
  const terceiro = casosDoCapitulo(9)[2];
  if (casos.includes(terceiro.id)) return 997;
  const quando = CASOS.find((c) => c.id === terceiro.id)!.quando;
  const meta = 'atendidos' in quando ? quando.atendidos : 1;
  return Math.round(31 + 940 * Math.min(1, g.state.historia.atendidos / meta));
}

/** As que a criança achou na rua, da mais nova para a mais antiga. */
export const medalhasAchadas = (g: Game): MedalhaDef[] =>
  g.state.seenChapters.map((c) => MEDALHAS.find((m) => marca(m) === c)).filter((m): m is MedalhaDef => !!m).reverse();

/** A medalha escondida na cidade agora, ou null se ainda não apareceu outra. */
export function medalhaEscondida(g: Game): MedalhaDef | null {
  if (!medalhasAbertas(g)) return null;
  const achadas = medalhasAchadas(g).length;
  const naRua = g.chapter() > 9 ? MEDALHAS.length : 1 + Math.floor(g.state.historia.atendidos / PASSO_DA_MEDALHA);
  return achadas < naRua ? (MEDALHAS[achadas] ?? null) : null;
}

export function acharMedalha(g: Game): { medalha: MedalhaDef; premio: Premio; todas: Premio | null } | null {
  const medalha = medalhaEscondida(g);
  if (!medalha) return null;
  g.state.seenChapters.push(marca(medalha));
  g.darPremio(PREMIO_DA_MEDALHA);
  const todas = medalhasAchadas(g).length === MEDALHAS.length ? PREMIO_TODAS_AS_MEDALHAS : null;
  if (todas) g.darPremio(todas);
  return { medalha, premio: PREMIO_DA_MEDALHA, todas };
}
