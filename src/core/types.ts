import type { SaveApagao } from './apagao';
import type { SaveFuga } from './fuga';
import type { SaveDesafio, SaveMinigames } from './minigames';
import type { BauId } from '../data/baus';
import type { ChainId } from '../data/chains';
import type { Giro } from '../data/construcao';

export type Cell =
  | null
  | { kind: 'item'; chain: ChainId; level: number; wrapped?: boolean; bubbleUntil?: number; pulga?: boolean } // bubbleUntil: item numa bolha até essa hora (epoch ms); pulga: preso até alguém juntar itens do lado
  | { kind: 'generator'; id: string; nivel?: number } // nivel: melhoria do gerador (sem = 1)
  | { kind: 'chest'; chest: BauId; contents: OrderItem[]; openAt?: number } // openAt: hora em que o baú destranca
  | { kind: 'coin'; level: number } // moedas do tabuleiro: juntam entre si e são recolhidas com um toque
  | { kind: 'cesta'; estoque: number; desde: number } // cesta de doações: enche sozinha (desde = hora em que começou a encher a próxima)
  | { kind: 'tool'; tool: ToolId }; // ferramenta de uso único: arraste em cima de um item

/** Tesoura: divide um item em dois do nível de baixo. Coringa: junta com qualquer item como se fosse igual a ele. */
export type ToolId = 'tesoura' | 'coringa';

export interface OrderItem {
  chain: ChainId;
  level: number;
}

export interface Order {
  id: number;
  patientId: string;
  petName: string;
  items: OrderItem[];
  vip?: boolean; // paciente VIP: paga em dobro, dá presente e tem tempo
  expiresAt?: number; // epoch ms em que o paciente VIP vai embora
  elogio?: boolean; // o tutor vai deixar um elogio no mural da clínica
  caso?: string; // caso especial da história (id em src/data/casos.ts)
  relampagoAte?: number; // presente-relâmpago: entregue até essa hora e ganhe o extra
}

export interface SaveData {
  version: number;
  board: Cell[]; // cols * rows, linha por linha
  energy: number;
  energyUpdatedAt: number; // epoch ms da última atualização da energia
  coins: number;
  xp: number;
  level: number;
  orders: Order[];
  nextOrderId: number;
  discovered: string[]; // "cadeia:nível" já criados (livro de coleção)
  ordersCompleted: number;
  seenChapters: string[]; // capítulos da história já mostrados (lore futura)
  combina: ProgressoCombina; // minigame de combinar 3
  desafio: SaveDesafio; // sequência de vitórias, baús de estrelas e compras de energia do dia (src/core/minigames.ts)
  minigames: SaveMinigames; // minigames da cidade (src/core/minigames.ts)
  apagao: SaveApagao; // o Grande Apagão e o conserto dos postes (src/core/apagao.ts)
  fuga: SaveFuga; // a fuga surpresa do mascote e do Toninho (src/core/fuga.ts)
  patinhas: number; // moeda da reforma, ganha nos pedidos
  reforma: string[]; // tarefas de reforma feitas (ids, em ordem)
  pendingCells: Cell[]; // presentes e baús esperando casa livre no tabuleiro
  clinicaComprada: boolean; // história: antes disso a Fabrine atende a domicílio
  inventario: OrderItem[]; // itens guardados na maleta, fora do tabuleiro
  inventarioVagas: number; // quantas vagas a maleta tem
  colecaoResgatada: string[]; // "cadeia:nível" cujo prêmio do livro de coleção já foi pego
  diarias: ProgressoDiarias; // tarefas do dia
  mundoVisto: number; // quantas tarefas de reforma o mini mundo já mostrou acontecendo
  turbo: boolean; // geradores no modo turbo (2 de energia, item um nível acima)
  proximoRelampago: number; // epoch ms a partir de quando pode surgir outro presente-relâmpago
  adocao: SaveAdocao; // cantinho da adoção (src/core/adocao.ts)
  ajudantes: Record<string, number>; // nível de cada ajudante (src/core/ajudantes.ts)
  historia: ProgressoHistoria; // capítulo, atendimentos nele e casos especiais
  pedidosNaAbertura: number; // pedidos atendidos quando a clínica foi inaugurada (a loja do modo construção conta daí)
  teste?: { moedas: number; patinhas: number }; // saldo de antes do dinheiro de teste (src/core/teste.ts)
  construcao: SaveConstrucao; // terreno da clínica: objetos na grade e guardados (src/core/construcao.ts)
  diversao: SaveDiversao; // jogos rápidos, desafios e cidade (src/core/Diversao.ts)
  premios: SavePremios; // ciclo de recompensas (src/core/Premios.ts)
}

/** Objeto colocado no terreno: (x, y) é a casa da frente à esquerda da pegada. */
export interface ObjetoPosto {
  id: number;
  tipo: string; // id em src/data/construcao.ts
  x: number;
  y: number;
  giro: Giro;
}

export interface SaveConstrucao {
  itens: ObjetoPosto[];
  guardados: Record<string, number>; // comprados ou ganhos, fora do terreno
  proximoId: number;
}

export interface ProgressoHistoria {
  capitulo: number; // até onde a história já chegou (a compra e a reforma também contam: ver Game.chapter)
  atendidos: number; // pacientes atendidos neste capítulo
  casos: string[]; // casos especiais resolvidos
  semanas: number; // semanas do bairro cumpridas depois do final
  naSemana: number; // pontos da semana atual
}

export interface ProgressoDiarias {
  dia: string; // "aaaa-mm-dd" do aparelho; mudou o dia, zera tudo
  feito: Record<string, number>; // quanto já andou cada tarefa
  resgatadas: string[]; // ids com prêmio já pego ("dia" = bônus das três)
  sequencia?: number; // dias seguidos com as três tarefas feitas
  ultimoCompleto?: string; // último dia ("aaaa-mm-dd") em que pegou o bônus das três
}

export interface ProgressoCombina {
  nivel: number; // maior fase liberada (começa em 1)
  estrelas: number[]; // melhor resultado de cada fase (índice 0 = fase 1)
  sequencia?: number; // vitórias seguidas (dão especiais de graça)
}

export interface SavePremios {
  conta: Record<string, number>; // contadores das conquistas
  login: { ultimo: string; passo: number }; // presente diário: último dia pego e o próximo da fila (0 a 6)
  roleta: { dia: string; fichas: number }; // dia do último giro grátis e giros guardados
  cofre: { moedas: number; quebras: number };
  passe: { semana: string; pontos: number; pegos: number[] };
  album: { tem: Record<string, number>; pacotes: number; cola: number; pegos: string[] };
  conquistas: Record<string, number>; // etapas já pegas de cada conquista
  amizade: Record<string, number>; // atendimentos por paciente
  amizadePega: Record<string, number>; // corações com prêmio já pego
  mural: { elogios: number; cheios: number };
  corrida: { eu: number; jogadoMs: number; rivais: number[]; lugar: number | null } | null;
  corridaLivreEm: number;
  ausencia: { vistoEm: number; moedas: number; horas: number };
}

export interface SaveAdocao {
  feitas: string[]; // bichinhos que já têm família
  cuidados: number[]; // cuidados já dados ao que está na clínica
  erradas: number[]; // famílias que já se mostraram erradas para ele
}

export interface SaveDiversao {
  ingressos: number; // pagam as jogadas dos jogos rápidos
  cavar: { nivel: number; semente: number; abertas: number[] };
  receita: { acertos: number; semente: number; tentativas: number[][] };
  memoria: string; // dia ("aaaa-mm-dd") da última partida
  pesca: Record<string, number>; // achados na piscina
  pescaPega: boolean; // prêmio da coleção já pego
  pergunta: string; // dia da última resposta
  ladeira: { passo: number; pegos: number[]; ativa: boolean }; // vitórias seguidas no desafio
  faseDoDia: string; // dia da última vitória
  bingo: { semana: string; itens: OrderItem[]; feitos: number[]; linhas: number[]; cheia: boolean };
  van: { viagem: number; itens: OrderItem[]; feitos: number[]; voltaEm: number };
  lojinha: { dia: string; comprados: string[] };
  temas: string[]; // temas do tabuleiro comprados
  tema: string; // tema em uso
  charmePego: number; // estrelas de charme com prêmio já pego
  perdido: string; // dia em que achou o bichinho perdido
  mutirao: { semana: string; eu: number; pegos: number[] };
  cartas: string[]; // cartas do bairro já abertas (src/core/Cartas.ts)
  festa: { chave: string; enfeites: number; pegos: number[] }; // festa da época (src/core/Festas.ts)
  plantao: { recorde: number; partidas: number }; // plantão relâmpago
  passeio: { id: string; ate: number } | null; // o mascote volta nessa hora
}
