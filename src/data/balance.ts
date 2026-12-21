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
};
