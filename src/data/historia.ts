// História do jogo: capítulos, personagens e cenas de conversa.
// Capítulos 1 a 4: a Fabrine atende a domicílio, compra uma clínica antiga, reforma e inaugura.
// Capítulos 5 a 10: a rede rival, a tosse, o apagão, a vila do rio, as medalhas azuis e a votação.
// Os casos especiais que fecham cada etapa ficam em casos.ts. A trama inteira está em docs/HISTORIA.md.
import { BALANCE } from './balance';
import { casosDoCapitulo, metaDeAtendimentos } from './casos';
import { TAREFAS_REFORMA } from './reforma';

export type PersonagemId = 'fabrine' | 'lurdes' | 'antonio' | 'bia' | 'teo' | 'marina' | 'ceci' | 'raul' | 'vitor' | 'helena' | 'jorge' | 'otavia' | 'nina' | 'zeca' | 'ramiro';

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
  marina: { nome: 'Marina', sprite: 'marina', cor: 0xe0703f, lado: 'direita' },
  ceci: { nome: 'Ceci', sprite: 'ceci', cor: 0xd23c4a, lado: 'direita' },
  raul: { nome: 'Seu Raul', sprite: 'raul', cor: 0x4d8a3a, lado: 'direita' },
  vitor: { nome: 'Dr. Vítor', sprite: 'vitor', cor: 0x3d5a94, lado: 'direita' },
  helena: { nome: 'Helena', sprite: 'helena', cor: 0xa5553a, lado: 'direita' },
  jorge: { nome: 'Mestre Jorge', sprite: 'jorge', cor: 0xd98a16, lado: 'direita' },
  otavia: { nome: 'Otávia Nobre', sprite: 'otavia', cor: 0x6a4a78, lado: 'direita' },
  nina: { nome: 'Nina', sprite: 'nina', cor: 0xc23f8a, lado: 'direita' },
  zeca: { nome: 'Zeca', sprite: 'zeca', cor: 0x2b7f86, lado: 'direita' },
  ramiro: { nome: 'Ramiro', sprite: 'ramiro', cor: 0x4a4278, lado: 'direita' },
};

/** Expressões extras da Fabrine (se a imagem não existir, a cena usa a normal). */
export const HUMORES = ['surpresa', 'pensativa'] as const;
export type Humor = (typeof HUMORES)[number];

/** Fundos pintados em public/assets/cenario/<id>.jpg. */
export const FUNDOS = [
  'fundo-bairro', 'fundo-sala', 'fundo-clinica-velha', 'fundo-clinica-dentro',
  'fundo-bairro-chuva', 'fundo-sitio', 'fundo-parque', 'fundo-hidro', 'fundo-consultorio', 'fundo-clinica-noite', 'fundo-fisio', 'fundo-petshop', 'fundo-praca-festa',
  'fundo-estrada', 'fundo-padaria', 'fundo-quitanda', 'fundo-rede', 'fundo-camara', 'fundo-rio', 'fundo-radio',
  // a clínica e a rua vistas de fora: uma pintura para cada momento, em vez de um objeto solto em cima do bairro
  'fundo-clinica-venda', 'fundo-clinica-obra', 'fundo-clinica-festa', 'fundo-clinica-triagem', 'fundo-clinica-tempestade', 'fundo-clinica-reboque', 'fundo-rede-rua', 'fundo-rua-mutirao',
  'fundo-escritorio',
] as const;
export type FundoId = (typeof FUNDOS)[number];

/** Fundo que entra no lugar de outro que não carregou (sem internet, ou pintura que ainda não chegou). */
export function fundoReserva(f: FundoId): FundoId {
  const fora: FundoId[] = [
    'fundo-bairro-chuva', 'fundo-sitio', 'fundo-parque', 'fundo-praca-festa', 'fundo-estrada', 'fundo-quitanda', 'fundo-rio', 'fundo-rede-rua', 'fundo-rua-mutirao',
    'fundo-clinica-venda', 'fundo-clinica-obra', 'fundo-clinica-festa', 'fundo-clinica-triagem', 'fundo-clinica-tempestade', 'fundo-clinica-reboque',
  ];
  if (fora.includes(f)) return 'fundo-bairro';
  return f === 'fundo-padaria' || f === 'fundo-radio' ? 'fundo-sala' : 'fundo-clinica-dentro';
}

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

/** 12500 vira "12.500". */
const moedas = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

export const CAPITULOS: CapituloDef[] = [
  { numero: 1, titulo: 'De casa em casa', resumo: 'Sem clínica, a Fabrine atende os pacientes na casa deles, de carro prateado.', meta: `Atenda ${metaDeAtendimentos(1)} pacientes a domicílio` },
  { numero: 2, titulo: 'A placa de vende-se', resumo: 'O Seu Antônio vende a clínica antiga para quem prometer cuidar dela.', meta: `Junte ${moedas(BALANCE.clinicPrice)} moedas e resolva ${casosDoCapitulo(2).length} casos difíceis` },
  { numero: 3, titulo: 'Mãos à obra', resumo: 'A clínica está caindo aos pedaços. Cada tarefa de reforma deixa ela mais bonita.', meta: `Faça as ${TAREFAS_REFORMA.length} tarefas da reforma` },
  { numero: 4, titulo: 'Portas abertas', resumo: 'A clínica foi inaugurada e a fila dobra a esquina.', meta: `Atenda ${metaDeAtendimentos(4)} pacientes na clínica` },
  { numero: 5, titulo: 'O letreiro do outro lado da rua', resumo: 'A Rede Focinho Nobre abriu bem em frente, com consulta grátis e relógio na parede.', meta: `Atenda ${metaDeAtendimentos(5)} pacientes e traga a rua de volta` },
  { numero: 6, titulo: 'A tosse do bairro', resumo: 'Uma tosse passa de cachorro em cachorro. A Rede fechou as portas e a fila veio para a sua calçada.', meta: `Atenda ${metaDeAtendimentos(6)} pacientes e ache a origem da tosse` },
  { numero: 7, titulo: 'A noite do apagão', resumo: 'O temporal voltou, igual ao daquela noite. E alguém vai bater na porta.', meta: `Atenda ${metaDeAtendimentos(7)} pacientes, com ou sem luz` },
  { numero: 8, titulo: 'Clínica sobre rodas', resumo: 'A ponte caiu e a vila do rio ficou isolada. Se o paciente não chega à clínica, a clínica vai até ele.', meta: `Atenda ${metaDeAtendimentos(8)} pacientes pela estrada e pelo rio` },
  { numero: 9, titulo: 'As medalhas azuis', resumo: 'A Rede quer derrubar o quarteirão. O bairro procura as 999 medalhas para provar o valor da rua.', meta: `Atenda ${metaDeAtendimentos(9)} pacientes e reúna as medalhas` },
  { numero: 10, titulo: 'A rua inteira', resumo: 'A Fabrine passou do limite e a votação está chegando. Agora é a vez de a rua cuidar dela.', meta: `Atenda ${metaDeAtendimentos(10)} pacientes até a votação` },
];

export interface CenaDef {
  semLuz?: boolean; // o cenário aparece no escuro
  id: string;
  fundo: FundoId;
  /** A cena aparece neste capítulo depois de tantos atendimentos nele (pedidos), casos resolvidos nele (casos)
   *  e tarefas de reforma. Sem nada além do capítulo, abre o capítulo. */
  quando: { capitulo: number; reforma?: number; pedidos?: number; casos?: number };
  /** Cena do meio do capítulo: não aparece para quem já passou desse capítulo. */
  nova?: boolean;
  /** Depois desta cena, o tabuleiro passa a mostrar este lugar no alto (da inauguração em diante). */
  lugar?: FundoId;
  falas: Fala[];
}

export const CENAS: CenaDef[] = [
  // ------------------------------------------------ capítulo 1: de casa em casa
  {
    id: 'cena_intro',
    fundo: 'fundo-bairro',
    quando: { capitulo: 1 },
    falas: [
      { quem: 'narrador', texto: 'A Dra. Fabrine acabou de se formar em fisioterapia veterinária. Clínica ela ainda não tem, mas tem uma maleta, o carro prateado que foi da avó e muita vontade.' },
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
    quando: { capitulo: 1, casos: 1, pedidos: 5 },
    falas: [
      { quem: 'narrador', texto: 'No terceiro atendimento do dia, o céu desabou. O carro prateado ficou na ladeira e a maleta foi no colo.' },
      { quem: 'teo', texto: 'Moça! Moça da maleta! A minha coelha se assustou com o trovão e está pulando torto. A senhora atende na chuva?' },
      { quem: 'fabrine', texto: 'Atendo na chuva, no sol e embaixo de toldo. Como ela se chama?' },
      { quem: 'teo', texto: 'Pipoca! E eu sou o Téo. Pode usar o meu guarda-chuva, eu seguro.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Um lugar com teto ia bem, viu, Pipoca. Um dia...' },
    ],
  },
  {
    id: 'cena_padaria',
    nova: true,
    fundo: 'fundo-padaria',
    quando: { capitulo: 1, casos: 2 },
    falas: [
      { quem: 'teo', texto: 'A Pipoca pulou reto! Moça, a senhora tem que conhecer a Marina da padaria. O Fubá dela mora no meio dos pães.' },
      { quem: 'marina', texto: 'No meio não, que a vigilância me fecha! Ele mora na salinha ao lado. Mas ontem subiu na prateleira e despencou no saco de farinha.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Um hamster empanado. Essa é nova para mim.' },
      { quem: 'marina', texto: 'Se a senhora cuidar dele, o café da manhã é por minha conta. Para sempre.' },
    ],
  },
  {
    id: 'cena_ceci',
    nova: true,
    fundo: 'fundo-estrada',
    quando: { capitulo: 1, casos: 3 },
    falas: [
      { quem: 'narrador', texto: 'Na volta para casa, uma moto vermelha encostou ao lado do carro prateado. No baú, em vez de pizza, havia um cachorro.' },
      { quem: 'ceci', texto: 'Doutora! Ceci, entregas rápidas. Achei esse caramelo na estrada. Ele mancou dois quilômetros atrás da minha moto.' },
      { quem: 'fabrine', texto: 'Dois quilômetros mancando? Esse aí escolheu você, Ceci.' },
      { quem: 'ceci', texto: 'Eu não posso ter cachorro. Moro no quarto andar e vivo na rua.' },
      { quem: 'narrador', texto: 'O cachorro deitou a cabeça no capacete dela e suspirou.' },
      { quem: 'ceci', texto: 'Está bem. Só até ele melhorar. Vou chamar de Caramelo.' },
    ],
  },
  {
    id: 'cena_raul',
    nova: true,
    fundo: 'fundo-quitanda',
    quando: { capitulo: 1, casos: 4 },
    falas: [
      { quem: 'raul', texto: 'Se veio vender alguma coisa, a porta de saída é a mesma da entrada.' },
      { quem: 'fabrine', texto: 'Vim ver a Duquesa, Seu Raul. O senhor ligou.' },
      { quem: 'raul', texto: 'Liguei para reclamar. A cachorra não sobe mais na balança, e a freguesia só vem por causa dela. Não acredito nesse negócio de fisioterapia.' },
      { quem: 'fabrine', texto: 'Então vamos fazer assim: se ela subir na balança sozinha, o senhor me paga em banana.' },
      { quem: 'raul', texto: 'Prata ou nanica?' },
      { quem: 'fabrine', texto: 'Prata. É o nome do meu carro.' },
    ],
  },
  {
    id: 'cena_nina',
    nova: true,
    fundo: 'fundo-radio',
    quando: { capitulo: 1, casos: 5 },
    falas: [
      { quem: 'narrador', texto: 'A última casa da estrada tinha uma antena maior que o telhado.' },
      { quem: 'nina', texto: 'Doutora Fabrine! Aqui é a Nina, da Rádio Calçada. A Vinheta, minha gata, parou de miar no intervalo comercial. O bairro inteiro está preocupado.' },
      { quem: 'fabrine', texto: 'Uma gata que trabalha no rádio?' },
      { quem: 'nina', texto: 'Ela é a parte mais ouvida do programa. Se a senhora resolver, eu falo o seu nome no ar todos os dias.' },
    ],
  },
  // ------------------------------------------------ capítulo 2: a placa de vende-se
  {
    id: 'cena_vende_se',
    fundo: 'fundo-clinica-venda',
    quando: { capitulo: 2 },
    falas: [
      { quem: 'narrador', texto: 'De visita em visita, o nome da Dra. Fabrine já corre o bairro inteiro.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Ué, essa clínica antiga está à venda? Passo aqui todo dia e nunca tinha reparado na placa!' },
      { quem: 'antonio', texto: 'Fechei quando me aposentei. Cuidei dos bichos desta rua por quarenta anos, doutora.' },
      { quem: 'antonio', texto: `Só vendo para quem prometer cuidar deles como eu cuidava. Para a senhora, faço por ${moedas(BALANCE.clinicPrice)} moedas.` },
      { quem: 'fabrine', texto: 'Combinado, Seu Antônio! Vou juntar cada moeda dos atendimentos.' },
    ],
  },
  {
    id: 'cena_prata_quebra',
    nova: true,
    fundo: 'fundo-estrada',
    quando: { capitulo: 2, casos: 1 },
    falas: [
      { quem: 'narrador', texto: 'Cinco da tarde, quatro visitas pela frente. Do capô do Prata subiu uma fumacinha branca.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Não, não, não. Hoje não, Prata!' },
      { quem: 'ceci', texto: 'Problema, doutora? Sobe na garupa. A maleta vai no baú e o Caramelo vai no colo.' },
      { quem: 'fabrine', texto: 'E o Prata?' },
      { quem: 'ceci', texto: 'Conheço um mestre de obras que conserta até motor. Ninguém fica na estrada neste bairro.' },
    ],
  },
  {
    id: 'cena_jorge',
    nova: true,
    fundo: 'fundo-bairro',
    quando: { capitulo: 2, casos: 2 },
    falas: [
      { quem: 'jorge', texto: 'Doutora Fabrine? Mestre Jorge. O carro está novo. Quer dizer, está velho, mas anda. A senhora tem um clássico aí.' },
      { quem: 'fabrine', texto: 'Quanto eu lhe devo?' },
      { quem: 'jorge', texto: 'Quando comprar a clínica, me chame para a obra. Ouvi dizer que a porta emperra e o telhado chora.' },
    ],
  },
  // ------------------------------------------------ capítulo 3: mãos à obra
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
    // sem `nova`: quem já passou daqui também conhece o Ramiro e o Toninho, uma vez só (por isso a cena não fala da obra)
    id: 'cena_ramiro',
    fundo: 'fundo-bairro',
    quando: { capitulo: 3, reforma: 1, casos: 1 },
    falas: [
      { quem: 'narrador', texto: 'Uma bandana azul dobrou a esquina em disparada. Atrás dela vinha um corgi. Atrás do corgi, um rapaz de camiseta preta, sem fôlego.' },
      { quem: 'ramiro', texto: 'Toninho, freia! Freia que é a clínica! Oi, amor. Ele sentiu o seu perfume lá do poste e não me esperou.' },
      { quem: 'fabrine', texto: 'Gente, este é o Ramiro, o meu namorado. Ele é programador. E este foguete de perna curta é o Toninho.' },
      { quem: 'ramiro', texto: 'Trabalho em casa, então o Toninho é o meu chefe. Ele late quando a reunião passa do horário.' },
      { quem: 'narrador', texto: 'O mascote da doutora chegou perto, cheirou a bandana e abaixou o peito no chão, com o rabo no alto. O Toninho fez igual.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Olha só, o meu filho fez um amigo! Filho, divide a bolinha com ele.' },
      { quem: 'ramiro', texto: 'Acho que perdi o meu cachorro para a sua calçada. Ele pode ficar brincando aqui? Eu busco à noite. Se ele deixar.' },
    ],
  },
  {
    id: 'cena_bia',
    nova: true,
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
    nova: true,
    fundo: 'fundo-clinica-obra',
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
    id: 'cena_vistoria',
    nova: true,
    fundo: 'fundo-clinica-obra',
    quando: { capitulo: 3, reforma: 6 },
    falas: [
      { quem: 'helena', texto: 'Helena, vigilância sanitária. Vim medir rampa, ralo, piso e corrimão. Não aceito café durante a vistoria.' },
      { quem: 'jorge', texto: 'Pode medir duas vezes, dona Helena.' },
      { quem: 'helena', texto: 'Eu sempre meço três.' },
      { quem: 'narrador', texto: 'Uma hora depois, ela fechou a prancheta e aceitou o café.' },
    ],
  },
  // ------------------------------------------------ capítulo 4: portas abertas
  {
    id: 'cena_inauguracao',
    fundo: 'fundo-clinica-festa',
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
    quando: { capitulo: 4, casos: 1 },
    falas: [
      { quem: 'narrador', texto: 'Primeira noite de plantão. Chuva na janela, chá na caneca e um barulhinho na porta.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Uma caixa de papelão? E está se mexendo...' },
      { quem: 'fabrine', texto: 'Oi, pequeno. Está frio aí fora, não é? Aqui dentro tem manta, e a manta tem dono novo.' },
      { quem: 'narrador', texto: 'Às seis da manhã, a Bia encontrou os dois dormindo na mesma poltrona.' },
    ],
  },
  {
    id: 'cena_bugs',
    nova: true,
    fundo: 'fundo-escritorio',
    quando: { capitulo: 4, casos: 1, pedidos: 14 },
    falas: [
      { quem: 'narrador', texto: 'Na folga do almoço, a doutora levou um pão da Marina para o Ramiro. Ele não piscava fazia uns vinte minutos.' },
      { quem: 'ramiro', texto: 'O sistema de agendamento da clínica ficou lindo. Só tem um problema: ele marcou banho para um peixe.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Isso é um bug, não é? Me mostra onde dói. Quer dizer, onde erra.' },
      { quem: 'ramiro', texto: 'Aqui, aqui e em tudo aqui. Você examina e eu trato?' },
      { quem: 'fabrine', texto: 'Paciente difícil, mas eu já atendi hamster empanado. Bora caçar esses bichos.' },
    ],
  },
  {
    id: 'cena_fisio',
    nova: true,
    fundo: 'fundo-fisio',
    lugar: 'fundo-fisio',
    quando: { capitulo: 4, casos: 2 },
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
    quando: { capitulo: 4, casos: 3 },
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
    quando: { capitulo: 4, casos: 3, pedidos: 36 },
    falas: [
      { quem: 'narrador', texto: 'O bairro fechou a rua. Bandeirinhas, luzes e uma faixa: um ano de clínica.' },
      { quem: 'antonio', texto: 'Doutora, trouxe um presente. Um caderno novo. O meu a senhora já encheu.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Seu Antônio... eu nem vi as páginas acabarem.' },
      { quem: 'bia', texto: 'Discurso! Discurso!' },
      { quem: 'fabrine', texto: 'Só uma coisa: eu achei que vinha cuidar dos bichos da rua. Foi a rua que cuidou de mim.' },
    ],
  },
  // ------------------------------------------------ capítulo 5: o letreiro do outro lado da rua
  {
    id: 'cena_letreiro',
    fundo: 'fundo-rede-rua',
    lugar: 'fundo-clinica-dentro',
    quando: { capitulo: 5 },
    falas: [
      { quem: 'narrador', texto: 'As bandeirinhas da festa ainda estavam penduradas quando um caminhão parou do outro lado da rua e descarregou um letreiro enorme.' },
      { quem: 'bia', texto: 'Rede Focinho Nobre. Doze unidades. Doutora, isso é uma clínica. Em frente à nossa clínica.' },
      { quem: 'vitor', texto: 'Fabrine! Vítor, da faculdade, lembra? Hoje eu coordeno a Rede. Vamos ser vizinhos.' },
      { quem: 'fabrine', texto: 'Que surpresa, Vítor. E como é lá?' },
      { quem: 'vitor', texto: 'Eficiente. Cinco minutos por paciente, no relógio. Tenho uma vaga para você, se quiser atravessar a rua.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Cinco minutos? Eu levo cinco minutos só para o paciente confiar em mim.' },
    ],
  },
  {
    id: 'cena_rede_abre',
    nova: true,
    fundo: 'fundo-rede',
    quando: { capitulo: 5, pedidos: 5 },
    falas: [
      { quem: 'vitor', texto: 'Consulta grátis no primeiro mês, brinde na saída e cinco minutos cravados no relógio. Sejam bem-vindos!' },
      { quem: 'narrador', texto: 'Na manhã seguinte, a recepção da Dra. Fabrine amanheceu vazia. Só o Pingo apareceu, e era para dormir.' },
      { quem: 'bia', texto: 'Doutora, desmarcaram sete. SETE.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'A gente não ganha deles na pressa, Bia. Ganha no cuidado. Liga para cada um e pergunta como o bichinho está.' },
    ],
  },
  {
    id: 'cena_medalha',
    nova: true,
    fundo: 'fundo-consultorio',
    quando: { capitulo: 5, casos: 1 },
    falas: [
      { quem: 'lurdes', texto: 'Achei a coleira antiga do Biscoito, o avô do Pingo, e pus nele. Ficou chique, não ficou?' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Que medalhinha linda! Azul, com uma estrela e um número: 212. De onde veio?' },
      { quem: 'lurdes', texto: 'O Seu Antônio dava uma para cada paciente. Dizia que bicho cuidado vira estrela do bairro.' },
      { quem: 'antonio', texto: 'Quarenta anos, novecentas e noventa e nove medalhas. Parei uma antes da número mil.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Por que o senhor parou?' },
      { quem: 'antonio', texto: 'Está ficando tarde, doutora. A Estrela não gosta de jantar sozinha.' },
    ],
  },
  {
    id: 'cena_volta',
    nova: true,
    fundo: 'fundo-clinica-dentro',
    quando: { capitulo: 5, casos: 2 },
    falas: [
      { quem: 'marina', texto: 'Em cinco minutos ninguém reparou que o Fubá estava com a bochecha inchada. A senhora reparou na porta.' },
      { quem: 'raul', texto: 'A Duquesa ganhou um brinde lá. Uma caneta. Para que uma cachorra quer uma caneta?' },
      { quem: 'fabrine', texto: 'Sejam bem-vindos de volta. Os dois. Os quatro.' },
    ],
  },
  {
    id: 'cena_codigo',
    nova: true,
    fundo: 'fundo-parque',
    quando: { capitulo: 5, casos: 2, pedidos: 20 },
    falas: [
      { quem: 'ramiro', texto: 'Computador é igual ao Toninho: faz exatamente o que a gente pede. O problema é o que a gente pede.' },
      { quem: 'fabrine', texto: 'Toninho, frente, frente, vira, pula a poça e pega o osso.' },
      { quem: 'narrador', texto: 'Ele foi para a frente, para a frente, virou, pulou a poça e pegou o osso. Depois voltou e pegou o sanduíche do Ramiro.' },
      { quem: 'ramiro', texto: 'Essa última linha eu não escrevi.' },
      { quem: 'fabrine', texto: 'Fui eu. Baixinho.' },
    ],
  },
  {
    id: 'cena_pista_vitor',
    nova: true,
    fundo: 'fundo-padaria',
    quando: { capitulo: 5, casos: 2, pedidos: 26 },
    falas: [
      { quem: 'marina', texto: 'Doutora, posso dizer uma coisa? O rapaz da Rede comprava sonho aqui quando era pequeno. Vinha de mãos dadas com o avô.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'O Vítor? Ele é daqui?' },
      { quem: 'marina', texto: 'Ih. Acho que falei demais. Leva um sonho.' },
    ],
  },
  {
    id: 'cena_pagina_rasgada',
    nova: true,
    fundo: 'fundo-clinica-dentro',
    quando: { capitulo: 5, casos: 3 },
    falas: [
      { quem: 'bia', texto: 'Doutora, eu estava passando o caderno do Seu Antônio a limpo. Olha aqui, entre a última ficha e a primeira página em branco.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Falta uma folha. Foi arrancada.' },
      { quem: 'bia', texto: 'O paciente 999 está aqui. O número mil não está em lugar nenhum.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Vamos esperar, Bia. Quando ele quiser contar, ele conta.' },
    ],
  },
  {
    id: 'cena_otavia',
    nova: true,
    fundo: 'fundo-consultorio',
    quando: { capitulo: 5, casos: 3, pedidos: 35 },
    falas: [
      { quem: 'narrador', texto: 'No fim do expediente, uma senhora de casaco lilás entrou sem marcar hora e sem trazer bicho nenhum.' },
      { quem: 'otavia', texto: 'Otávia Nobre. Sou dona do prédio aí da frente e de outros onze. Queria ver de perto quem está me dando trabalho.' },
      { quem: 'fabrine', texto: 'Fique à vontade. Quer um café? O sonho é da Marina.' },
      { quem: 'otavia', texto: 'Trinta minutos por consulta. A senhora sabe que essa conta não fecha.' },
      { quem: 'fabrine', texto: 'Fecha, sim. Só que o que sobra não aparece na planilha.' },
      { quem: 'narrador', texto: 'Ela parou diante das medalhas azuis na parede. Procurou alguma coisa entre os números, por um instante, e saiu sem tomar o café.' },
    ],
  },
  // ------------------------------------------------ capítulo 6: a tosse do bairro
  {
    id: 'cena_gripe',
    fundo: 'fundo-consultorio',
    lugar: 'fundo-consultorio',
    quando: { capitulo: 6 },
    falas: [
      { quem: 'helena', texto: 'Doutora, é sério. Uma tosse forte está passando de cachorro em cachorro. A Rede fechou as portas para não pegar mal.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Fechou? E os pacientes deles?' },
      { quem: 'helena', texto: 'Estão na sua calçada.' },
      { quem: 'fabrine', texto: 'Bia, separa a sala dois só para quem está tossindo. Ceci, preciso de remédio de três cidades. Mestre Jorge, dá para fazer um toldo até a noite?' },
      { quem: 'ceci', texto: 'A moto já está ligada.' },
    ],
  },
  {
    id: 'cena_radio',
    nova: true,
    fundo: 'fundo-radio',
    quando: { capitulo: 6, pedidos: 5 },
    falas: [
      { quem: 'nina', texto: 'Bom dia, bairro! Aqui é a Nina, na Rádio Calçada. Hoje eu estou com a doutora mais ocupada da cidade. É para entrar em pânico?' },
      { quem: 'fabrine', texto: 'É para lavar as vasilhas, evitar juntar a cachorrada e me ligar se a tosse durar mais de um dia. Pânico não cura nada.' },
      { quem: 'nina', texto: 'Ouviram? Vasilha limpa e cabeça fria. E quem espalhou que é culpa dos gatos, a Estrela pediu direito de resposta.' },
    ],
  },
  {
    id: 'cena_toldo',
    nova: true,
    fundo: 'fundo-clinica-triagem',
    quando: { capitulo: 6, casos: 1 },
    falas: [
      { quem: 'jorge', texto: 'Toldo de pé, banco para vinte e uma placa de "tosse para a esquerda". Só não me peça para rimar.' },
      { quem: 'marina', texto: 'Trouxe pão para a fila. E para os donos também.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Olha isso, Bia. Ninguém chamou, e veio todo mundo.' },
    ],
  },
  {
    id: 'cena_caixa_remedio',
    nova: true,
    fundo: 'fundo-estrada',
    quando: { capitulo: 6, casos: 1, pedidos: 14 },
    falas: [
      { quem: 'ceci', texto: 'Doutora, o remédio acabou nas três cidades. Alguém comprou tudo antes de mim.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Tudo? Quem compra remédio para um bairro inteiro?' },
      { quem: 'ceci', texto: 'Aí é que está. Quando voltei para a moto, tinha uma caixa cheia dele amarrada no meu baú. Sem bilhete.' },
      { quem: 'ceci', texto: 'Só um cheiro de perfume caro e uma caneta de brinde esquecida.' },
    ],
  },
  {
    id: 'cena_mapa',
    nova: true,
    fundo: 'fundo-clinica-dentro',
    quando: { capitulo: 6, casos: 2 },
    falas: [
      { quem: 'teo', texto: 'Tia, eu marquei no mapa a casa de cada cachorro que tossiu. Vermelho é tosse forte. Azul é tosse de charme.' },
      { quem: 'bia', texto: 'Está mais organizado que o meu trabalho da faculdade.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Os pontos fazem uma roda, Téo. E no meio da roda tem...' },
      { quem: 'teo', texto: 'A praça!' },
    ],
  },
  {
    id: 'cena_bebedouro',
    nova: true,
    fundo: 'fundo-parque',
    quando: { capitulo: 6, casos: 3 },
    falas: [
      { quem: 'helena', texto: 'Confirmado. O bebedouro dos cachorros na praça. Água parada, e o bairro inteiro bebendo do mesmo lugar.' },
      { quem: 'jorge', texto: 'Troco a peça hoje. Água corrente, ralo novo e tampa que focinho abre sozinho.' },
      { quem: 'teo', texto: 'Então eu sou detetive?' },
      { quem: 'helena', texto: 'É coisa melhor. É alguém que anotou direito.' },
    ],
  },
  {
    id: 'cena_cansaco',
    nova: true,
    fundo: 'fundo-clinica-noite',
    quando: { capitulo: 6, casos: 3, pedidos: 35 },
    falas: [
      { quem: 'bia', texto: 'Doutora, são duas da manhã. A senhora dormiu ontem?' },
      { quem: 'fabrine', texto: 'Dormi. Encostei a testa no armário e fechei os olhos uns minutos.' },
      { quem: 'bia', texto: 'Isso não é dormir. Isso é cair em pé.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Quando a tosse passar eu descanso. Prometo.' },
      { quem: 'narrador', texto: 'A Bia anotou a promessa no caderno, com data e hora.' },
    ],
  },
  // ------------------------------------------------ capítulo 7: a noite do apagão
  {
    id: 'cena_calmaria',
    fundo: 'fundo-bairro',
    lugar: 'fundo-clinica-noite',
    quando: { capitulo: 7 },
    falas: [
      { quem: 'narrador', texto: 'A última tosse foi embora numa terça-feira. Na quarta, o céu ficou da cor de chumbo.' },
      { quem: 'antonio', texto: 'Está com o mesmo cheiro daquela noite. Meu joelho não erra temporal.' },
      { quem: 'fabrine', texto: 'Desta vez a gente tem gerador, Seu Antônio.' },
      { quem: 'antonio', texto: 'Eu também achava que tinha tudo de que precisava, doutora.' },
    ],
  },
  {
    id: 'cena_gerador',
    nova: true,
    fundo: 'fundo-clinica-tempestade',
    quando: { capitulo: 7, pedidos: 6 },
    falas: [
      { quem: 'jorge', texto: 'Gerador testado. Pega na segunda puxada.' },
      { quem: 'fabrine', texto: 'E se não pegar?' },
      { quem: 'jorge', texto: 'Aí a senhora faz o que o povo faz aqui desde sempre. Grita que alguém vem.' },
    ],
  },
  {
    id: 'cena_trovao',
    nova: true,
    fundo: 'fundo-sitio',
    quando: { capitulo: 7, casos: 1 },
    falas: [
      { quem: 'antonio', texto: 'A senhora viu a folha que falta e nunca perguntou. Então eu conto.' },
      { quem: 'antonio', texto: 'Era uma noite de temporal. O cachorro se chamava Trovão. A luz caiu no meio da cirurgia e eu não tinha gerador. Não consegui.' },
      { quem: 'antonio', texto: 'O dono dele tinha nove anos. Era o meu neto. O Vítor.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'O Vítor da Rede é seu neto...' },
      { quem: 'antonio', texto: 'Ele arrancou a folha e eu fechei as portas. Para todo mundo, eu disse que era aposentadoria. A medalha número mil era para o Trovão. Está comigo até hoje.' },
      { quem: 'fabrine', texto: 'Então esta porta vai ficar aberta, Seu Antônio. Para ele também.' },
    ],
  },
  {
    id: 'cena_sob_a_chuva',
    nova: true,
    fundo: 'fundo-bairro-chuva',
    quando: { capitulo: 7, casos: 1, pedidos: 15 },
    falas: [
      { quem: 'narrador', texto: 'Do outro lado da rua, o letreiro da Rede piscou e apagou. Alguém de gravata ficou parado na chuva, olhando a janela acesa da clínica.' },
      { quem: 'teo', texto: 'Tia, é o moço da gravata! Ele para na esquina toda noite e fica olhando para cá.' },
      { quem: 'fabrine', texto: 'Leva um guarda-chuva para ele, Téo. E não pergunta nada.' },
      { quem: 'narrador', texto: 'O guarda-chuva voltou no dia seguinte, seco, dobrado e com uma caixa de bombons.' },
    ],
  },
  {
    id: 'cena_apagao',
    nova: true,
    fundo: 'fundo-clinica-noite',
    quando: { capitulo: 7, casos: 2 },
    falas: [
      { quem: 'narrador', texto: 'O pior do temporal chegou às onze da noite. Alguém esmurrou a porta.' },
      { quem: 'vitor', texto: 'Fabrine, por favor. Foi na avenida, um carro não parou. A nossa unidade está fechada e eu... a minha mão não para de tremer.' },
      { quem: 'fabrine', texto: 'Entra. Como ele se chama?' },
      { quem: 'vitor', texto: 'Não sei. Relâmpago. Ele se chama Relâmpago.' },
      { quem: 'narrador', texto: 'Então a luz caiu na rua inteira. E o gerador novo engasgou.' },
      { quem: 'jorge', texto: 'Os postes não, dona doutora! Aqueles do Grande Apagão eu deixei novos. Desta vez foi raio, e dos bravos.' },
      { quem: 'antonio', texto: 'Não. De novo, não.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'O Prata! Ceci, encosta o carro na janela e acende o farol!' },
    ],
  },
  {
    id: 'cena_farol',
    nova: true,
    fundo: 'fundo-clinica-noite',
    quando: { capitulo: 7, casos: 3 },
    falas: [
      { quem: 'narrador', texto: 'Às quatro da manhã, sob os faróis de um carro velho e prateado, um coração bateu firme de novo.' },
      { quem: 'vitor', texto: 'Vô... o senhor segurou a lanterna o tempo todo.' },
      { quem: 'antonio', texto: 'Eu devia ter segurado a sua mão naquela outra noite também. Me desculpe, menino.' },
      { quem: 'vitor', texto: 'Fui eu que escolhi o ponto do outro lado da rua. Eu só queria que este lugar parasse de existir.' },
      { quem: 'bia', texto: 'E a caixa com o filhote, no primeiro plantão? E o remédio no baú da Ceci?' },
      { quem: 'vitor', texto: 'Isso também fui eu.' },
      { quem: 'fabrine', texto: 'Vai para casa dormir, Vítor. Amanhã ele precisa de você às oito.' },
    ],
  },
  {
    id: 'cena_memoria',
    nova: true,
    fundo: 'fundo-escritorio',
    quando: { capitulo: 7, casos: 3, pedidos: 26 },
    falas: [
      { quem: 'narrador', texto: 'A luz voltou. O computador do Ramiro, mais ou menos.' },
      { quem: 'ramiro', texto: 'As fichas dos pacientes estão salvas, eu fiz cópia de tudo. Mas a memória encheu, e agora ele abre uma janela e fecha os olhos.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'O que é que tem tanto aí dentro?' },
      { quem: 'ramiro', texto: 'Quatro mil fotos do Toninho dormindo.' },
      { quem: 'fabrine', texto: 'Essas ficam. O resto a gente arruma, uma linha por vez.' },
    ],
  },
  {
    id: 'cena_demissao',
    nova: true,
    fundo: 'fundo-rede',
    quando: { capitulo: 7, casos: 3, pedidos: 33 },
    falas: [
      { quem: 'otavia', texto: 'Você faltou a três reuniões para sentar no chão ao lado de um cachorro sem dono.' },
      { quem: 'vitor', texto: 'Ele tem dono. Sou eu. E eu vim entregar o crachá.' },
      { quem: 'otavia', texto: 'Vai trocar doze unidades por uma casinha com goteira?' },
      { quem: 'vitor', texto: 'A goteira eles já consertaram.' },
    ],
  },
  // ------------------------------------------------ capítulo 8: clínica sobre rodas
  {
    id: 'cena_ponte',
    fundo: 'fundo-rio',
    lugar: 'fundo-rio',
    quando: { capitulo: 8 },
    falas: [
      { quem: 'narrador', texto: 'O temporal levou a ponte. Do outro lado do rio, trinta famílias e os bichos delas ficaram sem estrada.' },
      { quem: 'zeca', texto: 'Doutora? Zeca, barqueiro. Atravessei para comprar vela e me disseram que a senhora não sabe dizer não.' },
      { quem: 'fabrine', texto: 'Eu sei. Só não uso muito. O que está acontecendo por lá?' },
      { quem: 'zeca', texto: 'Bicho machucado da enchente, e o veterinário mais perto fica a seis horas de barco. Quer dizer, ficava.' },
      { quem: 'fabrine', texto: 'Mestre Jorge, dá para pôr uma clínica inteira atrás do Prata?' },
    ],
  },
  {
    id: 'cena_reboque',
    nova: true,
    fundo: 'fundo-clinica-reboque',
    quando: { capitulo: 8, pedidos: 5 },
    falas: [
      { quem: 'jorge', texto: 'Um reboque, duas gavetas, uma maca que dobra e um toldo que abre. Pesa menos que a teimosia da doutora.' },
      { quem: 'vitor', texto: 'E eu, faço o quê?' },
      { quem: 'bia', texto: 'Novato carrega a caixa. Eu carreguei a minha por um ano.' },
      { quem: 'narrador', texto: 'O doutor Vítor tirou a gravata, dobrou, guardou no bolso e pegou a caixa.' },
    ],
  },
  {
    id: 'cena_sem_relogio',
    nova: true,
    fundo: 'fundo-rio',
    quando: { capitulo: 8, casos: 1 },
    falas: [
      { quem: 'vitor', texto: 'Fabrine, estou há quarenta minutos com o mesmo cachorro e ainda não descobri por que ele não come.' },
      { quem: 'fabrine', texto: 'E o que você já descobriu?' },
      { quem: 'vitor', texto: 'Que ele dorme com o barulho do rio. Que tem medo de botas. Que a dona dele viajou na semana da enchente.' },
      { quem: 'fabrine', texto: 'Então você já descobriu. Ele está com saudade.' },
      { quem: 'narrador', texto: 'O doutor Vítor olhou para o pulso. Fazia três dias que tinha esquecido o relógio.' },
    ],
  },
  {
    id: 'cena_foto',
    nova: true,
    fundo: 'fundo-rio',
    quando: { capitulo: 8, casos: 2 },
    falas: [
      { quem: 'zeca', texto: 'A senhora parece demais com a moça da foto que a minha mãe guardava. Vem ver.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Este é o Seu Antônio, novinho! E do lado dele... essa é a minha avó. A Dona Alzira!' },
      { quem: 'zeca', texto: 'Os dois vinham aqui no tempo da outra enchente. Num carro prateado, com uma gata no banco da frente.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'A minha avó nunca me contou que tinha feito isso.' },
    ],
  },
  {
    id: 'cena_conta_avo',
    nova: true,
    fundo: 'fundo-sitio',
    quando: { capitulo: 8, casos: 2, pedidos: 28 },
    falas: [
      { quem: 'antonio', texto: 'A Alzira dirigia e eu atendia. Quem me ensinou a não olhar o relógio foi ela.' },
      { quem: 'fabrine', texto: 'Por que o senhor não me disse logo no primeiro dia?' },
      { quem: 'antonio', texto: 'A senhora parou na frente da clínica com aquele carro. Eu achei que estava vendo coisa. Depois fiquei com medo de parar de ver.' },
    ],
  },
  {
    id: 'cena_ponte_nova',
    nova: true,
    fundo: 'fundo-rio',
    quando: { capitulo: 8, casos: 3 },
    falas: [
      { quem: 'jorge', texto: 'Ponte de pé! Provisória, viu? Neste país, isso quer dizer uns quarenta anos.' },
      { quem: 'zeca', texto: 'A vila mandou peixe, farinha e duas medalhas azuis que estavam na capela. A de número 30 e a de número 31.' },
      { quem: 'fabrine', texto: 'Eu volto toda primeira segunda-feira do mês, Zeca.' },
      { quem: 'zeca', texto: 'Eu sei. Já pintei uma vaga para o Prata.' },
    ],
  },
  // ------------------------------------------------ capítulo 9: as medalhas azuis
  {
    id: 'cena_votacao_marcada',
    fundo: 'fundo-clinica-dentro',
    lugar: 'fundo-clinica-dentro',
    quando: { capitulo: 9 },
    falas: [
      { quem: 'vitor', texto: 'A Otávia levou um projeto para a Câmara. Um estacionamento de três andares. Ela quer o quarteirão inteiro.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'O quarteirão? A padaria, a quitanda, o prédio da Ceci?' },
      { quem: 'helena', texto: 'A votação é daqui a dois meses. Dá para barrar se o bairro provar que este lugar tem valor histórico.' },
      { quem: 'teo', texto: 'Valor histórico tipo... novecentas e noventa e nove medalhas?' },
      { quem: 'fabrine', texto: 'Téo, você é um gênio. Vamos achar todas.' },
    ],
  },
  {
    id: 'cena_campanha',
    nova: true,
    fundo: 'fundo-radio',
    quando: { capitulo: 9, pedidos: 5 },
    falas: [
      { quem: 'nina', texto: 'Atenção, bairro! Procura-se medalha azul, com estrela e número. Vale gaveta, vale fundo de baú, vale coleira de bicho que já virou saudade.' },
      { quem: 'teo', texto: 'E tem que contar a história junto! É a parte mais importante.' },
      { quem: 'nina', texto: 'O historiador falou. As linhas estão abertas e o meu lenço também.' },
    ],
  },
  {
    id: 'cena_medalhas',
    nova: true,
    fundo: 'fundo-quitanda',
    quando: { capitulo: 9, casos: 1 },
    falas: [
      { quem: 'raul', texto: 'Quem trouxer medalha azul leva uma dúzia de laranja. Não é bondade, é estoque parado.' },
      { quem: 'ceci', texto: 'Passei em quarenta casas hoje. Cada medalha vem com uma história. Tem gente que chora no portão.' },
      { quem: 'bia', texto: 'Estou anotando tudo. O caderno do Seu Antônio virou o livro mais importante do bairro.' },
    ],
  },
  {
    id: 'cena_site',
    nova: true,
    fundo: 'fundo-escritorio',
    quando: { capitulo: 9, casos: 1, pedidos: 14 },
    falas: [
      { quem: 'ramiro', texto: 'Pronto: um site para as medalhas. Cada pessoa manda a foto, o número e a história do bicho. Publiquei às nove.' },
      { quem: 'fabrine', texto: 'E como está indo?' },
      { quem: 'ramiro', texto: 'A Nina falou no rádio às nove e dois. Às nove e três, a internet do bairro inteiro ajoelhou.' },
      { quem: 'teo', texto: 'Tem história de cachorro indo parar na pasta das receitas!' },
      { quem: 'fabrine', texto: 'Então cada um segura um cabo. Nenhuma dessas histórias vai se perder no caminho.' },
    ],
  },
  {
    id: 'cena_cheque',
    nova: true,
    fundo: 'fundo-padaria',
    quando: { capitulo: 9, casos: 2 },
    falas: [
      { quem: 'narrador', texto: 'Uma carta da Rede chegou para cada comerciante da rua, com um cheque dentro.' },
      { quem: 'marina', texto: 'É mais do que eu ganho em cinco anos de pão. Eu pensei nisso a noite toda, doutora.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Eu entendo, Marina. De verdade. Ninguém aqui vai julgar você.' },
      { quem: 'marina', texto: 'Aí o Fubá roeu o cheque. Considerei uma opinião técnica.' },
    ],
  },
  {
    id: 'cena_raul_balanca',
    nova: true,
    fundo: 'fundo-quitanda',
    quando: { capitulo: 9, casos: 2, pedidos: 28 },
    falas: [
      { quem: 'raul', texto: 'O meu aluguel vence amanhã e o dono do ponto quer aceitar a proposta da Rede. Não conta para ninguém.' },
      { quem: 'fabrine', texto: 'Seu Raul, a rua inteira compra fiado no seu caderninho há trinta anos.' },
      { quem: 'raul', texto: 'E daí?' },
      { quem: 'narrador', texto: 'Daí que, na manhã seguinte, a fila para pagar o fiado virou a esquina. A Duquesa cobrou de um por um, sentada na balança.' },
    ],
  },
  {
    id: 'cena_997',
    nova: true,
    fundo: 'fundo-clinica-dentro',
    quando: { capitulo: 9, casos: 3 },
    falas: [
      { quem: 'teo', texto: 'Novecentas e noventa e sete! Contei quatro vezes. Faltam duas: a número 1 e a 412.' },
      { quem: 'antonio', texto: 'A número 1 era da minha primeira paciente. A 412... era de um vira-lata chamado Duque. A dona era uma menina que nunca sorria.' },
      { quem: 'vitor', texto: 'Vô, como era o nome da menina?' },
      { quem: 'antonio', texto: 'Isso eu anotei. Mas a tinta dessa linha borrou. Parece que alguém chorou em cima.' },
    ],
  },
  // ------------------------------------------------ capítulo 10: a rua inteira
  {
    id: 'cena_queda',
    fundo: 'fundo-consultorio',
    lugar: 'fundo-clinica-dentro',
    quando: { capitulo: 10 },
    falas: [
      { quem: 'narrador', texto: 'Eram trinta e sete pacientes, duas reuniões e nenhuma hora de sono. A Fabrine foi pegar o Pingo no colo, e o pulso falhou.' },
      { quem: 'lurdes', texto: 'Doutora! O Pingo está bem, ele caiu na almofada. A senhora é que está branca!' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Eu só preciso sentar um minutinho...' },
      { quem: 'narrador', texto: 'Ela não sentou. Caiu.' },
      { quem: 'bia', texto: 'Dia 14, duas da manhã: "quando a tosse passar eu descanso, prometo". Está anotado, doutora. Agora vai cumprir.' },
    ],
  },
  {
    id: 'cena_paciente',
    nova: true,
    fundo: 'fundo-sala',
    quando: { capitulo: 10, pedidos: 5 },
    falas: [
      { quem: 'lurdes', texto: 'Repouso, sopa e pulso enfaixado. E nem adianta olhar para a maleta, que eu escondi.' },
      { quem: 'fabrine', texto: 'Dona Lurdes, tem gente me esperando.' },
      { quem: 'lurdes', texto: 'Tem. E eles vão esperar a senhora ficar boa. Foi a senhora mesma que me ensinou: calma, que com fisioterapia e carinho ele volta a correr.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Isso eu falei do Pingo.' },
      { quem: 'lurdes', texto: 'E eu estou falando da senhora.' },
    ],
  },
  {
    id: 'cena_bia_chefe',
    nova: true,
    fundo: 'fundo-clinica-dentro',
    quando: { capitulo: 10, casos: 1 },
    falas: [
      { quem: 'bia', texto: 'Muito bem. Vítor na sala um, Seu Antônio na sala dois, Ceci nos remédios. Se alguém olhar para o relógio, lava a piscina.' },
      { quem: 'vitor', texto: 'Ela aprendeu isso com quem?' },
      { quem: 'antonio', texto: 'Com a doutora. Que aprendeu com a avó. É hereditário nesta rua, mesmo para quem não é parente.' },
    ],
  },
  {
    id: 'cena_repouso',
    nova: true,
    fundo: 'fundo-sala',
    quando: { capitulo: 10, casos: 1, pedidos: 14 },
    falas: [
      { quem: 'ramiro', texto: 'Trouxe sopa. Fui eu que fiz, então trouxe também o telefone da Marina, por garantia.' },
      { quem: 'fabrine', texto: 'Você não tinha uma entrega hoje?' },
      { quem: 'ramiro', texto: 'Tinha. É esta. Você passou o ano consertando o meu código, a minha postura e o meu cachorro. Hoje a plantonista descansa.' },
      { quem: 'narrador', texto: 'O Toninho subiu num lado do sofá. O mascote subiu no outro. Ninguém mais conseguiu sair dali.' },
      { quem: 'fabrine', texto: 'Está bem. Meu filho, chega para lá. Toninho, para cá. Cabe todo mundo.' },
    ],
  },
  {
    id: 'cena_proposta_final',
    nova: true,
    fundo: 'fundo-sala',
    quando: { capitulo: 10, casos: 2 },
    falas: [
      { quem: 'otavia', texto: 'Trouxe flores. E um contrato. Chefia das doze unidades, com o horário que a senhora quiser.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'A senhora quer derrubar a minha rua e me contratar no mesmo dia?' },
      { quem: 'otavia', texto: 'Quero parar de perder para a senhora. É diferente.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Dona Otávia, a senhora já teve cachorro?' },
      { quem: 'narrador', texto: 'A Otávia arrumou as flores no vaso, uma por uma, até não ter mais o que arrumar.' },
      { quem: 'otavia', texto: 'Pense na proposta.' },
    ],
  },
  {
    id: 'cena_exame',
    nova: true,
    fundo: 'fundo-fisio',
    quando: { capitulo: 10, casos: 2, pedidos: 26 },
    falas: [
      { quem: 'teo', texto: 'Tia, eu montei um circuito para a sua mão. Primeiro aperta a bolinha, depois faz carinho na Pipoca. Dez vezes.' },
      { quem: 'fabrine', texto: 'Carinho na Pipoca é exercício?' },
      { quem: 'teo', texto: 'É o mais importante. Foi a senhora que disse que ninguém pode perceber que está fazendo exercício.' },
      { quem: 'bia', texto: 'E eu passei na última prova! Sou veterinária! Quer dizer, falta o diploma. E a festa. E dormir.' },
    ],
  },
  {
    id: 'cena_resposta',
    nova: true,
    fundo: 'fundo-clinica-dentro',
    quando: { capitulo: 10, casos: 3 },
    falas: [
      { quem: 'narrador', texto: 'A Fabrine voltou numa segunda-feira, com o pulso firme. A clínica estava cheia, funcionando, e ninguém tinha percebido a porta abrir.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Eles não precisam de mim.' },
      { quem: 'antonio', texto: 'Precisam. Só não precisam que a senhora faça tudo sozinha. Eu levei trinta anos para aprender a diferença.' },
      { quem: 'fabrine', texto: 'Então está decidido. Uma folga por semana para todo mundo. E a resposta para a Rede é não.' },
    ],
  },
  {
    id: 'cena_semana',
    nova: true,
    fundo: 'fundo-bairro',
    quando: { capitulo: 10, casos: 3, pedidos: 36 },
    falas: [
      { quem: 'nina', texto: 'Bairro, falta uma semana! Quem vai falar na Câmara se inscreve comigo. Já temos cento e onze nomes.' },
      { quem: 'raul', texto: 'Cento e doze. Põe a Duquesa.' },
      { quem: 'helena', texto: 'Terminei a última vistoria. Alicerce original, telhado recuperado e utilidade pública comprovada. Em vinte anos, é o meu primeiro dez.' },
      { quem: 'fabrine', texto: 'Então só faltam duas medalhas e um milagre.' },
    ],
  },
  {
    id: 'cena_mutirao',
    nova: true,
    fundo: 'fundo-rua-mutirao',
    quando: { capitulo: 10, casos: 4 },
    falas: [
      { quem: 'jorge', texto: 'Pintura da rua inteira em um dia. Cada um traz um pincel e uma desculpa para ficar até o fim.' },
      { quem: 'zeca', texto: 'A vila do rio veio de barco! Trouxemos trinta pessoas, peixe e uma sanfona.' },
      { quem: 'ceci', texto: 'E o Caramelo já deixou a pata dele na calçada nova. Cimento fresco. Desculpa.' },
      { quem: 'jorge', texto: 'Deixa. Agora é patrimônio.' },
    ],
  },
  {
    id: 'cena_otavia_noite',
    nova: true,
    fundo: 'fundo-clinica-noite',
    quando: { capitulo: 10, casos: 4, pedidos: 46 },
    falas: [
      { quem: 'narrador', texto: 'Tarde da noite, a Fabrine viu luz do outro lado da rua. A Otávia estava sozinha na recepção da Rede, com alguma coisa azul fechada na mão.' },
      { quem: 'fabrine', humor: 'pensativa', texto: 'Dona Otávia? Está tudo bem?' },
      { quem: 'otavia', texto: 'A senhora me perguntou se eu já tive cachorro. A resposta é uma vez.' },
      { quem: 'narrador', texto: 'Ela apagou a luz antes que a Fabrine pudesse atravessar.' },
    ],
  },
  {
    id: 'cena_numero_um',
    nova: true,
    fundo: 'fundo-estrada',
    quando: { capitulo: 10, casos: 5 },
    falas: [
      { quem: 'narrador', texto: 'Na véspera da votação, o Prata não pegou. A Fabrine procurou a chave reserva no porta-luvas, embaixo dos mapas da avó.' },
      { quem: 'fabrine', humor: 'surpresa', texto: 'Uma medalha azul... número 1. "Prata, gatinha da Dona Alzira." Era a gata da minha avó!' },
      { quem: 'fabrine', texto: 'Então foi daí que veio o seu nome, meu velho.' },
      { quem: 'narrador', texto: 'O Prata pegou de primeira.' },
    ],
  },
  {
    id: 'cena_votacao',
    nova: true,
    fundo: 'fundo-camara',
    quando: { capitulo: 10, casos: 5, pedidos: 56 },
    falas: [
      { quem: 'narrador', texto: 'Cento e doze moradores falaram. A Duquesa latiu uma vez, e constou em ata. Então a Otávia pediu a palavra.' },
      { quem: 'otavia', texto: 'O Duque era um vira-lata. Número 412. O doutor Antônio passou uma noite inteira com ele e não olhou para o relógio nenhuma vez.' },
      { quem: 'otavia', texto: 'Eu construí doze clínicas para nunca mais precisar esperar daquele jeito. Acho que construí errado.' },
      { quem: 'antonio', texto: 'A menina que não sorria.' },
      { quem: 'otavia', texto: 'A Rede retira o projeto. E, se a doutora aceitar, eu queria aprender como se faz consulta de trinta minutos.' },
    ],
  },
  {
    id: 'cena_final',
    nova: true,
    fundo: 'fundo-praca-festa',
    lugar: 'fundo-praca-festa',
    quando: { capitulo: 10, casos: 6 },
    falas: [
      { quem: 'narrador', texto: 'O bairro fechou a rua outra vez, agora de ponta a ponta. As novecentas e noventa e nove medalhas estavam na parede da clínica, cada uma com o seu nome.' },
      { quem: 'antonio', texto: 'E esta aqui, a número mil, eu guardei tempo demais. Vítor, coloca nele.' },
      { quem: 'vitor', texto: 'Relâmpago, paciente número mil. O Trovão ia gostar de você.' },
      { quem: 'teo', texto: 'Tia, e a número mil e um?' },
      { quem: 'fabrine', texto: 'Essa a gente manda fazer amanhã, Téo. E a seguinte também.' },
      { quem: 'narrador', texto: 'O Prata piscou os faróis sozinho. Mestre Jorge jura que foi mau contato.' },
      { quem: 'bia', texto: 'Doutora, tem paciente na porta. No meio da festa!' },
      { quem: 'fabrine', texto: 'Então vamos. Quem é o próximo da fila?' },
    ],
  },
];

/** O lugar que aparece no alto do tabuleiro depois da inauguração: o da última cena vista. */
export function lugarDoTabuleiro(vistas: string[]): FundoId {
  const c = [...CENAS].reverse().find((x) => x.lugar && vistas.includes(x.id));
  return c?.lugar ?? 'fundo-clinica-dentro';
}
