// Atalhos para validar o jogo.
//
// Dinheiro para validar as compras. Desligado: quem recebeu devolve o que sobrou na próxima vez que abrir o jogo.
import { BALANCE } from '../data/balance';
import { casosDoCapitulo, ULTIMO_CAPITULO } from '../data/casos';
import { CENAS } from '../data/historia';
import type { Game } from './Game';
import type { Cell, SaveData } from './types';

export const DINHEIRO_DE_TESTE = { ligado: false, moedas: 100_000_000, patinhas: 100 };

/** Dá o dinheiro uma vez por save; desligado, tira o que sobrou dele sem deixar menos do que havia antes. */
export function dinheiroDeTeste(s: SaveData, cfg = DINHEIRO_DE_TESTE) {
  if (cfg.ligado && !s.teste) {
    s.teste = { moedas: s.coins, patinhas: s.patinhas };
    s.coins += cfg.moedas;
    s.patinhas += cfg.patinhas;
  } else if (!cfg.ligado && s.teste) {
    s.coins = Math.max(Math.min(s.coins, s.teste.moedas), s.coins - cfg.moedas);
    s.patinhas = Math.max(Math.min(s.patinhas, s.teste.patinhas), s.patinhas - cfg.patinhas);
    delete s.teste;
  }
}

/** Nível em que um jogador costuma estar no começo de cada capítulo (medido com um jogador simulado). */
const NIVEL_NO_CAPITULO = [1, 5, 7, 11, 13, 15, 16, 18, 19, 21];

/** Presentes e ferramentas que continuam no tabuleiro depois do pulo. */
const SOBRA_DO_PULO = 3;

/** Avança a história até o começo do capítulo `destino`, como se os anteriores tivessem sido jogados. Não volta. */
export function pularParaCapitulo(g: Game, destino: number): boolean {
  const s = g.state;
  if (destino > ULTIMO_CAPITULO || destino <= g.chapter()) return false;
  while (g.chapter() < destino) {
    const cap = g.chapter();
    for (const c of casosDoCapitulo(cap)) if (!s.historia.casos.includes(c.id)) s.historia.casos.push(c.id);
    if (cap === 2) {
      s.coins += BALANCE.clinicPrice;
      g.buyClinic();
    } else if (cap === 3) {
      const t = g.nextRenovation()!;
      s.patinhas += t.patinhas;
      s.coins += t.custo;
      g.renovate();
    } else {
      s.historia.capitulo = cap + 1;
      s.historia.atendidos = 0;
    }
  }
  for (const c of CENAS) if (c.quando.capitulo < destino) g.markSceneSeen(c.id);
  while (s.level < NIVEL_NO_CAPITULO[destino - 1]) g.addXp(g.xpToNext() - s.xp);
  // presentes e ferramentas dos capítulos pulados viriam todos de uma vez e lotariam o tabuleiro: ficam só três
  const extra = (c: Cell) => c?.kind === 'chest' || c?.kind === 'tool';
  let sobra = SOBRA_DO_PULO;
  s.board = s.board.map((c) => (extra(c) && sobra-- <= 0 ? null : c));
  s.pendingCells = s.pendingCells.filter((c) => !extra(c));
  s.orders = [];
  g.fillOrders();
  return true;
}
