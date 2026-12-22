// Conteúdo do ciclo de recompensas: presente diário, roleta, cofrinho, passe, álbum, conquistas,
// amizade com os pacientes, corrida do bairro, elogios e o que a clínica rende com o jogo fechado.
// As regras ficam em src/core/Premios.ts.
import type { PersonagemId } from './historia';
import { RACAS } from './racas';

/** Um prêmio pode juntar várias coisas. `Game.darPremio` entrega tudo de uma vez. */
export interface Premio {
  moedas?: number;
  energia?: number;
  patinhas?: number;
  figurinhas?: number; // pacotes de figurinhas
  fichas?: number; // giros da roleta
  presente?: number;
  bau?: number;
  coringa?: number;
  tesoura?: number;
  ingressos?: number; // jogadas dos jogos rápidos
}

// ---------- Fim de capítulo ----------

/** O que cada capítulo concluído rende (índice 0 = capítulo 1). O do 10 vem com o final da história. */
export const PREMIO_DO_CAPITULO: Premio[] = [
  { moedas: 150, energia: 40 },
  { energia: 60, figurinhas: 1 },
  { moedas: 400, energia: 60, tesoura: 1 },
  { moedas: 600, energia: 80, figurinhas: 1 },
  { moedas: 800, energia: 80, coringa: 1 },
  { moedas: 1000, energia: 100, fichas: 2 },
  { moedas: 1200, energia: 100, figurinhas: 2 },
  { moedas: 1500, energia: 120, coringa: 1 },
  { moedas: 1800, energia: 120, fichas: 3 },
  { moedas: 5000, energia: 200, figurinhas: 3, coringa: 2 },
];

// ---------- Presente diário ----------

/** Sete presentes em sequência. Pular um dia não faz perder o lugar: só avança quando joga. */
export const PRESENTES_DIARIOS: Premio[] = [
  { moedas: 30 },
  { energia: 30 },
  { figurinhas: 1 },
  { moedas: 60, fichas: 1 },
  { energia: 50 },
  { tesoura: 1, figurinhas: 1 },
  { moedas: 150, coringa: 1, figurinhas: 2 },
];

// ---------- Roleta ----------

/** Oito fatias do mesmo tamanho: todas têm a mesma chance. */
export const FATIAS_ROLETA: { premio: Premio; cor: number }[] = [
  { premio: { moedas: 25 }, cor: 0x8859b1 },
  { premio: { energia: 20 }, cor: 0x42c9e0 },
  { premio: { figurinhas: 1 }, cor: 0xff7aa8 },
  { premio: { moedas: 50 }, cor: 0xffb020 },
  { premio: { patinhas: 2 }, cor: 0x8859b1 },
  { premio: { presente: 1 }, cor: 0x42c9e0 },
  { premio: { moedas: 120 }, cor: 0xff7aa8 },
  { premio: { energia: 60 }, cor: 0xffb020 },
];

// ---------- Cofrinho ----------

export const COFRE = {
  porJuncao: 1, // moedas guardadas a cada junção
  parteDoPedido: 0.15, // parte extra das moedas de cada pedido
  capacidade: 120, // a primeira; cresce a cada quebra
  cresce: 40,
  capacidadeMax: 400,
  minimo: 0.5, // dá para quebrar a partir de metade cheio
  bonusCheio: 0.25, // esperar encher rende isto a mais
};

// ---------- Passe da semana ----------

export const PASSE = {
  pontosPorEtapa: 40,
  pedido: 10,
  pedidoVip: 20,
  faseCombina: 15,
  corridaVencida: 40,
  etapas: [
    { moedas: 30 },
    { energia: 25 },
    { figurinhas: 1 },
    { moedas: 60 },
    { fichas: 1 },
    { presente: 1 },
    { energia: 50 },
    { figurinhas: 2 },
    { moedas: 120, tesoura: 1 },
    { bau: 1, coringa: 1, figurinhas: 2 },
  ] as Premio[],
};

// ---------- Álbum de figurinhas ----------

export interface FigurinhaDef {
  id: string;
  nome: string;
  textura: string;
  raridade: 1 | 2 | 3; // quanto maior, mais difícil de sair
}
export interface ColecaoDef {
  id: string;
  nome: string;
  premio: Premio;
  figurinhas: FigurinhaDef[];
}

const f = (id: string, nome: string, textura: string, raridade: 1 | 2 | 3 = 1): FigurinhaDef => ({ id, nome, textura, raridade });

export const ALBUM: ColecaoDef[] = [
  {
    id: 'pacientes',
    nome: 'Pacientes',
    premio: { moedas: 100, energia: 40 },
    figurinhas: [
      f('caramelo', 'Caramelo', 'pet-cachorro'),
      f('gatinho', 'Gatinho', 'pet-gato'),
      f('coelhinha', 'Coelhinha', 'pet-coelho'),
      f('hamster', 'Hamster', 'pet-hamster'),
      f('salsicha', 'Salsicha', 'pet-salsicha', 2),
      f('york', 'Yorkshire', 'pet-yorkshire', 2),
    ],
  },
  {
    id: 'turma',
    nome: 'Turma da clínica',
    premio: { moedas: 150, tesoura: 1 },
    figurinhas: [
      f('teo', 'Téo', 'teo-rosto'),
      f('bia', 'Bia', 'bia-rosto'),
      f('lurdes', 'Dona Lurdes', 'lurdes-rosto'),
      f('antonio', 'Seu Antônio', 'antonio-rosto', 2),
      f('fabrine', 'Dra. Fabrine', 'fabrine-rosto', 2),
      f('mascote', 'Mascote', 'fig-mascote-bola', 3),
    ],
  },
  {
    id: 'bairro',
    nome: 'Gente do bairro',
    premio: { moedas: 250, energia: 60 },
    figurinhas: [
      f('marina', 'Marina', 'marina-rosto'),
      f('ceci', 'Ceci', 'ceci-rosto'),
      f('raul', 'Seu Raul', 'raul-rosto'),
      f('jorge', 'Mestre Jorge', 'jorge-rosto', 2),
      f('nina', 'Nina', 'nina-rosto', 2),
      f('helena', 'Helena', 'helena-rosto', 3),
    ],
  },
  {
    id: 'clinica',
    nome: 'A clínica',
    premio: { moedas: 200, bau: 1 },
    figurinhas: [
      f('banco', 'Banco da praça', 'fig-banco'),
      f('casinha', 'Casinha', 'fig-casinha-nova'),
      f('van', 'Van da clínica', 'fig-van'),
      f('parquinho', 'Parquinho', 'fig-parquinho', 2),
      f('piscina', 'Piscina', 'fig-piscina', 2),
      f('fachada', 'Clínica nova', 'fig-clinica-nova', 3),
    ],
  },
  {
    id: 'lugares',
    nome: 'Lugares da história',
    premio: { moedas: 300, coringa: 1, fichas: 2 },
    figurinhas: [
      f('sitio', 'Sítio', 'fig-sitio'),
      f('parque', 'Parque', 'fig-parque'),
      f('hidro', 'Hidroterapia', 'fig-hidro', 2),
      f('petshop', 'Pet shop', 'fig-petshop', 2),
      f('plantao', 'Plantão', 'fig-clinica-noite', 3),
      f('festa', 'Festa na praça', 'fig-praca-festa', 3),
    ],
  },
  {
    id: 'viagem',
    nome: 'Além da esquina',
    premio: { moedas: 400, energia: 80, figurinhas: 1 },
    figurinhas: [
      f('padaria', 'Padaria', 'fig-padaria'),
      f('quitanda', 'Quitanda', 'fig-quitanda'),
      f('zeca', 'Zeca', 'zeca-rosto'),
      f('estrada', 'Estrada do Prata', 'fig-estrada', 2),
      f('vitor', 'Dr. Vítor', 'vitor-rosto', 2),
      f('otavia', 'Otávia Nobre', 'otavia-rosto', 3),
    ],
  },
];
export const FIGURINHAS = ALBUM.flatMap((c) => c.figurinhas);
export const POR_PACOTE = 3;
/** Peso de cada raridade no sorteio (índice = raridade). */
export const PESO_RARIDADE = [0, 6, 3, 1];
/** Repetidas viram cola (a raridade em pontos). Com esta quantia, troca por uma que falta. */
export const COLA_POR_TROCA = 8;
export const PREMIO_ALBUM: Premio = { moedas: 800, energia: 100, coringa: 2 };

// ---------- Conquistas ----------

export type Contador = 'pedidos' | 'juncoes' | 'geradores' | 'vips' | 'elogios' | 'relampagos' | 'fases' | 'corridas' | 'dias' | 'moedasTab';

export interface ConquistaDef {
  id: string;
  nome: string;
  descricao: string; // {n} vira a meta da etapa
  conta: Contador | 'figurinhas' | 'nivel';
  metas: [number, number, number];
  icone: string;
}
export const CONQUISTAS: ConquistaDef[] = [
  { id: 'doutora', nome: 'Doutora querida', descricao: 'Atenda {n} pacientes', conta: 'pedidos', metas: [10, 50, 200], icone: 'pet-cachorro' },
  { id: 'juntadora', nome: 'Mãos habilidosas', descricao: 'Junte itens {n} vezes', conta: 'juncoes', metas: [50, 300, 1500], icone: 'curativos-5' },
  { id: 'estoque', nome: 'Estoque cheio', descricao: 'Use os geradores {n} vezes', conta: 'geradores', metas: [100, 600, 3000], icone: 'gerador-curativos' },
  { id: 'vip', nome: 'Atendimento VIP', descricao: 'Atenda {n} pacientes VIP', conta: 'vips', metas: [2, 10, 40], icone: 'pet-yorkshire' },
  { id: 'elogio', nome: 'Cinco estrelas', descricao: 'Receba {n} elogios', conta: 'elogios', metas: [3, 15, 60], icone: 'hud-estrela' },
  { id: 'rapida', nome: 'Num piscar de olhos', descricao: 'Pegue {n} presentes-relâmpago', conta: 'relampagos', metas: [2, 10, 40], icone: 'tile-presente' },
  { id: 'fisio', nome: 'Fisio em dia', descricao: 'Vença {n} fases do Combina Pet', conta: 'fases', metas: [3, 15, 50], icone: 'combina-novelo' },
  { id: 'corrida', nome: 'Pé na estrada', descricao: 'Corridas do bairro vencidas: {n}', conta: 'corridas', metas: [1, 5, 20], icone: 'hud-bandeira' },
  { id: 'album', nome: 'Colecionadora', descricao: 'Tenha {n} figurinhas diferentes', conta: 'figurinhas', metas: [6, 14, 24], icone: 'hud-figurinhas' },
  { id: 'fiel', nome: 'De casa', descricao: 'Jogue em {n} dias', conta: 'dias', metas: [3, 10, 30], icone: 'hud-calendario' },
  { id: 'mealheiro', nome: 'De grão em grão', descricao: 'Recolha {n} moedas do tabuleiro', conta: 'moedasTab', metas: [50, 400, 2000], icone: 'moedas-3' },
  { id: 'nivel', nome: 'Subindo na carreira', descricao: 'Chegue ao nível {n}', conta: 'nivel', metas: [5, 12, 20], icone: 'hud-trofeu' },
];
export const PREMIOS_CONQUISTA: [Premio, Premio, Premio] = [{ moedas: 40 }, { moedas: 120, figurinhas: 1 }, { moedas: 300, figurinhas: 2, fichas: 1 }];

// ---------- Amizade com os pacientes ----------

/** Atendimentos somados para chegar em cada coração (1 a 5). */
export const CORACOES = [2, 6, 12, 20, 32];
export const PREMIOS_AMIZADE: Premio[] = [{ moedas: 25 }, { energia: 30 }, { figurinhas: 1 }, { moedas: 100 }, { coringa: 1, figurinhas: 1, moedas: 150 }];

/** A ficha de cada paciente: um trecho da história por coração. */
export const FICHAS: Record<string, string[]> = {
  ...Object.fromEntries(RACAS.map((r) => [r.id, r.ficha])),
  cao: [
    'Apareceu na feira do bairro e resolveu que todo mundo ali era família.',
    'Mancava da pata de trás. Hoje só manca quando quer petisco.',
    'Conhece o horário de cada padaria da rua. E o de fechar também.',
    'Leva o jornal para o Seu Antônio. Metade chega inteira.',
    'Ganhou coleira nova com o endereço da clínica. Diz que é a casa dele.',
  ],
  gato: [
    'Chegou de cara fechada e só saiu da caixinha depois de quarenta minutos.',
    'Aceitou a primeira massagem. Fingiu que não gostou.',
    'Escolheu a cadeira da recepção. Ninguém mais senta lá.',
    'Faz os alongamentos sozinho de manhã, na janela, para a rua inteira ver.',
    'Ronronou para a Dra. Fabrine. A Bia tem uma foto para provar.',
  ],
  coelho: [
    'A Pipoca do Téo tem medo de trovão e coragem para todo o resto.',
    'Aprendeu a pular o cone mais baixo. Comemorou com uma cenoura.',
    'Cava um túnel por semana no quintal do Téo. O Téo tapa dois.',
    'Dorme embaixo da mesa da recepção quando chove.',
    'Venceu o próprio recorde na pista. O Téo chorou, ela não.',
  ],
  hamster: [
    'Cabe na palma da mão e ocupa a consulta inteira.',
    'Guardou três sementes na bochecha durante o exame. Achamos duas.',
    'A rodinha dele agora faz parte da fisioterapia oficial.',
    'Corre mais à noite. A vizinha de baixo já se acostumou.',
    'Foi eleito o paciente mais pontual do mês. Chegou dormindo.',
  ],
  salsicha: [
    'O Pingo da Dona Lurdes foi o primeiro paciente. A coluna travou no sofá.',
    'Desceu do sofá sozinho, pela rampinha. A Dona Lurdes bateu palmas.',
    'Entrou na piscina com colete laranja e saiu se achando um golfinho.',
    'Voltou a passear até a praça. Cumprimenta um poste por vez.',
    'Corre na frente da Dona Lurdes no portão. Ela finge que não alcança.',
  ],
  yorkshire: [
    'Pesa dois quilos e late por vinte.',
    'O joelhinho saía do lugar. Hoje sobe escada sem reclamar.',
    'Só entra na clínica depois de arrumar o laço.',
    'Virou amiga do Pingo. Os dois dividem o mesmo tapetinho.',
    'Desfilou na festa da praça e fez questão de dar duas voltas.',
  ],
};

// ---------- Corrida do bairro ----------

export const CORRIDA = {
  desdeNivel: 3,
  meta: 8, // pedidos para cruzar a chegada
  descansoMs: 2 * 3600_000, // tempo até a próxima
  /** Rivais: minutos de JOGO (o relógio para com o tabuleiro fechado) para terminar. */
  rivais: [
    { quem: 'bia' as PersonagemId, min: 14, max: 20 },
    { quem: 'teo' as PersonagemId, min: 18, max: 28 },
    { quem: 'lurdes' as PersonagemId, min: 26, max: 40 },
  ],
  premios: [{ moedas: 150, figurinhas: 2, fichas: 1 }, { moedas: 90, figurinhas: 1 }, { moedas: 50 }, { moedas: 25 }] as Premio[],
};

// ---------- Elogios, presente-relâmpago, moedas e cesta (no tabuleiro) ----------

export const ELOGIO = {
  desdeNivel: 2,
  chance: 0.35,
  metas: [3, 4, 5, 6], // elogios para encher o mural; depois da última, repete
  premio: { moedas: 60, presente: 1, figurinhas: 1 } as Premio,
};
export const RELAMPAGO = {
  desdeNivel: 2,
  duraMs: 10 * 60_000,
  intervaloMs: 3 * 60_000,
  premio: { energia: 15, moedas: 15 } as Premio,
};
/** Moedas do tabuleiro: juntar vale mais do que recolher separado. */
export const VALOR_MOEDA = [5, 12, 28, 65, 150];
export const CHANCE_MOEDA = 0.4; // por pedido atendido
/** Cesta de doações: solta itens sem gastar energia e enche sozinha. */
export const CESTA = { desdeNivel: 2, capacidade: 6, recargaMs: 4 * 60_000, drops: [0.6, 0.3, 0.1] };
/** Turbo: gasta o dobro de energia e o item já sai um nível acima. */
export const TURBO = { desdeNivel: 2, energia: 2 };

// ---------- Enquanto você esteve fora ----------

export const AUSENCIA = { minimoMs: 15 * 60_000, maximoMs: 8 * 3600_000, moedasPorHora: 4, porReforma: 2 };

// ---------- Combina Pet ----------

/** Especiais de graça no começo da fase por vitórias seguidas (índice = sequência, a última vale daí em diante). */
export const REFORCO_SEQUENCIA: ('linhaH' | 'bomba' | 'arcoiris')[][] = [[], ['linhaH'], ['linhaH', 'bomba'], ['linhaH', 'bomba', 'arcoiris']];
