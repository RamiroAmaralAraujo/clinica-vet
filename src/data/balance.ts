// Números de balanceamento num lugar só, para ajustar sem mexer na lógica.
export const BALANCE = {
  boardCols: 7,
  boardRows: 9,
  energyMax: 100,
  energyStart: 100,
  energyRegenSeconds: 60, // 1 de energia a cada 60 s, também com o app fechado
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
  vipMinutes: 8,
  // A cada tantos pedidos atendidos, um presente aparece no tabuleiro.
  giftEveryOrders: 4,
  // Abrir baú na hora: moedas por minuto que falta.
  chestSkipCoinsPerMinute: 5,
  // História: atendimentos a domicílio até aparecer a clínica à venda, e o preço dela.
  chapter1Orders: 5,
  clinicPrice: 150,
  // Maleta (inventário): vagas para guardar itens fora do tabuleiro.
  inventorySlotsStart: 4,
  inventorySlotsMax: 12,
  inventorySlotPrice: 40, // a 1ª vaga extra custa isto, a 2ª o dobro, e assim por diante
  // Lanche da Fabrine: troca moedas por energia quando ela acaba.
  energyPack: 30,
  energyPackPrice: 40,
  // Livro de coleção: moedas por item descoberto = 2 ^ (nível - 1) * isto.
  collectionCoinsPerValue: 2,
  // Sequência de dias com as três tarefas: moedas extras por dia seguido (até 7).
  streakCoinsPerDay: 10,
};

/** Casas bloqueadas por caixas de papelão: índice da casa -> nível do jogador que libera. */
export const LOCKED_CELLS: Record<number, number> = {
  0: 6, 1: 6, 2: 5, 3: 5, 4: 5, 5: 6, 6: 6,
  7: 4, 13: 4,
  61: 7, 62: 7,
};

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
