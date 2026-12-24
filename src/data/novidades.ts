// O que entrou no jogo desde a última versão, contado para quem já jogava. Trocou a lista? Suba EDICAO para ela aparecer de novo.
export interface NovidadeDef {
  icone: string;
  nome: string;
  /** O que é e onde achar. */
  texto: string;
  /** Só para quem já viu a luz cair. */
  apagao?: boolean;
  /** Capítulo em que passa a aparecer. */
  desdeCapitulo: number;
}

export const EDICAO = 10;

export const NOVIDADES: NovidadeDef[] = [
  { icone: 'hud-energia', nome: 'O Grande Apagão', texto: 'A luz da cidade caiu! Conserte quatro postes com o Mestre Jorge e aumente a bateria até 100.', desdeCapitulo: 2, apagao: true },
  { icone: 'lurdes-rosto', nome: 'Energia com cuidado', texto: 'Volta 1 a cada 2 minutos, até 100. O que sobra dos prêmios vira moedas.', desdeCapitulo: 1 },
  { icone: 'ramiro-rosto', nome: 'Ramiro e Toninho', texto: 'O namorado programador da Fabrine chegou com o seu corgi! O Toninho e o Meu filho agora brincam juntos no terreno.', desdeCapitulo: 3 },
  { icone: 'mg-bugs', nome: 'Minigames de tecnologia', texto: 'Caça-bugs, Toninho no código, Memória cheia e Rota dos dados: ajude o Ramiro com o trabalho dele.', desdeCapitulo: 4 },
  { icone: 'toninho-rosto', nome: 'Fuga surpresa', texto: 'De vez em quando um dos cães foge do quarteirão. Siga o termômetro de quente e frio e traga ele de volta!', desdeCapitulo: 2 },
  { icone: 'mg-ambulancia', nome: 'Cidade 4 vezes maior', texto: 'Cada minigame agora tem o seu prédio. Passeie pela cidade e veja a praça nova, com chafariz, em frente à clínica!', desdeCapitulo: 2 },
  { icone: 'mg-cavaletes', nome: 'Minigames por capítulo', texto: 'Cada capítulo da história abre jogos novos na cidade. As suas fases e estrelas continuam guardadas!', desdeCapitulo: 2 },
  { icone: 'hud-energia', nome: 'Minigames com desafio', texto: 'Fases difíceis, sequência de vitórias e baú de estrelas. Cada partida usa 10 de energia; a primeira de cada jogo é grátis!', desdeCapitulo: 2 },
  { icone: 'pet-corgi', nome: '30 raças novas', texto: 'Corgi, husky, shih tzu e muito mais. Conheça em Prêmios, Pacientes amigos.', desdeCapitulo: 1 },
  { icone: 'mg-esteira', nome: 'Fisioterapia animal', texto: '10 jogos novos: esteira aquática, laser, massagem... No mapa ou em Diversão, Minigames.', desdeCapitulo: 2 },
  { icone: 'mg-corrida', nome: 'Minigames da cidade', texto: 'Banho, corrida, raio-X e mais. Procure os ícones no mapa: cada capítulo abre mais.', desdeCapitulo: 2 },
  { icone: 'livro', nome: 'História em 10 capítulos', texto: 'Personagens, casos e lugares novos até o final.', desdeCapitulo: 1 },
  { icone: 'hud-calendario', nome: 'Prêmios todo dia', texto: 'Presente, roleta e tarefas: botão Prêmios.', desdeCapitulo: 1 },
  { icone: 'guia', nome: 'Guia da clínica', texto: 'Toque na bússola da cidade para conhecer tudo.', desdeCapitulo: 2 },
  { icone: 'carta', nome: 'Cartas do bairro', texto: 'Cada carta traz um presente: botão Cartas.', desdeCapitulo: 2 },
  { icone: 'marina-rosto', nome: 'Decisões do bairro', texto: 'Um vizinho com "?" espera na calçada, e você decide.', desdeCapitulo: 2 },
  { icone: 'ingresso', nome: 'Jogos rápidos', texto: 'Plantão, pescaria, escavação e mais: botão Diversão.', desdeCapitulo: 2 },
  { icone: 'hud-martelo', nome: 'Modo construção', texto: 'Monte o terreno do seu jeito: botão Construir.', desdeCapitulo: 3 },
  { icone: 'combina-novelo', nome: 'Combina Pet', texto: '135 fases, com espuma do banho e cenários novos.', desdeCapitulo: 3 },
  { icone: 'adocao', nome: 'Cantinho da adoção', texto: '12 bichinhos procuram família: botão Diversão.', desdeCapitulo: 4 },
  { icone: 'combina-patinha', nome: 'Ajudantes', texto: 'As patinhas chamam vizinhos para ajudar. Toque nelas na cidade.', desdeCapitulo: 4 },
  { icone: 'fisio-5', nome: 'Armário da fisioterapia', texto: 'Uma família nova de itens no tabuleiro.', desdeCapitulo: 5 },
  { icone: 'medalha-azul', nome: 'Medalhas azuis', texto: 'Procure as que brilham pela cidade.', desdeCapitulo: 9 },
];
