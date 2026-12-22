// TEMPORÁRIO: dinheiro para validar as compras. Antes de abrir o jogo para outras pessoas, mude `ligado` para false.
import type { SaveData } from './types';

export const DINHEIRO_DE_TESTE = { ligado: true, moedas: 100_000_000, patinhas: 100 };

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
