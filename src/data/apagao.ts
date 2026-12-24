// O Grande Apagão: a rede elétrica da cidade queima, a energia vai a zero e volta aos poucos, poste por poste.
// As regras ficam em src/core/apagao.ts. (O apagão do temporal, no capítulo 7, é outra história.)
import type { CenaDef, Fala } from './historia';
import type { Premio } from './premios';

/** Quem começa o jogo agora vive o apagão depois da inauguração; quem já jogava, ao abrir a atualização. */
export const APAGAO_NO_CAPITULO = 4;

/** Quanto a bateria guarda com 0, 1, 2, 3 e 4 postes acesos. */
export const BATERIA = [20, 40, 60, 80, 100];

/** Moedas por ponto da energia que estava guardada quando a rede caiu: o preço do primeiro lanche antes do apagão. */
export const MOEDAS_POR_ENERGIA = 8;

/** Energia que o primeiro conserto devolve, para ninguém ficar parado. */
export const EMPURRAO = 10;

export interface PosteDef {
  /** Poste da cidade (POSTES em cidadeLugares.ts). */
  poste: string;
  nome: string;
  /** Pacientes atendidos ou minigames vencidos para consertar. */
  meta: number;
  /** O que o Mestre Jorge fala quando ele acende. */
  fala: string;
}

export const CONSERTOS: PosteDef[] = [
  { poste: 'rua-1', nome: 'Poste da clínica', meta: 0, fala: 'Acendeu! A bateria já guarda 40.' },
  { poste: 'rua-2', nome: 'Poste da rua', meta: 2, fala: 'Dois de quatro! Agora cabem 60.' },
  { poste: 'praca-1', nome: 'Poste da praça', meta: 3, fala: 'A praça voltou! Agora cabem 80.' },
  { poste: 'praca-3', nome: 'Poste do chafariz', meta: 4, fala: 'O último! A cidade inteira acendeu!' },
];

export const PREMIO_DO_CONSERTO: Premio = { figurinhas: 2, coringa: 1, patinhas: 10 };

export interface MomentoDoApagao {
  ramiro: boolean; // ele já apareceu na história
  energia: number;
  moedas: number;
}

const cena = (id: string, falas: Fala[]): CenaDef => ({ id, nova: true, fundo: 'fundo-clinica-noite', quando: { capitulo: 0 }, falas });

export function cenaDaQueda(m: MomentoDoApagao): CenaDef {
  const c = cena('apagao_queda', [
    { quem: 'narrador', texto: 'As luzes da praça piscaram uma vez. Duas. Na terceira, a cidade inteira escureceu.' },
    { quem: 'fabrine', humor: 'surpresa', texto: 'Apagou tudo! Até o computador da recepção!' },
    { quem: 'jorge', texto: 'Mestre Jorge, dona doutora. Abri o quadro de luz: forno, luzinha, minigame, tudo ligado junto. A rede velha não aguentou e queimou.' },
    ...(m.ramiro ? [{ quem: 'ramiro' as const, texto: 'Eu rodei um diagnóstico, amor. São quatro postes com defeito. Consertando esses, o resto volta sozinho.' }] : []),
    ...(m.moedas > 0 ? [{ quem: 'jorge' as const, texto: `A senhora tinha ${m.energia} de energia. O bairro não deixa ninguém no prejuízo: aqui estão ${m.moedas.toLocaleString('pt-BR')} moedas por ela.` }] : []),
    { quem: 'jorge', texto: 'Por enquanto tem esta bateria velha, que só guarda 20. Cada poste consertado aumenta um pouco.' },
    { quem: 'fabrine', texto: 'Então vamos, Mestre Jorge. Paciente não espera a luz voltar.' },
  ]);
  return { ...c, semLuz: true };
}

export const CENA_DA_VOLTA: CenaDef = cena('apagao_volta', [
  { quem: 'narrador', texto: 'O último poste acendeu. Depois a padaria, a praça, a clínica. A rua inteira bateu palma.' },
  { quem: 'fabrine', texto: 'Olha isso... Parece que a cidade abriu os olhos.' },
  { quem: 'jorge', texto: 'Cem é o que a rede nova aguenta, dona doutora. Ela enche sozinha, devagar. Agora a gente usa com cuidado.' },
  { quem: 'fabrine', texto: 'Com cuidado a gente já trabalha todo dia.' },
]);
