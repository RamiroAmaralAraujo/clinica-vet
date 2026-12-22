// Datas do aparelho em texto, para as coisas que mudam por dia ou por semana.

/** "aaaa-mm-dd" no horário do aparelho. */
export function diaDe(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Dia da segunda-feira da semana (chave do passe semanal). */
export function semanaDe(now: number): string {
  const d = new Date(now);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return diaDe(d.getTime());
}

/** Milissegundos até a próxima segunda-feira, 0h. */
export function faltaDaSemana(now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7);
  d.setHours(0, 0, 0, 0);
  return d.getTime() - now;
}
