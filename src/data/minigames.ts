// Os minigames da cidade: cada um tem um ícone no mapa e uma tela própria (src/scenes/minigames).
// As regras de prêmio e progresso ficam em src/core/minigames.ts; as de cada jogo, em src/core/<jogo>.ts.

export type MinigameId = 'banho' | 'corrida' | 'vacina' | 'fisio' | 'raiox' | 'ambulancia' | 'sala' | 'ache' | 'racao' | 'coral' | 'trilha' | 'esteira' | 'acupuntura' | 'laser' | 'cavaletes' | 'bandagem' | 'desfazno' | 'onda' | 'gel' | 'cadeirinha';

export interface MinigameDef {
  /** Jogo de fisioterapia: fica na outra aba da lista de minigames. */
  fisio?: boolean;
  id: MinigameId;
  nome: string;
  icone: string; // textura do ícone no mapa
  /** Como se joga, numa frase (aparece no cartão de início). */
  como: string;
  /** Capítulo em que abre. */
  desdeCapitulo: number;
  /** Ponta do balão no mapa da cidade. */
  lugar: { x: number; y: number };
  fundo: string;
  /** Jogo de recorde: não tem fases, vale a melhor pontuação. */
  recorde?: boolean;
}

/**
 * Em ordem de capítulo: a cidade abre no 2 e cada capítulo novo libera um jogo da cidade e um de fisioterapia
 * (três no 2 e no 3, para ter o que escolher), combinando com a história quando dá.
 */
export const MINIGAMES: MinigameDef[] = [
  {
    id: 'banho', nome: 'Banho e tosa', icone: 'mg-esponja', desdeCapitulo: 2, lugar: { x: 650, y: 335 }, fundo: 'fundo-banho',
    como: 'Dê o banho antes de a água acabar. Guarde na memória o laço que ele pediu e pegue logo as pulgas: elas sujam tudo de novo!',
  },
  {
    id: 'corrida', nome: 'Corrida do mascote', icone: 'mg-corrida', desdeCapitulo: 2, lugar: { x: 640, y: 1020 }, fundo: 'fundo-bairro', recorde: true,
    como: 'Toque para pular; de novo no ar, pula mais alto. Do passarinho, não pule! Ossinhos sem deixar nenhum para trás valem até o triplo.',
  },
  {
    id: 'cavaletes', fisio: true, nome: 'Pista de cavaletes', icone: 'mg-cavaletes', desdeCapitulo: 2, lugar: { x: 1000, y: 1010 }, fundo: 'fundo-parque',
    como: 'Quando a barra chegar às patas da frente, toque à direita. Às de trás, toque à esquerda. Tropeço cansa, e no meio a pista acelera!',
  },
  {
    id: 'vacina', nome: 'Vacina na hora certa', icone: 'remedios-6', desdeCapitulo: 3, lugar: { x: 415, y: 1220 }, fundo: 'fundo-consultorio',
    como: 'Toque na seringa quando o ponteiro passar no verde. O mimo do balão acalma. Cuidado: o vermelho-escuro vale dois sustos!',
  },
  {
    id: 'cadeirinha', fisio: true, nome: 'Cadeirinha sob medida', icone: 'mg-cadeirinha', desdeCapitulo: 3, lugar: { x: 420, y: 880 }, fundo: 'fundo-fisio',
    como: 'Solte os parafusos à vista e encha as caixas da mesma cor. Sem caixa, eles vão para os furos: não deixe encher!',
  },
  {
    id: 'esteira', fisio: true, nome: 'Esteira aquática', icone: 'mg-esteira', desdeCapitulo: 3, lugar: { x: 820, y: 1190 }, fundo: 'fundo-hidro',
    como: 'Segure o dedo para acelerar e solte para ir mais devagar. Fora da faixa verde ele perde o fôlego, e a correnteza empurra!',
  },
  {
    id: 'sala', nome: 'Sala de espera', icone: 'mg-sala', desdeCapitulo: 4, lugar: { x: 215, y: 620 }, fundo: 'fundo-espera',
    como: 'Coração: vizinhos. Placa vermelha: separados. Sol: fileira da janela. Seta azul: mesma fileira. Bolinhas: num canto da sala.',
  },
  {
    id: 'bandagem', fisio: true, nome: 'Bandagem colorida', icone: 'mg-bandagem', desdeCapitulo: 4, lugar: { x: 820, y: 900 }, fundo: 'fundo-consultorio',
    como: 'Puxe cada faixa até a ponta da mesma cor. As faixas não se cruzam, a pata fica toda coberta, e cada puxada gasta o rolo!',
  },
  {
    id: 'fisio', nome: 'Fisioterapia na bola', icone: 'mg-fisio', desdeCapitulo: 5, lugar: { x: 1660, y: 640 }, fundo: 'fundo-fisio',
    como: 'Arraste para os lados e não deixe o mascote escorregar. Pegue ao menos metade dos petiscos, e atenção quando a bola murchar!',
  },
  {
    id: 'acupuntura', fisio: true, nome: 'Pontos de acupuntura', icone: 'mg-acupuntura', desdeCapitulo: 5, lugar: { x: 1510, y: 430 }, fundo: 'fundo-consultorio',
    como: 'Passe o dedo por todos os caminhos num traço só, sem repetir nenhum. Linha dupla passa duas vezes, e a bandeira é a chegada. Voltar gasta agulha!',
  },
  {
    id: 'raiox', nome: 'Raio-X misterioso', icone: 'mg-raiox', desdeCapitulo: 6, lugar: { x: 1180, y: 1190 }, fundo: 'fundo-raiox',
    como: 'Monte a radiografia antes de acabarem os movimentos e descubra o que ele engoliu. A peça queimada só aparece depois de mexida!',
  },
  {
    id: 'gel', fisio: true, nome: 'Quente e frio', icone: 'mg-gel', desdeCapitulo: 6, lugar: { x: 1100, y: 830 }, fundo: 'fundo-consultorio',
    como: 'Toque num pote e depois em outro para virar o gel. Só junta com a mesma cor. Deixe cada pote com uma cor só antes de acabarem os movimentos!',
  },
  {
    id: 'ache', nome: 'Ache o bichinho', icone: 'mg-ache', desdeCapitulo: 7, lugar: { x: 1540, y: 860 }, fundo: 'fundo-parque',
    como: 'Arraste a cena e ache só os da lista antes de o tempo acabar. Tem fujão que troca de esconderijo!',
  },
  {
    id: 'trilha', fisio: true, nome: 'Trilha de voltagem', icone: 'mg-trilha', desdeCapitulo: 7, lugar: { x: 1150, y: 335 }, fundo: 'fundo-consultorio',
    como: 'Ligue o aparelho ao paciente. As peças somam ou tiram volts: chegue ao valor exato, sem dar choque no caminho e antes de acabarem os movimentos.',
  },
  {
    id: 'ambulancia', nome: 'Ambulância no trânsito', icone: 'mg-ambulancia', desdeCapitulo: 8, lugar: { x: 1330, y: 660 }, fundo: 'fundo-bairro',
    como: 'Cada carro só anda na própria rua. Abra caminho para a ambulância antes de acabarem os movimentos!',
  },
  {
    id: 'onda', fisio: true, nome: 'Onda certa', icone: 'mg-onda', desdeCapitulo: 8, lugar: { x: 1510, y: 1190 }, fundo: 'fundo-consultorio',
    como: 'Arraste os controles até a sua onda encaixar na linha branca, e segure um pouquinho. Corra: o aparelho tem tempo contado!',
  },
  {
    id: 'racao', nome: 'Hora da ração', icone: 'mg-racao', desdeCapitulo: 9, lugar: { x: 415, y: 345 }, fundo: 'fundo-cozinha',
    como: 'Segure o dedo para despejar a ração e solte na faixa verde. Sempre cai mais um restinho. Três potes errados e acabou!',
  },
  {
    id: 'desfazno', fisio: true, nome: 'Desfaz-nó', icone: 'mg-desfazno', desdeCapitulo: 9, lugar: { x: 1700, y: 400 }, fundo: 'fundo-fisio',
    como: 'Arraste os pontos até nenhum fio cruzar com outro. Fio laranja está esticado demais. Os movimentos são contados!',
  },
  {
    id: 'coral', nome: 'Coral dos bichos', icone: 'mg-coral', desdeCapitulo: 10, lugar: { x: 1330, y: 960 }, fundo: 'fundo-coral', recorde: true,
    como: 'Ouça a música do coral e toque nos bichos na mesma ordem. Não demore! Em algumas rodadas, é de trás para a frente.',
  },
  {
    id: 'laser', fisio: true, nome: 'Laser que alivia', icone: 'mg-laser', desdeCapitulo: 10, lugar: { x: 1330, y: 400 }, fundo: 'fundo-fisio',
    como: 'Toque nos espelhos para virar. Leve a luz a todos os pontos doloridos, sem encostar na pele sensível, a do escudo azul!',
  },
];

/** Os que abrem quando o capítulo `cap` começa. */
export const minigamesDoCapitulo = (cap: number) => MINIGAMES.filter((m) => m.desdeCapitulo === cap);
export const minigame = (id: MinigameId) => MINIGAMES.find((m) => m.id === id)!;
/** Nome da tela do Phaser de um minigame. */
export const cenaDoMinigame = (id: MinigameId) => `mg-${id}`;

/** O que uma partida rende: a primeira vitória numa fase paga bem; repetir paga pouco. Jogo de recorde paga um meio-termo. */
export const PAGA = { primeira: { base: 20, estrela: 15 }, repetir: { base: 5, estrela: 5 }, recorde: { base: 5, estrela: 10 } };
/** Extra da primeira vitória do dia em cada minigame. */
export const BONUS_DO_DIA = { patinhas: 2, ingressos: 1 };
