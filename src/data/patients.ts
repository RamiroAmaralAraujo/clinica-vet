// Pacientes que chegam à sala de espera. No protótipo são só um emoji e um nome.
export interface PatientDef {
  id: string;
  species: string;
  emoji: string;
}

export const PATIENTS: PatientDef[] = [
  { id: 'cao', species: 'Cão', emoji: '🐶' },
  { id: 'gato', species: 'Gato', emoji: '🐱' },
  { id: 'coelho', species: 'Coelho', emoji: '🐰' },
  { id: 'hamster', species: 'Hamster', emoji: '🐹' },
  { id: 'papagaio', species: 'Papagaio', emoji: '🦜' },
  { id: 'tartaruga', species: 'Tartaruga', emoji: '🐢' },
];

export const PET_NAMES = ['Thor', 'Mel', 'Pipoca', 'Luna', 'Bob', 'Nina', 'Paçoca', 'Fred', 'Amora', 'Zeca'];
