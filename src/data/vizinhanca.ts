/** O que os moradores que passam na calçada dizem quando a criança toca neles. */

/** Conversa que serve em qualquer capítulo. */
const SEMPRE = [
  'Bom dia, doutora!',
  'Que dia lindo para passear!',
  'Já bebeu água hoje?',
  'O pão da Marina saiu agora!',
  'Estou só dando uma voltinha.',
  'Adoro esta rua!',
];

/** Quem passeia com o cachorro na guia. */
const COM_CACHORRO = [
  'Ele que me leva para passear!',
  'Pode fazer carinho, ele adora!',
  'Já é a terceira volta de hoje...',
  'As vacinas dele estão em dia!',
  'Ele conhece todos os postes da rua.',
];

/** O assunto da rua em cada capítulo (a cidade abre no 2). */
export const ASSUNTOS: Record<number, string[]> = {
  2: ['A clínica está à venda, viu?', 'A senhora podia comprar aquela clínica!', 'O Seu Antônio só vende para quem cuidar bem.'],
  3: ['Quanto barulho nessa obra!', 'A clínica está ficando linda!', 'O Mestre Jorge não para um minuto.'],
  4: ['Vi a fila da clínica dobrando a esquina!', 'Meu vizinho já marcou consulta.', 'Inauguração boa tem bolo!'],
  5: ['Viu o letreiro novo do outro lado?', 'Lá me atenderam olhando para o relógio.', 'Eu prefiro a sua clínica, doutora.'],
  6: ['Essa tosse está em todo canto!', 'Lavei a vasilha dele duas vezes hoje.', 'De quem será que veio essa tosse?'],
  7: ['Esse vento não me engana.', 'Já separei as velas lá em casa.', 'Vem chuva grande por aí!'],
  8: ['A vila do rio ficou sem ponte!', 'Mandei cobertores para a vila.', 'O carro prateado vai longe!'],
  9: ['Achei uma medalha na gaveta da vovó!', 'Quantas medalhas já apareceram?', 'Ninguém derruba o nosso quarteirão!'],
  10: ['Descanse, doutora. A gente ajuda!', 'Vou falar na Câmara, já decorei tudo!', 'A rua inteira está com a senhora!'],
};

/** Assunto que toma a frente quando a história já terminou. */
export const DEPOIS_DO_FIM = ['A nossa rua ficou de pé!', 'Agora esta rua é patrimônio!', 'Tem festa de novo este mês?'];

export function frasesDaRua(capitulo: number, comCachorro: boolean, acabou = false): string[] {
  const assunto = acabou ? DEPOIS_DO_FIM : (ASSUNTOS[capitulo] ?? []);
  // o assunto da rua aparece em dobro: é ele que conta a história
  return [...assunto, ...assunto, ...(comCachorro ? COM_CACHORRO : SEMPRE)];
}

/** O Ramiro, passeando na calçada da clínica. */
export const FALAS_DO_RAMIRO = [
  'Deixei o Toninho brincando com o Meu filho.',
  'Funcionou de primeira. Estou desconfiado.',
  'Pausa para o café. O código que me espere!',
  'A Fabrine cura bichos. Eu só caço bugs.',
  'O Toninho aprovou o código. Latiu duas vezes!',
];
