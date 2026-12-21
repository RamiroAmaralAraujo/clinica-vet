// História do jogo: capítulos, personagens e cenas de conversa.
// A Fabrine começa atendendo a domicílio, compra uma clínica antiga e reforma até inaugurar.
import { BALANCE } from './balance';
import { TAREFAS_REFORMA } from './reforma';

export type PersonagemId = 'fabrine' | 'lurdes' | 'antonio' | 'bia' | 'teo';

export interface PersonagemDef {
  nome: string;
  sprite: string; // textura em public/assets/personagens
  cor: number; // cor da faixa do nome
  lado: 'esquerda' | 'direita';
}

export const PERSONAGENS: Record<PersonagemId, PersonagemDef> = {
  fabrine: { nome: 'Dra. Fabrine', sprite: 'fabrine', cor: 0x8859b1, lado: 'esquerda' },
  lurdes: { nome: 'Dona Lurdes', sprite: 'lurdes', cor: 0xb565c7, lado: 'direita' },
  antonio: { nome: 'Seu Antônio', sprite: 'antonio', cor: 0x3f9b6b, lado: 'direita' },
  bia: { nome: 'Bia', sprite: 'bia', cor: 0x2a9fb6, lado: 'direita' },
  teo: { nome: 'Téo', sprite: 'teo', cor: 0xe09a1f, lado: 'direita' },
};

/** Expressões extras da Fabrine (se a imagem não existir, a cena usa a normal). */
export const HUMORES = ['surpresa', 'pensativa'] as const;
export type Humor = (typeof HUMORES)[number];

export type FundoId = 'fundo-bairro' | 'fundo-sala' | 'fundo-clinica-velha' | 'fundo-clinica-dentro' | 'fachada';
export const FUNDOS: Exclude<FundoId, 'fachada'>[] = ['fundo-bairro', 'fundo-sala', 'fundo-clinica-velha', 'fundo-clinica-dentro'];

export interface Fala {
  quem: PersonagemId | 'narrador';
  texto: string;
  humor?: Humor;
  fundo?: FundoId; // troca o fundo a partir desta fala
}

export interface CapituloDef {
  numero: number;
  titulo: string;
  resumo: string;
  meta: string; // o que o jogador precisa fazer
}

export const CAPITULOS: CapituloDef[] = [
  { numero: 1, titulo: 'De casa em casa', resumo: 'Sem clínica, a Fabrine atende os pacientes na casa deles.', meta: `Atenda ${BALANCE.chapter1Orders} pacientes a domicílio` },
  { numero: 2, titulo: 'A placa de vende-se', resumo: 'O Seu Antônio vende a clínica antiga para quem prometer cuidar dela.', meta: `Junte ${BALANCE.clinicPrice} moedas e compre a clínica` },
  { numero: 3, titulo: 'Mãos à obra', resumo: 'A clínica está caindo aos pedaços. Cada tarefa de reforma deixa ela mais bonita.', meta: `Faça as ${TAREFAS_REFORMA.length} tarefas da reforma` },
  { numero: 4, titulo: 'Portas abertas', resumo: 'A clínica foi inaugurada e a fila dobra a esquina.', meta: 'Continue atendendo: novos capítulos vêm aí' },
];

export interface CenaDef {
  id: string;
  fundo: FundoId;
  /** A cena aparece quando o jogador chega neste capítulo (e, se houver, neste número de tarefas de reforma). */
  quando: { capitulo: number; reforma?: number };
  falas: Fala[];
}

export const CENAS: CenaDef[] = [
  {
    id: 'cena_intro',
    fundo: 'fundo-bairro',
    quando: { capitulo: 1 },
    falas: [
      { quem: 'narrador', texto: 'A Dra. Fabrine acabou de se formar em fisioterapia veterinária. Clínica ela ainda não tem, mas tem uma maleta, uma bicicleta e muita vontade.' },
      { quem: 'fabrine', texto: 'Primeiro dia de atendimento a domicílio! Maleta pronta, vamos lá.' },
      { quem: 'lurdes', fundo: 'fundo-sala', texto: 'Doutora, que bom que a senhora veio! O Pingo, meu salsicha, travou a coluna e não quer nem descer do sofá.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Calma, Dona Lurdes. Com fisioterapia e carinho ele volta a correr. Deixa eu separar o que preciso.' },
      { quem: 'fabrine', texto: 'Me ajuda? Toque nos geradores para pegar itens, junte dois iguais para criar um melhor e entregue o que cada paciente pede.' },
    ],
  },
  {
    id: 'cena_vende_se',
    fundo: 'fachada',
    quando: { capitulo: 2 },
    falas: [
      { quem: 'narrador', texto: 'De visita em visita, o nome da Dra. Fabrine já corre o bairro inteiro.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Ué, essa clínica antiga está à venda? Passo aqui todo dia e nunca tinha reparado na placa!' },
      { quem: 'antonio', texto: 'Fechei quando me aposentei. Cuidei dos bichos desta rua por quarenta anos, doutora.' },
      { quem: 'antonio', texto: `Só vendo para quem prometer cuidar deles como eu cuidava. Para a senhora, faço por ${BALANCE.clinicPrice} moedas.` },
      { quem: 'fabrine', texto: 'Combinado, Seu Antônio! Vou juntar cada moeda dos atendimentos.' },
    ],
  },
  {
    id: 'cena_compra',
    fundo: 'fundo-clinica-velha',
    quando: { capitulo: 3 },
    falas: [
      { quem: 'antonio', texto: 'Aqui estão as chaves. Ela está precisando de carinho, mas tem bons alicerces.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Nossa... lixo na calçada, janela quebrada, porta emperrada. Tem serviço aqui!' },
      { quem: 'fabrine', texto: 'Cada paciente atendido rende patinhas, e com elas eu pago a reforma, uma tarefa por vez. Mãos à obra!' },
    ],
  },
  {
    id: 'cena_bia',
    fundo: 'fundo-clinica-velha',
    quando: { capitulo: 3, reforma: 2 },
    falas: [
      { quem: 'bia', texto: 'Oi! Você é a Dra. Fabrine? Eu sou a Bia, estudo veterinária e moro aqui do lado. Posso ajudar na reforma?' },
      { quem: 'fabrine', texto: 'Pode e deve! Toda clínica precisa de uma boa assistente.' },
      { quem: 'bia', texto: 'Então a recepção fica comigo. Quando o letreiro subir, a fila vai dobrar a esquina!' },
    ],
  },
  {
    id: 'cena_teo',
    fundo: 'fachada',
    quando: { capitulo: 3, reforma: 4 },
    falas: [
      { quem: 'teo', texto: 'Tia Fabrine, a clínica está ficando linda! A Pipoca, minha coelha, já quer ser a primeira da fila.' },
      { quem: 'fabrine', texto: 'Falta pouco, Téo. Piscina, jardim e a fachada nova, e a gente abre as portas.' },
    ],
  },
  {
    id: 'cena_inauguracao',
    fundo: 'fachada',
    quando: { capitulo: 4 },
    falas: [
      { quem: 'narrador', texto: 'Chegou o grande dia. A rua inteira veio ver.' },
      { quem: 'antonio', texto: 'Quarenta anos depois, ela está mais bonita do que no dia em que eu abri. Faça as honras, doutora.' },
      { quem: 'lurdes', texto: 'O Pingo veio correndo na frente! Nem parece o mesmo cachorro.' },
      { quem: 'fabrine', texto: 'Obrigada, gente. Esta clínica é de vocês e de cada paciente que passar por aquela porta. Está inaugurada!' },
      { quem: 'bia', fundo: 'fundo-clinica-dentro', texto: 'E já tem paciente esperando na recepção, doutora. Bora trabalhar?' },
    ],
  },
];
