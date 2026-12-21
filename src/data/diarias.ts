// Tarefas do dia: três metas simples que zeram à meia-noite (hora do aparelho).
export type DiariaId = 'pedidos' | 'juncoes' | 'geradores';

export interface DiariaDef {
  id: DiariaId;
  nome: string;
  meta: number;
  premio: { moedas?: number; energia?: number; presente?: boolean };
}

export const DIARIAS: DiariaDef[] = [
  { id: 'pedidos', nome: 'Atenda 5 pacientes', meta: 5, premio: { moedas: 40 } },
  { id: 'juncoes', nome: 'Junte itens 20 vezes', meta: 20, premio: { energia: 20 } },
  { id: 'geradores', nome: 'Use os geradores 30 vezes', meta: 30, premio: { presente: true } },
];

/** Prêmio extra por terminar as três no mesmo dia. */
export const PREMIO_DIA_COMPLETO = { moedas: 60, energia: 30 };
