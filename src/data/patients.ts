// Pacientes que chegam à sala de espera. Os nomes vêm dos pacientes da FisioVet (Dra. Fabrine).
import { RACAS } from './racas';

export interface PatientDef {
  id: string;
  species: string;
  emoji: string;
  sprite: string; // textura em public/assets/pets
  /** Chance de chegar num pedido comum, comparada com a dos outros. */
  peso: number;
  /** Raça do portfólio (src/data/racas.ts): imagem em webp. */
  raca?: boolean;
}

export const PATIENTS: PatientDef[] = [
  { id: 'cao', species: 'Vira-lata caramelo', emoji: '🐶', sprite: 'pet-cachorro', peso: 3 },
  { id: 'gato', species: 'Gato', emoji: '🐱', sprite: 'pet-gato', peso: 4 },
  { id: 'coelho', species: 'Coelho', emoji: '🐰', sprite: 'pet-coelho', peso: 3 },
  { id: 'hamster', species: 'Hamster', emoji: '🐹', sprite: 'pet-hamster', peso: 3 },
  { id: 'salsicha', species: 'Salsicha', emoji: '🌭', sprite: 'pet-salsicha', peso: 2 },
  { id: 'yorkshire', species: 'Yorkshire', emoji: '🐕', sprite: 'pet-yorkshire', peso: 2 },
  ...RACAS.map((r) => ({ id: r.id, species: r.nome, emoji: '🐕', sprite: `pet-${r.id}`, peso: 1, raca: true })),
];

/** Quem chega no próximo pedido: os bichos que não são cachorro continuam aparecendo bastante. */
export function sortearPaciente(rng: () => number): PatientDef {
  let x = rng() * PATIENTS.reduce((n, p) => n + p.peso, 0);
  return PATIENTS.find((p) => (x -= p.peso) < 0) ?? PATIENTS[0];
}

/** Pacientes que saíram do jogo na versão 3 do save e quem ocupa o lugar deles. */
export const RETIRED_PATIENTS: Record<string, string> = { papagaio: 'salsicha', tartaruga: 'yorkshire' };

export const PET_NAMES = ['Olga Teresa', 'Amora', 'Kadu', 'Sol', 'Matilde', 'Teresa', 'Sorriso', 'Billy', 'Thor'];
