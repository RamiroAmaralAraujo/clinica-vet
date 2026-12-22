// Dicas da tela de carregamento. Cada uma só aparece depois que o assunto dela já abriu na história.
export interface Dica {
  texto: string;
  desdeCapitulo: number;
}

export const DICAS: Dica[] = [
  { desdeCapitulo: 1, texto: 'junte dois itens iguais no tabuleiro para criar um novo!' },
  { desdeCapitulo: 1, texto: 'passe em Prêmios todo dia: tem presente, roleta e tarefas.' },
  { desdeCapitulo: 1, texto: 'no Menu dá para guardar uma cópia do seu progresso.' },
  { desdeCapitulo: 1, texto: 'a energia volta sozinha, até com o jogo fechado.' },
  { desdeCapitulo: 2, texto: 'três vitórias seguidas nos minigames rendem mais moedas!' },
  { desdeCapitulo: 2, texto: 'a primeira partida de cada minigame é grátis.' },
  { desdeCapitulo: 2, texto: 'três estrelas devolvem metade da energia da partida.' },
  { desdeCapitulo: 2, texto: 'a cada 15 estrelas nos minigames, um baú espera por você.' },
  { desdeCapitulo: 2, texto: 'cada capítulo da história abre minigames novos na cidade.' },
  { desdeCapitulo: 2, texto: 'fase difícil assusta, mas paga moedas em dobro!' },
  { desdeCapitulo: 2, texto: 'não sabe aonde ir? A bússola da cidade abre o Guia da clínica.' },
];

export const dicasDoCapitulo = (capitulo: number) => DICAS.filter((d) => d.desdeCapitulo <= capitulo);
