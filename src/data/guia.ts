// Guia da clínica: apresenta as telas do jogo aos poucos, com um presente por novidade experimentada.
// As regras ficam em src/core/guia.ts.
import type { PersonagemId } from './historia';
import type { Premio } from './premios';

export type PassoDoGuia =
  | 'carta' | 'roleta' | 'memoria' | 'figurinha'
  | 'canteiro' | 'receita' | 'plantao' | 'fases'
  | 'ajudante' | 'van' | 'prontuario' | 'corrida';

export interface PassoDef {
  id: PassoDoGuia;
  texto: string;
  icone: string;
  premio: Premio;
}

export interface EtapaDoGuia {
  nome: string;
  quem: PersonagemId; // quem apresenta
  fala: string;
  desdeCapitulo: number;
  passos: PassoDef[];
  premio: Premio; // por terminar os quatro
}

export const GUIA_DA_CLINICA: EtapaDoGuia[] = [
  {
    nome: 'Conhecendo a rua', quem: 'lurdes', desdeCapitulo: 2, fala: 'Vem cá que eu te mostro o bairro!',
    passos: [
      { id: 'carta', texto: 'Abra uma carta do bairro', icone: 'carta', premio: { moedas: 40 } },
      { id: 'roleta', texto: 'Gire a roleta', icone: 'hud-roleta', premio: { energia: 20 } },
      { id: 'memoria', texto: 'Jogue a Memória do dia', icone: 'memoria', premio: { ingressos: 2 } },
      { id: 'figurinha', texto: 'Ganhe uma figurinha', icone: 'hud-figurinhas', premio: { moedas: 40 } },
    ],
    premio: { energia: 40, presente: 1 },
  },
  {
    nome: 'Hora de brincar', quem: 'teo', desdeCapitulo: 3, fala: 'Aposto que você não conhece todos os jogos!',
    passos: [
      { id: 'canteiro', texto: 'Termine um canteiro', icone: 'pa', premio: { ingressos: 3 } },
      { id: 'receita', texto: 'Descubra uma receita', icone: 'remedios-5', premio: { moedas: 80 } },
      { id: 'plantao', texto: 'Faça 5 pontos no Plantão', icone: 'plantao', premio: { energia: 30 } },
      { id: 'fases', texto: 'Vença 3 fases no Combina', icone: 'combina-novelo', premio: { patinhas: 5 } },
    ],
    premio: { energia: 50, figurinhas: 1, tesoura: 1 },
  },
  {
    nome: 'Clínica famosa', quem: 'bia', desdeCapitulo: 4, fala: 'Anotei tudo o que falta para a gente ficar famosa!',
    passos: [
      { id: 'ajudante', texto: 'Chame o primeiro ajudante', icone: 'lurdes-rosto', premio: { moedas: 150 } },
      { id: 'van', texto: 'Mande uma van de doações', icone: 'fig-van', premio: { energia: 40 } },
      { id: 'prontuario', texto: 'Guarde um prontuário', icone: 'prontuario', premio: { figurinhas: 1 } },
      { id: 'corrida', texto: 'Vença uma corrida do bairro', icone: 'hud-bandeira', premio: { fichas: 1 } },
    ],
    premio: { moedas: 400, energia: 80, coringa: 1 },
  },
];
