// Pacientes que chegam à sala de espera. Os nomes vêm dos pacientes da FisioVet (Dra. Fabrine).
export interface PatientDef {
  id: string;
  species: string;
  emoji: string;
  sprite: string; // textura em public/assets/pets
}

export const PATIENTS: PatientDef[] = [
  { id: 'cao', species: 'Vira-lata caramelo', emoji: '🐶', sprite: 'pet-cachorro' },
  { id: 'gato', species: 'Gato', emoji: '🐱', sprite: 'pet-gato' },
  { id: 'coelho', species: 'Coelho', emoji: '🐰', sprite: 'pet-coelho' },
  { id: 'hamster', species: 'Hamster', emoji: '🐹', sprite: 'pet-hamster' },
  { id: 'salsicha', species: 'Salsicha', emoji: '🌭', sprite: 'pet-salsicha' },
  { id: 'yorkshire', species: 'Yorkshire', emoji: '🐕', sprite: 'pet-yorkshire' },
];

/** Pacientes que saíram do jogo na versão 3 do save e quem ocupa o lugar deles. */
export const RETIRED_PATIENTS: Record<string, string> = { papagaio: 'salsicha', tartaruga: 'yorkshire' };

export const PET_NAMES = ['Olga Teresa', 'Amora', 'Kadu', 'Sol', 'Matilde', 'Teresa', 'Sorriso', 'Billy', 'Thor'];
