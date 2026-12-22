// Conteúdo da segunda leva de novidades: jogos rápidos, desafios da semana e coisas para fazer na cidade.
// As regras ficam em src/core/Diversao.ts; as telas, em src/scenes/DiversaoScene.ts.
import type { Premio } from './premios';
import type { PersonagemId } from './historia';

// ---------- Ingressos (a moeda dos jogos rápidos) ----------

export const INGRESSOS = { inicio: 5, porPedido: 1, porVip: 2, porCaso: 3, porFase: 2, max: 99 };

// ---------- Escavação do mascote ----------

/** Cada tesouro ocupa largura x altura casas (pode deitar). */
export const TESOUROS = [
  { id: 'osso', textura: 'combina-osso', w: 1, h: 2 },
  { id: 'peixe', textura: 'combina-peixe', w: 2, h: 1 },
  { id: 'novelo', textura: 'combina-novelo', w: 2, h: 2 },
  { id: 'pata', textura: 'combina-patinha', w: 1, h: 1 },
  { id: 'cenoura', textura: 'combina-cenoura', w: 1, h: 3 },
] as const;
export type TesouroId = (typeof TESOUROS)[number]['id'];

/** Os canteiros crescem até o último, que se repete com outro sorteio. */
export const CANTEIROS: { lado: number; tesouros: TesouroId[]; premio: Premio }[] = [
  { lado: 4, tesouros: ['osso', 'pata'], premio: { moedas: 80 } },
  { lado: 4, tesouros: ['osso', 'peixe'], premio: { energia: 25 } },
  { lado: 5, tesouros: ['osso', 'peixe', 'pata'], premio: { moedas: 150, figurinhas: 1 } },
  { lado: 5, tesouros: ['novelo', 'osso'], premio: { energia: 40, tesoura: 1 } },
  { lado: 6, tesouros: ['novelo', 'cenoura', 'osso'], premio: { moedas: 300, presente: 1 } },
  { lado: 6, tesouros: ['novelo', 'cenoura', 'peixe', 'pata'], premio: { moedas: 350, bau: 1 } },
  { lado: 6, tesouros: ['novelo', 'cenoura', 'peixe', 'osso'], premio: { moedas: 400, coringa: 1, figurinhas: 1 } },
];

// ---------- Receita secreta ----------

/** Ingredientes da receita (texturas de itens que o jogador já conhece). */
export const INGREDIENTES = ['curativos-1', 'curativos-4', 'remedios-2', 'remedios-5', 'petshop-3', 'petshop-6'];
export const RECEITA = {
  vagas: 3,
  vagasDificil: 4, // depois de algumas receitas acertadas
  dificilDepois: 3,
  premios: [ // por número de tentativas usadas; o último vale daí em diante
    { moedas: 400, coringa: 1 },
    { moedas: 400, coringa: 1 },
    { moedas: 300, tesoura: 1 },
    { moedas: 220, figurinhas: 1 },
    { moedas: 150 },
    { moedas: 100 },
  ] as Premio[],
};

// ---------- Memória do dia ----------

export const MEMORIA = {
  cartas: ['pet-cachorro', 'pet-gato', 'pet-coelho', 'pet-hamster', 'pet-salsicha', 'pet-yorkshire', 'combina-osso', 'combina-novelo'],
  /** Até tantos erros, este prêmio. */
  premios: [
    { erros: 6, premio: { energia: 50, figurinhas: 1 } as Premio },
    { erros: 12, premio: { energia: 35 } as Premio },
    { erros: Infinity, premio: { energia: 20 } as Premio },
  ],
};

// ---------- Pescaria na piscina ----------

export interface PeixeDef { id: string; nome: string; textura: string; raridade: 1 | 2 | 3; premio: Premio }
export const PESCA: PeixeDef[] = [
  { id: 'bolinha', nome: 'Bolinha', textura: 'petshop-4', raridade: 1, premio: { moedas: 25 } },
  { id: 'ossinho', nome: 'Ossinho perdido', textura: 'combina-osso', raridade: 1, premio: { moedas: 30 } },
  { id: 'peixinho', nome: 'Peixinho de borracha', textura: 'combina-peixe', raridade: 1, premio: { energia: 8 } },
  { id: 'cenoura', nome: 'Cenoura boiando', textura: 'combina-cenoura', raridade: 1, premio: { moedas: 35 } },
  { id: 'novelo', nome: 'Novelo molhado', textura: 'combina-novelo', raridade: 2, premio: { moedas: 70 } },
  { id: 'pata', nome: 'Boia de patinha', textura: 'combina-patinha', raridade: 2, premio: { patinhas: 2 } },
  { id: 'chave', nome: 'Chave do Seu Antônio', textura: 'hud-chave', raridade: 3, premio: { moedas: 200 } },
  { id: 'trofeu', nome: 'Troféu afundado', textura: 'hud-trofeu', raridade: 3, premio: { moedas: 150, figurinhas: 1 } },
];
export const PREMIO_PESCA_COMPLETA: Premio = { moedas: 800, coringa: 1, bau: 1 };

// ---------- Pergunta da doutora ----------

export interface PerguntaDef { texto: string; opcoes: [string, string, string]; certa: 0 | 1 | 2; porque: string }
export const PREMIO_PERGUNTA = { certa: { moedas: 100, ingressos: 2 } as Premio, errada: { ingressos: 1 } as Premio };
export const PERGUNTAS: PerguntaDef[] = [
  { texto: 'Qual destes alimentos é perigoso para cachorros?', opcoes: ['Cenoura', 'Chocolate', 'Abóbora cozida'], certa: 1, porque: 'O chocolate tem teobromina, que o corpo do cachorro elimina muito devagar.' },
  { texto: 'Por onde o cachorro mais solta calor?', opcoes: ['Pela língua, ofegando', 'Pelo rabo', 'Pelas orelhas'], certa: 0, porque: 'Ofegar faz a umidade evaporar e refresca o corpo.' },
  { texto: 'Coelhos precisam comer principalmente o quê?', opcoes: ['Cenoura', 'Pão', 'Feno'], certa: 2, porque: 'O feno mantém o intestino funcionando e gasta os dentes, que não param de crescer.' },
  { texto: 'O que acontece com os dentes do hamster?', opcoes: ['Crescem a vida toda', 'Caem todo ano', 'Nascem só aos 2 anos'], certa: 0, porque: 'Os dentes da frente crescem sempre. Roer mantém o tamanho certo.' },
  { texto: 'Por que o salsicha precisa de cuidado com escadas?', opcoes: ['Medo de altura', 'Coluna comprida', 'Patas escorregadias'], certa: 1, porque: 'A coluna longa sofre mais com saltos e degraus. Uma rampa ajuda muito.' },
  { texto: 'Gatos dormem, em média, quantas horas por dia?', opcoes: ['De 4 a 6', 'De 12 a 16', 'De 20 a 23'], certa: 1, porque: 'É herança de caçador: guardar energia entre uma caçada e outra.' },
  { texto: 'Para que servem os bigodes do gato?', opcoes: ['Enfeite', 'Ouvir melhor', 'Sentir o espaço em volta'], certa: 2, porque: 'Os bigodes percebem o ar e medem se o corpo passa num buraco.' },
  { texto: 'O que a hidroterapia faz pelo paciente?', opcoes: ['Tira o peso das juntas', 'Troca o banho', 'Deixa o pelo liso'], certa: 0, porque: 'Na água o corpo pesa menos, então dá para exercitar sem forçar as articulações.' },
  { texto: 'Uva e uva-passa para cachorro:', opcoes: ['Pode à vontade', 'Nunca', 'Só sem semente'], certa: 1, porque: 'Podem causar problema sério nos rins, mesmo em pouca quantidade.' },
  { texto: 'Qual planta é muito perigosa para gatos?', opcoes: ['Lírio', 'Grama de trigo', 'Manjericão'], certa: 0, porque: 'O lírio pode fazer muito mal aos rins do gato. Melhor não ter em casa.' },
  { texto: 'Quando o coelho bate a pata de trás no chão, ele está:', opcoes: ['Com fome', 'Dando um alerta', 'Dançando'], certa: 1, porque: 'É o aviso de perigo que coelhos usam entre si.' },
  { texto: 'De quanto em quanto tempo vale um check-up do pet adulto?', opcoes: ['A cada 10 anos', 'Só se adoecer', 'Pelo menos uma vez por ano'], certa: 2, porque: 'Achar um problema cedo deixa o tratamento mais fácil. Os idosos vão mais vezes.' },
  { texto: 'Remédio de gente para cachorro com dor:', opcoes: ['Meio comprimido', 'Só com veterinário', 'Se for infantil, pode'], certa: 1, porque: 'Vários remédios comuns para pessoas são tóxicos para cães e gatos.' },
  { texto: 'O que um rabo abanando sempre quer dizer?', opcoes: ['Alegria com certeza', 'Que o cachorro está agitado', 'Fome'], certa: 1, porque: 'Pode ser alegria, mas também tensão. Olhe o corpo inteiro.' },
  { texto: 'Piso liso é ruim para cachorro idoso porque:', opcoes: ['Ele escorrega e força as juntas', 'É frio demais', 'Faz barulho'], certa: 0, porque: 'Tapetes que não deslizam ajudam quem já tem dor nas articulações.' },
  { texto: 'Qual hora é melhor para passear no verão?', opcoes: ['Meio-dia', 'Cedinho ou à noitinha', 'Duas da tarde'], certa: 1, porque: 'O asfalto quente queima as patinhas. Encoste a mão no chão para testar.' },
  { texto: 'O ronronar do gato pode aparecer quando ele está:', opcoes: ['Só feliz', 'Feliz ou com dor', 'Só dormindo'], certa: 1, porque: 'Gatos também ronronam para se acalmar quando algo não vai bem.' },
  { texto: 'Cachorro com obesidade tem mais risco de:', opcoes: ['Problemas nas articulações', 'Perder o faro', 'Mudar de cor'], certa: 0, porque: 'Cada quilo a mais pesa nas juntas e na coluna.' },
  { texto: 'Escovar os dentes do pet:', opcoes: ['Não serve para nada', 'Ajuda, com pasta própria para pets', 'Pode com pasta de gente'], certa: 1, porque: 'A pasta de gente tem ingredientes que fazem mal quando engolidos.' },
  { texto: 'Alho e cebola para cães e gatos:', opcoes: ['Fazem mal', 'Previnem pulgas', 'São bons para o pelo'], certa: 0, porque: 'Eles estragam as células vermelhas do sangue, crus ou cozidos.' },
  { texto: 'Por que hamsters correm tanto à noite?', opcoes: ['Medo do escuro', 'São mais ativos nessa hora', 'Estão com frio'], certa: 1, porque: 'Eles descansam boa parte do dia e se animam do anoitecer em diante.' },
  { texto: 'Um gato que para de usar a caixa de areia:', opcoes: ['Está de birra', 'Merece bronca', 'Pode estar doente'], certa: 2, porque: 'Dor ao fazer xixi é uma causa comum. Vale consulta, não bronca.' },
  { texto: 'Alongamento na fisioterapia serve para:', opcoes: ['Cansar o pet', 'Manter o movimento das juntas', 'Fazer ele crescer'], certa: 1, porque: 'Feito com cuidado, mantém as articulações soltas e alivia a tensão.' },
  { texto: 'O que é melhor para um cachorro que acabou de operar o joelho?', opcoes: ['Correr no mesmo dia', 'Ficar parado por um ano', 'Voltar a andar aos poucos, com orientação'], certa: 2, porque: 'A volta gradual, com exercícios certos, protege o joelho e recupera o músculo.' },
  { texto: 'A água do pet deve ser trocada:', opcoes: ['Todos os dias', 'Uma vez por mês', 'Quando acabar'], certa: 0, porque: 'Água fresca faz o pet beber mais, e isso ajuda os rins.' },
  { texto: 'Osso cozido para cachorro:', opcoes: ['É o mais seguro', 'Pode lascar e machucar', 'Só de frango'], certa: 1, porque: 'Cozido, o osso quebra em pontas que ferem a boca e o intestino.' },
  { texto: 'O focinho do cachorro é tão único quanto:', opcoes: ['Uma impressão digital', 'Um boné', 'Um número de telefone'], certa: 0, porque: 'As linhas do focinho são diferentes em cada cachorro.' },
  { texto: 'Para um gato beber mais água, ajuda:', opcoes: ['Pôr o pote ao lado da areia', 'Usar uma fonte de água corrente', 'Pôr sal na comida'], certa: 1, porque: 'Muitos gatos preferem água em movimento e longe da caixa de areia.' },
];

// ---------- Desafio da ladeira ----------

/** Vencer fases seguidas do Combina Pet sem perder nenhuma. Quem cai recomeça do pé da ladeira. */
export const LADEIRA = {
  vitorias: 7,
  margem: 5,
  premios: { 3: { moedas: 150, ingressos: 3 }, 5: { moedas: 250, figurinhas: 1 }, 7: { moedas: 900, coringa: 1, bau: 1 } } as Record<number, Premio>,
  turma: 50, // vizinhos que começam a subida; vão ficando pelo caminho
};

/** Fase do dia: uma fase sorteada pela data, com estrelas e prêmio próprios. */
export const PREMIO_FASE_DO_DIA: Premio = { moedas: 200, ingressos: 3, patinhas: 4 };

/** Ajuda do mascote: petiscos combinados para encher a barra e quantos ele leva de uma vez. */
export const MASCOTE_AJUDA = { carga: 90, leva: 8 };

// ---------- Bingo da clínica ----------

export const BINGO = {
  lado: 4,
  desdeNivel: 4,
  linha: { moedas: 120, ingressos: 2 } as Premio,
  cheia: { moedas: 1000, bau: 1, coringa: 1, figurinhas: 2 } as Premio,
  moedasPorValor: 2, // cada item entregue paga 2 ^ (nível - 1) * isto
};

// ---------- Van de doações ----------

export const VAN = {
  desdeCapitulo: 4,
  caixas: 5,
  voltaMs: 4 * 3600_000, // depois de sair cheia, demora isto para voltar
  moedasPorValor: 4,
  premio: { moedas: 250, patinhas: 6, presente: 1 } as Premio,
};

// ---------- Lojinha do Téo ----------

export interface OfertaDef { texto: string; id: string; nome: string; premio: Premio; preco: number; nivel?: number }
export const OFERTAS: OfertaDef[] = [
  { id: 'lanche', nome: 'Lanche reforçado', texto: '+60 de energia', premio: { energia: 60 }, preco: 380 },
  { id: 'coringa', nome: 'Coringa', texto: 'Junta com qualquer item', premio: { coringa: 1 }, preco: 450 },
  { id: 'tesoura', nome: 'Tesoura', texto: 'Divide um item em dois', premio: { tesoura: 1 }, preco: 220 },
  { id: 'figurinhas', nome: 'Dois pacotes', texto: 'Figurinhas para o álbum', premio: { figurinhas: 2 }, preco: 320 },
  { id: 'ingressos', nome: 'Seis ingressos', texto: 'Para os jogos rápidos', premio: { ingressos: 6 }, preco: 260 },
  { id: 'bau', nome: 'Baú', texto: 'Vários itens de uma vez', premio: { bau: 1 }, preco: 420 },
  { id: 'patinhas', nome: 'Saquinho de patinhas', texto: '+8 para obras e ajudantes', premio: { patinhas: 8 }, preco: 400, nivel: 7 },
  { id: 'giros', nome: 'Dois giros', texto: 'Para girar a roleta', premio: { fichas: 2 }, preco: 280 },
];
export const OFERTAS_POR_DIA = 4;

// ---------- Dia especial ----------

export type BonusDoDia = 'moedas' | 'patinhas' | 'xp' | 'ingressos' | 'bolhas' | 'fases' | 'elogios';
/** Um bônus por dia da semana (0 = domingo). */
export const DIAS_ESPECIAIS: { nome: string; texto: string; bonus: BonusDoDia; icone: string }[] = [
  { nome: 'Domingo de visita', texto: 'O dobro de elogios nos pedidos', bonus: 'elogios', icone: 'hud-estrela' },
  { nome: 'Segunda da obra', texto: 'Uma patinha extra por pedido', bonus: 'patinhas', icone: 'combina-patinha' },
  { nome: 'Terça da diversão', texto: 'Ingressos em dobro nos pedidos', bonus: 'ingressos', icone: 'ingresso' },
  { nome: 'Quarta das bolhas', texto: 'Mais bolhas com itens extras', bonus: 'bolhas', icone: 'combina-bolha' },
  { nome: 'Quinta da gorjeta', texto: '25% a mais de moedas nos pedidos', bonus: 'moedas', icone: 'hud-moeda' },
  { nome: 'Sexta do estudo', texto: '50% a mais de experiência', bonus: 'xp', icone: 'hud-trofeu' },
  { nome: 'Sábado do Combina', texto: 'Moedas em dobro nas fases', bonus: 'fases', icone: 'combina-novelo' },
];

// ---------- Temas do tabuleiro ----------

export interface TemaDef { id: string; nome: string; clara: number; escura: number; moldura: number; borda: number; preco: number }
export const TEMAS: TemaDef[] = [
  { id: 'lavanda', nome: 'Lavanda', clara: 0xe9e2f8, escura: 0xd8cdf0, moldura: 0x8fe6f5, borda: 0x2a9fb6, preco: 0 },
  { id: 'menta', nome: 'Menta', clara: 0xe2f6ec, escura: 0xc4e9d6, moldura: 0xffe08a, borda: 0xc98a12, preco: 800 },
  { id: 'pessego', nome: 'Pêssego', clara: 0xffeedd, escura: 0xfbd9bd, moldura: 0xff9fb8, borda: 0xc2456f, preco: 1200 },
  { id: 'ceu', nome: 'Céu', clara: 0xe2f1fd, escura: 0xc2def6, moldura: 0xffffff, borda: 0x6fa3d0, preco: 1800 },
  { id: 'piquenique', nome: 'Piquenique', clara: 0xfff6f2, escura: 0xf6bcbc, moldura: 0xa8dd8a, borda: 0x5a9a3c, preco: 2600 },
  { id: 'noite', nome: 'Noite estrelada', clara: 0xb9b3dd, escura: 0xa29bd0, moldura: 0xffd23f, borda: 0x9a6b00, preco: 4000 },
];

// ---------- Charme da clínica ----------

export const CHARME = {
  porPreco: 20, // cada 20 moedas do preço de um objeto no terreno = 1 ponto
  daReforma: 40, // objetos que vieram da reforma
  moedasPorNivel: 0.02, // cada estrela rende 2% a mais nos pedidos
  metas: [120, 200, 320, 480, 700, 1000, 1400, 2000, 2800, 4000],
  premio: (nivel: number): Premio => ({ moedas: 100 * nivel, ...(nivel % 2 ? { figurinhas: 1 } : { ingressos: 4 }) }),
};

// ---------- Bichinho perdido ----------

export const PERDIDO = { premio: { moedas: 80, ingressos: 2, energia: 10 } as Premio };

// ---------- Mutirão da semana ----------

export const MUTIRAO = {
  meta: 260,
  porPedido: 1,
  porFase: 2,
  /** Quanto cada vizinho leva por dia, em média. */
  vizinhos: [
    { quem: 'lurdes', porDia: 6 },
    { quem: 'teo', porDia: 9 },
    { quem: 'antonio', porDia: 5 },
  ] as { quem: PersonagemId; porDia: number }[],
  marcos: [
    { em: 80, premio: { moedas: 150, ingressos: 2 } as Premio },
    { em: 160, premio: { moedas: 250, figurinhas: 1, energia: 30 } as Premio },
    { em: 260, premio: { moedas: 500, bau: 1, coringa: 1 } as Premio },
  ],
};

// ---------- Passeio do mascote ----------

export const PASSEIOS = [
  { id: 'quarteirao', nome: 'Volta no quarteirão', min: 30, premio: { moedas: 40, ingressos: 1 } as Premio },
  { id: 'parque', nome: 'Tarde no parque', min: 120, premio: { moedas: 110, energia: 20, ingressos: 2 } as Premio },
  { id: 'praia', nome: 'Aventura na beira do rio', min: 480, premio: { moedas: 260, energia: 40, figurinhas: 1, ingressos: 3 } as Premio },
];

// ---------- Plantão relâmpago ----------

export const PLANTAO = {
  segundos: 40,
  opcoes: 4,
  erro: 3, // segundos perdidos ao entregar o item errado
  sobeACada: 5, // acertos seguidos para cada acerto valer mais 1
  maxPorAcerto: 4,
  parecidasDepois: 6,
  balaoSomeDepois: 12,
  balaoComeca: 1.2,
  balaoMinimo: 0.6,
  /** Pontos necessários para cada prêmio (só o melhor alcançado é entregue). */
  premios: [
    { pontos: 1, premio: { moedas: 30 } as Premio },
    { pontos: 15, premio: { moedas: 80 } as Premio },
    { pontos: 35, premio: { moedas: 130, energia: 10 } as Premio },
    { pontos: 60, premio: { moedas: 180, energia: 15, figurinhas: 1 } as Premio },
  ],
};
