import { CASOS, type CasoDef } from '../data/casos';
import { PATINHAS_DO_PRONTUARIO } from '../data/prontuarios';
import type { Game } from './Game';

export interface Prontuario {
  pet: string;
  patientId: string;
  quem: CasoDef['quem'];
  /** Casos já resolvidos, na ordem da história. */
  paginas: CasoDef[];
  /** Quantas páginas a história toda escreve. */
  total: number;
  completo: boolean;
  guardado: boolean;
}

const marca = (pet: string) => `prontuario_${pet}`;

/** Os pacientes especiais que já passaram pela Fabrine, na ordem em que apareceram. */
export function prontuarios(g: Game): Prontuario[] {
  const feitos = g.state.historia.casos;
  const pets = [...new Set(CASOS.map((c) => c.pet))];
  return pets
    .map((pet) => {
      const todos = CASOS.filter((c) => c.pet === pet);
      const paginas = todos.filter((c) => feitos.includes(c.id));
      return {
        pet, patientId: todos[0].patientId, quem: todos[0].quem, paginas, total: todos.length,
        completo: paginas.length === todos.length, guardado: g.state.seenChapters.includes(marca(pet)),
      };
    })
    .filter((p) => p.paginas.length);
}

export const prontuarioParaGuardar = (g: Game): boolean => prontuarios(g).some((p) => p.completo && !p.guardado);

/** Guarda na estante o prontuário completo: rende patinhas, uma vez só. */
export function guardarProntuario(g: Game, pet: string): number {
  const p = prontuarios(g).find((x) => x.pet === pet);
  if (!p?.completo || p.guardado) return 0;
  g.state.seenChapters.push(marca(pet));
  g.state.patinhas += PATINHAS_DO_PRONTUARIO;
  return PATINHAS_DO_PRONTUARIO;
}
