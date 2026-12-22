// Os minigames da cidade: cada um tem um prédio, casa ou praça com o ícone em cima (cidadeLugares.ts) e uma tela própria (src/scenes/minigames).
// As regras de prêmio e progresso ficam em src/core/minigames.ts; as de cada jogo, em src/core/<jogo>.ts.

export type MinigameId = 'banho' | 'corrida' | 'vacina' | 'fisio' | 'raiox' | 'ambulancia' | 'sala' | 'ache' | 'racao' | 'coral' | 'trilha' | 'esteira' | 'acupuntura' | 'laser' | 'cavaletes' | 'bandagem' | 'desfazno' | 'onda' | 'gel' | 'cadeirinha' | 'bugs' | 'codigo' | 'blocos' | 'rota';

export interface MinigameDef {
  /** Jogo de fisioterapia: fica na outra aba da lista de minigames. */
  fisio?: boolean;
  /** Jogo de tecnologia, em que a Dra. Fabrine ajuda o Ramiro: também tem a própria aba. */
  tech?: boolean;
  id: MinigameId;
  nome: string;
  icone: string; // textura do ícone no mapa
  /** Como se joga, numa frase (aparece no cartão de início). */
  como: string;
  /** Capítulo em que abre. */
  desdeCapitulo: number;
  fundo: string;
  /** Jogo de recorde: não tem fases, vale a melhor pontuação. */
  recorde?: boolean;
}

/** Em ordem de capítulo, na divisão escolhida pelo dono do projeto. A cidade abre no 2. */
export const MINIGAMES: MinigameDef[] = [
  {
    id: 'raiox', nome: 'Raio-X misterioso', icone: 'mg-raiox', desdeCapitulo: 2, fundo: 'fundo-raiox',
    como: 'Monte a radiografia antes de acabarem os movimentos e descubra o que ele engoliu. A peça queimada só aparece depois de mexida!',
  },
  {
    id: 'trilha', fisio: true, nome: 'Trilha de voltagem', icone: 'mg-trilha', desdeCapitulo: 2, fundo: 'fundo-consultorio',
    como: 'Ligue o aparelho ao paciente. As peças somam ou tiram volts: chegue ao valor exato, sem dar choque no caminho e antes de acabarem os movimentos.',
  },
  {
    id: 'fisio', nome: 'Fisioterapia na bola', icone: 'mg-fisio', desdeCapitulo: 2, fundo: 'fundo-fisio',
    como: 'Arraste para os lados e não deixe o mascote escorregar. Pegue ao menos metade dos petiscos, e atenção quando a bola murchar!',
  },
  {
    id: 'acupuntura', fisio: true, nome: 'Pontos de acupuntura', icone: 'mg-acupuntura', desdeCapitulo: 2, fundo: 'fundo-consultorio',
    como: 'Passe o dedo por todos os caminhos num traço só, sem repetir nenhum. Linha dupla passa duas vezes, e a bandeira é a chegada. Voltar gasta agulha!',
  },
  {
    id: 'vacina', nome: 'Vacina na hora certa', icone: 'remedios-6', desdeCapitulo: 3, fundo: 'fundo-consultorio',
    como: 'Toque na seringa quando o ponteiro passar no verde. O mimo do balão acalma. Cuidado: o vermelho-escuro vale dois sustos!',
  },
  {
    id: 'cadeirinha', fisio: true, nome: 'Cadeirinha sob medida', icone: 'mg-cadeirinha', desdeCapitulo: 3, fundo: 'fundo-fisio',
    como: 'Solte os parafusos à vista e encha as caixas da mesma cor. Sem caixa, eles vão para os furos: não deixe encher!',
  },
  {
    id: 'esteira', fisio: true, nome: 'Esteira aquática', icone: 'mg-esteira', desdeCapitulo: 3, fundo: 'fundo-hidro',
    como: 'Segure o dedo para acelerar e solte para ir mais devagar. Fora da faixa verde ele perde o fôlego, e a correnteza empurra!',
  },
  {
    id: 'sala', nome: 'Sala de espera', icone: 'mg-sala', desdeCapitulo: 4, fundo: 'fundo-espera',
    como: 'Coração: vizinhos. Placa vermelha: separados. Sol: fileira da janela. Seta azul: mesma fileira. Bolinhas: num canto da sala.',
  },
  {
    id: 'bandagem', fisio: true, nome: 'Bandagem colorida', icone: 'mg-bandagem', desdeCapitulo: 4, fundo: 'fundo-consultorio',
    como: 'Puxe cada faixa até a ponta da mesma cor. As faixas não se cruzam, a pata fica toda coberta, e cada puxada gasta o rolo!',
  },
  {
    id: 'bugs', tech: true, nome: 'Caça-bugs', icone: 'mg-bugs', desdeCapitulo: 4, fundo: 'fundo-escritorio',
    como: 'Tem bug comendo o código do Ramiro! Toque neles antes que cheguem ao começo da linha. Borboleta não é bug, e o café faz todos pararem.',
  },
  {
    id: 'banho', nome: 'Banho e tosa', icone: 'mg-esponja', desdeCapitulo: 5, fundo: 'fundo-banho',
    como: 'Dê o banho antes de a água acabar. Guarde na memória o laço que ele pediu e pegue logo as pulgas: elas sujam tudo de novo!',
  },
  {
    id: 'racao', nome: 'Hora da ração', icone: 'mg-racao', desdeCapitulo: 5, fundo: 'fundo-cozinha',
    como: 'Segure o dedo para despejar a ração e solte na faixa verde. Sempre cai mais um restinho. Três potes errados e acabou!',
  },
  {
    id: 'codigo', tech: true, nome: 'Toninho no código', icone: 'mg-codigo', desdeCapitulo: 5, fundo: 'fundo-parque',
    como: 'Monte a lista de comandos e aperte Rodar: o Toninho obedece ao pé da letra. Ele precisa pegar todos os ossos antes de acabarem as tentativas.',
  },
  {
    id: 'corrida', nome: 'Corrida do mascote', icone: 'mg-corrida', desdeCapitulo: 6, fundo: 'fundo-bairro', recorde: true,
    como: 'Toque para pular; de novo no ar, pula mais alto. Do passarinho, não pule! Ossinhos sem deixar nenhum para trás valem até o triplo.',
  },
  {
    id: 'gel', fisio: true, nome: 'Quente e frio', icone: 'mg-gel', desdeCapitulo: 6, fundo: 'fundo-consultorio',
    como: 'Toque num pote e depois em outro para virar o gel. Só junta com a mesma cor. Deixe cada pote com uma cor só antes de acabarem os movimentos!',
  },
  {
    id: 'ache', nome: 'Ache o bichinho', icone: 'mg-ache', desdeCapitulo: 7, fundo: 'fundo-parque',
    como: 'Arraste a cena e ache só os da lista antes de o tempo acabar. Tem fujão que troca de esconderijo!',
  },
  {
    id: 'cavaletes', fisio: true, nome: 'Pista de cavaletes', icone: 'mg-cavaletes', desdeCapitulo: 7, fundo: 'fundo-parque',
    como: 'Quando a barra chegar às patas da frente, toque à direita. Às de trás, toque à esquerda. Tropeço cansa, e no meio a pista acelera!',
  },
  {
    id: 'blocos', tech: true, nome: 'Memória cheia', icone: 'mg-blocos', desdeCapitulo: 7, fundo: 'fundo-escritorio',
    como: 'Encaixe as peças: linha ou coluna completa se apaga. Solte todas as pastas antes de acabarem as peças, e deixe espaço para as próximas!',
  },
  {
    id: 'ambulancia', nome: 'Ambulância no trânsito', icone: 'mg-ambulancia', desdeCapitulo: 8, fundo: 'fundo-bairro',
    como: 'Cada carro só anda na própria rua. Abra caminho para a ambulância antes de acabarem os movimentos!',
  },
  {
    id: 'onda', fisio: true, nome: 'Onda certa', icone: 'mg-onda', desdeCapitulo: 8, fundo: 'fundo-consultorio',
    como: 'Arraste os controles até a sua onda encaixar na linha branca, e segure um pouquinho. Corra: o aparelho tem tempo contado!',
  },
  {
    id: 'desfazno', fisio: true, nome: 'Desfaz-nó', icone: 'mg-desfazno', desdeCapitulo: 9, fundo: 'fundo-fisio',
    como: 'Arraste os pontos até nenhum fio cruzar com outro. Fio laranja está esticado demais. Os movimentos são contados!',
  },
  {
    id: 'rota', tech: true, nome: 'Rota dos dados', icone: 'mg-rota', desdeCapitulo: 9, fundo: 'fundo-escritorio',
    como: 'Toque nas chaves para mandar cada pacote ao servidor da mesma cor. Três entregas erradas derrubam a internet da cidade!',
  },
  {
    id: 'coral', nome: 'Coral dos bichos', icone: 'mg-coral', desdeCapitulo: 10, fundo: 'fundo-coral', recorde: true,
    como: 'Ouça a música do coral e toque nos bichos na mesma ordem. Não demore! Em algumas rodadas, é de trás para a frente.',
  },
  {
    id: 'laser', fisio: true, nome: 'Laser que alivia', icone: 'mg-laser', desdeCapitulo: 10, fundo: 'fundo-fisio',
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
