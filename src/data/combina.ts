// Conteúdo do minigame "Combina Pet": as peças (petiscos e mimos dos pacientes) e as fases.
import type { FaseDef } from '../core/combina';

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

/** Cada fase é uma sessão de fisioterapia de um paciente. Pontos de estrela crescem aos poucos. */
export const FASES: FaseDef[] = [
  { numero: 1, jogadas: 20, cores: 5, objetivos: [{ tipo: 'pontos', valor: 1500 }], estrelas: [1500, 3000, 4500], paciente: 'cao' },
  { numero: 2, jogadas: 20, cores: 5, objetivos: [{ tipo: 'coletar', cor: 0, qtd: 20 }], estrelas: [1500, 3200, 5000], paciente: 'gato' },
  { numero: 3, jogadas: 22, cores: 5, objetivos: [{ tipo: 'coletar', cor: 1, qtd: 18 }, { tipo: 'coletar', cor: 2, qtd: 18 }], estrelas: [2000, 4000, 6000], paciente: 'coelho' },
  { numero: 4, jogadas: 20, cores: 6, objetivos: [{ tipo: 'pontos', valor: 3000 }], estrelas: [3000, 5000, 7000], paciente: 'hamster' },
  { numero: 5, jogadas: 22, cores: 6, objetivos: [{ tipo: 'coletar', cor: 3, qtd: 22 }], estrelas: [2500, 4500, 6500], paciente: 'salsicha' },
  { numero: 6, jogadas: 22, cores: 6, objetivos: [{ tipo: 'coletar', cor: 4, qtd: 20 }, { tipo: 'coletar', cor: 5, qtd: 20 }], estrelas: [3000, 5500, 8000], paciente: 'yorkshire' },
  { numero: 7, jogadas: 24, cores: 6, objetivos: [{ tipo: 'pontos', valor: 5000 }], estrelas: [5000, 7500, 10000], paciente: 'cao' },
  { numero: 8, jogadas: 24, cores: 6, objetivos: [{ tipo: 'coletar', cor: 0, qtd: 25 }, { tipo: 'coletar', cor: 2, qtd: 25 }], estrelas: [3500, 6000, 9000], paciente: 'gato' },
  { numero: 9, jogadas: 22, cores: 6, objetivos: [{ tipo: 'coletar', cor: 1, qtd: 30 }], estrelas: [3500, 6500, 9500], paciente: 'coelho' },
  { numero: 10, jogadas: 25, cores: 6, objetivos: [{ tipo: 'pontos', valor: 8000 }, { tipo: 'coletar', cor: 4, qtd: 25 }], estrelas: [8000, 11000, 14000], paciente: 'salsicha' },
];

/** Moedas ganhas ao vencer uma fase (vão para a mesma carteira da clínica). */
export function moedasDaFase(estrelas: number) {
  return 10 + estrelas * 10;
}
