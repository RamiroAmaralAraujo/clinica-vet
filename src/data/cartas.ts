// Cartas do bairro: histórias curtas que chegam pelo correio da Ceci entre uma cena e outra.
// Depois do final da história elas continuam chegando (as do capítulo 10 com mais de 60 atendimentos).
import type { PersonagemId } from './historia';
import type { Premio } from './premios';

export interface CartaDef {
  id: string;
  de: PersonagemId;
  titulo: string;
  texto: string;
  /** Chega neste capítulo, depois de tantos atendimentos nele. */
  quando: { capitulo: number; atendidos: number };
  premio: Premio;
}

export const CARTAS: CartaDef[] = [
  {
    id: 'lurdes-receita', de: 'lurdes', titulo: 'Para comer entre uma consulta e outra', quando: { capitulo: 2, atendidos: 4 }, premio: { energia: 30 },
    texto: 'Doutora, mandei bolo de fubá pela Ceci. Se chegar faltando um pedaço, a culpa é dela. O Pingo já sobe no sofá sozinho, que é proibido, mas eu finjo que não vi. A senhora também finja.',
  },
  {
    id: 'jorge-luzes', de: 'jorge', titulo: 'As luzes estão piscando', quando: { capitulo: 2, atendidos: 10 }, premio: { patinhas: 3 },
    texto: 'Dona doutora, aqui é o Jorge, mestre de obras. Reparou que os postes da praça andam piscando? O bairro cresceu, ligou forno, luzinha e computador, e a rede é do tempo do meu avô. Ainda aguenta. Mas, se eu fosse a senhora, não deixava serviço guardado para depois.',
  },
  {
    id: 'raul-balanca', de: 'raul', titulo: 'Assunto: peso da Duquesa', quando: { capitulo: 2, atendidos: 18 }, premio: { moedas: 60 },
    texto: 'Pesei a Duquesa na balança das batatas, como a senhora mandou. Deu quatro quilos e duzentos. Depois pesei sem a coroa de alface que ela roubou. Deu quatro e cem. Vai anexo o valor da alface, para constar.',
  },
  {
    id: 'jorge-parede', de: 'jorge', titulo: 'O que tinha dentro da parede', quando: { capitulo: 3, atendidos: 5 }, premio: { patinhas: 4 },
    texto: 'Dona doutora, abri a parede da recepção e achei um ossinho de brinquedo e um bilhete: "quem achar, devolve para o Trovão". O Seu Antônio leu, dobrou e guardou no bolso da camisa. Não falou mais nada o dia todo. Eu também não.',
  },
  {
    id: 'teo-invento', de: 'teo', titulo: 'Projeto secreto (não contar)', quando: { capitulo: 3, atendidos: 16 }, premio: { ingressos: 4 },
    texto: 'Tia, inventei uma cadeira de rodas para coelho com tampinha de garrafa. A Pipoca não precisa, mas ela gosta de velocidade. Bateu no vaso da minha mãe. O vaso perdeu. Se perguntarem, foi o vento.',
  },
  {
    id: 'bia-caderno', de: 'bia', titulo: 'Página 1 do caderno', quando: { capitulo: 4, atendidos: 6 }, premio: { figurinhas: 1 },
    texto: 'Doutora, comecei um caderno com tudo o que a senhora fala sem perceber. A primeira anotação é: "medo também é sintoma, trata primeiro". A segunda é: "alguém viu a minha caneta?". Ela estava no seu cabelo.',
  },
  {
    id: 'marina-fornada', de: 'marina', titulo: 'Fornada das cinco', quando: { capitulo: 4, atendidos: 26 }, premio: { energia: 40 },
    texto: 'O Fubá aprendeu o horário do forno. Às cinco em ponto ele desce da gaiola, senta na farinha e espera. Os fregueses acham que é enfeite. Já me perguntaram duas vezes quanto custa. Não está à venda, mas o pão que ele escolhe acaba primeiro.',
  },
  {
    id: 'nina-ouvinte', de: 'nina', titulo: 'Recado de uma ouvinte', quando: { capitulo: 5, atendidos: 7 }, premio: { moedas: 120 },
    texto: 'Uma senhora ligou para a rádio e pediu uma música "para a doutora que ficou até meia-noite com o meu gato". Não quis dizer o nome. Toquei três vezes. A Vinheta deitou em cima da mesa de som e a terceira foi ao ar com ronrom.',
  },
  {
    id: 'antonio-pagina', de: 'antonio', titulo: 'Sobre a página que falta', quando: { capitulo: 5, atendidos: 26 }, premio: { patinhas: 6 },
    texto: 'Doutora, a senhora viu que o meu caderno tem uma página arrancada e teve a delicadeza de não perguntar. Agradeço. Há noites que a gente rasga achando que assim elas não aconteceram. Um dia eu conto. Hoje só queria que a senhora soubesse que eu vi que a senhora viu.',
  },
  {
    id: 'ceci-capacete', de: 'ceci', titulo: 'Capacete novo', quando: { capitulo: 6, atendidos: 6 }, premio: { tesoura: 1 },
    texto: 'Mandei fazer um capacete para o Caramelo. Tem furo para as orelhas. Agora ele não entra mais na moto sem ele, e fica me olhando até eu colocar o meu. Resultado: levei uma bronca de um cachorro e a primeira multa que eu NÃO levei este ano.',
  },
  {
    id: 'helena-relatorio', de: 'helena', titulo: 'Relatório extraoficial', quando: { capitulo: 6, atendidos: 27 }, premio: { moedas: 160 },
    texto: 'Prezada doutora, informo que a cadela Cláusula passou a dormir em cima dos processos. Os aprovados ela deixa em paz. Os reprovados aparecem mastigados. Não encontrei base legal para contestar. Atenciosamente, Helena. P.S.: ela tossiu zero vezes esta semana.',
  },
  {
    id: 'vitor-sem-nome', de: 'vitor', titulo: 'Sem remetente', quando: { capitulo: 7, atendidos: 5 }, premio: { fichas: 1 },
    texto: 'Doutora, a senhora não me conhece direito e tem motivo para não gostar de mim. Só queria dizer que ontem vi a sua luz acesa às três da manhã, do outro lado da rua. A minha também estava. A diferença é que na sua sala tinha alguém sendo cuidado.',
  },
  {
    id: 'lurdes-vela', de: 'lurdes', titulo: 'Caixa de velas', quando: { capitulo: 7, atendidos: 24 }, premio: { energia: 50 },
    texto: 'Achei doze velas de aniversário e mandei todas. Se acabar a luz de novo, a senhora acende e finge que é festa. O Pingo ficou debaixo da minha cama no temporal, e eu também quase fui. Coube nós dois, mas não vou repetir isso em público.',
  },
  {
    id: 'zeca-rio', de: 'zeca', titulo: 'Notícia da vila', quando: { capitulo: 8, atendidos: 14 }, premio: { moedas: 200 },
    texto: 'Doutora, o Remo voltou a comer. Primeiro peixe, depois o meu chinelo, depois o outro chinelo. A vila toda comemorou descalça. Quando a senhora vier, traga bota: não por causa do Remo, é a lama mesmo.',
  },
  {
    id: 'teo-mare', de: 'teo', titulo: 'Contagem de coelhos', quando: { capitulo: 8, atendidos: 37 }, premio: { ingressos: 6 },
    texto: 'Tia, a Maré tem sete filhotes. Eu contei oito. A Bia contou seis. O Zeca disse que coelho não se conta, se estima. A gente combinou de colocar "vários" na ficha. A Bia anotou "vários (confirmar)".',
  },
  {
    id: 'raul-medalha', de: 'raul', titulo: 'Devolução', quando: { capitulo: 9, atendidos: 14 }, premio: { bau: 1 },
    texto: 'Achei a medalha do Barão, o cachorro que eu tive antes da Duquesa. Número 208. Estava na gaveta das notas promissórias, que é onde eu guardo o que não quero perder. Pode pôr na parede. Mas de frente para a quitanda, se não for incômodo.',
  },
  {
    id: 'otavia-cartao', de: 'otavia', titulo: 'Cartão com letra dourada', quando: { capitulo: 9, atendidos: 38 }, premio: { moedas: 250 },
    texto: 'Doutora, minha equipe calculou que cada paciente seu demora 31 minutos. O nosso demora 8. Pedi para refazerem a conta incluindo quantos voltam. Ainda não me entregaram. Acho que estão com medo de me mostrar.',
  },
  {
    id: 'bia-diploma', de: 'bia', titulo: 'Convite (rascunho 14)', quando: { capitulo: 10, atendidos: 25 }, premio: { coringa: 1 },
    texto: 'Doutora, no convite da formatura tem uma linha que diz "madrinha de turma". Eu escrevi o seu nome e apaguei treze vezes, porque a senhora está de repouso e não era para se emocionar. Então não se emocione. Mas é a senhora.',
  },
  {
    id: 'vitor-avo', de: 'vitor', titulo: 'Café das sete', quando: { capitulo: 10, atendidos: 45 }, premio: { figurinhas: 2 },
    texto: 'Agora eu tomo café com o meu avô todo dia às sete. Nos primeiros três dias a gente falou do tempo. No quarto ele me deu a página que faltava no caderno. Estava dobrada na carteira esse tempo todo. O Relâmpago dormiu no pé dele.',
  },
  // ------------------------------------------------ depois do final
  {
    id: 'otavia-duque', de: 'otavia', titulo: 'Primeira semana', quando: { capitulo: 10, atendidos: 68 }, premio: { moedas: 400 },
    texto: 'Doutora, o Duque Segundo destruiu um sofá italiano. Meu primeiro impulso foi calcular o prejuízo. O segundo foi rir. Fazia uns quarenta anos que eu não usava o segundo. Marquei a revisão dele para quinta. Trinta minutos, como a senhora ensinou.',
  },
  {
    id: 'helena-dez', de: 'helena', titulo: 'Retificação', quando: { capitulo: 10, atendidos: 80 }, premio: { patinhas: 10 },
    texto: 'Prezada doutora, revendo o meu parecer, notei que dei nota dez à clínica e esqueci de avaliar a calçada. Voltei lá. Tem uma pata de cachorro no cimento. Isso é irregular, permanente e a melhor coisa daquela rua. Mantenho o dez.',
  },
  {
    id: 'zeca-ponte', de: 'zeca', titulo: 'A ponte ganhou nome', quando: { capitulo: 10, atendidos: 95 }, premio: { ingressos: 8 },
    texto: 'Teve votação aqui na vila para dar nome à ponte nova. Ganhou "Ponte da Doutora", com o Remo em segundo lugar. Ele teve onze votos e ninguém sabe de quem. Venha cortar a fita de novo. Da outra vez o Prego comeu.',
  },
  {
    id: 'nina-mil', de: 'nina', titulo: 'Programa número mil', quando: { capitulo: 10, atendidos: 110 }, premio: { fichas: 2 },
    texto: 'Semana que vem a rádio faz o programa número mil. Pensei em chamar um cantor famoso. A Vinheta deitou em cima do contrato. Então vai ser o de sempre: a senhora, o Seu Antônio, e quem estiver na fila com um bicho no colo e uma história para contar.',
  },
  {
    id: 'antonio-obrigado', de: 'antonio', titulo: 'A última página', quando: { capitulo: 10, atendidos: 130 }, premio: { moedas: 500, coringa: 1, figurinhas: 2 },
    texto: 'Doutora, terminei o caderno. Trinta anos de pacientes e sobrou uma página. Pensei em deixar em branco, mas escrevi: "vendi a clínica para a pessoa certa". A senhora nunca me perguntou por que eu esperei tanto para vender. Era isso. Eu estava esperando a senhora.',
  },
];
