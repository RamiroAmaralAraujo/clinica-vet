// Reforma da clínica: tarefas feitas em ordem, pagas com as patinhas ganhas nos pedidos.
// Cada tarefa feita muda a fachada (as imagens vêm de arte/blender/extras.py, mesma ordem de REFORMA).

export interface TarefaReforma {
  id: string;
  nome: string;
  descricao: string;
  patinhas: number; // custo
  moedas: number; // recompensa
  xp: number;
}

export const TAREFAS_REFORMA: TarefaReforma[] = [
  { id: 'lixo', nome: 'Limpar a frente', descricao: 'Tirar o lixo, as caixas velhas e a lona da calçada.', patinhas: 2, moedas: 20, xp: 5 },
  { id: 'janelas', nome: 'Janelas novas', descricao: 'Arrancar as tábuas e colocar vidros novos com moldura branca.', patinhas: 4, moedas: 30, xp: 8 },
  { id: 'porta', nome: 'Porta da clínica', descricao: 'Porta roxa nova com a patinha dourada.', patinhas: 5, moedas: 40, xp: 10 },
  { id: 'pintura', nome: 'Pintar a fachada', descricao: 'Paredes lavanda, cimalha clara e telhado roxo.', patinhas: 7, moedas: 60, xp: 14 },
  { id: 'letreiro', nome: 'Letreiro', descricao: 'Placa nova com o nome da clínica e a cruz azul.', patinhas: 8, moedas: 80, xp: 18 },
  { id: 'toldo', nome: 'Toldo listrado', descricao: 'Toldo roxo e branco sobre as janelas.', patinhas: 10, moedas: 100, xp: 22 },
  { id: 'jardim', nome: 'Jardim', descricao: 'Vasos com flores, árvores verdinhas e o poste aceso.', patinhas: 12, moedas: 150, xp: 30 },
];

/** Imagem da fachada para quantas tarefas já foram feitas. */
export function texturaDaClinica(feitas: number) {
  if (feitas <= 0) return 'cena-clinica-antes';
  if (feitas >= TAREFAS_REFORMA.length) return 'cena-clinica-depois';
  return `cena-clinica-etapa-${feitas}`;
}
