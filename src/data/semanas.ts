// Semanas do bairro: o que mantém a clínica com metas depois do final da história.
// Cada semana tem uma família de itens em destaque. As regras ficam em src/core/Game.ts.
import type { ChainId } from './chains';
import type { Premio } from './premios';

export interface SemanaDef {
  nome: string;
  chain: ChainId;
  /** Como o destaque aparece na dica: "curativos valem 2". */
  destaque: string;
  texto: string;
  premio: Premio;
}

/** Passam nesta ordem e depois recomeçam. */
export const SEMANAS: SemanaDef[] = [
  { nome: 'Semana do joelho ralado', chain: 'curativos', destaque: 'curativos', texto: 'Choveu, a calçada escorregou e o bairro inteiro ralou o joelho.', premio: { moedas: 1200, energia: 80, figurinhas: 1 } },
  { nome: 'Semana do check-up', chain: 'remedios', destaque: 'remédios', texto: 'A Dona Lurdes fez uma lista de quem está devendo consulta. É longa.', premio: { moedas: 1200, energia: 80, fichas: 2 } },
  { nome: 'Semana do banho e brilho', chain: 'petshop', destaque: 'pet shop', texto: 'Vai ter foto na praça e ninguém quer sair despenteado.', premio: { moedas: 1200, energia: 80, tesoura: 1 } },
  { nome: 'Semana dos passos novos', chain: 'fisio', destaque: 'fisioterapia', texto: 'A sala de reabilitação encheu. Cada passo vale uma festa.', premio: { moedas: 1500, energia: 100, coringa: 1 } },
];

/** A meta sobe um pouco a cada semana cumprida e para de subir na décima. */
export const metaDaSemana = (cumpridas: number) => 20 + 2 * Math.min(10, cumpridas);
