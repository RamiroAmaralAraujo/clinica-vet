// Números de balanceamento num lugar só, para ajustar sem mexer na lógica.
export const BALANCE = {
  boardCols: 7,
  boardRows: 9,
  energyMax: 100, // ninguém guarda mais que isto: o que sobra dos prêmios vira moedas
  energyStart: 100,
  energyRegenSeconds: 120, // 1 de energia a cada 2 min, também com o app fechado: 3 h 20 min para encher
  ordersVisible: 3,
  coinsStart: 0,
  // Recompensa de um pedido = soma por item de (2 ^ (nível - 1)) * multiplicador
  orderCoinMultiplier: 3,
  orderXpMultiplier: 1,
  // Bolha: às vezes um merge solta uma cópia extra numa bolha, que some se não for comprada.
  bubbleChance: 0.1,
  bubbleSeconds: 60,
  bubblePricePerValue: 4, // preço = 2 ^ (nível - 1) * isto
  // Pacientes VIP: pedido com tempo, paga em dobro e dá presente.
  vipChance: 0.2,
  vipFromLevel: 2,
  vipMinutes: 7,
  // Casos especiais da história: pagam mais que um pedido comum do mesmo tamanho.
  caseMultiplier: 2.5,
  casePaws: 5,
  // A cada tantos pedidos atendidos, um presente aparece no tabuleiro.
  giftEveryOrders: 5,
  // Abrir baú na hora: moedas por minuto que falta.
  chestSkipCoinsPerMinute: 5,
  // História: preço da clínica antiga (os atendimentos de cada capítulo saem de src/data/casos.ts).
  clinicPrice: 7500,
  // Maleta (inventário): vagas para guardar itens fora do tabuleiro.
  inventorySlotsStart: 4,
  inventorySlotsMax: 12,
  inventorySlotPrice: 120, // a 1ª vaga extra custa isto, a 2ª o dobro, e assim por diante
  // Lanche da Fabrine: troca moedas por energia quando ela acaba.
  energyPack: 20,
  energyPackPrice: 240,
  // Livro de coleção: moedas por item descoberto = 2 ^ (nível - 1) * isto.
  collectionCoinsPerValue: 2,
  // Sequência de dias com as três tarefas: moedas extras por dia seguido (até 7).
  streakCoinsPerDay: 10,
};

/** Casas bloqueadas por caixas de papelão: índice da casa -> nível do jogador que libera. */
export const LOCKED_CELLS: Record<number, number> = {
  0: 11, 1: 9, 2: 7, 3: 7, 4: 7, 5: 9, 6: 11,
  7: 5, 13: 5,
  61: 13, 62: 13,
};

/** Pulguinhas: pulam num item solto depois de um atendimento e prendem ele até alguém juntar itens do lado. */
export const PULGAS = { desdeNivel: 5, chance: 0.3, max: 3 };

/** Itens embalados no começo do jogo: só saem juntando um item igual em cima. */
export const START_WRAPPED: { index: number; chain: 'curativos' | 'remedios' | 'petshop'; level: number }[] = [
  { index: 15, chain: 'curativos', level: 2 },
  { index: 19, chain: 'curativos', level: 1 },
  { index: 21, chain: 'curativos', level: 3 },
  { index: 27, chain: 'curativos', level: 1 },
  { index: 34, chain: 'remedios', level: 2 },
  { index: 37, chain: 'curativos', level: 2 },
  { index: 43, chain: 'petshop', level: 1 },
];
