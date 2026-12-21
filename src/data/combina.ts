// Conteúdo do minigame "Combina Pet": as peças (petiscos e mimos dos pacientes) e as fases.
import { contarMapa, type FaseDef } from '../core/combina';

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
  { id: 'martelo', nome: 'Martelinho', icone: '🔨', custo: 40, ajuda: 'Toque numa casa para quebrar a peça ou tirar uma camada do obstáculo.' },
  { id: 'troca', nome: 'Troca livre', icone: '🔄', custo: 40, ajuda: 'Toque em duas peças vizinhas para trocar, mesmo sem combinar.' },
  { id: 'misturar', nome: 'Misturar', icone: '🔀', custo: 30, ajuda: 'Mistura todas as peças soltas do tabuleiro.' },
];
/** Comprar mais jogadas quando elas acabam. */
export const MAIS_JOGADAS = { qtd: 5, custo: 60 };
/** Nas fases com tempo, o mesmo botão dá segundos a mais. */
export const SEGUNDOS_EXTRAS = 15;
/** Especiais que dá para levar para a fase antes de começar. */
export const REFORCOS: { tipo: 'linhaH' | 'bomba' | 'arcoiris'; nome: string; custo: number }[] = [
  { tipo: 'linhaH', nome: 'Listrado', custo: 30 },
  { tipo: 'bomba', nome: 'Brilhante', custo: 50 },
  { tipo: 'arcoiris', nome: 'Novelo', custo: 80 },
];

/*
 * Cada fase é uma sessão de fisioterapia de um paciente. Mapa (8 linhas de 8 letras):
 *   .  normal   g/G gelatina (1/2 camadas)   i/I gelo (1/2 camadas)   #  grade
 *   c/C caixinha (1/2 camadas)                r  remédio (começa ali)
 *   l  lama (cresce se não for limpa)          t  bomba-relógio      x  buraco (sem casa)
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
  portais: ['...xx...', '...xx...', '...xx...', '........', '........', '........', '........', '........'],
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
};
const n = (m: string[]) => contarMapa(m);

export const FASES: FaseDef[] = [
  { numero: 1, jogadas: 20, cores: 5, objetivos: [{ tipo: 'pontos', valor: 3000 }], estrelas: [3000, 5000, 7000], paciente: 'cao' },
  { numero: 2, jogadas: 20, cores: 5, objetivos: [{ tipo: 'coletar', cor: 0, qtd: 20 }], estrelas: [1500, 3200, 5000], paciente: 'gato' },
  { numero: 3, jogadas: 22, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.gelatinaCentro).gelatina }], estrelas: [2500, 4500, 6500], paciente: 'coelho', mapa: M.gelatinaCentro },
  { numero: 4, jogadas: 20, cores: 5, objetivos: [{ tipo: 'caixas', qtd: n(M.caixasMeio).caixas }], estrelas: [2000, 4000, 6000], paciente: 'hamster', mapa: M.caixasMeio },
  { numero: 5, jogadas: 22, cores: 5, objetivos: [{ tipo: 'travas', qtd: n(M.geloMeio).travas }], estrelas: [2500, 4500, 7000], paciente: 'salsicha', mapa: M.geloMeio },
  { numero: 6, jogadas: 30, cores: 5, objetivos: [{ tipo: 'remedios', qtd: 2 }], estrelas: [3000, 5500, 8000], paciente: 'yorkshire', mapa: M.remedios, remedios: 2 },
  { numero: 7, jogadas: 25, cores: 6, objetivos: [{ tipo: 'travas', qtd: n(M.grades).travas }, { tipo: 'coletar', cor: 2, qtd: 18 }], estrelas: [3000, 5500, 8000], paciente: 'cao', mapa: M.grades },
  { numero: 8, jogadas: 28, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.gelatinaMoldura).gelatina }], estrelas: [4000, 7000, 10000], paciente: 'gato', mapa: M.gelatinaMoldura },
  { numero: 9, jogadas: 28, cores: 6, objetivos: [{ tipo: 'caixas', qtd: n(M.caixasDuplas).caixas }], estrelas: [3500, 6500, 9500], paciente: 'coelho', mapa: M.caixasDuplas },
  { numero: 10, jogadas: 28, cores: 6, objetivos: [{ tipo: 'gelatina', qtd: n(M.geloEGelatina).gelatina }, { tipo: 'travas', qtd: n(M.geloEGelatina).travas }], estrelas: [4000, 7000, 10000], paciente: 'hamster', mapa: M.geloEGelatina },
  { numero: 11, jogadas: 30, cores: 5, objetivos: [{ tipo: 'remedios', qtd: 2 }, { tipo: 'caixas', qtd: n(M.remedioCaixas).caixas }], estrelas: [5000, 8500, 12000], paciente: 'salsicha', mapa: M.remedioCaixas, remedios: 2 },
  { numero: 12, jogadas: 28, cores: 6, objetivos: [{ tipo: 'pontos', valor: 9000 }, { tipo: 'caixas', qtd: n(M.festa).caixas }], estrelas: [9000, 13000, 17000], paciente: 'yorkshire', mapa: M.festa },
  { numero: 13, jogadas: 26, cores: 5, objetivos: [{ tipo: 'lama', qtd: n(M.lamaFundo).lama }], estrelas: [3000, 5500, 8000], paciente: 'gato', mapa: M.lamaFundo },
  { numero: 14, jogadas: 22, cores: 5, objetivos: [{ tipo: 'coletar', cor: 4, qtd: 22 }], estrelas: [2500, 4500, 6500], paciente: 'coelho', mapa: M.coracao },
  { numero: 15, jogadas: 25, cores: 5, objetivos: [{ tipo: 'pontos', valor: 9000 }], estrelas: [9000, 12000, 15000], paciente: 'hamster', mapa: M.relogios, relogio: { jogadas: 12, chance: 0.03, max: 3 } },
  { numero: 16, jogadas: 0, tempo: 90, cores: 5, objetivos: [{ tipo: 'pontos', valor: 12000 }], estrelas: [12000, 16000, 20000], paciente: 'salsicha' },
  { numero: 17, jogadas: 22, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.esteiraGelatina).gelatina }], estrelas: [3000, 5500, 8000], paciente: 'yorkshire', mapa: M.esteiraGelatina },
  {
    numero: 18,
    jogadas: 34,
    cores: 5,
    objetivos: [{ tipo: 'remedios', qtd: 2 }],
    estrelas: [3500, 6000, 9000],
    paciente: 'cao',
    mapa: M.portais,
    remedios: 2,
    portais: [{ de: { r: 7, c: 2 }, para: { r: 3, c: 3 } }, { de: { r: 7, c: 5 }, para: { r: 3, c: 4 } }],
  },
  { numero: 19, jogadas: 28, cores: 5, objetivos: [{ tipo: 'lama', qtd: n(M.lamaCaixas).lama }, { tipo: 'caixas', qtd: n(M.lamaCaixas).caixas }], estrelas: [4000, 7000, 10000], paciente: 'gato', mapa: M.lamaCaixas },
  { numero: 20, jogadas: 0, tempo: 100, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.ilhas).gelatina }], estrelas: [5000, 8000, 11000], paciente: 'coelho', mapa: M.ilhas },
  { numero: 21, jogadas: 30, cores: 5, objetivos: [{ tipo: 'lama', qtd: n(M.lamaRelogio).lama }], estrelas: [8000, 16000, 24000], paciente: 'hamster', mapa: M.lamaRelogio, relogio: { jogadas: 18 } },
  { numero: 22, jogadas: 24, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.diamante).gelatina }], estrelas: [7000, 13000, 19000], paciente: 'salsicha', mapa: M.diamante },
  { numero: 23, jogadas: 22, cores: 5, objetivos: [{ tipo: 'caixas', qtd: n(M.esteiraCaixas).caixas }], estrelas: [6000, 11000, 16000], paciente: 'yorkshire', mapa: M.esteiraCaixas },
  { numero: 24, jogadas: 0, tempo: 75, cores: 5, objetivos: [{ tipo: 'coletar', cor: 1, qtd: 40 }], estrelas: [9000, 17000, 25000], paciente: 'gato' },
  {
    numero: 25,
    jogadas: 25,
    cores: 5,
    objetivos: [{ tipo: 'gelatina', qtd: n(M.portaisGelatina).gelatina }],
    estrelas: [9000, 16000, 24000],
    paciente: 'coelho',
    mapa: M.portaisGelatina,
    portais: [{ de: { r: 7, c: 2 }, para: { r: 3, c: 3 } }, { de: { r: 7, c: 5 }, para: { r: 3, c: 4 } }],
  },
  { numero: 26, jogadas: 26, cores: 5, objetivos: [{ tipo: 'caixas', qtd: n(M.relogioCaixas).caixas }], estrelas: [6000, 12000, 18000], paciente: 'cao', mapa: M.relogioCaixas, relogio: { jogadas: 10, chance: 0.03, max: 2 } },
  { numero: 27, jogadas: 30, cores: 5, objetivos: [{ tipo: 'travas', qtd: n(M.geloLama).travas }, { tipo: 'lama', qtd: n(M.geloLama).lama }], estrelas: [9000, 17000, 25000], paciente: 'hamster', mapa: M.geloLama },
  { numero: 28, jogadas: 0, tempo: 65, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.gelatinaCentro).gelatina }], estrelas: [6000, 11000, 16000], paciente: 'salsicha', mapa: M.gelatinaCentro },
  { numero: 29, jogadas: 30, cores: 5, objetivos: [{ tipo: 'remedios', qtd: 2 }], estrelas: [15000, 30000, 45000], paciente: 'yorkshire', mapa: M.esteiraRemedios, remedios: 2 },
  { numero: 30, jogadas: 34, cores: 5, objetivos: [{ tipo: 'gelatina', qtd: n(M.grandeFesta).gelatina }, { tipo: 'caixas', qtd: n(M.grandeFesta).caixas }, { tipo: 'lama', qtd: n(M.grandeFesta).lama }], estrelas: [12000, 22000, 32000], paciente: 'gato', mapa: M.grandeFesta },
];

/** Moedas ganhas ao vencer uma fase (vão para a mesma carteira da clínica). */
export function moedasDaFase(estrelas: number) {
  return 10 + estrelas * 10;
}
