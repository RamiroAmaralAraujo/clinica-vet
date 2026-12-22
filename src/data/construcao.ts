// Modo construção: a grade do terreno e o catálogo de objetos (tamanho, preço e quando a história libera).
// As imagens de cada objeto, em cada giro, vêm de arte/blender/construcao_sprites.py (src/data/construcaoArte.ts).

/** Lado de uma casa da grade, em unidades do mundo do Blender. */
export const CASA = 1.25;
/** Tamanho do terreno em casas. Coluna 0 = esquerda; linha 0 = junto da calçada. */
export const COLUNAS = 18;
export const LINHAS = 16;
/** Canto da frente à esquerda da grade, em unidades do mundo (o terreno vai de -11,5 a 11,5 e de -1,6 a 18,6). */
export const CANTO = { x: -11.25, y: -1.5 };

/** Um quarto de volta por número, no sentido anti-horário visto de cima. */
export type Giro = 0 | 1 | 2 | 3;

export type Categoria = 'plantas' | 'pets' | 'praca' | 'pisos';

export const CATEGORIAS: { id: Categoria; nome: string }[] = [
  { id: 'plantas', nome: 'Plantas' },
  { id: 'pets', nome: 'Pets' },
  { id: 'praca', nome: 'Praça' },
  { id: 'pisos', nome: 'Pisos' },
];

/** Momento da história em que o objeto entra na loja (mesmos campos das cenas em historia.ts). */
export interface Liberacao {
  capitulo: number;
  reforma?: number; // capítulo 3: tarefas de reforma já feitas
  pedidos?: number; // capítulo 4: atendimentos desde a inauguração
}

export interface ObjetoDef {
  id: string;
  nome: string;
  categoria?: Categoria; // sem categoria = não aparece na loja
  largura: number; // pegada em casas, no giro 0
  fundo: number;
  giros: Giro[]; // giros com imagem pronta
  preco: number;
  libera: Liberacao;
  piso?: boolean; // fica embaixo dos objetos e a Fabrine prefere andar por ele
  fixo?: boolean; // não pode ser guardado nem vendido (a clínica)
  unico?: boolean; // só existe um, e vem da reforma em vez da loja
  repete?: boolean; // depois de comprar, já oferece outro igual ao lado
  balanca?: boolean; // mexe com o vento
}

const T: Giro[] = [0, 1, 2, 3];

export const OBJETOS: ObjetoDef[] = [
  { id: 'clinica', nome: 'Clínica', largura: 9, fundo: 6, giros: [0, 3], preco: 0, libera: { capitulo: 1 }, fixo: true, unico: true },

  { id: 'arbusto', nome: 'Arbusto', categoria: 'plantas', largura: 1, fundo: 1, giros: [0], preco: 120, libera: { capitulo: 3, reforma: 1 }, repete: true, balanca: true },
  { id: 'flores', nome: 'Canteiro', categoria: 'plantas', largura: 1, fundo: 1, giros: [0], preco: 150, libera: { capitulo: 3, reforma: 1 }, repete: true },
  { id: 'arvore-alta', nome: 'Árvore alta', categoria: 'plantas', largura: 1, fundo: 1, giros: [0], preco: 320, libera: { capitulo: 3, reforma: 3 }, balanca: true },
  { id: 'arvore', nome: 'Árvore', categoria: 'plantas', largura: 2, fundo: 2, giros: [0], preco: 450, libera: { capitulo: 3, reforma: 6 }, balanca: true },
  { id: 'horta', nome: 'Horta', categoria: 'plantas', largura: 2, fundo: 2, giros: [0], preco: 2400, libera: { capitulo: 6 } },
  { id: 'barco', nome: 'Barco do Zeca', categoria: 'plantas', largura: 3, fundo: 2, giros: [0, 3], preco: 5200, libera: { capitulo: 8 } },

  { id: 'potes', nome: 'Potinhos', categoria: 'pets', largura: 1, fundo: 1, giros: [0, 1], preco: 200, libera: { capitulo: 3, reforma: 1 } },
  { id: 'hidrante', nome: 'Hidrante', categoria: 'pets', largura: 1, fundo: 1, giros: [0, 3], preco: 300, libera: { capitulo: 3, reforma: 2 } },
  { id: 'casinha', nome: 'Casinha', categoria: 'pets', largura: 3, fundo: 3, giros: T, preco: 1200, libera: { capitulo: 3, reforma: 3 } },
  { id: 'arco', nome: 'Arco', categoria: 'pets', largura: 2, fundo: 1, giros: [0, 1], preco: 700, libera: { capitulo: 3, reforma: 4 } },
  { id: 'parquinho', nome: 'Parquinho', categoria: 'pets', largura: 6, fundo: 6, giros: T, preco: 0, libera: { capitulo: 3, reforma: 4 }, unico: true },
  { id: 'piscina', nome: 'Piscina', categoria: 'pets', largura: 6, fundo: 5, giros: T, preco: 0, libera: { capitulo: 3, reforma: 5 }, unico: true },
  { id: 'estatua', nome: 'Estátua', categoria: 'pets', largura: 2, fundo: 2, giros: [0, 3], preco: 9000, libera: { capitulo: 4, pedidos: 28 } },
  { id: 'gangorra', nome: 'Gangorra', categoria: 'pets', largura: 3, fundo: 1, giros: [0, 1], preco: 1900, libera: { capitulo: 5 } },

  { id: 'cerca', nome: 'Cerquinha', categoria: 'praca', largura: 1, fundo: 1, giros: [0, 1], preco: 40, libera: { capitulo: 3, reforma: 1 }, repete: true },
  { id: 'banco', nome: 'Banco', categoria: 'praca', largura: 2, fundo: 1, giros: T, preco: 400, libera: { capitulo: 3, reforma: 2 } },
  { id: 'correio', nome: 'Correio', categoria: 'praca', largura: 1, fundo: 1, giros: [0, 3], preco: 260, libera: { capitulo: 3, reforma: 2 } },
  { id: 'poste', nome: 'Poste de luz', categoria: 'praca', largura: 1, fundo: 1, giros: [0], preco: 400, libera: { capitulo: 3, reforma: 4 } },
  { id: 'placa', nome: 'Placa', categoria: 'praca', largura: 1, fundo: 1, giros: [0, 3], preco: 220, libera: { capitulo: 3, reforma: 5 } },
  { id: 'mesa', nome: 'Mesinha', categoria: 'praca', largura: 2, fundo: 2, giros: [0], preco: 1100, libera: { capitulo: 4 } },
  { id: 'fonte', nome: 'Chafariz', categoria: 'praca', largura: 3, fundo: 3, giros: [0], preco: 4500, libera: { capitulo: 4, pedidos: 10 } },
  { id: 'pipoca', nome: 'Pipoqueira', categoria: 'praca', largura: 2, fundo: 1, giros: [0, 3], preco: 2600, libera: { capitulo: 5 } },
  { id: 'radio', nome: 'Som da rádio', categoria: 'praca', largura: 1, fundo: 1, giros: [0, 3], preco: 1500, libera: { capitulo: 6 } },
  { id: 'medalha', nome: 'Medalhão', categoria: 'praca', largura: 2, fundo: 2, giros: [0, 3], preco: 12000, libera: { capitulo: 9 } },
  { id: 'coreto', nome: 'Coreto', categoria: 'praca', largura: 4, fundo: 4, giros: [0, 3], preco: 18000, libera: { capitulo: 10 } },

  { id: 'laje', nome: 'Pedrinhas', categoria: 'pisos', largura: 1, fundo: 1, giros: [0, 1], preco: 25, libera: { capitulo: 3, reforma: 1 }, piso: true, repete: true },
  { id: 'tijolo', nome: 'Tijolinho', categoria: 'pisos', largura: 1, fundo: 1, giros: [0], preco: 50, libera: { capitulo: 3, reforma: 6 }, piso: true, repete: true },
  { id: 'deque', nome: 'Deque', categoria: 'pisos', largura: 1, fundo: 1, giros: [0, 1], preco: 70, libera: { capitulo: 4, pedidos: 4 }, piso: true, repete: true },
];

export const objeto = (id: string): ObjetoDef | undefined => OBJETOS.find((o) => o.id === id);

/** Vender devolve esta parte do preço. */
export const VALOR_VENDA = 0.5;

/** Onde a clínica começa: no meio da frente do terreno. */
export const CLINICA_INICIAL = { x: 5, y: 0, giro: 0 as Giro };

/** Um objeto e o lugar sugerido para ele (o jogo procura a casa livre mais perto). */
export interface Sugestao {
  tipo: string;
  x: number;
  y: number;
  giro?: Giro;
}

/** O que cada tarefa de reforma já coloca no terreno quando fica pronta. */
export const OBRA_DA_TAREFA: Record<string, Sugestao[]> = {
  banco: [{ tipo: 'banco', x: 2, y: 0 }],
  casinha: [{ tipo: 'casinha', x: 0, y: 12 }],
  parquinho: [{ tipo: 'parquinho', x: 3, y: 8 }],
  piscina: [{ tipo: 'piscina', x: 11, y: 9 }],
};

/** Presentes que a tarefa deixa em "Guardados", para o jogador colocar onde quiser. */
export const BRINDE_DA_TAREFA: Record<string, Record<string, number>> = {
  terreno: { flores: 2, laje: 6 },
  jardim: { arvore: 2, 'arvore-alta': 2, arbusto: 4 },
};

/** O jardim que o mapa antigo mostrava pronto: quem já tinha feito essa tarefa continua com ele (save v8 -> v9). */
export const JARDIM_ANTIGO: Sugestao[] = [
  ...[1, 7, 13].map((x) => ({ tipo: 'arvore', x, y: 14 })),
  ...[4, 10, 16].map((x) => ({ tipo: 'arvore-alta', x, y: 14 })),
  { tipo: 'arvore', x: 0, y: 4 }, { tipo: 'arvore', x: 16, y: 5 },
  { tipo: 'arvore-alta', x: 0, y: 8 }, { tipo: 'arvore-alta', x: 17, y: 9 },
  { tipo: 'arbusto', x: 4, y: 7 }, { tipo: 'arbusto', x: 6, y: 7 }, { tipo: 'arbusto', x: 11, y: 7 }, { tipo: 'arbusto', x: 14, y: 7 },
  { tipo: 'arbusto', x: 0, y: 0 }, { tipo: 'arbusto', x: 17, y: 0 }, { tipo: 'arbusto', x: 4, y: 0 }, { tipo: 'arbusto', x: 14, y: 0 },
  // os dois caminhos de pedra e a cerca do fundo
  ...Array.from({ length: 7 }, (_, y) => [{ tipo: 'laje', x: 1, y: y + 1 }, { tipo: 'laje', x: 15, y: y + 1 }]).flat(),
];
