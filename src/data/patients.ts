// Pacientes que chegam à sala de espera. No protótipo são só um emoji e um nome.
export interface PatientDef {
  id: string;
  species: string;
  emoji: string;
  sprite: string; // textura em public/assets/pets
}

export const PATIENTS: PatientDef[] = [
  { id: 'cao', species: 'Cão', emoji: '🐶', sprite: 'pet-cachorro' },
  { id: 'gato', species: 'Gato', emoji: '🐱', sprite: 'pet-gato' },
  { id: 'coelho', species: 'Coelho', emoji: '🐰', sprite: 'pet-coelho' },
  { id: 'hamster', species: 'Hamster', emoji: '🐹', sprite: 'pet-hamster' },
  { id: 'papagaio', species: 'Papagaio', emoji: '🦜', sprite: 'pet-papagaio' },
  { id: 'tartaruga', species: 'Tartaruga', emoji: '🐢', sprite: 'pet-tartaruga' },
];

export const PET_NAMES = ['Thor', 'Mel', 'Pipoca', 'Luna', 'Bob', 'Nina', 'Paçoca', 'Fred', 'Amora', 'Zeca'];
