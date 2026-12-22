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

/** Fundos pintados em public/assets/cenario/<id>.jpg. */
export const FUNDOS = [
  'fundo-bairro', 'fundo-sala', 'fundo-clinica-velha', 'fundo-clinica-dentro',
  'fundo-bairro-chuva', 'fundo-sitio', 'fundo-parque', 'fundo-hidro', 'fundo-consultorio', 'fundo-clinica-noite', 'fundo-fisio', 'fundo-petshop', 'fundo-praca-festa',
] as const;
export type FundoId = (typeof FUNDOS)[number] | 'fachada';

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
  /** A cena aparece quando o jogador chega neste capítulo (e, se houver, neste número de tarefas de reforma
   *  ou de pedidos; no capítulo 4 os pedidos contam desde a inauguração). */
  quando: { capitulo: number; reforma?: number; pedidos?: number };
  /** Cena que chegou no save v8: não aparece para quem já tinha passado desse ponto. */
  nova?: boolean;
  /** Depois desta cena, o tabuleiro passa a mostrar este lugar no alto (só no capítulo 4). */
  lugar?: FundoId;
  falas: Fala[];
}

export const CENAS: CenaDef[] = [
  {
    id: 'cena_intro',
    fundo: 'fundo-bairro',
    quando: { capitulo: 1 },
    falas: [
      { quem: 'narrador', texto: 'A Dra. Fabrine acabou de se formar em fisioterapia veterinária. Clínica ela ainda não tem, mas tem uma maleta, um carrinho prateado e muita vontade.' },
      { quem: 'fabrine', texto: 'Primeiro dia de atendimento a domicílio! Maleta pronta, vamos lá.' },
      { quem: 'lurdes', fundo: 'fundo-sala', texto: 'Doutora, que bom que a senhora veio! O Pingo, meu salsicha, travou a coluna e não quer nem descer do sofá.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Calma, Dona Lurdes. Com fisioterapia e carinho ele volta a correr. Deixa eu separar o que preciso.' },
      { quem: 'fabrine', texto: 'Me ajuda? Toque nos geradores para pegar itens, junte dois iguais para criar um melhor e entregue o que cada paciente pede.' },
    ],
  },
  {
    id: 'cena_chuva',
    nova: true,
    fundo: 'fundo-bairro-chuva',
    quando: { capitulo: 1, pedidos: 3 },
    falas: [
      { quem: 'narrador', texto: 'No terceiro atendimento do dia, o céu desabou. O carrinho ficou no alto da ladeira e a maleta foi no colo.' },
      { quem: 'teo', texto: 'Moça! Moça da maleta! A minha coelha se assustou com o trovão e está pulando torto. A senhora atende na chuva?' },
      { quem: 'fabrine', texto: 'Atendo na chuva, no sol e embaixo de toldo. Como ela se chama?' },
      { quem: 'teo', texto: 'Pipoca! E eu sou o Téo. Pode usar o meu guarda-chuva, eu seguro.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Um lugar com teto ia bem, viu, Pipoca. Um dia...' },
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
    id: 'cena_sitio',
    nova: true,
    fundo: 'fundo-sitio',
    quando: { capitulo: 3, reforma: 1 },
    falas: [
      { quem: 'narrador', texto: 'Com o terreno limpo, o Seu Antônio chamou a doutora para um café no sítio.' },
      { quem: 'antonio', texto: 'Guardei umas coisas da clínica no paiol. A balança, a maca pequena e um caderno.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Seu Antônio, tem o nome de todos os bichos aqui! Quarenta anos de pacientes!' },
      { quem: 'antonio', texto: 'Anotei um por um. As últimas páginas estão em branco. São suas.' },
      { quem: 'fabrine', texto: 'Então a primeira linha já tem dono: Pingo, salsicha, coluna. Alta em breve.' },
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
    id: 'cena_parque',
    nova: true,
    fundo: 'fundo-parque',
    quando: { capitulo: 3, reforma: 3 },
    falas: [
      { quem: 'bia', texto: 'Doutora, olha o Caramelo subindo a ladeira atrás da borboleta! Ele nem percebe que está fazendo exercício.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Bia, é isso! Fisioterapia que parece brincadeira. A gente precisa de um parquinho na clínica.' },
      { quem: 'teo', texto: 'Eu testo os brinquedos! Quer dizer, a Pipoca testa. Eu só confiro.' },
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
    id: 'cena_hidro',
    nova: true,
    fundo: 'fundo-hidro',
    quando: { capitulo: 3, reforma: 5 },
    falas: [
      { quem: 'narrador', texto: 'Piscina cheia, água morna. O primeiro a entrar foi quem começou tudo.' },
      { quem: 'lurdes', texto: 'Ai, meu Deus, o Pingo de colete! Ele está... ele está nadando, doutora!' },
      { quem: 'fabrine', texto: 'Na água a coluna não pesa. Olha as quatro patinhas trabalhando juntas.' },
      { quem: 'lurdes', texto: 'Faz seis meses que eu não via esse rabo abanar assim.' },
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
  {
    id: 'cena_consultorio',
    nova: true,
    fundo: 'fundo-consultorio',
    lugar: 'fundo-consultorio',
    quando: { capitulo: 4, pedidos: 4 },
    falas: [
      { quem: 'bia', texto: 'Consultório pronto! Mesa nova, armário cheio e a balança do Seu Antônio no lugar de honra.' },
      { quem: 'fabrine', texto: 'E o caderno dele na primeira gaveta. Quem é o próximo da fila?' },
      { quem: 'bia', texto: 'Todo mundo, doutora. A fila é todo mundo.' },
    ],
  },
  {
    id: 'cena_plantao',
    nova: true,
    fundo: 'fundo-clinica-noite',
    lugar: 'fundo-clinica-noite',
    quando: { capitulo: 4, pedidos: 10 },
    falas: [
      { quem: 'narrador', texto: 'Primeira noite de plantão. Chuva na janela, chá na caneca e um barulhinho na porta.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Uma caixa de papelão? E está se mexendo...' },
      { quem: 'fabrine', texto: 'Oi, pequeno. Está frio aí fora, não é? Aqui dentro tem manta, e a manta tem dono novo.' },
      { quem: 'narrador', texto: 'Às seis da manhã, a Bia encontrou os dois dormindo na mesma poltrona.' },
    ],
  },
  {
    id: 'cena_fisio',
    nova: true,
    fundo: 'fundo-fisio',
    lugar: 'fundo-fisio',
    quando: { capitulo: 4, pedidos: 18 },
    falas: [
      { quem: 'fabrine', texto: 'Sala de fisioterapia aberta! Bolas, colchonetes, espelho e muito petisco para quem se esforçar.' },
      { quem: 'teo', texto: 'Tia, a Pipoca subiu na bola azul! A AZUL! É a maior de todas!' },
      { quem: 'fabrine', texto: 'Anota no caderno, Téo. Com data e tudo.' },
    ],
  },
  {
    id: 'cena_petshop',
    nova: true,
    fundo: 'fundo-petshop',
    lugar: 'fundo-petshop',
    quando: { capitulo: 4, pedidos: 28 },
    falas: [
      { quem: 'lurdes', texto: 'Doutora, eu me aposentei há dez anos e já cansei de descansar. A lojinha ao lado está vazia...' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'A senhora está pensando no que eu estou pensando?' },
      { quem: 'lurdes', texto: 'Pet shop da Lurdes! Caminha, brinquedo e conversa boa. A conversa é de graça.' },
    ],
  },
  {
    id: 'cena_festa',
    nova: true,
    fundo: 'fundo-praca-festa',
    lugar: 'fundo-praca-festa',
    quando: { capitulo: 4, pedidos: 40 },
    falas: [
      { quem: 'narrador', texto: 'O bairro fechou a rua. Bandeirinhas, luzes e uma faixa: um ano de clínica.' },
      { quem: 'antonio', texto: 'Doutora, trouxe um presente. Um caderno novo. O meu a senhora já encheu.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Seu Antônio... eu nem vi as páginas acabarem.' },
      { quem: 'bia', texto: 'Discurso! Discurso!' },
      { quem: 'fabrine', texto: 'Só uma coisa: eu achei que vinha cuidar dos bichos da rua. Foi a rua que cuidou de mim.' },
    ],
  },
];

/** O lugar que aparece no alto do tabuleiro depois da inauguração: o da última cena vista. */
export function lugarDoTabuleiro(vistas: string[]): FundoId {
  const c = [...CENAS].reverse().find((x) => x.lugar && vistas.includes(x.id));
  return c?.lugar ?? 'fundo-clinica-dentro';
}
