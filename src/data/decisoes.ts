// Decisões do bairro: um vizinho pede ajuda na rua, a doutora escolhe entre dois caminhos e a escolha volta depois.
// Nenhum caminho é errado: cada um tem a sua conta e a sua história.
import type { PersonagemId } from './historia';
import type { Premio } from './premios';

export interface CustoDaDecisao {
  moedas?: number;
  energia?: number;
  patinhas?: number;
}

export interface CaminhoDef {
  /** O que vai escrito no botão. */
  texto: string;
  /** Pelo menos um dos dois caminhos é de graça. */
  custo?: CustoDaDecisao;
  /** O que o vizinho diz na hora. */
  resposta: string;
  /** O que ele conta quando volta, alguns atendimentos depois. */
  volta: string;
  premio: Premio;
}

export interface DecisaoDef {
  id: string;
  quem: PersonagemId;
  titulo: string;
  pedido: string;
  desdeCapitulo: number;
  caminhos: [CaminhoDef, CaminhoDef];
}

/** Atendimentos entre a escolha e a volta do vizinho. */
export const ATE_A_VOLTA = 6;
/** Atendimentos entre o fim de uma decisão e a chegada da próxima. */
export const ATE_A_PROXIMA = 8;
/** A primeira só chega depois destes atendimentos na carreira. */
export const ANTES_DA_PRIMEIRA = 34;

export const DECISOES: DecisaoDef[] = [
  {
    id: 'bolo-na-calcada', quem: 'lurdes', titulo: 'Bolo na calçada', desdeCapitulo: 2,
    pedido: 'Doutora, fiz três bolos e errei a conta: só cabe um lá em casa. Vendo na calçada ou dou para quem estiver esperando consulta?',
    caminhos: [
      { texto: 'Vender na calçada', resposta: 'Então vou buscar a toalha xadrez. Bolo sem toalha ninguém respeita.', volta: 'Vendi tudo em meia hora! Separei a sua parte. E não adianta recusar, já está no seu bolso.', premio: { moedas: 180 } },
      { texto: 'Dar para quem espera', resposta: 'Era o que eu queria ouvir. Vou cortar em pedaço grande.', volta: 'O povo comeu, sorriu e mandou café para a senhora a semana toda. Olha quanta garrafa térmica!', premio: { energia: 60 } },
    ],
  },
  {
    id: 'pipa-na-arvore', quem: 'teo', titulo: 'A pipa e o ninho', desdeCapitulo: 2,
    pedido: 'Tia, minha pipa prendeu na árvore da praça. Só que do lado dela tem um ninho com três filhotes. Eu subo ou deixo lá?',
    caminhos: [
      { texto: 'Buscar com a escada', custo: { energia: 15 }, resposta: 'Você segura a escada e eu seguro o medo.', volta: 'Lembra da pipa? Pus o seu nome nela. Agora a senhora voa toda tarde às quatro!', premio: { patinhas: 8 } },
      { texto: 'Esperar os filhotes voarem', resposta: 'Então a pipa vira o guarda-sol deles. Boa ideia, tia.', volta: 'Os três voaram! A pipa caiu sozinha e tinha uma pena grudada. Guardei a pena para você.', premio: { figurinhas: 1 } },
    ],
  },
  {
    id: 'forno-apagado', quem: 'marina', titulo: 'O forno apagou', desdeCapitulo: 2,
    pedido: 'Meu forno apagou com a massa já crescida! Chamo o conserto agora, que é caro, ou asso tudo no forno da vizinhança?',
    caminhos: [
      { texto: 'Ajudar a pagar o conserto', custo: { moedas: 120 }, resposta: 'Anotei aqui no caderno: devo pão à doutora para o resto da vida.', volta: 'O forno novo assa o dobro! Vim pagar o que devo, com juros de padeira.', premio: { moedas: 320 } },
      { texto: 'Assar na casa de cada um', resposta: 'Dezesseis casas, dezesseis fornos. Vai ser o pão mais viajado do bairro!', volta: 'Cada casa inventou um recheio. O melhor foi o do Seu Raul, mas não conta para ele.', premio: { energia: 70 } },
    ],
  },
  {
    id: 'moto-ou-bicicleta', quem: 'ceci', titulo: 'Moto ou bicicleta?', desdeCapitulo: 3,
    pedido: 'A moto foi para a revisão e tenho vinte entregas. Pego a bicicleta do Téo ou peço carona no seu carro prateado?',
    caminhos: [
      { texto: 'Ir de carro com ela', custo: { energia: 20 }, resposta: 'O Caramelo vai na janela. Ele já escolheu a janela.', volta: 'Os clientes adoraram a entrega de carro prateado. Teve gorjeta, e metade é sua!', premio: { moedas: 260 } },
      { texto: 'Bicicleta do Téo', resposta: 'Ela tem buzina de pato. Vai ser um dia longo.', volta: 'Fiz tudo de bicicleta e a buzina virou sucesso. O Téo agora cobra aluguel em figurinhas.', premio: { figurinhas: 1, patinhas: 3 } },
    ],
  },
  {
    id: 'tinta-que-sobrou', quem: 'jorge', titulo: 'A tinta que sobrou', desdeCapitulo: 3,
    pedido: 'Dona doutora, sobrou meia lata de tinta azul. Pinto o banco da praça ou guardo para o portão da clínica?',
    caminhos: [
      { texto: 'Pintar o banco da praça', resposta: 'Então hoje ninguém senta. Vou pôr uma placa. O Prego vai sentar mesmo assim.', volta: 'O banco ficou uma beleza. O Prego também: está com o traseiro azul desde terça.', premio: { patinhas: 10 } },
      { texto: 'Guardar para o portão', resposta: 'Material bom é o que sobra. Está etiquetado e com o seu nome.', volta: 'A loja trocou a lata fechada por ferramenta. Trouxe a tesoura de poda, que é da boa.', premio: { tesoura: 1 } },
    ],
  },
  {
    id: 'troca-de-legume', quem: 'raul', titulo: 'Tomate torto', desdeCapitulo: 4,
    pedido: 'Chegou uma caixa de tomate torto. É bom, mas o freguês só quer o redondo. Jogo o preço lá embaixo ou faço molho?',
    caminhos: [
      { texto: 'Vender pela metade', resposta: 'Metade! A senhora quer me ver na rua. Está bem, metade.', volta: 'Vendi a caixa inteira antes do almoço. Tome a sua comissão, e não espalhe que eu dei.', premio: { moedas: 300 } },
      { texto: 'Fazer molho com a Marina', custo: { energia: 15 }, resposta: 'Vou, mas quem mexe a panela sou eu. A Duquesa fiscaliza.', volta: 'O molho virou pizza e a pizza virou fila. Até a Duquesa aprovou, e ela não aprova nada.', premio: { energia: 90, ingressos: 2 } },
    ],
  },
  {
    id: 'prova-da-bia', quem: 'bia', titulo: 'Véspera de prova', desdeCapitulo: 4,
    pedido: 'Doutora, amanhã tenho prova de ossos e hoje a agenda está cheia. Posso sair mais cedo ou estudo entre um paciente e outro?',
    caminhos: [
      { texto: 'Pode ir estudar', custo: { energia: 25 }, resposta: 'A senhora segura a fila sozinha? Eu volto com nota boa, prometo!', volta: 'Nota dez! A professora perguntou onde eu aprendi aquilo. Eu disse: na recepção, com a doutora.', premio: { patinhas: 14 } },
      { texto: 'Estudar com os pacientes', resposta: 'Oi, Nuvem. Você se importa se eu contar as suas costelas em voz alta?', volta: 'Passei! Na questão da coluna eu desenhei o Pingo. Ganhei meio ponto extra pela gravatinha.', premio: { ingressos: 4 } },
    ],
  },
  {
    id: 'anuncio-na-radio', quem: 'nina', titulo: 'Trinta segundos no ar', desdeCapitulo: 5,
    pedido: 'Sobraram trinta segundos no programa de hoje. Faço um anúncio da clínica ou conto a história de um bichinho perdido?',
    caminhos: [
      { texto: 'Anunciar a clínica', resposta: 'Vou falar com voz de veludo. A Vinheta faz o ronrom de fundo.', volta: 'Choveu ligação! Teve gente marcando consulta até para o peixe de aquário.', premio: { moedas: 380 } },
      { texto: 'Falar do bichinho perdido', resposta: 'Era o que a Vinheta queria também. Ela sentou no botão certo.', volta: 'Acharam! Estava dormindo no varal da vizinha. A família mandou um presente para a clínica.', premio: { presente: 1, patinhas: 6 } },
    ],
  },
  {
    id: 'freguesa-da-rede', quem: 'vitor', titulo: 'Uma ficha esquecida', desdeCapitulo: 5,
    pedido: 'Doutora, isto fica entre nós. Uma senhora saiu da Rede sem entender o remédio do gato. Ligo para ela ou a senhora passa na casa dela?',
    caminhos: [
      { texto: 'Passar na casa dela', custo: { energia: 30 }, resposta: 'Eu sabia que a senhora iria. Aqui está o endereço. O gato se chama Juiz.', volta: 'O Juiz está ótimo e ela contou para o prédio inteiro quem foi até lá. Só não contei quem avisou.', premio: { moedas: 300, patinhas: 8 } },
      { texto: 'Ligar com calma', resposta: 'Ligo hoje, depois que o relógio da parede parar de olhar para mim.', volta: 'Fiquei quarenta minutos no telefone. Foi a melhor consulta que eu fiz este mês.', premio: { fichas: 1 } },
    ],
  },
  {
    id: 'bebedouro-novo', quem: 'helena', titulo: 'Formulário 27', desdeCapitulo: 6,
    pedido: 'O bairro precisa de um bebedouro com água corrente. A prefeitura entrega em noventa dias. Ou a comunidade compra e eu carimbo hoje.',
    caminhos: [
      { texto: 'Comprar e carimbar hoje', custo: { moedas: 250 }, resposta: 'Carimbado. Confesso que nunca carimbei com tanto gosto.', volta: 'Saiu o reembolso da prefeitura, com correção. Conferi três vezes. É legal, e a senhora merece.', premio: { moedas: 620 } },
      { texto: 'Esperar com o formulário', resposta: 'Vou ligar para lá todo dia às oito. Eles vão aprender o meu nome.', volta: 'Chegou em onze dias. Disseram que foi para eu parar de ligar. Considero um elogio.', premio: { energia: 100 } },
    ],
  },
  {
    id: 'caderno-antigo', quem: 'antonio', titulo: 'O caderno molhou', desdeCapitulo: 6,
    pedido: 'Doutora, uma goteira molhou o meu caderno de pacientes. Dá para secar folha por folha, ou mando para uma loja que restaura.',
    caminhos: [
      { texto: 'Secar folha por folha', custo: { energia: 25 }, resposta: 'Então puxe uma cadeira. Cada folha dessas tem uma história, e eu vou contar.', volta: 'Secou tudo. E a senhora ouviu trinta anos em uma tarde. Trouxe um agrado, por ter escutado até o fim.', premio: { patinhas: 12, figurinhas: 1 } },
      { texto: 'Mandar para a loja', resposta: 'Está bem. Vou ficar sem ele uns dias. Vai ser estranho não ter onde anotar.', volta: 'Voltou com capa nova. A moça da loja leu escondido e chorou. Mandou um desconto e um baú antigo.', premio: { bau: 1 } },
    ],
  },
  {
    id: 'abrigo-da-chuva', quem: 'marina', titulo: 'Fila na chuva', desdeCapitulo: 7,
    pedido: 'Vem chuva e a fila da clínica fica no sereno. Trago as lonas da padaria ou a gente põe todo mundo para dentro, apertadinho?',
    caminhos: [
      { texto: 'Montar as lonas', custo: { moedas: 200 }, resposta: 'Vou pegar a azul, que é a da feira. Segura naquela ponta!', volta: 'A lona virou ponto de encontro. Até quem não tem bicho faz fila. Dividimos o lucro do café!', premio: { moedas: 540 } },
      { texto: 'Todo mundo para dentro', resposta: 'Cabe! Quem tem gato no colo senta, quem tem cachorro abraça.', volta: 'Lembra do aperto? Dali saíram duas amizades e um namoro de papagaios. Trouxe pão para comemorar.', premio: { energia: 110 } },
    ],
  },
  {
    id: 'barco-do-zeca', quem: 'zeca', titulo: 'O barco furou', desdeCapitulo: 8,
    pedido: 'Doutora, o barco furou e tem ração para entregar na vila. Remendo com o que tenho ou a senhora leva no carro pela estrada de cima?',
    caminhos: [
      { texto: 'Levar pela estrada', custo: { energia: 35 }, resposta: 'É longe e tem poeira. Mas a vista paga. O Remo vai de copiloto.', volta: 'A vila não esqueceu a viagem. Mandaram peixe, rede e abraço. O peixe o Remo comeu no caminho.', premio: { moedas: 420, patinhas: 10 } },
      { texto: 'Remendar o barco', resposta: 'Chiclete, resina e fé. Já funcionou outras vezes. Duas.', volta: 'O remendo segurou! Só entrou água no meu chapéu. Pesquei isto na volta, acho que é seu.', premio: { bau: 1 } },
    ],
  },
  {
    id: 'horta-da-quitanda', quem: 'raul', titulo: 'Horta na calçada', desdeCapitulo: 8,
    pedido: 'Quero uma horta na calçada para os bichos de folha. Compro muda pronta ou planto semente e espero, que é mais barato?',
    caminhos: [
      { texto: 'Mudas prontas', custo: { moedas: 300 }, resposta: 'A senhora paga metade. A outra metade eu vou chorar em casa.', volta: 'A horta deu tanto que montei uma banca só dela. Pode contar as moedas, eu já contei quatro vezes.', premio: { moedas: 750 } },
      { texto: 'Plantar semente', resposta: 'Paciência é de graça. Por isso eu tenho tanta.', volta: 'Brotou! A Pipoca achou primeiro, mas sobrou alface para todo mundo. Leve esta cesta.', premio: { energia: 90, figurinhas: 1 } },
    ],
  },
  {
    id: 'mural-das-medalhas', quem: 'teo', titulo: 'A parede das medalhas', desdeCapitulo: 9,
    pedido: 'Tia, não cabe mais medalha na parede! Faço um mural lá fora, para a rua inteira ver, ou a gente aperta mais as daqui?',
    caminhos: [
      { texto: 'Mural do lado de fora', custo: { patinhas: 8 }, resposta: 'Vou desenhar um cachorro gigante e cada medalha vira uma pinta dele!', volta: 'Todo mundo que passa procura o nome do seu bicho. Um senhor ficou meia hora e saiu sorrindo.', premio: { coringa: 1, moedas: 300 } },
      { texto: 'Apertar as de dentro', resposta: 'Vou pôr por ordem de fofura. Vai dar briga.', volta: 'Coube! E atrás do armário achei um saquinho com o seu nome, do tempo da obra. Foi o Mestre Jorge.', premio: { presente: 1, ingressos: 4 } },
    ],
  },
  {
    id: 'cafe-com-otavia', quem: 'otavia', titulo: 'Um convite inesperado', desdeCapitulo: 10,
    pedido: 'Doutora, preciso entender uma coisa. A senhora me mostra a sua sala de espera ou aceita visitar o meu escritório, com vista para a cidade?',
    caminhos: [
      { texto: 'Mostrar a sala de espera', resposta: 'Fico só dez minutos. É o que eu tenho na agenda.', volta: 'Fiquei duas horas. Um gato dormiu no meu casaco e eu não quis acordar. Cancelei a agenda da tarde.', premio: { patinhas: 20 } },
      { texto: 'Visitar o escritório', custo: { energia: 30 }, resposta: 'Vigésimo andar. De lá dá para ver tudo.', volta: 'Depois da sua visita olhei pela janela de novo. A sua rua é a única com luz acesa até tarde. Aceite isto.', premio: { moedas: 800 } },
    ],
  },
];

export const PREMIO_TODAS_AS_DECISOES: Premio = { moedas: 1000, coringa: 1, figurinhas: 2 };
