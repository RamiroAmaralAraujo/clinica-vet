// Festas do bairro: cada uma aparece sozinha na sua época do ano, enfeita a cidade e junta enfeites por prêmios.
// Regras em src/core/Festas.ts.
import type { Premio } from './premios';

export interface FestaDef {
  id: string;
  nome: string;
  texto: string; // o que o bairro está fazendo
  de: [mes: number, dia: number];
  ate: [mes: number, dia: number]; // inclusive; antes de `de` = passa da virada do ano
  icone: string; // o enfeite que se junta
  peca?: 'arvore-natal' | 'praca-junina'; // enfeite grande na praça
  cordao: { tipo: 'luz' | 'bandeira'; cores: number[] }; // de poste a poste
}

export const FESTAS: FestaDef[] = [
  { id: 'natal', nome: 'Natal dos bichos', texto: 'O bairro está enfeitando a árvore da praça. Cada paciente atendido pendura uma bolinha!', de: [12, 1], ate: [1, 6], icone: 'festa-natal', peca: 'arvore-natal', cordao: { tipo: 'luz', cores: [0xff5a5a, 0xffe14d, 0x6fe07a, 0x6fc8ff] } },
  { id: 'carnaval', nome: 'Bloco das patinhas', texto: 'O bloco do bairro vai sair! Cada paciente atendido ganha uma máscara para o desfile.', de: [2, 1], ate: [2, 20], icone: 'festa-carnaval', cordao: { tipo: 'bandeira', cores: [0xff6fc0, 0xffd23f, 0x9b6be0, 0x42c9e0] } },
  { id: 'pascoa', nome: 'Caça aos ovos', texto: 'Os coelhos do bairro esconderam ovos coloridos. Cada paciente atendido acha um!', de: [3, 20], ate: [4, 12], icone: 'festa-pascoa', cordao: { tipo: 'bandeira', cores: [0xa8f0ff, 0xffc0dd, 0xfff1a8, 0xc9f2b0] } },
  { id: 'junina', nome: 'Arraial dos bichos', texto: 'Tem fogueira na praça! Cada paciente atendido vira uma bandeirinha no arraial.', de: [6, 1], ate: [7, 5], icone: 'festa-junina', peca: 'praca-junina', cordao: { tipo: 'bandeira', cores: [0xff5a5a, 0xffd23f, 0x4fc3f0, 0x6fe07a] } },
  { id: 'veterinaria', nome: 'Semana da veterinária', texto: 'Dia 9 de setembro é o dia de quem cuida dos bichos. O bairro inteiro quer agradecer à Dra. Fabrine!', de: [9, 1], ate: [9, 15], icone: 'festa-vet', cordao: { tipo: 'bandeira', cores: [0x42c9e0, 0xffffff, 0x9b6be0, 0xffffff] } },
  { id: 'primavera', nome: 'Festa da primavera', texto: 'As flores voltaram, e dia 4 de outubro é o dia dos animais. Cada paciente atendido planta uma flor!', de: [9, 22], ate: [10, 12], icone: 'festa-primavera', cordao: { tipo: 'bandeira', cores: [0xff9fd0, 0xffe14d, 0xb79bff, 0xa8e88a] } },
];

export const FESTA = {
  porPedido: 1,
  porCaso: 3,
  porFase: 2,
  marcos: [
    { em: 8, premio: { moedas: 120, ingressos: 3 } },
    { em: 20, premio: { energia: 20, figurinhas: 1 } },
    { em: 40, premio: { moedas: 350, presente: 1, ingressos: 5 } },
    { em: 65, premio: { patinhas: 8, figurinhas: 2, tesoura: 1 } },
    { em: 100, premio: { moedas: 1200, bau: 1, coringa: 1, figurinhas: 3 } },
  ] as { em: number; premio: Premio }[],
};
