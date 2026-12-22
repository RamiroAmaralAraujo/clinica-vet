// Conteúdo da Sala de espera: quem são os pacientes e o tamanho do problema de cada fase.
import { folga } from './desafio';
import { RACAS } from './racas';
export const PACIENTES_DA_SALA = ['cachorro', 'gato', 'coelho', 'hamster', 'salsicha', 'yorkshire', ...RACAS.map((r) => r.id)];

export interface CfgSala {
  linhas: number;
  colunas: number;
  vasos: number; // lugares ocupados por plantas
  pacientes: number;
  pedidos: number;
  novos: boolean; // entram os pedidos de canto e de mesma fileira
  folga: number; // quantas vezes o número de pacientes dá para mudar alguém de lugar
}

export function faseDaSala(n: number): CfgSala {
  const comum = { novos: n >= 3, folga: folga(n, 2.1, 1.5) };
  if (n <= 2) return { linhas: 2, colunas: 2, vasos: 0, pacientes: 3 + (n > 1 ? 1 : 0), pedidos: 2, ...comum };
  if (n <= 5) return { linhas: 2, colunas: 3, vasos: n > 3 ? 0 : 1, pacientes: 5, pedidos: 4, ...comum };
  if (n <= 12) return { linhas: 2, colunas: 3, vasos: 0, pacientes: 6, pedidos: 5, ...comum };
  if (n <= 20) return { linhas: 3, colunas: 3, vasos: n % 2 ? 2 : 3, pacientes: 6, pedidos: 6, ...comum };
  return { linhas: 3, colunas: 3, vasos: 2, pacientes: 7, pedidos: 6, ...comum };
}
