// Regras do mini mundo (sem Phaser): o que aparece no mapa, os ícones que dá para tocar e o caminho da Fabrine.
import { AREA_CAMERA } from '../data/mundoCamadas';
import { diaDe } from './dia';
import { semente } from './Diversao';
import { REGRAS_CAMADAS, type PontoDeInteresse } from '../data/mundo';
import { MINIGAMES, type MinigameId } from '../data/minigames';
import { ARTE_CIDADE } from '../data/cidadeArte';
import { MARCOS } from '../data/cidadeLugares';
import { ESQUINAS } from '../data/domicilio';
import { mundoNaTela } from './cidade';
import { TAREFAS_REFORMA } from '../data/reforma';

/** Tela que abre o jogo: no capítulo 1, as visitas a domicílio; do 2 em diante, a cidade. */
export const telaInicial = (capitulo: number): 'domicilio' | 'mundo' => (capitulo <= 1 ? 'domicilio' : 'mundo');

/** Casa da vez nas visitas: cada caso resolvido leva o carro para a próxima. */
export const paradaAtual = (casosFeitos: number, casas: number) => Math.min(casosFeitos, casas - 1);

export interface Trecho {
  de: { x: number; y: number };
  para: { x: number; y: number };
}

/** Trechos retos do carro pela estrada, de um ponto dela até outro mais à frente (sem começo: vem da entrada). */
export function caminhoDoCarro(de: { x: number; y: number } | null, para: { x: number; y: number }): Trecho[] {
  // em que pedaço da estrada (entre a esquina i e a i + 1) o ponto está: o de menor desvio
  const pedaco = (p: { x: number; y: number }) => {
    let melhor = 0;
    let menor = Infinity;
    for (let i = 0; i + 1 < ESQUINAS.length; i++) {
      const [a, b] = [ESQUINAS[i], ESQUINAS[i + 1]];
      const desvio = Math.hypot(p.x - a.x, p.y - a.y) + Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(b.x - a.x, b.y - a.y);
      if (desvio < menor) [melhor, menor] = [i, desvio];
    }
    return melhor;
  };
  const ini = de ? pedaco(de) : 0;
  const pontos = [de ?? ESQUINAS[0], ...ESQUINAS.slice(ini + 1, pedaco(para) + 1), para];
  return pontos.slice(1).map((p, i) => ({ de: pontos[i], para: p })).filter((t) => t.de.x !== t.para.x || t.de.y !== t.para.y);
}

/** Cor que tinge a cidade na hora do aparelho (null = dia claro) e se os postes estão acesos. */
export function luzDaHora(hora: number): { cor: number; postes: boolean } | null {
  if (hora >= 7 && hora < 17) return null;
  if (hora >= 17 && hora < 19) return { cor: 0xffcfa6, postes: hora >= 18 };
  if (hora >= 5 && hora < 7) return { cor: 0xffdcd2, postes: false };
  return { cor: 0x8088d0, postes: true };
}

/** Chove de vez em quando: um período de 3 horas em cada oito; no capítulo do apagão, um em cada dois. */
export function choveAgora(now: number, capitulo: number): boolean {
  const periodo = Math.floor(new Date(now).getHours() / 3);
  return semente(`chuva${diaDe(now)}-${periodo}`) % (capitulo === 7 ? 2 : 8) === 0;
}

/** Camadas visíveis com `feitas` tarefas de reforma concluídas. */
export function camadasVisiveis(feitas: number): string[] {
  return REGRAS_CAMADAS.filter((r) => feitas >= (r.desde ?? 0) && feitas < (r.ate ?? Infinity)).map((r) => r.camada);
}

/** O que muda quando a tarefa número `feitas` (1 = primeira) fica pronta. */
export function mudancaDaTarefa(feitas: number): { entram: string[]; saem: string[] } {
  const antes = new Set(camadasVisiveis(feitas - 1));
  const depois = new Set(camadasVisiveis(feitas));
  return {
    entram: [...depois].filter((c) => !antes.has(c)),
    saem: [...antes].filter((c) => !depois.has(c)),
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
  p.push({
    id: 'combina',
    acao: 'combina',
    icone: 'combina-novelo',
    rotulo: 'Combina Pet',
    objeto: 'parquinho',
    ancora: 'icone-lote',
    destino: 'parquinho',
    trancado: e.capitulo <= 2, // abre com a compra da clínica
  });
  if (e.feitas >= 5) p.push({ id: 'piscina', acao: 'pescaria', icone: 'combina-peixe', rotulo: 'Pescaria', objeto: 'piscina', ancora: 'icone-piscina', destino: 'piscina' });
  // sem clínica, a Fabrine atende de casa em casa: a maleta fica no banco da calçada
  if (e.capitulo <= 2) p.push({ id: 'atendimentos', acao: 'atendimentos', icone: 'hud-maleta', rotulo: 'Atendimentos', ancora: 'icone-banco', destino: 'banco' });
  else p.push({ id: 'atendimentos', acao: 'atendimentos', icone: 'mundo-icone-maca', rotulo: 'Atendimentos', objeto: 'clinica', ancora: 'icone-clinica', destino: 'porta' });
  if (e.capitulo === 2 && e.podeComprar) p.push({ id: 'comprar', acao: 'comprar', icone: 'hud-chave', rotulo: 'Comprar', objeto: 'clinica', ancora: 'icone-clinica', destino: 'porta', alerta: true });
  if (e.capitulo === 3 && e.feitas < TAREFAS_REFORMA.length) {
    const t = TAREFAS_REFORMA[e.feitas];
    p.push({ id: 'reforma', acao: 'reforma', icone: 'hud-martelo', rotulo: t.nome, ...(t.id === 'fachada' ? { objeto: 'clinica', desvio: -80 } : {}), ancora: ANCORA_DA_TAREFA[t.id], destino: DESTINO_DA_TAREFA[t.id], alerta: e.podeReformar });
  }
  return p;
}

/** Ponta do balão de um minigame: no alto do prédio dele. */
export function lugarDoMinigame(id: MinigameId): { x: number; y: number } {
  const p = mundoNaTela(MARCOS[id]);
  // na ponta de cima do mapa ele desce um pouco: o topo da tela é dos botões
  return { x: p.x, y: Math.max(p.y - Math.min(ARTE_CIDADE[`marco-${id}`].alto, 190), AREA_CAMERA.y + 335) };
}

/** Ícones dos minigames espalhados pela cidade. Aparecem trancados só os do próximo capítulo. */
export function pontosDosMinigames(capitulo: number, temExtra: (id: MinigameId) => boolean = () => false): PontoDeInteresse[] {
  return MINIGAMES.filter((m) => m.desdeCapitulo <= capitulo + 1).map((m) => ({
    id: m.id, acao: 'minigame' as const, icone: m.icone, rotulo: m.nome, lugar: lugarDoMinigame(m.id), ancora: '', destino: '',
    ...(m.desdeCapitulo > capitulo ? { trancado: true, abre: m.desdeCapitulo } : { alerta: temExtra(m.id) }),
  }));
}

/** Onde fica o martelinho de cada tarefa e até onde a Fabrine anda para fazê-la. */
const ANCORA_DA_TAREFA: Record<string, string> = {
  terreno: 'icone-terreno', banco: 'icone-banco', casinha: 'icone-casinha', parquinho: 'icone-terreno',
  piscina: 'icone-piscina', jardim: 'trilha-dir-1', fachada: 'icone-clinica',
};
const DESTINO_DA_TAREFA: Record<string, string> = {
  terreno: 'parquinho', banco: 'banco', casinha: 'parquinho', parquinho: 'parquinho',
  piscina: 'piscina', jardim: 'trilha-dir-1', fachada: 'porta',
};

/**
 * Os objetos mudam de lugar, então dois balões podem cair um em cima do outro: afasta para os lados
 * os que ficarem a menos de `larg` x `alt` px.
 */
export function afastarIcones(ps: { x: number; y: number }[], larg = 170, alt = 170): { x: number; y: number }[] {
  const out = ps.map((p) => ({ ...p }));
  for (let volta = 0; volta < 20; volta++) {
    let mexeu = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const falta = larg - Math.abs(out[i].x - out[j].x);
      if (falta <= 0.5 || Math.abs(out[i].y - out[j].y) >= alt) continue;
      const lado = out[i].x <= out[j].x ? 1 : -1;
      out[i].x -= (lado * falta) / 2;
      out[j].x += (lado * falta) / 2;
      mexeu = true;
    }
    if (!mexeu) break;
  }
  return out;
}

/** Ordem de desenho: quem tem a base mais embaixo na tela fica na frente. O chão fica sempre atrás, até no alto da cidade (y negativo). */
export function profundidade(base: number | undefined): number {
  return base === undefined ? 0 : 1000 + base;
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

export interface Elenco {
  carros: string[];
  gente: string[];
  /** Quem passeia com cachorro, e os cachorros: qualquer um com qualquer um. */
  donos: string[];
  caes: string[];
}
/** Quantos de cada entram por vez: a cidade muda a cada abertura do jogo sem carregar todas as imagens. */
export const TAMANHO_DO_ELENCO: Record<keyof Elenco, number> = { carros: 10, gente: 11, donos: 4, caes: 3 };

/** Sorteia quem aparece na cidade hoje, entre as `folhas` que existem. De gorro (nomes com "-natal"), só no Natal, e aí é metade das pessoas. */
export function sortearElenco(folhas: string[], natal: boolean, r: () => number = Math.random): Elenco {
  const nomes = figurantes([...new Set(folhas.map((f) => f.replace(/-(desce|sobe)$/, '')))], (n) => folhas.includes(n));
  const misturar = (l: string[]) => l.map((n) => [r(), n] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const tirar = (k: keyof Elenco, serve: (n: string) => boolean) => {
    const total = TAMANHO_DO_ELENCO[k];
    const lista = misturar(nomes.filter(serve));
    const comuns = lista.filter((n) => !n.includes('-natal'));
    const deGorro = natal ? lista.filter((n) => n.includes('-natal')).slice(0, Math.ceil(total / 2)) : [];
    return [...deGorro, ...comuns].slice(0, total);
  };
  return {
    carros: tirar('carros', (n) => n.startsWith('carro-')),
    gente: tirar('gente', (n) => n.startsWith('pedestre-')),
    donos: tirar('donos', (n) => n.startsWith('passeio-') && n.endsWith('-pessoa')),
    caes: tirar('caes', (n) => n.startsWith('passeio-') && n.endsWith('-cao')),
  };
}

/** O que a história põe na cidade em cada momento: o prédio da Rede, a tenda de triagem, o reboque, o apagão e as medalhas. */
export function cidadeDaHistoria(h: { capitulo: number; atendidos: number; completa: boolean }) {
  const c = h.capitulo;
  return {
    rede: c < 5 ? null : h.completa ? ('rede-duque' as const) : c === 6 ? ('rede-fechada' as const) : ('rede-aberta' as const),
    toldo: c === 6,
    reboque: c === 8,
    apagao: c === 7 && h.atendidos >= 20 && h.atendidos < 40,
    medalhas: c >= 9,
  };
}
