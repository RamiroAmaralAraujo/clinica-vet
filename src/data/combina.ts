// Conteúdo do minigame "Combina Pet": as peças (petiscos e mimos dos pacientes) e as fases.
import { contarMapa, type FaseDef } from '../core/combina';
import { RITMO } from './combinaRitmo';

export interface PecaDef {
  nome: string;
  sprite: string; // textura em public/assets/combina
  cor: number; // cor das faíscas quando a peça some
}

/** A ordem define o número da cor usado nas regras (0 = osso, 1 = peixe...). */
export const PECAS: PecaDef[] = [
  { nome: 'Ossinho', sprite: 'combina-osso', cor: 0xffc93c },
  { nome: 'Peixinho', sprite: 'combina-peixe', cor: 0x3ba0ff },
  { nome: 'Patinha', sprite: 'combina-patinha', cor: 0x8859b1 },
  { nome: 'Cenoura', sprite: 'combina-cenoura', cor: 0xff8a2a },
  { nome: 'Coração', sprite: 'combina-coracao', cor: 0xff4d6d },
  { nome: 'Folhinha', sprite: 'combina-folha', cor: 0x43c463 },
];
export const NOVELO = { nome: 'Novelo arco-íris', sprite: 'combina-novelo' };

export const LINHAS = 8;
export const COLUNAS = 8;

/** Elogios que aparecem nas cascatas (a partir da 2ª), do menor para o maior. */
export const ELOGIOS = ['Muito bem!', 'Que fofura!', 'Incrível!', 'Pata-tástico!', 'Lambeijos!', 'Au-au-incrível!'];

/** Ferramentas: 1 de cada por fase de graça; depois custam moedas. */
export type FerramentaId = 'martelo' | 'troca' | 'misturar';
export const FERRAMENTAS: { id: FerramentaId; nome: string; icone: string; custo: number; ajuda: string }[] = [
  { id: 'martelo', nome: 'Martelinho', icone: '🔨', custo: 90, ajuda: 'Toque numa casa para quebrar a peça ou tirar uma camada do obstáculo.' },
  { id: 'troca', nome: 'Troca livre', icone: '🔄', custo: 90, ajuda: 'Toque em duas peças vizinhas para trocar, mesmo sem combinar.' },
  { id: 'misturar', nome: 'Misturar', icone: '🔀', custo: 70, ajuda: 'Mistura todas as peças soltas do tabuleiro.' },
];
/** Comprar mais jogadas quando elas acabam. */
export const MAIS_JOGADAS = { qtd: 5, custo: 150 };
/** Nas fases com tempo, o mesmo botão dá segundos a mais. */
export const SEGUNDOS_EXTRAS = 15;
/** Especiais que dá para levar para a fase antes de começar. */
export const REFORCOS: { tipo: 'linhaH' | 'bomba' | 'arcoiris'; nome: string; custo: number }[] = [
  { tipo: 'linhaH', nome: 'Listrado', custo: 70 },
  { tipo: 'bomba', nome: 'Brilhante', custo: 110 },
  { tipo: 'arcoiris', nome: 'Novelo', custo: 180 },
];

/*
 * Cada fase é uma sessão de fisioterapia de um paciente. Mapa (8 linhas de 8 letras):
 *   .  normal   g/G gelatina (1/2 camadas)   i/I gelo (1/2 camadas)   #  grade
 *   c/C caixinha (1/2 camadas)                r  remédio (começa ali)
 *   l  lama (cresce se não for limpa)          t  bomba-relógio      x  buraco (sem casa)
 *   s  espuma do banho (combinar em cima dela espalha para as casas da combinação)
 *   p  pulguinha (pula para uma peça vizinha depois de cada jogada)
 *
 * As jogadas e as estrelas saem de uma simulação (npm run calibrar): sobe e desce, com uma fase difícil a cada 5.
 *   > < ^ v  esteira (anda uma casa depois de cada jogada)
 */
const M = {
  gelatinaCentro: ['........', '........', '..gggg..', '..gggg..', '..gggg..', '..gggg..', '........', '........'],
  caixasMeio: ['........', '........', '........', 'cc.cc.cc', '........', '........', '........', '........'],
  geloMeio: ['........', '........', '..iiii..', '........', '........', '..iiii..', '........', '........'],
  remedios: ['..r.....', '........', '.....r..', '........', '........', '........', '........', '........'],
  grades: ['........', '.#....#.', '..#..#..', '........', '........', '..#..#..', '.#....#.', '........'],
  gelatinaMoldura: ['........', '.gggggg.', '.g....g.', '.g.GG.g.', '.g.GG.g.', '.g....g.', '.gggggg.', '........'],
  caixasDuplas: ['........', '........', 'CC....CC', 'cc....cc', '........', '...cc...', '........', '........'],
  geloEGelatina: ['........', '........', 'igigigig', 'gigigigi', '........', '........', '........', '........'],
  remedioCaixas: ['..r..r..', '........', '........', 'c.c..c.c', '........', '........', '........', '........'],
  festa: ['g.#..#.g', '.g....g.', '..cccc..', 'i.cCCc.i', 'i.cCCc.i', '..cccc..', '.g....g.', 'g.#..#.g'],
  lamaFundo: ['........', '........', '........', '........', '........', '........', 'l......l', 'l......l'],
  coracao: ['xx....xx', 'x......x', '........', '........', '........', 'x......x', 'xx....xx', 'xxx..xxx'],
  relogios: ['........', '........', '..t..t..', '........', '........', '........', '........', '........'],
  esteiraGelatina: ['..gggg..', '........', '>>>>>>>v', '^<<<<<<<', '........', '..GGGG..', '........', '........'],
  portais: ['..rxxr..', '...xx...', '...xx...', '........', '........', '........', '........', '........'],
  lamaCaixas: ['........', '........', '..c..c..', '.l....l.', '..c..c..', '........', '...ll...', '........'],
  ilhas: ['...xx...', '...xx...', '.gg..gg.', 'xgg..ggx', 'xgg..ggx', '.gg..gg.', '...xx...', '...xx...'],
  lamaRelogio: ['........', '...t....', '........', '........', '........', '........', 'l......l', 'l......l'],
  diamante: ['x......x', '........', '..gggg..', '.gggggg.', '.gggggg.', '..gggg..', '........', 'x......x'],
  esteiraCaixas: ['........', '.C.CC.C.', '........', '>>>>>>>v', '^<<<<<<<', '........', '.C.CC.C.', '........'],
  portaisGelatina: ['...xx...', '...xx...', '...xx...', '........', '........', 'gggggggg', 'gggggggg', '........'],
  relogioCaixas: ['........', '........', '........', 'CC.cc.CC', '........', '........', '........', '........'],
  geloLama: ['........', 'iiiiiiii', '........', '........', '........', '........', '...ll...', '........'],
  esteiraRemedios: ['..r..r..', '........', '........', '........', '>>>>>>>v', '^<<<<<<<', '........', '........'],
  grandeFesta: ['x.g..g.x', '..gggg..', 'c.#..#.c', 'cl....lc', 'cl....lc', 'c.#..#.c', '..gggg..', 'x.g..g.x'],
  pulgasSoltas: ['........', '........', '..p..p..', '........', '........', '..p..p..', '........', '........'],
  pulgasCanto: ['p......p', '........', '...##...', '..#..#..', '..#..#..', '...##...', '........', 'p......p'],
  pulgasGelatina: ['........', '.p....p.', '..gggg..', '..gGGg..', '..gGGg..', '..gggg..', '.p....p.', '........'],
  cofre: ['........', '..CCCC..', '..C##C..', '..C##C..', '..CCCC..', '........', '........', '........'],
  escada: ['xx......', 'x.......', '......gg', '.....ggg', '....gggg', 'ggg.....', '.......x', '......xx'],
  pulgasIlhas: ['p..xx..p', '...xx...', '...xx...', '........', '........', '...xx...', '...xx...', 'p..xx..p'],
  geloDuplo: ['........', '.iIIIIi.', '........', '..i..i..', '..i..i..', '........', '.iIIIIi.', '........'],
  relogioLama: ['...tt...', '........', '........', 'l......l', '........', '........', 'll....ll', '........'],
  remedioLabirinto: ['.r....r.', '........', '.cc..cc.', '........', 'cc.cc.cc', '........', '.##..##.', '........'],
  carrossel: ['........', '.>>>>>v.', '.^gggGv.', '.^gGggv.', '.^ggGgv.', '.^Ggggv.', '.^<<<<<.', '........'],
  pulgasLama: ['.p....p.', '........', '........', '...ll...', '...ll...', '........', '........', '.p....p.'],
  ponte: ['ggxxxxgg', 'gg.xx.gg', '........', '..cccc..', '..cccc..', '........', 'gg.xx.gg', 'ggxxxxgg'],
  temporal: ['i.i..i.i', '........', '..tCCt..', '..C..C..', '..C..C..', '...CC...', '........', 'i.i..i.i'],
  medalha: ['xx.gg.xx', 'x.gGGg.x', '.gGCCGg.', 'gGC..CGg', 'gGC..CGg', '.gGCCGg.', 'x.gGGg.x', 'xx.gg.xx'],
  ruaInteira: ['p.g##g.p', '.gg..gg.', 'c.i..i.c', 'c......c', 'l......l', 'c.i..i.c', '.gg..gg.', 'p.g##g.p'],
  // 46 a 60: a segunda metade da viagem
  borboleta: ['xx....xx', 'g.xxxx.g', 'gg....gg', 'gGg..gGg', 'gGg..gGg', 'gg....gg', 'g......g', 'xx....xx'],
  mutirao: ['........', 'c.c..c.c', '........', 'CcCccCcC', '........', 'c.c..c.c', '........', '........'],
  rioCheio: ['........', '..i..i..', '>>>>>>>v', '^<<<<<<<', '........', '..i..i..', 'l......l', 'l......l'],
  pulgueiro: ['p..p..p.', '........', '.p..p..p', '........', '........', '........', '........', '........'],
  fortaleza: ['cc.##.cc', 'c..gg..c', '..gGGg..', '#gGCCGg#', '#gGCCGg#', '..gGGg..', 'c..gg..c', 'cc.##.cc'],
  ampulheta: ['........', 'x.gggg.x', 'xx.gg.xx', 'xx.gg.xx', 'x.gggg.x', '........', '........', '........'],
  dominos: ['c.c.c.c.', '........', '.i.i.i.i', '........', 'c.c.c.c.', '........', '.i.i.i.i', '........'],
  remedioRio: ['.r....r.', '........', '..#..#..', '........', '>>>>>>>v', '^<<<<<<<', '........', '........'],
  alagado: ['........', 'g......g', 'gg....gg', '........', '...ll...', '..l..l..', 'gg....gg', 'g......g'],
  estacao: ['........', '..tCCt..', '.i....i.', '.i.gg.i.', '.i.gg.i.', '.i....i.', '..CCCC..', '........'],
  olho: ['xx.gg.xx', 'x.gggg.x', '.gg..gg.', '........', '........', '.gg..gg.', 'x.gggg.x', 'xx.gg.xx'],
  tapete: ['i.i.i.i.', '.g.g.g.g', 'i.i.i.i.', '........', '........', '.g.g.g.g', '........', '........'],
  remedioPonte: ['..rxxr..', '...xx...', '...xx...', 'cc....cc', '........', '..cccc..', '........', '........'],
  mudanca: ['p......p', '.CC..CC.', '........', '..c..c..', '..c..c..', '........', '.CC..CC.', '........'],
  jubileu: ['xg.##.gx', 'gG.cc.Gg', '..i..i..', 'pc.GG.cp', '.c.GG.c.', '..i..i..', 'gG.cc.Gg', 'xg.ll.gx'],
  // 61 a 75: a hora do banho
  primeiroBanho: ['........', '........', '........', '...ss...', '...ss...', '........', '........', '........'],
  bacia: ['xx....xx', 'x......x', '........', '.ss..ss.', '........', '........', 'x......x', 'xx....xx'],
  banhoCaixas: ['...ss...', '........', '.cc..cc.', '........', '........', '.cc..cc.', '........', '........'],
  chuveiro: ['ssssssss', '........', '........', 'i.i..i.i', '........', 'i.i..i.i', '........', '........'],
  banhoPulgas: ['p......p', '........', '........', '...ss...', '...ss...', '........', '........', 'p......p'],
  canteiroMolhado: ['s......s', '........', '..gggg..', '..gggg..', '..gggg..', '..gggg..', '........', 's......s'],
  lamaBanho: ['........', '..ssss..', '........', '........', '........', '........', 'l......l', 'll....ll'],
  toalheiro: ['.ss..ss.', '........', '>>>>>>>v', '^<<<<<<<', '........', '........', '........', '........'],
  sabonete: ['xxx..xxx', 'x......x', '........', '..s##s..', '..s##s..', '........', 'x......x', 'xxx..xxx'],
  banhoRemedio: ['..r..r..', '........', '........', '...ss...', '........', '........', '.c.cc.c.', '........'],
  bolhas: ['.s....s.', '........', '...gg...', '..gGGg..', '..gGGg..', '...gg...', '........', '.s....s.'],
  banhoRapido: ['........', '.s....s.', '........', '........', '........', '........', '.s....s.', '........'],
  casinhaMolhada: ['CC.ss.CC', 'c......c', '........', '........', '........', '........', 'c......c', 'CC.ss.CC'],
  vendaval: ['i..ss..i', '........', '.t....t.', '........', '........', '.i....i.', '........', 'i..ss..i'],
  grandeBanho: ['p.i##i.p', '........', '.c.ss.c.', '.C....C.', '.C....C.', '.c.ss.c.', '........', 'p.i##i.p'],
};
const n = (m: string[]) => contarMapa(m);

const PORTAIS_CENTRO = [{ de: { r: 7, c: 2 }, para: { r: 3, c: 3 } }, { de: { r: 7, c: 5 }, para: { r: 3, c: 4 } }];
const gelatina = (m: string[]) => ({ tipo: 'gelatina' as const, qtd: n(m).gelatina });
const caixas = (m: string[]) => ({ tipo: 'caixas' as const, qtd: n(m).caixas });
const travas = (m: string[]) => ({ tipo: 'travas' as const, qtd: n(m).travas });
const lama = (m: string[]) => ({ tipo: 'lama' as const, qtd: n(m).lama });
const pulgas = (m: string[]) => ({ tipo: 'pulgas' as const, qtd: n(m).pulgas });
const espuma = (qtd: number) => ({ tipo: 'espuma' as const, qtd });
const remedios = (qtd: number) => ({ tipo: 'remedios' as const, qtd });
const pontos = (valor: number) => ({ tipo: 'pontos' as const, valor });
const coletar = (cor: number, qtd: number) => ({ tipo: 'coletar' as const, cor, qtd });

/** Fases sem as jogadas e as estrelas, que vêm de RITMO (na mesma ordem). `tempo: true` = contra o relógio. */
type FaseBase = Omit<FaseDef, 'numero' | 'jogadas' | 'estrelas' | 'tempo' | 'dificil'> & { tempo?: true };
const BASES: FaseBase[] = [
  { cores: 5, objetivos: [pontos(9000)], paciente: 'cao' },
  { cores: 5, objetivos: [coletar(0, 30)], paciente: 'gato' },
  { cores: 5, objetivos: [gelatina(M.gelatinaCentro)], paciente: 'coelho', mapa: M.gelatinaCentro },
  { cores: 5, objetivos: [caixas(M.caixasMeio), coletar(1, 28)], paciente: 'hamster', mapa: M.caixasMeio },
  { cores: 6, objetivos: [travas(M.geloMeio), coletar(4, 16)], paciente: 'salsicha', mapa: M.geloMeio },
  { cores: 5, objetivos: [remedios(2)], paciente: 'yorkshire', mapa: M.remedios, remedios: 2 },
  { cores: 5, objetivos: [pulgas(M.pulgasSoltas), coletar(2, 28)], paciente: 'gato', mapa: M.pulgasSoltas },
  { cores: 5, objetivos: [gelatina(M.gelatinaMoldura)], paciente: 'cao', mapa: M.gelatinaMoldura },
  { cores: 6, objetivos: [caixas(M.caixasDuplas)], paciente: 'coelho', mapa: M.caixasDuplas },
  { cores: 6, objetivos: [gelatina(M.geloEGelatina), travas(M.geloEGelatina)], paciente: 'hamster', mapa: M.geloEGelatina },
  { cores: 5, objetivos: [remedios(2), caixas(M.remedioCaixas)], paciente: 'salsicha', mapa: M.remedioCaixas, remedios: 2 },
  { cores: 6, objetivos: [travas(M.grades), coletar(2, 24)], paciente: 'cao', mapa: M.grades },
  { cores: 5, objetivos: [lama(M.lamaFundo)], paciente: 'gato', mapa: M.lamaFundo },
  { cores: 6, objetivos: [pulgas(M.pulgasCanto), travas(M.pulgasCanto)], paciente: 'yorkshire', mapa: M.pulgasCanto },
  { cores: 6, objetivos: [pontos(9000), caixas(M.festa), gelatina(M.festa)], paciente: 'yorkshire', mapa: M.festa },
  { cores: 5, objetivos: [pontos(12000)], paciente: 'salsicha', tempo: true },
  { cores: 5, objetivos: [gelatina(M.esteiraGelatina), coletar(4, 38)], paciente: 'yorkshire', mapa: M.esteiraGelatina },
  { cores: 5, objetivos: [remedios(2)], paciente: 'cao', mapa: M.portais, remedios: 2, portais: PORTAIS_CENTRO },
  { cores: 5, objetivos: [pontos(16000), coletar(3, 34)], paciente: 'hamster', mapa: M.relogios, relogio: { jogadas: 11, chance: 0.03, max: 3 } },
  { cores: 6, objetivos: [lama(M.lamaCaixas), caixas(M.lamaCaixas), coletar(5, 30)], paciente: 'gato', mapa: M.lamaCaixas },
  { cores: 5, objetivos: [gelatina(M.ilhas)], paciente: 'coelho', mapa: M.ilhas, tempo: true },
  { cores: 6, objetivos: [coletar(4, 26), coletar(5, 26)], paciente: 'coelho', mapa: M.coracao },
  { cores: 5, objetivos: [pulgas(M.pulgasGelatina), gelatina(M.pulgasGelatina), coletar(0, 28)], paciente: 'gato', mapa: M.pulgasGelatina },
  { cores: 5, objetivos: [caixas(M.esteiraCaixas), coletar(3, 44)], paciente: 'yorkshire', mapa: M.esteiraCaixas },
  { cores: 6, objetivos: [caixas(M.cofre), travas(M.cofre)], paciente: 'cao', mapa: M.cofre },
  { cores: 5, objetivos: [coletar(1, 45)], paciente: 'gato', tempo: true },
  { cores: 6, objetivos: [gelatina(M.diamante)], paciente: 'salsicha', mapa: M.diamante },
  { cores: 5, objetivos: [lama(M.lamaRelogio)], paciente: 'hamster', mapa: M.lamaRelogio, relogio: { jogadas: 16 } },
  { cores: 5, objetivos: [gelatina(M.portaisGelatina), coletar(0, 28)], paciente: 'coelho', mapa: M.portaisGelatina, portais: PORTAIS_CENTRO },
  { cores: 6, objetivos: [gelatina(M.grandeFesta), caixas(M.grandeFesta), lama(M.grandeFesta)], paciente: 'gato', mapa: M.grandeFesta },
  { cores: 5, objetivos: [gelatina(M.escada), coletar(1, 32)], paciente: 'coelho', mapa: M.escada },
  { cores: 5, objetivos: [pulgas(M.pulgasIlhas), coletar(2, 26)], paciente: 'cao', mapa: M.pulgasIlhas },
  { cores: 6, objetivos: [caixas(M.relogioCaixas)], paciente: 'cao', mapa: M.relogioCaixas, relogio: { jogadas: 10, chance: 0.03, max: 2 } },
  { cores: 5, objetivos: [remedios(3)], paciente: 'yorkshire', mapa: M.esteiraRemedios, remedios: 3 },
  { cores: 6, objetivos: [travas(M.geloDuplo)], paciente: 'hamster', mapa: M.geloDuplo },
  { cores: 5, objetivos: [travas(M.geloLama), lama(M.geloLama)], paciente: 'hamster', mapa: M.geloLama },
  { cores: 5, objetivos: [gelatina(M.carrossel), coletar(4, 48)], paciente: 'salsicha', mapa: M.carrossel },
  { cores: 5, objetivos: [gelatina(M.pulgasGelatina), pulgas(M.pulgasGelatina)], paciente: 'salsicha', mapa: M.pulgasGelatina, tempo: true },
  { cores: 5, objetivos: [lama(M.relogioLama), pontos(24000)], paciente: 'gato', mapa: M.relogioLama, relogio: { jogadas: 14, chance: 0.02, max: 3 } },
  { cores: 5, objetivos: [remedios(2), caixas(M.remedioLabirinto), travas(M.remedioLabirinto)], paciente: 'yorkshire', mapa: M.remedioLabirinto, remedios: 2 },
  { cores: 5, objetivos: [gelatina(M.ponte), caixas(M.ponte)], paciente: 'cao', mapa: M.ponte },
  { cores: 5, objetivos: [pulgas(M.pulgasLama), lama(M.pulgasLama), coletar(3, 36)], paciente: 'gato', mapa: M.pulgasLama },
  { cores: 5, objetivos: [caixas(M.temporal), travas(M.temporal)], paciente: 'salsicha', mapa: M.temporal, relogio: { jogadas: 12, chance: 0.02, max: 3 } },
  { cores: 5, objetivos: [gelatina(M.medalha), caixas(M.medalha)], paciente: 'coelho', mapa: M.medalha },
  { cores: 6, objetivos: [pulgas(M.ruaInteira), gelatina(M.ruaInteira), caixas(M.ruaInteira), travas(M.ruaInteira)], paciente: 'yorkshire', mapa: M.ruaInteira },
  // 46 a 60
  { cores: 5, objetivos: [gelatina(M.borboleta), coletar(2, 30)], paciente: 'gato', mapa: M.borboleta },
  { cores: 5, objetivos: [caixas(M.mutirao), coletar(0, 34)], paciente: 'cao', mapa: M.mutirao },
  { cores: 5, objetivos: [travas(M.rioCheio), lama(M.rioCheio)], paciente: 'coelho', mapa: M.rioCheio },
  { cores: 5, objetivos: [pulgas(M.pulgueiro), coletar(3, 30)], paciente: 'hamster', mapa: M.pulgueiro },
  { cores: 5, objetivos: [caixas(M.fortaleza), gelatina(M.fortaleza), travas(M.fortaleza)], paciente: 'yorkshire', mapa: M.fortaleza },
  { cores: 5, objetivos: [gelatina(M.ampulheta), pontos(9000)], paciente: 'salsicha', mapa: M.ampulheta, tempo: true },
  { cores: 6, objetivos: [caixas(M.dominos), travas(M.dominos)], paciente: 'gato', mapa: M.dominos },
  { cores: 5, objetivos: [remedios(3), travas(M.remedioRio)], paciente: 'cao', mapa: M.remedioRio, remedios: 3 },
  { cores: 5, objetivos: [gelatina(M.alagado), lama(M.alagado), coletar(1, 30)], paciente: 'coelho', mapa: M.alagado },
  { cores: 5, objetivos: [caixas(M.estacao), travas(M.estacao), gelatina(M.estacao)], paciente: 'salsicha', mapa: M.estacao, relogio: { jogadas: 13, chance: 0.02, max: 3 } },
  { cores: 6, objetivos: [gelatina(M.olho), coletar(3, 24)], paciente: 'hamster', mapa: M.olho },
  { cores: 5, objetivos: [travas(M.tapete), gelatina(M.tapete)], paciente: 'yorkshire', mapa: M.tapete, tempo: true },
  { cores: 5, objetivos: [remedios(2), caixas(M.remedioPonte)], paciente: 'cao', mapa: M.remedioPonte, remedios: 2, portais: PORTAIS_CENTRO },
  { cores: 5, objetivos: [pulgas(M.mudanca), caixas(M.mudanca), coletar(4, 32)], paciente: 'gato', mapa: M.mudanca },
  { cores: 5, objetivos: [gelatina(M.jubileu), caixas(M.jubileu), pulgas(M.jubileu), travas(M.jubileu)], paciente: 'yorkshire', mapa: M.jubileu },
  // 61 a 75
  { cores: 5, objetivos: [espuma(40)], paciente: 'cao', mapa: M.primeiroBanho },
  { cores: 5, objetivos: [espuma(38), coletar(1, 26)], paciente: 'gato', mapa: M.bacia },
  { cores: 5, objetivos: [espuma(36), caixas(M.banhoCaixas)], paciente: 'hamster', mapa: M.banhoCaixas },
  { cores: 5, objetivos: [espuma(48), travas(M.chuveiro)], paciente: 'coelho', mapa: M.chuveiro },
  { cores: 5, objetivos: [espuma(46), pulgas(M.banhoPulgas)], paciente: 'salsicha', mapa: M.banhoPulgas },
  { cores: 5, objetivos: [espuma(44), gelatina(M.canteiroMolhado)], paciente: 'yorkshire', mapa: M.canteiroMolhado },
  { cores: 5, objetivos: [lama(M.lamaBanho), espuma(36)], paciente: 'cao', mapa: M.lamaBanho },
  { cores: 5, objetivos: [espuma(50)], paciente: 'gato', mapa: M.toalheiro },
  { cores: 5, objetivos: [espuma(34), travas(M.sabonete), coletar(4, 24)], paciente: 'coelho', mapa: M.sabonete },
  { cores: 5, objetivos: [remedios(3), espuma(46)], paciente: 'hamster', mapa: M.banhoRemedio, remedios: 3 },
  { cores: 5, objetivos: [gelatina(M.bolhas), espuma(40)], paciente: 'salsicha', mapa: M.bolhas },
  { cores: 5, objetivos: [espuma(42)], paciente: 'yorkshire', mapa: M.banhoRapido, tempo: true },
  { cores: 5, objetivos: [caixas(M.casinhaMolhada), espuma(44)], paciente: 'cao', mapa: M.casinhaMolhada },
  { cores: 5, objetivos: [espuma(44), travas(M.vendaval)], paciente: 'gato', mapa: M.vendaval, relogio: { jogadas: 13, chance: 0.02, max: 3 } },
  { cores: 5, objetivos: [espuma(48), pulgas(M.grandeBanho), caixas(M.grandeBanho), travas(M.grandeBanho)], paciente: 'yorkshire', mapa: M.grandeBanho },
];

const PRIMEIRA_VOLTA_FASES: FaseDef[] = BASES.map(({ tempo, ...base }, i) => {
  const [limite, ...estrelas] = RITMO[i] ?? [25, 3000, 6000, 9000];
  return { ...base, numero: i + 1, dificil: (i + 1) % 5 === 0, jogadas: tempo ? 0 : limite, ...(tempo && { tempo: limite }), estrelas };
});

/** Fases da primeira volta: as que têm ritmo próprio, medido pelo simulador. */
export const PRIMEIRA_VOLTA = BASES.length;
/** A segunda volta começa por aqui: as fases de aprender não se repetem. */
const VOLTA_DESDE = 16;
/** Jogadas (ou segundos) da segunda volta em relação à primeira. */
export const APERTO_DA_VOLTA = 0.93;
const PACIENTES_DA_VOLTA = ['gato', 'salsicha', 'cao', 'yorkshire', 'hamster', 'coelho'];
const NO_ESPELHO: Record<string, string> = { '>': '<', '<': '>' };

/** O mesmo desafio visto no espelho, com outro petisco, outro paciente e menos jogadas. */
export function noEspelho(f: FaseDef, numero: number): FaseDef {
  const vira = (c: number) => COLUNAS - 1 - c;
  return {
    ...f,
    numero,
    paciente: PACIENTES_DA_VOLTA[numero % PACIENTES_DA_VOLTA.length],
    jogadas: Math.round(f.jogadas * APERTO_DA_VOLTA),
    ...(f.tempo && { tempo: Math.round(f.tempo * APERTO_DA_VOLTA) }),
    objetivos: f.objetivos.map((o) => (o.tipo === 'coletar' ? { ...o, cor: (o.cor + 2) % f.cores } : o)),
    ...(f.mapa && { mapa: f.mapa.map((l) => [...l].reverse().map((x) => NO_ESPELHO[x] ?? x).join('')) }),
    ...(f.portais && { portais: f.portais.map(({ de, para }) => ({ de: { r: de.r, c: vira(de.c) }, para: { r: para.r, c: vira(para.c) } })) }),
  };
}

export const FASES: FaseDef[] = [
  ...PRIMEIRA_VOLTA_FASES,
  ...PRIMEIRA_VOLTA_FASES.slice(VOLTA_DESDE - 1).map((f, i) => noEspelho(f, PRIMEIRA_VOLTA + 1 + i)),
];

/** Moedas ganhas ao vencer uma fase: a primeira vitória paga bem, repetir paga pouco e fase difícil paga em dobro. */
export function moedasDaFase(estrelas: number, dificil = false, primeira = true) {
  return (primeira ? 20 + estrelas * 15 : 5 + estrelas * 5) * (dificil ? 2 : 1);
}

/** Patinhas da primeira vitória numa fase (ajudam na reforma). */
export const patinhasDaFase = (dificil = false) => (dificil ? 5 : 2);
