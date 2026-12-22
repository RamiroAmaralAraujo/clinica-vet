// Catálogo de todas as entidades 3D do protótipo, separadas por grupo.
import type * as THREE from 'three';
import type { ChainId } from '../../data/chains';
import * as cur from './curativos';
import * as rem from './remedios';
import * as pet from './petshop';
import * as ger from './geradores';
import * as per from './personagens';
import * as cen from './cenario';
import * as ui from './interface';

export type Grupo = 'Curativos' | 'Remédios' | 'Pet shop' | 'Geradores' | 'Personagens' | 'Cenário' | 'Interface';

export interface Entidade {
  id: string;
  nome: string;
  grupo: Grupo;
  build: () => THREE.Object3D;
  /** Giro padrão para a vista 3/4 do ícone. */
  rotY?: number;
}

/** O protótipo parou nas três primeiras cadeias; a de fisioterapia só existe no jogo. */
type CadeiaDoPrototipo = Exclude<ChainId, 'fisio'>;

export const CADEIA_MODELOS: Record<CadeiaDoPrototipo, (() => THREE.Object3D)[]> = {
  curativos: [cur.algodao, cur.gaze, cur.esparadrapo, cur.curativoAdesivo, cur.atadura, cur.tala, cur.colarElizabetano, cur.kitSutura],
  remedios: [rem.comprimido, rem.cartela, rem.gotas, rem.xarope, rem.pomada, rem.seringa, rem.vacina, rem.bolsaSoro],
  petshop: [pet.petisco, pet.saquinho, pet.poteRacao, pet.bolinha, pet.coleira, pet.caminha, pet.arranhador, pet.casinha],
};

export const GERADOR_MODELOS: Record<string, () => THREE.Object3D> = {
  armario_curativos: ger.armarioCurativos,
  farmacia: ger.farmacia,
  prateleira_petshop: ger.prateleiraPetshop,
};

const NOMES: Record<CadeiaDoPrototipo, string[]> = {
  curativos: ['Algodão', 'Gaze', 'Esparadrapo', 'Curativo adesivo', 'Atadura', 'Tala', 'Colar elizabetano', 'Kit de sutura'],
  remedios: ['Comprimido', 'Cartela de comprimidos', 'Gotas', 'Xarope', 'Pomada', 'Seringa', 'Vacina', 'Bolsa de soro'],
  petshop: ['Petisco', 'Saquinho de ração', 'Pote de ração', 'Bolinha', 'Coleira', 'Caminha', 'Arranhador', 'Casinha'],
};
const GRUPO: Record<CadeiaDoPrototipo, Grupo> = { curativos: 'Curativos', remedios: 'Remédios', petshop: 'Pet shop' };

export const ENTIDADES: Entidade[] = [
  ...(Object.keys(CADEIA_MODELOS) as CadeiaDoPrototipo[]).flatMap((c) =>
    CADEIA_MODELOS[c].map((build, i) => ({ id: `${c}-${i + 1}`, nome: `${NOMES[c][i]} (nv ${i + 1})`, grupo: GRUPO[c], build })),
  ),
  { id: 'gerador-armario', nome: 'Armário de curativos', grupo: 'Geradores', build: ger.armarioCurativos },
  { id: 'gerador-farmacia', nome: 'Farmácia', grupo: 'Geradores', build: ger.farmacia },
  { id: 'gerador-petshop', nome: 'Prateleira do pet shop', grupo: 'Geradores', build: ger.prateleiraPetshop },
  { id: 'pet-cao-doente', nome: 'Cão (doente)', grupo: 'Personagens', build: () => per.cao('doente'), rotY: -0.2 },
  { id: 'pet-cao-feliz', nome: 'Cão (feliz)', grupo: 'Personagens', build: () => per.cao('feliz'), rotY: -0.2 },
  { id: 'pet-gato-doente', nome: 'Gato (doente)', grupo: 'Personagens', build: () => per.gato('doente'), rotY: -0.2 },
  { id: 'pet-gato-feliz', nome: 'Gato (feliz)', grupo: 'Personagens', build: () => per.gato('feliz'), rotY: -0.2 },
  { id: 'pet-coelho-doente', nome: 'Coelho (doente)', grupo: 'Personagens', build: () => per.coelho('doente'), rotY: -0.2 },
  { id: 'pet-coelho-feliz', nome: 'Coelho (feliz)', grupo: 'Personagens', build: () => per.coelho('feliz'), rotY: -0.2 },
  { id: 'veterinaria', nome: 'Veterinária', grupo: 'Personagens', build: per.veterinaria, rotY: -0.2 },
  { id: 'cen-predio', nome: 'Prédio da clínica', grupo: 'Cenário', build: cen.predioClinica, rotY: 0.6 },
  { id: 'cen-arvore', nome: 'Árvore', grupo: 'Cenário', build: () => cen.arvore() },
  { id: 'cen-arbusto', nome: 'Arbusto florido', grupo: 'Cenário', build: () => cen.arbustoFlorido() },
  { id: 'cen-banco', nome: 'Banco', grupo: 'Cenário', build: cen.banco },
  { id: 'cen-poste', nome: 'Poste de luz', grupo: 'Cenário', build: cen.poste },
  { id: 'cen-cone', nome: 'Cone de obra', grupo: 'Cenário', build: cen.coneObra },
  { id: 'cen-entulho', nome: 'Entulho da reforma', grupo: 'Cenário', build: cen.entulho },
  { id: 'cen-placa', nome: 'Placa da clínica', grupo: 'Cenário', build: cen.placaClinica, rotY: 0.3 },
  { id: 'cen-area-espera', nome: 'Área de espera (reformada)', grupo: 'Cenário', build: cen.areaEspera },
  { id: 'ui-moeda', nome: 'Moeda', grupo: 'Interface', build: ui.moeda, rotY: 0 },
  { id: 'ui-energia', nome: 'Energia', grupo: 'Interface', build: ui.energia, rotY: 0 },
  { id: 'ui-gema', nome: 'Gema', grupo: 'Interface', build: ui.gema, rotY: 0 },
  { id: 'ui-estrela', nome: 'Estrela de experiência', grupo: 'Interface', build: ui.estrela, rotY: 0 },
  { id: 'ui-maleta', nome: 'Maleta (inventário)', grupo: 'Interface', build: ui.maleta },
];

export function entidadePorId(id: string): Entidade | undefined {
  return ENTIDADES.find((e) => e.id === id);
}
