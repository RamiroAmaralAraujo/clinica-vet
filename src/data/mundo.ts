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

/** Só o que o jogador não controla: a cidade, a rua e o chão. Os objetos do terreno ficam em construcao.ts. */
export const REGRAS_CAMADAS: RegraCamada[] = [
  // a cidade em volta (chão, prédios, casas, praça) está sempre lá
  ...Object.keys(CAMADAS)
    .filter((n) => n.startsWith('cidade-'))
    .map((camada) => ({ camada })),
  { camada: 'chao-seco', ate: SECO_ATE_JARDIM },
  { camada: 'chao-verde', desde: SECO_ATE_JARDIM },
  { camada: 'mato', ate: 1 }, // várias touceiras: src/data/mato.ts
  { camada: 'van', desde: 7 },
  ...[0, 1, 2, 3].map((i) => ({ camada: `poste-${i}` })),
];

/** Tarefas que mexem na clínica ou no chão, e não num objeto novo: para onde a câmera olha (ponto do mapa). */
export const FOCO_DA_TAREFA: Record<string, string> = {
  terreno: 'icone-terreno',
  jardim: 'icone-terreno',
};

/** O que um ícone do mapa faz ao ser tocado. */
export type AcaoMundo = 'atendimentos' | 'combina' | 'pescaria' | 'reforma' | 'comprar' | 'minigame';

export interface PontoDeInteresse {
  id: string;
  acao: AcaoMundo;
  icone: string; // textura do ícone dentro do balão
  rotulo: string;
  objeto?: string; // objeto do terreno que o ícone acompanha, onde quer que o jogador o coloque
  desvio?: number; // px para o lado, quando dois ícones ficam no mesmo objeto
  lugar?: { x: number; y: number }; // ponto da cidade, fora do terreno (minigames)
  ancora: string; // ponto do mapa onde fica a ponta do balão (se o objeto não estiver no terreno)
  destino: string; // ponto do mapa até onde a Fabrine anda (idem)
  trancado?: boolean;
  abre?: number; // trancado: capítulo em que abre
  alerta?: boolean;
}

/** Imagem que o painel da reforma mostra para cada tarefa: primeiro em silhueta, depois pronta. */
export const IMAGEM_DA_TAREFA: Record<string, string> = {
  terreno: 'obj-clinica-velha-0',
  banco: 'obj-banco-0',
  casinha: 'obj-casinha-0',
  parquinho: 'obj-parquinho-0',
  piscina: 'obj-piscina-0',
  jardim: 'obj-arvore-0',
  fachada: 'obj-clinica-nova-0',
};
