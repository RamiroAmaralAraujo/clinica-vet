// Reforma da clínica: tarefas feitas em ordem, pagas com as patinhas ganhas nos pedidos.
// Cada tarefa muda um pedaço do mini mundo em volta da clínica (src/data/mundo.ts diz o quê);
// a última troca a fachada velha pela clínica pronta.

export interface TarefaReforma {
  id: string;
  nome: string;
  descricao: string;
  patinhas: number; // custo
  moedas: number; // recompensa
  xp: number;
}

export const TAREFAS_REFORMA: TarefaReforma[] = [
  { id: 'terreno', nome: 'Limpar o terreno', descricao: 'Tirar o entulho e o mato do terreno em volta da clínica. Abre o modo construção!', patinhas: 2, moedas: 20, xp: 5 },
  { id: 'banco', nome: 'Banco na calçada', descricao: 'Um banco de praça para quem espera a vez com o seu pet.', patinhas: 4, moedas: 30, xp: 8 },
  { id: 'casinha', nome: 'Casinha dos pets', descricao: 'Casinha nova, com telhado roxo, para os pacientes descansarem.', patinhas: 5, moedas: 40, xp: 10 },
  { id: 'parquinho', nome: 'Parquinho dos pets', descricao: 'Areia, rampa, arco e túnel: fisioterapia brincando.', patinhas: 7, moedas: 60, xp: 14 },
  { id: 'piscina', nome: 'Piscina de hidroterapia', descricao: 'Piscininha com deque para a fisioterapia na água.', patinhas: 8, moedas: 80, xp: 18 },
  { id: 'jardim', nome: 'Jardim', descricao: 'Grama verdinha e mudas de presente para você plantar onde quiser.', patinhas: 10, moedas: 100, xp: 22 },
  { id: 'fachada', nome: 'Fachada nova', descricao: 'Pintura, vitrines, toldo listrado e o letreiro da clínica. Hora de abrir!', patinhas: 12, moedas: 150, xp: 30 },
];

/** Ids antigos (fachada por partes, até o save v6), na mesma ordem: a migração troca um pelo outro. */
export const TAREFAS_ANTIGAS = ['lixo', 'janelas', 'porta', 'pintura', 'letreiro', 'toldo', 'jardim'];
