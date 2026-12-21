// Mini mundo 2.5D: o mapa em volta da clínica que abre o jogo.
// As camadas (imagens recortadas) e os pontos de tela vêm de arte/blender/mundo_camadas.py
// (via arte/scripts/mundo_jogo.py, que gera mundoCamadas.ts). Aqui fica o que cada etapa mostra.

/** Quantas tarefas de reforma precisam estar feitas para cada camada aparecer.
 *  `ate` = some quando chega nesse número (a versão velha dá lugar à nova). */
export interface RegraCamada {
  camada: string;
  desde?: number;
  ate?: number;
}

import { CAMADAS } from './mundoCamadas';

const SECO_ATE_JARDIM = 6; // a tarefa 6 (jardim) deixa a grama, as árvores e os arbustos verdes

export const REGRAS_CAMADAS: RegraCamada[] = [
  // a cidade em volta (chão, prédios, casas, praça) está sempre lá
  ...Object.keys(CAMADAS)
    .filter((n) => n.startsWith('cidade-'))
    .map((camada) => ({ camada })),
  { camada: 'chao-seco', ate: SECO_ATE_JARDIM },
  { camada: 'chao-verde', desde: SECO_ATE_JARDIM },
  { camada: 'entulho', ate: 1 },
  { camada: 'banco', desde: 2 },
  { camada: 'casinha-velha', ate: 3 },
  { camada: 'casinha-nova', desde: 3 },
  { camada: 'parquinho', desde: 4 },
  { camada: 'piscina', desde: 5 },
  { camada: 'cerca-velha', ate: SECO_ATE_JARDIM },
  { camada: 'cerca-nova', desde: SECO_ATE_JARDIM },
  { camada: 'clinica-velha', ate: 7 },
  { camada: 'clinica-nova', desde: 7 },
  { camada: 'van', desde: 7 },
  ...[0, 1, 2, 3].map((i) => ({ camada: `poste-${i}` })),
  ...Array.from({ length: 10 }, (_, i) => [
    { camada: `arv-${i}-seca`, ate: SECO_ATE_JARDIM },
    { camada: `arv-${i}-verde`, desde: SECO_ATE_JARDIM },
  ]).flat(),
  ...Array.from({ length: 8 }, (_, i) => [
    { camada: `arb-${i}-seco`, ate: SECO_ATE_JARDIM },
    { camada: `arb-${i}-flor`, desde: SECO_ATE_JARDIM },
  ]).flat(),
];

/** Camada que a câmera mostra quando cada tarefa de reforma fica pronta (mesma ordem de TAREFAS_REFORMA). */
export const FOCO_DA_TAREFA: Record<string, string> = {
  terreno: 'chao-seco',
  banco: 'banco',
  casinha: 'casinha-nova',
  parquinho: 'parquinho',
  piscina: 'piscina',
  jardim: 'arv-4-verde',
  fachada: 'clinica-nova',
};

/** Caminhos por onde a Fabrine anda (pontos de mundoCamadas.ts ligados entre si). */
export const CAMINHOS: [string, string][] = [
  ['calcada-esq', 'calcada-meio'],
  ['calcada-meio', 'calcada-dir'],
  ['calcada-meio', 'porta'],
  ['calcada-esq', 'banco'],
  ['calcada-esq', 'trilha-esq-1'],
  ['trilha-esq-1', 'trilha-esq-2'],
  ['trilha-esq-2', 'parquinho'],
  ['calcada-dir', 'trilha-dir-1'],
  ['trilha-dir-1', 'trilha-dir-2'],
  ['trilha-dir-2', 'piscina'],
];

/** O que um ícone do mapa faz ao ser tocado. */
export type AcaoMundo = 'atendimentos' | 'combina' | 'em-breve' | 'reforma' | 'comprar';

export interface PontoDeInteresse {
  id: string;
  acao: AcaoMundo;
  icone: string; // textura do ícone dentro do balão
  rotulo: string;
  ancora: string; // ponto de tela onde fica a ponta do balão
  destino: string; // ponto do caminho até onde a Fabrine anda
  trancado?: boolean;
  alerta?: boolean;
}

/** Imagem (camada) que o painel da reforma mostra para cada tarefa: primeiro em silhueta, depois pronta. */
export const IMAGEM_DA_TAREFA: Record<string, string> = {
  terreno: 'clinica-velha',
  banco: 'banco',
  casinha: 'casinha-nova',
  parquinho: 'parquinho',
  piscina: 'piscina',
  jardim: 'arv-1-verde',
  fachada: 'clinica-nova',
};

/**
 * Até onde a câmera pode rolar, em pixels do mapa (o mapa começa em y = 0; valores negativos
 * mostram o céu acima dele). A cidade passa um pouco dessa área, então a borda fica fora da tela.
 */
export const AREA_CAMERA = { x: 0, y: -190, w: 1260, h: 1280 };

/**
 * Onde a guia prende em quem passeia com cachorro, por folha ('passeio-1-desce'...): a mão da pessoa
 * e a coleira do cachorro, em fração do quadro a partir do pé (x para o lado do movimento, y para cima).
 */
export const GUIA_DO_PASSEIO: Record<string, { mao: { x: number; y: number }; coleira: { x: number; y: number } }> = {};
