// Regras das decisões do bairro (sem Phaser). Uma por vez: pedido, escolha e, atendimentos depois, a volta.
import { ANTES_DA_PRIMEIRA, ATE_A_PROXIMA, ATE_A_VOLTA, DECISOES, PREMIO_TODAS_AS_DECISOES, type CaminhoDef, type DecisaoDef } from '../data/decisoes';
import type { Premio } from '../data/premios';
import type { Game } from './Game';

// ficam na lista de coisas vistas do progresso: "decisao_<id>_<caminho>_<atendimentos>" e "decisao_<id>_volta_<atendimentos>"
interface Marca {
  caminho: 0 | 1;
  escolhidaEm: number;
  voltouEm: number | null;
}

function marcaDe(g: Game, d: DecisaoDef): Marca | null {
  const da = (o: string) => g.state.seenChapters.find((c) => c.startsWith(`decisao_${d.id}_${o}_`));
  const numero = (s: string) => Number(s.slice(s.lastIndexOf('_') + 1)) || 0;
  const escolha = da('0') ?? da('1');
  if (!escolha) return null;
  const volta = da('volta');
  return { caminho: escolha === da('1') ? 1 : 0, escolhidaEm: numero(escolha), voltouEm: volta ? numero(volta) : null };
}

/** `pedido`: o vizinho espera a escolha. `volta`: ele veio contar no que deu. */
export type DecisaoNaRua = { decisao: DecisaoDef; tipo: 'pedido' } | { decisao: DecisaoDef; tipo: 'volta'; caminho: CaminhoDef };

export function decisaoNaRua(g: Game): DecisaoNaRua | null {
  const total = g.state.ordersCompleted;
  let livreEm = ANTES_DA_PRIMEIRA;
  for (const d of DECISOES) {
    const m = marcaDe(g, d);
    if (!m) return total >= livreEm && g.chapter() >= d.desdeCapitulo ? { decisao: d, tipo: 'pedido' } : null;
    if (m.voltouEm === null) return total >= m.escolhidaEm + ATE_A_VOLTA ? { decisao: d, tipo: 'volta', caminho: d.caminhos[m.caminho] } : null;
    livreEm = m.voltouEm + ATE_A_PROXIMA;
  }
  return null;
}

/** O caminho já escolhido que ainda não deu retorno. */
export function decisaoEsperandoVolta(g: Game): CaminhoDef | null {
  for (const d of DECISOES) {
    const m = marcaDe(g, d);
    if (!m) return null;
    if (m.voltouEm === null) return d.caminhos[m.caminho];
  }
  return null;
}

export function podePagar(g: Game, c: CaminhoDef): boolean {
  const s = g.state;
  return s.coins >= (c.custo?.moedas ?? 0) && s.energy >= (c.custo?.energia ?? 0) && s.patinhas >= (c.custo?.patinhas ?? 0);
}

export function escolher(g: Game, k: 0 | 1): CaminhoDef | null {
  const d = decisaoNaRua(g);
  if (d?.tipo !== 'pedido') return null;
  const c = d.decisao.caminhos[k];
  if (!podePagar(g, c)) return null;
  const s = g.state;
  s.coins -= c.custo?.moedas ?? 0;
  s.energy -= c.custo?.energia ?? 0;
  s.patinhas -= c.custo?.patinhas ?? 0;
  s.seenChapters.push(`decisao_${d.decisao.id}_${k}_${s.ordersCompleted}`);
  return c;
}

/** Ouve o vizinho que voltou e recebe o que ele trouxe. A última decisão rende também o prêmio da coleção. */
export function ouvirVolta(g: Game): Premio | null {
  const d = decisaoNaRua(g);
  if (d?.tipo !== 'volta') return null;
  g.state.seenChapters.push(`decisao_${d.decisao.id}_volta_${g.state.ordersCompleted}`);
  const ultima = d.decisao === DECISOES[DECISOES.length - 1];
  const premio = { ...d.caminho.premio };
  if (ultima) for (const [k, v] of Object.entries(PREMIO_TODAS_AS_DECISOES) as [keyof Premio, number][]) premio[k] = (premio[k] ?? 0) + v;
  g.darPremio(premio);
  return premio;
}
