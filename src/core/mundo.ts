// Regras do mini mundo (sem Phaser): o que aparece no mapa, os ícones que dá para tocar e o caminho da Fabrine.
import { CAMINHOS, FOCO_DA_TAREFA, REGRAS_CAMADAS, type PontoDeInteresse } from '../data/mundo';
import { TAREFAS_REFORMA } from '../data/reforma';

/** Camadas visíveis com `feitas` tarefas de reforma concluídas. */
export function camadasVisiveis(feitas: number): string[] {
  return REGRAS_CAMADAS.filter((r) => feitas >= (r.desde ?? 0) && feitas < (r.ate ?? Infinity)).map((r) => r.camada);
}

/** O que muda quando a tarefa número `feitas` (1 = primeira) fica pronta. */
export function mudancaDaTarefa(feitas: number): { entram: string[]; saem: string[]; foco: string } {
  const antes = new Set(camadasVisiveis(feitas - 1));
  const depois = new Set(camadasVisiveis(feitas));
  const tarefa = TAREFAS_REFORMA[feitas - 1];
  return {
    entram: [...depois].filter((c) => !antes.has(c)),
    saem: [...antes].filter((c) => !depois.has(c)),
    foco: (tarefa && FOCO_DA_TAREFA[tarefa.id]) ?? 'clinica-nova',
  };
}

/** Estado do jogo que o mapa precisa para montar os ícones. */
export interface EstadoMundo {
  capitulo: number;
  feitas: number; // tarefas de reforma concluídas
  podeComprar: boolean; // capítulo 2 com patinhas suficientes
  podeReformar: boolean; // tem patinhas para a próxima tarefa
}

/** Ícones do mapa. A ordem é a de desenho (o último fica por cima). */
export function pontosDeInteresse(e: EstadoMundo): PontoDeInteresse[] {
  const p: PontoDeInteresse[] = [];
  const parquinho = e.feitas >= 4;
  p.push({
    id: 'combina',
    acao: 'combina',
    icone: 'combina-novelo',
    rotulo: 'Combina Pet',
    ancora: parquinho ? 'icone-parquinho' : 'icone-lote',
    destino: 'parquinho',
  });
  if (e.feitas >= 5) p.push({ id: 'piscina', acao: 'em-breve', icone: 'combina-peixe', rotulo: 'Em breve', ancora: 'icone-piscina', destino: 'piscina', trancado: true });
  // sem clínica, a Fabrine atende de casa em casa: a maleta fica no banco da calçada
  if (e.capitulo <= 2) p.push({ id: 'atendimentos', acao: 'atendimentos', icone: 'hud-maleta', rotulo: 'Atendimentos', ancora: 'icone-banco', destino: 'banco' });
  else p.push({ id: 'atendimentos', acao: 'atendimentos', icone: 'mundo-icone-maca', rotulo: 'Atendimentos', ancora: 'icone-clinica', destino: 'porta' });
  if (e.capitulo === 2 && e.podeComprar) p.push({ id: 'comprar', acao: 'comprar', icone: 'hud-chave', rotulo: 'Comprar', ancora: 'icone-clinica', destino: 'porta', alerta: true });
  if (e.capitulo === 3 && e.feitas < TAREFAS_REFORMA.length) {
    const t = TAREFAS_REFORMA[e.feitas];
    p.push({ id: 'reforma', acao: 'reforma', icone: 'hud-martelo', rotulo: t.nome, ancora: ANCORA_DA_TAREFA[t.id], destino: DESTINO_DA_TAREFA[t.id], alerta: e.podeReformar });
  }
  return p;
}

/** Onde fica o martelinho de cada tarefa e até onde a Fabrine anda para fazê-la. */
const ANCORA_DA_TAREFA: Record<string, string> = {
  terreno: 'icone-terreno', banco: 'icone-banco', casinha: 'icone-casinha', parquinho: 'icone-terreno',
  piscina: 'icone-piscina', jardim: 'icone-jardim', fachada: 'icone-clinica',
};
const DESTINO_DA_TAREFA: Record<string, string> = {
  terreno: 'parquinho', banco: 'banco', casinha: 'parquinho', parquinho: 'parquinho',
  piscina: 'piscina', jardim: 'trilha-dir-1', fachada: 'porta',
};

/** Caminho mais curto (em número de trechos) entre dois pontos da rede de caminhos. Inclui os dois pontos. */
export function caminho(de: string, para: string, arestas: [string, string][] = CAMINHOS): string[] {
  if (de === para) return [de];
  const viz = new Map<string, string[]>();
  for (const [a, b] of arestas) {
    viz.set(a, [...(viz.get(a) ?? []), b]);
    viz.set(b, [...(viz.get(b) ?? []), a]);
  }
  const veio = new Map<string, string>([[de, de]]);
  const fila = [de];
  while (fila.length) {
    const atual = fila.shift()!;
    for (const n of viz.get(atual) ?? []) {
      if (veio.has(n)) continue;
      veio.set(n, atual);
      if (n === para) {
        const rota = [n];
        while (rota[0] !== de) rota.unshift(veio.get(rota[0])!);
        return rota;
      }
      fila.push(n);
    }
  }
  return [];
}

/** Ordem de desenho: quem tem a base mais embaixo na tela fica na frente. O chão fica sempre atrás. */
export function profundidade(base: number | undefined): number {
  return base === undefined ? 0 : 10 + base;
}

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Rolagem da câmera presa dentro da área da cidade: a tela (larg x alt) nunca mostra além dela.
 * Se a área for menor que a tela num eixo, a câmera fica centrada nesse eixo.
 */
export function limitarCamera(x: number, y: number, area: Area, larg: number, alt: number): { x: number; y: number } {
  const eixo = (v: number, ini: number, tam: number, tela: number) => (tam <= tela ? ini + (tam - tela) / 2 : Math.min(Math.max(v, ini), ini + tam - tela));
  return { x: eixo(x, area.x, area.w, larg), y: eixo(y, area.y, area.h, alt) };
}

/** Sentido de quem anda de `ini` até `fim`: "desce" vai para baixo na tela, "sobe" vai para cima. */
export function sentido(ini: { y: number }, fim: { y: number }): 'desce' | 'sobe' {
  return fim.y >= ini.y ? 'desce' : 'sobe';
}

/**
 * Quem pode passar numa faixa: só entra quem tem as folhas dos dois sentidos.
 * `prefixos` são nomes como 'carro-1'; `existe` diz se uma folha foi renderizada.
 */
export function figurantes(prefixos: string[], existe: (nome: string) => boolean): string[] {
  return prefixos.filter((p) => existe(`${p}-desce`) && existe(`${p}-sobe`));
}
