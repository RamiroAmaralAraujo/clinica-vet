// Fases da Ambulância no trânsito. Cada uma tem o menor número de movimentos e os carros, criados e conferidos
// por arte/scripts/fases_ambulancia.mjs. Carro: h (deitado) ou v (em pé), rua, casa onde começa e tamanho.
// O primeiro é sempre a ambulância, na rua 2, e a saída fica à direita.
export const FASES_AMBULANCIA: [number, string][] = [
  [3, 'h222 h522 v522 v412 v502'],
  [3, 'h202 v512 h103 v222 v132'],
  [4, 'h202 v523 v222 h542 h012 h123'],
  [4, 'h202 v412 v142 v512 v032 v212'],
  [5, 'h202 v212 v322 h523 h402 v412 h442 v512'],
  [5, 'h202 h422 h512 v523 v213'],
  [5, 'h202 v422 v212 v512 v042 h313 v312 v002'],
  [6, 'h202 v222 v412 h013 h103 v442 v312 h412 h333'],
  [6, 'h202 v212 v312 h323 h013 h532 v522'],
  [6, 'h202 h333 v212 v132 v503 v312 h032'],
  [7, 'h202 h513 v323 v533 h102 h042 v512 v423 v222'],
  [7, 'h222 v423 v333 h542 h012 h102 v523'],
  [8, 'h222 v503 h442 h342 h542 v333'],
  [8, 'h202 v402 v312 h533 v523 v212 v242 v423 v332 h312 v502'],
  [8, 'h202 h332 v312 h402 v442 v213 h512 h422'],
  [9, 'h202 h132 v203 h312 h422 v432 v002 v032 v512'],
  [9, 'h212 v012 v322 h433 v513 h013 v232 h113'],
  [9, 'h202 h023 h442 v323 v212 v232 v502'],
  [10, 'h212 v313 v403 v232 h433 h513 v503 h342'],
  [10, 'h202 v342 v203 h542 v512 v412 h313 v032 v532'],
  [11, 'h212 v332 v312 h342 h533 h312 v242 v403 h012 v503'],
  [11, 'h232 v432 h322 h132 h512 v042 v523 h032 h302 h533'],
  [11, 'h202 v523 v442 h132 v323 v422 h023 v002 h522 v222 h112'],
  [12, 'h202 h302 v522 h033 v542 v422 h112 v002 v323 h532 v142 h133'],
  [12, 'h222 v142 h442 h012 h312 v403 h332 v342 v112'],
  [13, 'h202 h323 v513 v312 h512 v203 v412 h442 h533 v102'],
  [13, 'h202 v203 h423 h342 h132 v322 h402 v542 h312 h512'],
  [13, 'h212 v003 h302 v413 h432 v523 h522 v232'],
  [14, 'h222 h042 v202 v232 v113 v302 v542 v522 h142 h402'],
  [14, 'h202 h413 v302 h533 h332 v502 h003 v222 v523'],
  [14, 'h202 v222 v302 h432 h333 h003 h112 v502 v242 v032'],
  [15, 'h202 h503 v532 v213 h132 v442 v032 h332 h413 v002 h023'],
  [15, 'h202 v322 h133 v442 h413 h342 h512 v213 v542'],
  [16, 'h202 h112 v132 v442 v032 h512 v222 h142 v313 h342 h422 h042'],
  [16, 'h202 v212 h432 v302 v523 v502 h003 v242 h312 h542'],
  [16, 'h202 v533 h112 v442 v412 h513 v223 h332 v132 v512'],
  [17, 'h212 h012 h432 h542 v302 h302 h322 v512 v242 v532 h042 v413'],
  [17, 'h202 v213 v432 h413 v002 v102 v523 h032 v032 h142'],
  [18, 'h202 v333 v502 v232 v102 v523 h022 v212 v422 v402 v312 h512'],
  [21, 'h202 h022 v102 h533 v422 h302 h512 v213 v042 v322 v503'],
  [22, 'h202 v222 v002 h132 v323 h302 v432 h112 h022 h403 v512'],
  [22, 'h202 v542 h512 v222 v512 h033 h102 h122 h342 h423 v412 h012'],
  [24, 'h212 h042 v302 v202 v012 v412 h403 v322 h533 v532 v512 h503'],
  [24, 'h202 h142 h522 v313 v422 v032 v442 h413 v202'],
  [24, 'h222 h133 v422 v012 v202 h002 h302 h032 v533 v333 v442 h503'],
  [24, 'h202 v342 v102 h412 h342 v442 v503 h023 v042 v002 v213'],
];

export const CARROS_CURTOS = ['carro-vermelho', 'carro-turquesa', 'carro-amarelo', 'carro-roxo', 'carro-azul'];
export const CARROS_LONGOS = ['onibus', 'caminhao'];

/** Quantas vezes dá para desfazer numa partida. */
export const DESFAZER = 3;
/** A primeira fase do jogo já começa daqui na lista: as anteriores são passeio. */
export const PULA_FASES = 4;

/** Passou da última fase, recomeça da metade para a frente. */
export function faseDaAmbulancia(n: number): [number, string] {
  const t = FASES_AMBULANCIA.length;
  const meio = Math.floor(t / 2);
  return FASES_AMBULANCIA[n <= t ? n - 1 : meio + ((n - t - 1) % (t - meio))];
}
