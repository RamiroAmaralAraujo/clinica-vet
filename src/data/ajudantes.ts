// Ajudantes: vizinhos que dão uma força na clínica depois da reforma. Cada nível custa patinhas e melhora
// alguma coisa para sempre. As regras ficam em src/core/ajudantes.ts.
import type { PersonagemId } from './historia';

export type AjudaId = 'cafe' | 'moedas' | 'recarga' | 'xp' | 'vip' | 'oficina';

export interface AjudanteDef {
  quem: PersonagemId;
  ajuda: AjudaId;
  titulo: string;
  desdeCapitulo: number;
  porNivel: number;
  /** Como o total do bônus aparece. */
  texto: (total: number) => string;
}

export const AJUDANTES: AjudanteDef[] = [
  { quem: 'lurdes', ajuda: 'cafe', titulo: 'Café da Dona Lurdes', desdeCapitulo: 4, porNivel: 4, texto: (n) => `+${n} de energia por dia, quando acaba` },
  { quem: 'bia', ajuda: 'moedas', titulo: 'Agenda da Bia', desdeCapitulo: 4, porNivel: 4, texto: (n) => `+${n}% de moedas nos pedidos` },
  { quem: 'marina', ajuda: 'recarga', titulo: 'Fornada da Marina', desdeCapitulo: 5, porNivel: 6, texto: (n) => `Energia volta ${n} s mais rápido` },
  { quem: 'teo', ajuda: 'xp', titulo: 'Caderno do Téo', desdeCapitulo: 5, porNivel: 4, texto: (n) => `+${n}% de experiência` },
  { quem: 'ceci', ajuda: 'vip', titulo: 'Carona da Ceci', desdeCapitulo: 6, porNivel: 1, texto: (n) => `Pacientes VIP esperam +${n} min` },
  { quem: 'jorge', ajuda: 'oficina', titulo: 'Oficina do Jorge', desdeCapitulo: 7, porNivel: 5, texto: (n) => `Melhorar armário custa ${n}% menos` },
];

/** Patinhas para chegar em cada nível (o 1º, o 2º...). */
export const PRECO_AJUDANTE = [15, 30, 50, 80, 120];
