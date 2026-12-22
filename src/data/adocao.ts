// Cantinho da adoção: bichinhos sem dono que a clínica prepara e entrega para a família certa.
// As regras ficam em src/core/adocao.ts.
import type { OrderItem } from '../core/types';
import type { Premio } from './premios';

export interface FamiliaDef {
  nome: string;
  texto: string;
  /** Por que não combina (a família certa não tem). */
  porqueNao?: string;
}

export interface AdocaoDef {
  id: string;
  nome: string;
  patientId: string;
  desdeCapitulo: number;
  historia: string;
  itens: [OrderItem, OrderItem];
  enxoval: number; // moedas da caminha, da ração e da coleira
  pistas: [string, string, string];
  familias: [FamiliaDef, FamiliaDef, FamiliaDef];
  final: string;
}

const c = (level: number) => ({ chain: 'curativos' as const, level });
const r = (level: number) => ({ chain: 'remedios' as const, level });
const p = (level: number) => ({ chain: 'petshop' as const, level });

export const ADOCOES: AdocaoDef[] = [
  {
    id: 'biscoito', nome: 'Biscoito', patientId: 'cao', desdeCapitulo: 4, itens: [p(4), r(4)], enxoval: 300,
    historia: 'Apareceu na porta no dia da inauguração, com uma meia na boca. Ninguém achou o par.',
    pistas: ['Precisa correr todo dia', 'Adora crianças', 'Chora quando fica sozinho'],
    familias: [
      { nome: 'Família Prado', texto: 'Três filhos, quintal grande e uma avó sempre em casa.' },
      { nome: 'Rui, o vigia', texto: 'Tem quintal, mas dorme de dia e trabalha a noite toda.', porqueNao: 'O Biscoito passaria a noite inteira chorando sozinho.' },
      { nome: 'Dona Celeste', texto: 'Está sempre em casa, no sofá, e prefere silêncio.', porqueNao: 'Ele precisa correr, e ela precisa de sossego.' },
    ],
    final: 'O par da meia estava com um dos meninos. Agora os dois dormem com ela.',
  },
  {
    id: 'neblina', nome: 'Neblina', patientId: 'gato', desdeCapitulo: 4, itens: [r(5), p(4)], enxoval: 450,
    historia: 'Morava no telhado da obra. Desceu no dia em que o barulho acabou.',
    pistas: ['Tem medo de barulho', 'Gosta de janela com sol', 'Não aceita outros gatos'],
    familias: [
      { nome: 'Os músicos do 12', texto: 'Apartamento ensolarado, bateria e duas guitarras.', porqueNao: 'Bateria e medo de barulho não combinam.' },
      { nome: 'Seu Ariovaldo', texto: 'Conserta relógios em silêncio, ao lado de uma janela.' },
      { nome: 'Irmãs Tavares', texto: 'Casa calma, muito sol e quatro gatos no sofá.', porqueNao: 'Quatro gatos seriam quatro a mais para ela.' },
    ],
    final: 'Ela dorme em cima da bancada. Os relógios continuam certos, só que com pelo.',
  },
  {
    id: 'pingado', nome: 'Pingado', patientId: 'coelho', desdeCapitulo: 5, itens: [c(5), p(5)], enxoval: 600,
    historia: 'Veio numa cesta de feira, embaixo de um maço de couve. A couve não chegou.',
    pistas: ['Rói tudo o que é fio', 'Precisa de grama para pular', 'Se assusta com cachorro'],
    familias: [
      { nome: 'Bruno e Bento', texto: 'Quintal gramado e um cachorro que late para borboleta.', porqueNao: 'O coração do Pingado não aguenta latido.' },
      { nome: 'Lia, a programadora', texto: 'Mora sozinha com onze cabos e três telas.', porqueNao: 'Onze cabos durariam uma noite.' },
      { nome: 'Dona Iracema', texto: 'Jardim cercado, horta e nenhum outro bicho.' },
    ],
    final: 'A horta agora tem uma fileira só dele. Ele come a dos outros primeiro.',
  },
  {
    id: 'moleza', nome: 'Moleza', patientId: 'salsicha', desdeCapitulo: 5, itens: [c(6), r(5)], enxoval: 800,
    historia: 'Foi achada dormindo na fila do banco. Quando chegou a vez dela, continuou dormindo.',
    pistas: ['Não pode subir escada', 'É uma senhora de doze anos', 'Gosta de passeio curtinho'],
    familias: [
      { nome: 'Caio, o corredor', texto: 'Casa térrea e dez quilômetros de corrida por dia.', porqueNao: 'Dez quilômetros é mais do que ela andou na vida.' },
      { nome: 'Seu Osmar e Dona Nair', texto: 'Casa térrea, dois aposentados e uma volta na praça à tarde.' },
      { nome: 'Rafa, do quarto andar', texto: 'Muito carinho, prédio antigo e nenhum elevador.', porqueNao: 'São quatro andares de escada para uma coluna comprida.' },
    ],
    final: 'A volta na praça leva uma hora. São duzentos metros. Ninguém tem pressa.',
  },
  {
    id: 'farelo', nome: 'Farelo', patientId: 'hamster', desdeCapitulo: 6, itens: [p(6), c(5)], enxoval: 1000,
    historia: 'Viajou dentro de uma saca de farinha até a padaria. A Marina pesou os dois juntos.',
    pistas: ['Acorda quando anoitece', 'Precisa de gaiola longe de gatos', 'Gosta de companhia à noite'],
    familias: [
      { nome: 'Joana, a enfermeira', texto: 'Trabalha à noite e dorme de dia. Não tem outros bichos.', porqueNao: 'Ela sai bem na hora em que ele acorda.' },
      { nome: 'Vicente, o escritor', texto: 'Só escreve de madrugada, numa mesa cheia de papel.' },
      { nome: 'Dona Graça', texto: 'Costura até tarde, com dois gatos no colo.', porqueNao: 'Dois gatos olhariam para ele de um jeito errado.' },
    ],
    final: 'O livro novo tem um personagem pequeno e muito corajoso. Todo mundo sabe quem é.',
  },
  {
    id: 'pipa', nome: 'Pipa', patientId: 'yorkshire', desdeCapitulo: 6, itens: [r(6), c(6)], enxoval: 1200,
    historia: 'Ficou na clínica depois da tosse do bairro. Sarou faz tempo, mas ninguém contou para ela.',
    pistas: ['Precisa de remédio em hora certa', 'Late para bicicleta', 'Gosta de colo'],
    familias: [
      { nome: 'Oficina do Beto', texto: 'O Beto conserta bicicletas e adora cachorro pequeno.', porqueNao: 'Seriam quarenta latidos por hora.' },
      { nome: 'Lucas, o esquecido', texto: 'Colo livre o dia todo. Já perdeu a chave três vezes hoje.', porqueNao: 'O remédio precisa de alguém que lembre dele.' },
      { nome: 'Dona Amélia', texto: 'Toma remédio às oito em ponto e borda na poltrona.' },
    ],
    final: 'Às oito em ponto as duas tomam o remédio. A Pipa ganha biscoito, a Dona Amélia também.',
  },
  {
    id: 'garoa', nome: 'Garoa', patientId: 'gato', desdeCapitulo: 7, itens: [r(6), p(6)], enxoval: 1500,
    historia: 'Entrou pela janela na noite do temporal e se sentou na cadeira da recepção, como quem marcou hora.',
    pistas: ['Quer uma casa com outro gato', 'Gosta de gente que conversa', 'Precisa de janela com tela'],
    familias: [
      { nome: 'Telma, a cabeleireira', texto: 'Fala o dia inteiro, tem tela na janela e um gato chamado Pente.' },
      { nome: 'Seu Jonas', texto: 'Um gato manso, janela com tela e três palavras por dia.', porqueNao: 'Três palavras por dia não enchem uma orelha.' },
      { nome: 'Duda e Leo', texto: 'Conversam muito e vão adotar o primeiro gato. Janelas abertas.', porqueNao: 'Janela aberta é perigo, e ela quer um amigo gato.' },
    ],
    final: 'O Pente e a Garoa dividem a cadeira de espera. As clientes ficam em pé.',
  },
  {
    id: 'sardinha', nome: 'Sardinha', patientId: 'cao', desdeCapitulo: 7, itens: [c(7), r(6)], enxoval: 1800,
    historia: 'Morava no ponto de ônibus. Conhecia os horários melhor do que a placa.',
    pistas: ['Fica enjoado em carro', 'Gosta de movimento de gente', 'Quer andar solto e obedece'],
    familias: [
      { nome: 'Nelson, o taxista', texto: 'Doze horas por dia na rua, sempre de carro.', porqueNao: 'O banco do táxi não merece isso.' },
      { nome: 'Banca do Tião', texto: 'A banca de jornal fica na praça, cheia de gente o dia todo.' },
      { nome: 'Sítio da Vera', texto: 'Muito espaço, muito mato e nenhuma visita.', porqueNao: 'Ele ficaria esperando um ônibus que não passa.' },
    ],
    final: 'Ele avisa o Tião quando o ônibus vira a esquina. Nunca errou.',
  },
  {
    id: 'canoa', nome: 'Canoa', patientId: 'salsicha', desdeCapitulo: 8, itens: [c(7), p(6)], enxoval: 2100,
    historia: 'Desceu o rio em cima de uma porta durante a enchente, sentada e olhando para a frente.',
    pistas: ['Ama água', 'Não se dá com galinha', 'Precisa de rampa em casa'],
    familias: [
      { nome: 'Família do Zito', texto: 'Casa na beira do rio e quinze galinhas soltas.', porqueNao: 'Quinze galinhas discordam.' },
      { nome: 'Sônia, a síndica', texto: 'Apartamento com rampa. Não gosta de chão molhado.', porqueNao: 'Ela ia querer nadar, e a Sônia ia querer um rodo.' },
      { nome: 'Milton, o barqueiro', texto: 'O barco tem rampa, colete pequeno e nenhuma galinha.' },
    ],
    final: 'Viaja na proa, sentada e olhando para a frente. A porta virou mesa.',
  },
  {
    id: 'algodao', nome: 'Algodão-Doce', patientId: 'coelho', desdeCapitulo: 8, itens: [r(7), p(6)], enxoval: 2500,
    historia: 'Escapou do parque e andou duas vezes no carrossel antes de alguém reparar.',
    pistas: ['Gosta de ser escovado todo dia', 'É calmo com criança', 'Não aguenta calor'],
    familias: [
      { nome: 'Creche Girassol', texto: 'Sala fresca, vinte crianças e a hora da escova depois do lanche.' },
      { nome: 'Pizzaria do Nino', texto: 'Muito carinho ao lado do forno a lenha.', porqueNao: 'Coelho e forno a lenha, só com muita distância.' },
      { nome: 'Otto, o viajante', texto: 'Casa fresca. Passa duas semanas por mês fora.', porqueNao: 'Duas semanas sem escova e ele vira um novelo.' },
    ],
    final: 'A fila da escova é maior que a do escorregador.',
  },
  {
    id: 'medalhao', nome: 'Medalhão', patientId: 'yorkshire', desdeCapitulo: 9, itens: [p(7), c(7)], enxoval: 3000,
    historia: 'Achou onze medalhas azuis no terreno baldio. A Ceci só queria uma, ele fez questão de entregar todas.',
    pistas: ['Precisa de um trabalho para fazer', 'Cava qualquer canteiro', 'Dorme cedo'],
    familias: [
      { nome: 'Floricultura Bem-me-quer', texto: 'Sempre tem serviço. São trinta vasos na calçada.', porqueNao: 'Seriam trinta vasos por dia, no chão.' },
      { nome: 'Bar do Toninho', texto: 'Muito trabalho, chão de cimento, aberto até as duas da manhã.', porqueNao: 'Às oito ele já está dormindo no balcão.' },
      { nome: 'Professora Edith', texto: 'Dá aula de história de manhã e escava fósseis no fim de semana.' },
    ],
    final: 'Achou um osso muito antigo no primeiro domingo. Era de galinha. A turma aplaudiu.',
  },
  {
    id: 'esquina', nome: 'Esquina', patientId: 'cao', desdeCapitulo: 10, itens: [r(7), c(7)], enxoval: 3500,
    historia: 'Sempre foi de todo mundo e de ninguém. Dorme cada noite numa porta da rua.',
    pistas: ['Quer continuar vendo os amigos', 'Não gosta de portão fechado', 'Precisa de alguém que perceba se ele faltar'],
    familias: [
      { nome: 'Fazenda Boa Vista', texto: 'Cem hectares, sem portão, a três horas daqui.', porqueNao: 'Três horas é longe demais dos amigos.' },
      { nome: 'A rua inteira', texto: 'Uma casinha na calçada, uma lista de quem dá o jantar e muitos olhos.' },
      { nome: 'Dr. Américo', texto: 'Mora aqui perto, muito cuidadoso, muro alto e portão automático.', porqueNao: 'Ele passaria o dia olhando o portão.' },
    ],
    final: 'Na coleira está escrito: "Se achar, não se preocupe. Eu moro aqui."',
  },
];

export const PREMIO_ADOCAO: Premio = { patinhas: 12, energia: 40, figurinhas: 1 };
/** Junto com o prêmio, para quem acerta a família na primeira. */
export const PREMIO_DE_PRIMEIRA: Premio = { patinhas: 12, energia: 40, figurinhas: 1, ingressos: 4 };
/** Os doze com família. */
export const PREMIO_TODOS_ADOTADOS: Premio = { energia: 150, patinhas: 50, coringa: 2 };
