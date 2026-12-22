// As medalhas azuis do Seu Antônio que a criança acha pela cidade nos capítulos 9 e 10.
// Cada uma conta a história de um paciente de antes. As regras ficam em src/core/medalhas.ts.
import type { Premio } from './premios';

export interface MedalhaDef {
  numero: number;
  texto: string;
}

export const MEDALHAS: MedalhaDef[] = [
  { numero: 87, texto: 'Pirata, um vira-lata de um olho só. Guardava a porta da escola e nunca deixou um lanche ficar para trás.' },
  { numero: 143, texto: 'Dona Pompom, coelha. Fugiu três vezes para a horta do vizinho. Na quarta, o vizinho deixou o portão aberto.' },
  { numero: 256, texto: 'Fósforo, gato laranja. Dormia no telhado do cinema e assistia ao filme pelo buraco da telha.' },
  { numero: 301, texto: 'Melancia, basset. Sarou de uma torção bem no dia da festa da rua. Dançou com três patas.' },
  { numero: 333, texto: 'Trio, os gêmeos de três: Um, Dois e Fim. A medalha é uma só, os três revezavam.' },
  { numero: 378, texto: 'Cuscuz, hamster. Passou uma semana dentro do piano da igreja. Ninguém reclamou da música.' },
  { numero: 427, texto: 'Capitão, cachorro do barqueiro. Atravessou o rio a nado para buscar um chinelo.' },
  { numero: 498, texto: 'Renda, gata da costureira. Escondia um botão por dia. Acharam quatrocentos embaixo da geladeira.' },
  { numero: 515, texto: 'Banzé, que mordeu o Seu Antônio na primeira consulta e pediu colo na segunda.' },
  { numero: 560, texto: 'Sinhá, tartaruga. Chegou atrasada a todas as consultas. Ainda está viva e a caminho.' },
  { numero: 604, texto: 'Pastel, da barraca da feira. Só aceitava remédio enrolado em massa.' },
  { numero: 689, texto: 'Violeta, yorkshire da florista. Tinha medo de abelha e trabalhava no meio das flores.' },
  { numero: 742, texto: 'Correio, o cachorro que seguia o carteiro. Quando ele se aposentou, os dois continuaram fazendo a ronda.' },
  { numero: 871, texto: 'Nuvem Preta, gata de sorte. O dono ganhou uma rifa no dia em que ela chegou: um saco de ração.' },
  { numero: 998, texto: 'Dedé, vira-lata. Ganhou a medalha na última semana da clínica antiga. O dono guardou para o dia em que ela abrisse de novo.' },
];

/** Atendimentos no capítulo 9 para cada medalha nova aparecer na rua. */
export const PASSO_DA_MEDALHA = 3;
export const PREMIO_DA_MEDALHA: Premio = { patinhas: 5 };
export const PREMIO_TODAS_AS_MEDALHAS: Premio = { patinhas: 40, energia: 100, figurinhas: 2 };
export const TOTAL_DE_MEDALHAS = 999;
