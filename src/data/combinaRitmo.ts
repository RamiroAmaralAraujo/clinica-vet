/** Limite (jogadas ou segundos) e pontos para 1, 2 e 3 estrelas de cada fase. GERADO por `npm run calibrar`. */
export const RITMO: [limite: number, uma: number, duas: number, tres: number][] = [
  [15, 12500, 21500, 39000], // 1: pontos
  [17, 17500, 30500, 48500], // 2: coletar
  [13, 14500, 26000, 44500], // 3: gelatina
  [14, 15000, 27000, 49000], // 4: caixas + coletar
  [18, 11000, 15500, 24000], // 5: travas + coletar (difícil)
  [30, 22000, 38000, 56500], // 6: remedios
  [15, 15000, 29500, 49000], // 7: pulgas + coletar
  [16, 21500, 33500, 53500], // 8: gelatina
  [17, 10000, 17500, 25000], // 9: caixas
  [20, 13000, 19000, 30000], // 10: gelatina + travas (difícil)
  [27, 21500, 37000, 58500], // 11: remedios + caixas
  [26, 16000, 24000, 29500], // 12: travas + coletar
  [17, 17000, 28000, 46500], // 13: lama
  [20, 9500, 16000, 21500], // 14: pulgas + travas
  [29, 18000, 26000, 32000], // 15: pontos + caixas + gelatina (difícil)
  [50, 14500, 25000, 38000], // 16: pontos
  [12, 35000, 47500, 67000], // 17: gelatina + coletar
  [21, 18500, 32000, 48000], // 18: remedios
  [18, 21000, 32500, 47500], // 19: pontos + coletar
  [24, 19000, 24500, 33500], // 20: lama + caixas + coletar (difícil)
  [50, 9500, 15000, 20500], // 21: gelatina
  [31, 14500, 20500, 25000], // 22: coletar + coletar
  [18, 23000, 33000, 50000], // 23: pulgas + gelatina + coletar
  [13, 41500, 58500, 74000], // 24: caixas + coletar
  [22, 14000, 19500, 24500], // 25: caixas + travas (difícil)
  [85, 21500, 38500, 52500], // 26: coletar
  [16, 11000, 17500, 24500], // 27: gelatina
  [17, 17000, 27500, 40500], // 28: lama
  [14, 17500, 29000, 45500], // 29: gelatina + coletar
  [26, 20000, 26500, 32500], // 30: gelatina + caixas + lama (difícil)
  [20, 19500, 30000, 44000], // 31: gelatina + coletar
  [23, 11500, 18000, 23000], // 32: pulgas + coletar
  [15, 9000, 15000, 21500], // 33: caixas
  [23, 41000, 74000, 102000], // 34: remedios
  [33, 21000, 29000, 38500], // 35: travas (difícil)
  [17, 18500, 29500, 47000], // 36: travas + lama
  [13, 44000, 64500, 82500], // 37: gelatina + coletar
  [50, 16000, 25500, 38500], // 38: gelatina + pulgas
  [21, 28500, 39000, 54000], // 39: lama + pontos
  [27, 29500, 44500, 62000], // 40: remedios + caixas + travas (difícil)
  [33, 20500, 29000, 37500], // 41: gelatina + caixas
  [18, 21000, 34000, 49000], // 42: pulgas + lama + coletar
  [26, 23500, 37000, 51000], // 43: caixas + travas
  [23, 24500, 34500, 47500], // 44: gelatina + caixas
  [28, 21000, 29500, 40500], // 45: pulgas + gelatina + caixas + travas (difícil)
  [28, 21000, 32000, 43500], // 46: gelatina + coletar
  [19, 23500, 32000, 56500], // 47: caixas + coletar
  [12, 27000, 43500, 65000], // 48: travas + lama
  [17, 17000, 26500, 41000], // 49: pulgas + coletar
  [19, 29000, 42000, 59000], // 50: caixas + gelatina + travas (difícil)
  [40, 11500, 16500, 24000], // 51: gelatina + pontos
  [24, 13500, 23000, 30500], // 52: caixas + travas
  [29, 56500, 85500, 120500], // 53: remedios + travas
  [19, 22000, 36000, 56500], // 54: gelatina + lama + coletar
  [14, 15000, 28500, 42500], // 55: caixas + travas + gelatina (difícil)
  [28, 16000, 23000, 27500], // 56: gelatina + coletar
  [55, 16000, 28000, 40000], // 57: travas + gelatina
  [21, 21000, 31000, 46000], // 58: remedios + caixas
  [18, 19500, 32500, 55000], // 59: pulgas + caixas + coletar
  [21, 26000, 42500, 57000], // 60: gelatina + caixas + pulgas + travas (difícil)
  [13, 20000, 30500, 46000], // 61: espuma
  [16, 20000, 31000, 46000], // 62: espuma + coletar
  [14, 20500, 34500, 59000], // 63: espuma + caixas
  [17, 24500, 39500, 62000], // 64: espuma + travas
  [12, 23000, 36500, 52500], // 65: espuma + pulgas (difícil)
  [18, 25000, 43500, 59000], // 66: espuma + gelatina
  [21, 30000, 42500, 59500], // 67: lama + espuma
  [12, 37000, 56000, 79500], // 68: espuma
  [17, 16000, 26500, 38500], // 69: espuma + travas + coletar
  [31, 39000, 56500, 76500], // 70: remedios + espuma (difícil)
  [15, 26500, 38000, 54000], // 71: gelatina + espuma
  [45, 18000, 27500, 48000], // 72: espuma
  [24, 33500, 48000, 70000], // 73: caixas + espuma
  [18, 29000, 46000, 61000], // 74: espuma + travas
  [17, 31500, 42000, 60500], // 75: espuma + pulgas + caixas + travas (difícil)
];
