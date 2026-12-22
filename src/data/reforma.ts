// Reforma da clínica: tarefas feitas em ordem, pagas com moedas e com as patinhas ganhas nos pedidos.
// Cada tarefa muda um pedaço do mini mundo em volta da clínica (src/data/mundo.ts diz o quê);
// a última troca a fachada velha pela clínica pronta.

export interface TarefaReforma {
  id: string;
  nome: string;
  descricao: string;
  patinhas: number; // custo
  custo: number; // em moedas
  energia: number; // recompensa
  xp: number;
}

export const TAREFAS_REFORMA: TarefaReforma[] = [
  { id: 'terreno', nome: 'Limpar o terreno', descricao: 'Tirar o entulho e o mato do terreno em volta da clínica. Abre o modo construção!', patinhas: 12, custo: 300, energia: 20, xp: 20 },
  { id: 'banco', nome: 'Banco na calçada', descricao: 'Um banco de praça para quem espera a vez com o seu pet.', patinhas: 16, custo: 500, energia: 25, xp: 30 },
  { id: 'casinha', nome: 'Casinha dos pets', descricao: 'Casinha nova, com telhado roxo, para os pacientes descansarem.', patinhas: 20, custo: 800, energia: 30, xp: 40 },
  { id: 'parquinho', nome: 'Parquinho dos pets', descricao: 'Areia, rampa, arco e túnel: fisioterapia brincando.', patinhas: 26, custo: 1200, energia: 40, xp: 55 },
  { id: 'piscina', nome: 'Piscina de hidroterapia', descricao: 'Piscininha com deque para a fisioterapia na água.', patinhas: 32, custo: 1800, energia: 50, xp: 70 },
  { id: 'jardim', nome: 'Jardim', descricao: 'Grama verdinha e mudas de presente para você plantar onde quiser.', patinhas: 38, custo: 2400, energia: 60, xp: 90 },
  { id: 'fachada', nome: 'Fachada nova', descricao: 'Pintura, vitrines, toldo listrado e o letreiro da clínica. Hora de abrir!', patinhas: 46, custo: 3500, energia: 100, xp: 120 },
];

/** Ids antigos (fachada por partes, até o save v6), na mesma ordem: a migração troca um pelo outro. */
export const TAREFAS_ANTIGAS = ['lixo', 'janelas', 'porta', 'pintura', 'letreiro', 'toldo', 'jardim'];
