// Casos especiais: o paciente que fecha cada etapa da história. O pedido dele é mais difícil que os comuns,
// fica no primeiro cartão até ser atendido e a história só segue depois dele.
import type { ChainId } from './chains';
import type { PersonagemId } from './historia';
import type { Premio } from './premios';

export interface CasoDef {
  id: string;
  capitulo: number;
  /** Quando o caso chega: atendimentos no capítulo (o caso é o último da etapa) ou tarefas de reforma já feitas. */
  quando: { atendidos: number } | { reforma: number };
  quem: PersonagemId; // tutor que traz o paciente
  patientId: string;
  pet: string;
  titulo: string;
  itens: { chain: ChainId; level: number }[];
  premio: Premio;
}

const c = (level: number) => ({ chain: 'curativos' as const, level });
const r = (level: number) => ({ chain: 'remedios' as const, level });
const p = (level: number) => ({ chain: 'petshop' as const, level });
/** Fisioterapia abre no nível 12, perto do fim do capítulo 4 (quem ainda não abriu recebe na última família que tem). */
const f = (level: number) => ({ chain: 'fisio' as const, level });

export const CASOS: CasoDef[] = [
  // capítulo 1: as seis paradas do carro prateado
  { id: 'c1_pingo', capitulo: 1, quando: { atendidos: 5 }, quem: 'lurdes', patientId: 'salsicha', pet: 'Pingo', titulo: 'A coluna do Pingo', itens: [c(4), c(3)], premio: { energia: 10 } },
  { id: 'c1_pipoca', capitulo: 1, quando: { atendidos: 10 }, quem: 'teo', patientId: 'coelho', pet: 'Pipoca', titulo: 'O salto torto da Pipoca', itens: [c(4), r(3)], premio: { energia: 10 } },
  { id: 'c1_fuba', capitulo: 1, quando: { atendidos: 15 }, quem: 'marina', patientId: 'hamster', pet: 'Fubá', titulo: 'Fubá caiu da prateleira', itens: [r(4), c(4)], premio: { energia: 10, figurinhas: 1 } },
  { id: 'c1_caramelo', capitulo: 1, quando: { atendidos: 20 }, quem: 'ceci', patientId: 'cao', pet: 'Caramelo', titulo: 'O carona da moto', itens: [c(5), r(4)], premio: { energia: 15, presente: 1 } },
  { id: 'c1_duquesa', capitulo: 1, quando: { atendidos: 25 }, quem: 'raul', patientId: 'yorkshire', pet: 'Duquesa', titulo: 'O joelho da Duquesa', itens: [r(5), c(4), p(3)], premio: { energia: 15, tesoura: 1 } },
  { id: 'c1_vinheta', capitulo: 1, quando: { atendidos: 30 }, quem: 'nina', patientId: 'gato', pet: 'Vinheta', titulo: 'A gata que saiu do ar', itens: [r(5), c(5), p(4)], premio: { energia: 25, coringa: 1 } },
  // capítulo 2: três casos difíceis antes da compra
  { id: 'c2_forno', capitulo: 2, quando: { atendidos: 8 }, quem: 'marina', patientId: 'gato', pet: 'Canela', titulo: 'A gata do forno a lenha', itens: [r(5), c(5)], premio: { energia: 15, presente: 1 } },
  { id: 'c2_entrega', capitulo: 2, quando: { atendidos: 16 }, quem: 'ceci', patientId: 'cao', pet: 'Caramelo', titulo: 'Entrega de madrugada', itens: [c(6), p(4)], premio: { energia: 20, figurinhas: 1 } },
  { id: 'c2_teimosia', capitulo: 2, quando: { atendidos: 24 }, quem: 'raul', patientId: 'yorkshire', pet: 'Duquesa', titulo: 'A fila preferencial da Duquesa', itens: [r(6), c(5), p(5)], premio: { energia: 25, bau: 1 } },
  // capítulo 3: um caso entre uma obra e outra
  { id: 'c3_prego', capitulo: 3, quando: { reforma: 1 }, quem: 'jorge', patientId: 'salsicha', pet: 'Prego', titulo: 'Prego no meio da obra', itens: [c(6), r(5)], premio: { energia: 40, presente: 1 } },
  { id: 'c3_estagio', capitulo: 3, quando: { reforma: 3 }, quem: 'bia', patientId: 'coelho', pet: 'Nuvem', titulo: 'O primeiro paciente da Bia', itens: [r(6), p(5)], premio: { energia: 40, tesoura: 1 } },
  { id: 'c3_vistoria', capitulo: 3, quando: { reforma: 5 }, quem: 'ceci', patientId: 'cao', pet: 'Caramelo', titulo: 'Caramelo na piscina', itens: [c(6), r(6), p(5)], premio: { energia: 60, figurinhas: 2 } },
  { id: 'c3_ficha', capitulo: 3, quando: { reforma: 6 }, quem: 'helena', patientId: 'yorkshire', pet: 'Cláusula', titulo: 'A fiscal também tem cachorro', itens: [r(7), p(6)], premio: { energia: 60, coringa: 1 } },
  // capítulo 4: a clínica aberta
  { id: 'c4_fila', capitulo: 4, quando: { atendidos: 10 }, quem: 'lurdes', patientId: 'salsicha', pet: 'Pingo', titulo: 'Pingo e a primeira fila', itens: [c(6), r(6)], premio: { energia: 25, presente: 1 } },
  { id: 'c4_caixa', capitulo: 4, quando: { atendidos: 20 }, quem: 'bia', patientId: 'gato', pet: 'Botão', titulo: 'O filhote da caixa', itens: [r(7), p(5)], premio: { energia: 25, figurinhas: 1 } },
  { id: 'c4_recorde', capitulo: 4, quando: { atendidos: 30 }, quem: 'teo', patientId: 'coelho', pet: 'Pipoca', titulo: 'O recorde da bola azul', itens: [c(7), p(5)], premio: { energia: 30, tesoura: 1 } },
  { id: 'c4_bolo', capitulo: 4, quando: { atendidos: 40 }, quem: 'raul', patientId: 'yorkshire', pet: 'Duquesa', titulo: 'Duquesa comeu o bolo da festa', itens: [r(7), c(6), p(5)], premio: { energia: 30, bau: 1 } },
  // capítulo 5: a Rede do outro lado da rua
  { id: 'c5_unica', capitulo: 5, quando: { atendidos: 10 }, quem: 'marina', patientId: 'gato', pet: 'Canela', titulo: 'A única consulta do dia', itens: [r(7), p(6)], premio: { energia: 30, presente: 1 } },
  { id: 'c5_gratis', capitulo: 5, quando: { atendidos: 20 }, quem: 'marina', patientId: 'hamster', pet: 'Fubá', titulo: 'O barato que saiu caro', itens: [r(7), c(6), p(6)], premio: { energia: 30, figurinhas: 2 } },
  { id: 'c5_estrela', capitulo: 5, quando: { atendidos: 30 }, quem: 'antonio', patientId: 'gato', pet: 'Estrela', titulo: 'Estrela não quer levantar', itens: [f(6), r(6), p(6)], premio: { energia: 35, tesoura: 1 } },
  { id: 'c5_entrevista', capitulo: 5, quando: { atendidos: 40 }, quem: 'nina', patientId: 'gato', pet: 'Vinheta', titulo: 'Entrevista com a Vinheta', itens: [r(7), p(7)], premio: { energia: 40, bau: 1 } },
  // capítulo 6: a tosse
  { id: 'c6_caramelo', capitulo: 6, quando: { atendidos: 10 }, quem: 'ceci', patientId: 'cao', pet: 'Caramelo', titulo: 'A tosse do Caramelo', itens: [r(7), r(6)], premio: { energia: 30, presente: 1 } },
  { id: 'c6_voz', capitulo: 6, quando: { atendidos: 20 }, quem: 'raul', patientId: 'yorkshire', pet: 'Duquesa', titulo: 'Duquesa perde a voz', itens: [r(7), c(7), p(6)], premio: { energia: 30, tesoura: 1 } },
  { id: 'c6_toldo', capitulo: 6, quando: { atendidos: 30 }, quem: 'jorge', patientId: 'salsicha', pet: 'Prego', titulo: 'Prego tosse no toldo', itens: [r(7), p(6), c(6)], premio: { energia: 35, figurinhas: 2 } },
  { id: 'c6_ultima', capitulo: 6, quando: { atendidos: 40 }, quem: 'helena', patientId: 'yorkshire', pet: 'Cláusula', titulo: 'A última tosse', itens: [r(8), c(6)], premio: { energia: 40, bau: 1 } },
  // capítulo 7: o apagão
  { id: 'c7_gerador', capitulo: 7, quando: { atendidos: 10 }, quem: 'jorge', patientId: 'salsicha', pet: 'Prego', titulo: 'Prego e o gerador', itens: [c(7), f(6), r(6)], premio: { energia: 30, presente: 1 } },
  { id: 'c7_trovao', capitulo: 7, quando: { atendidos: 20 }, quem: 'antonio', patientId: 'gato', pet: 'Estrela', titulo: 'Estrela com medo do trovão', itens: [r(7), p(7)], premio: { energia: 35, tesoura: 1 } },
  { id: 'c7_apagao', capitulo: 7, quando: { atendidos: 28 }, quem: 'vitor', patientId: 'cao', pet: 'Relâmpago', titulo: 'A noite do apagão', itens: [c(8), r(7)], premio: { energia: 50, coringa: 1 } },
  { id: 'c7_alta', capitulo: 7, quando: { atendidos: 40 }, quem: 'vitor', patientId: 'cao', pet: 'Relâmpago', titulo: 'A alta do Relâmpago', itens: [f(7), c(7), p(7)], premio: { energia: 50, bau: 1 } },
  // capítulo 8: a estrada e o rio
  { id: 'c8_remo', capitulo: 8, quando: { atendidos: 11 }, quem: 'zeca', patientId: 'cao', pet: 'Remo', titulo: 'O cachorro que não comia', itens: [r(7), p(7), c(6)], premio: { energia: 35, presente: 1 } },
  { id: 'c8_tainha', capitulo: 8, quando: { atendidos: 22 }, quem: 'zeca', patientId: 'gato', pet: 'Tainha', titulo: 'A gata da enchente', itens: [c(7), r(7), p(6)], premio: { energia: 40, figurinhas: 2 } },
  { id: 'c8_mare', capitulo: 8, quando: { atendidos: 34 }, quem: 'teo', patientId: 'coelho', pet: 'Maré', titulo: 'Os coelhos ilhados', itens: [r(8), p(6)], premio: { energia: 40, tesoura: 1 } },
  { id: 'c8_ponte', capitulo: 8, quando: { atendidos: 45 }, quem: 'jorge', patientId: 'salsicha', pet: 'Prego', titulo: 'Prego inaugura a ponte', itens: [f(7), c(7), p(6)], premio: { energia: 50, bau: 1 } },
  // capítulo 9: as medalhas
  { id: 'c9_quitanda', capitulo: 9, quando: { atendidos: 11 }, quem: 'raul', patientId: 'yorkshire', pet: 'Duquesa', titulo: 'Medalhas na quitanda', itens: [p(7), f(7), r(6)], premio: { energia: 40, presente: 1 } },
  { id: 'c9_cheque', capitulo: 9, quando: { atendidos: 22 }, quem: 'marina', patientId: 'hamster', pet: 'Fubá', titulo: 'Fubá roeu um cheque', itens: [r(8), p(6), c(6)], premio: { energia: 45, figurinhas: 2 } },
  { id: 'c9_aovivo', capitulo: 9, quando: { atendidos: 34 }, quem: 'nina', patientId: 'gato', pet: 'Vinheta', titulo: 'Ao vivo com a Vinheta', itens: [p(8), r(7)], premio: { energia: 45, coringa: 1 } },
  { id: 'c9_carteiro', capitulo: 9, quando: { atendidos: 45 }, quem: 'ceci', patientId: 'cao', pet: 'Caramelo', titulo: 'O carteiro das medalhas', itens: [c(8), r(7), p(7)], premio: { energia: 50, bau: 1 } },
  // capítulo 10: a equipe, a votação e a festa
  { id: 'c10_chefia', capitulo: 10, quando: { atendidos: 10 }, quem: 'bia', patientId: 'coelho', pet: 'Nuvem', titulo: 'A primeira chefia da Bia', itens: [r(8), c(7)], premio: { energia: 45, presente: 2 } },
  { id: 'c10_trinta', capitulo: 10, quando: { atendidos: 20 }, quem: 'vitor', patientId: 'cao', pet: 'Relâmpago', titulo: 'Consulta de trinta minutos', itens: [f(8), c(7), r(6)], premio: { energia: 45, tesoura: 1 } },
  { id: 'c10_busca', capitulo: 10, quando: { atendidos: 30 }, quem: 'lurdes', patientId: 'salsicha', pet: 'Pingo', titulo: 'Pingo busca a doutora', itens: [f(8), c(8)], premio: { energia: 60, bau: 1 } },
  { id: 'c10_remo', capitulo: 10, quando: { atendidos: 40 }, quem: 'zeca', patientId: 'cao', pet: 'Remo', titulo: 'Remo cruza a cidade', itens: [p(8), r(8)], premio: { energia: 60, figurinhas: 3 } },
  { id: 'c10_vespera', capitulo: 10, quando: { atendidos: 50 }, quem: 'helena', patientId: 'yorkshire', pet: 'Cláusula', titulo: 'A véspera da votação', itens: [r(8), c(8), p(7)], premio: { energia: 75, coringa: 2 } },
  { id: 'c10_duque', capitulo: 10, quando: { atendidos: 60 }, quem: 'otavia', patientId: 'cao', pet: 'Duque Segundo', titulo: 'A primeira consulta da Otávia', itens: [r(8), f(8), p(8)], premio: { moedas: 5000, energia: 100, bau: 2 } },
];

export const ULTIMO_CAPITULO = 10;

export const caso = (id: string | undefined): CasoDef | undefined => CASOS.find((x) => x.id === id);
export const casosDoCapitulo = (n: number): CasoDef[] => CASOS.filter((x) => x.capitulo === n);

/** Atendimentos que o capítulo pede (o último caso dele); 0 quando o capítulo não anda por atendimentos. */
export function metaDeAtendimentos(capitulo: number): number {
  return Math.max(0, ...casosDoCapitulo(capitulo).map((x) => ('atendidos' in x.quando ? x.quando.atendidos : 0)));
}
