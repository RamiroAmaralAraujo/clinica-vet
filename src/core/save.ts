import { Game, SAVE_VERSION } from './Game';
import { CENAS } from '../data/historia';
import { diversaoNova } from './Diversao';
import { arrumarFuga } from './fuga';
import { arrumarMinigames } from './minigames';
import { premiosNovos } from './Premios';
import { apagaoNovo } from './apagao';
import { virarEnergia } from './viradaDaEnergia';
import { construcaoDoMapaAntigo } from './construcao';
import type { SaveData } from './types';
import { CASOS } from '../data/casos';
import { LEVELS, NIVEL_ANTIGO } from '../data/progression';
import { RETIRED_PATIENTS } from '../data/patients';
import { TAREFAS_ANTIGAS, TAREFAS_REFORMA } from '../data/reforma';

const KEY = 'clinica-vet-save';

/** O último save que abriu sem problema: volta sozinho se o principal estragar. */
const RESERVA = `${KEY}-reserva`;
/** Como o progresso estava na última vez que cada formato de save abriu: a versão seguinte converte sem apagar a cópia. */
const copiaDaVersao = (versao: number) => `${KEY}-v${versao}`;
/** O save que não abriu fica guardado aqui, para dar para investigar. */
const QUEBRADO = `${KEY}-quebrado`;

export type SaveAberto = { data?: SaveData; aviso?: 'recuperado' | 'futuro' };

function abrir(raw: string | null): SaveData | undefined {
  try {
    return raw ? migrate(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
}

/** Guarda uma cópia. Sem espaço no aparelho, o jogo segue sem ela. */
function copiar(chave: string, raw: string) {
  try {
    localStorage.setItem(chave, raw);
  } catch {
    // a cópia é só uma garantia a mais
  }
}

const versaoDe = (raw: string): number => {
  try {
    return Number(JSON.parse(raw)?.version) || 0;
  } catch {
    return 0;
  }
};

/**
 * Abre o progresso do aparelho. Se o save principal estiver estragado, usa a reserva.
 * Save de uma versão mais nova do jogo (o app abriu desatualizado) não é tocado: avisa e para de salvar.
 */
export function loadSave(): SaveAberto {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw && versaoDe(raw) > SAVE_VERSION) {
      lockSaves();
      return { aviso: 'futuro' };
    }
    const data = abrir(raw);
    if (data) {
      copiar(RESERVA, raw!);
      copiar(copiaDaVersao(versaoDe(raw!)), raw!);
      return { data };
    }
    if (raw) copiar(QUEBRADO, raw);
    const reserva = abrir(localStorage.getItem(RESERVA));
    return reserva ? { data: reserva, aviso: 'recuperado' } : {};
  } catch {
    return {};
  }
}

let locked = false;

/** Impede novos salvamentos (antes de recarregar a página depois de importar ou reiniciar). */
export function lockSaves() {
  locked = true;
}

/** Outra aba, com o jogo mais novo, já converteu o progresso: esta não salva mais por cima. */
function outraAbaMaisNova(): boolean {
  const versao = /^\{"version":(\d+)/.exec(localStorage.getItem(KEY) ?? '');
  return !!versao && Number(versao[1]) > SAVE_VERSION;
}

export function writeSave(data: SaveData, force = false) {
  if (locked && !force) return;
  try {
    if (!force && outraAbaMaisNova()) return lockSaves();
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Sem espaço ou modo privado: o jogo continua, só não salva.
  }
}

export function clearSave() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(RESERVA); // senão o progresso apagado voltaria
  for (let v = 1; v <= SAVE_VERSION; v++) localStorage.removeItem(copiaDaVersao(v));
}

/** Nome do arquivo da cópia, com o dia em que foi feita. */
export const nomeDaCopia = (agora = new Date()): string =>
  `clinica-vet-${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}.txt`;

/** Código do save para copiar e colar (backup manual). */
export function exportSave(data: SaveData): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}

export function importSave(code: string): SaveData | undefined {
  try {
    return migrate(JSON.parse(decodeURIComponent(escape(atob(code.trim())))));
  } catch {
    return undefined;
  }
}

/** Atualiza saves antigos quando o formato mudar. Cada versão nova ganha um passo aqui. */
export function migrate(data: any): SaveData | undefined {
  if (!data || typeof data.version !== 'number') return undefined;
  if (data.version > SAVE_VERSION) return undefined;
  const fresh = Game.newState();
  // v1 -> v2: casas bloqueadas e itens embalados. Saves antigos seguem sem itens embalados.
  const out: SaveData = { ...fresh, ...data, version: SAVE_VERSION };
  // v2 -> v3: papagaio e tartaruga deram lugar ao salsicha e ao yorkshire.
  if (data.version < 3 && Array.isArray(out.orders)) {
    out.orders = out.orders.map((o) => (RETIRED_PATIENTS[o.patientId] ? { ...o, patientId: RETIRED_PATIENTS[o.patientId] } : o));
  }
  // v3 -> v4: progresso do minigame Combina Pet (o valor padrão vem de newState).
  if (!out.combina || typeof out.combina.nivel !== 'number') out.combina = fresh.combina;
  // v4 -> v5: patinhas e reforma por tarefas, presentes e baús esperando casa livre.
  if (typeof out.patinhas !== 'number') out.patinhas = 0;
  if (!Array.isArray(out.reforma)) out.reforma = [];
  if (!Array.isArray(out.pendingCells)) out.pendingCells = [];
  // v5 -> v6: história e maleta. Quem já tinha reformado alguma coisa já é dono da clínica
  // e não precisa rever as cenas do começo.
  if (typeof data.clinicaComprada !== 'boolean') {
    out.clinicaComprada = out.reforma.length > 0;
    if (out.clinicaComprada) out.seenChapters = [...new Set([...(out.seenChapters ?? []), 'cena_intro', 'cena_vende_se'])];
  }
  if (!Array.isArray(out.inventario)) out.inventario = [];
  if (typeof out.inventarioVagas !== 'number') out.inventarioVagas = fresh.inventarioVagas;
  // (ainda v6) livro de coleção e tarefas do dia. Itens já descobertos antes desta versão ficam com o prêmio à espera.
  if (!Array.isArray(out.colecaoResgatada)) out.colecaoResgatada = [];
  if (!out.diarias || typeof out.diarias.dia !== 'string') out.diarias = fresh.diarias;
  // v6 -> v7: a reforma virou o mini mundo (terreno, banco, casinha...). As tarefas antigas da fachada
  // viram as novas na mesma ordem, e quem já tinha feito algumas não revê a mudança no mapa.
  if (data.version < 7) {
    out.reforma = out.reforma.map((id, i) => (TAREFAS_ANTIGAS.includes(id) ? (TAREFAS_REFORMA[i]?.id ?? id) : id));
    out.mundoVisto = out.reforma.length;
  }
  if (typeof out.mundoVisto !== 'number') out.mundoVisto = out.reforma.length;
  // v7 -> v8: ciclo de recompensas. Quem já atendia entra com os contadores do que dá para saber,
  // e as cenas novas de partes da história que já passaram não voltam a aparecer.
  if (data.version < 8) {
    out.premios = premiosNovos(Date.now());
    out.premios.conta = { pedidos: out.ordersCompleted, fases: out.combina.estrelas.filter((e) => e > 0).length };
    const feitas = out.reforma.length;
    const cap = !out.clinicaComprada ? (out.ordersCompleted < 5 ? 1 : 2) : feitas < TAREFAS_REFORMA.length ? 3 : 4;
    out.pedidosNaAbertura = cap === 4 ? out.ordersCompleted : 0;
    const passadas = CENAS.filter((c) => c.nova && (cap > c.quando.capitulo || (cap === c.quando.capitulo && cap < 4 && feitas > (c.quando.reforma ?? feitas)))).map((c) => c.id);
    out.seenChapters = [...new Set([...(out.seenChapters ?? []), ...passadas])];
  }
  // v8 -> v9: o terreno virou uma grade que o jogador arruma. O que a reforma já tinha posto no mapa continua lá
  // (o que ainda não apareceu entra quando o mapa mostrar).
  const obra = out.construcao;
  if (data.version < 9 || !obra || !Array.isArray(obra.itens) || typeof obra.proximoId !== 'number') {
    out.construcao = construcaoDoMapaAntigo(Math.min(out.mundoVisto, out.reforma.length));
  } else if (!obra.guardados || typeof obra.guardados !== 'object') obra.guardados = {};
  // v9 -> v10: capítulos e níveis mais longos. Ninguém volta de capítulo nem perde o que já tinha liberado.
  if (data.version < 10 || !out.historia || !Array.isArray(out.historia.casos)) {
    const feitas = out.reforma.length;
    const cap = !out.clinicaComprada ? (out.ordersCompleted < 5 ? 1 : 2) : feitas < TAREFAS_REFORMA.length ? 3 : 4;
    const casos = CASOS.filter((c) => c.capitulo < cap || (c.capitulo === cap && 'reforma' in c.quando && c.quando.reforma < feitas)).map((c) => c.id);
    out.historia = { capitulo: cap, atendidos: cap === 1 ? out.ordersCompleted : cap === 4 ? Math.min(30, out.ordersCompleted - (out.pedidosNaAbertura ?? 0)) : 0, casos, semanas: 0, naSemana: 0 };
    const vistas = CENAS.filter((c) => c.quando.capitulo < cap || (c.quando.capitulo === cap && (c.quando.reforma ?? feitas) < feitas)).map((c) => c.id);
    out.seenChapters = [...new Set([...(out.seenChapters ?? []), ...vistas])];
    const antes = Math.min(Math.max(1, out.level), NIVEL_ANTIGO.length - 1);
    const xpAntes = [0, 10, 25, 45, 70, 100, 140, 200][antes];
    out.level = NIVEL_ANTIGO[antes];
    // a barrinha de experiência continua na mesma altura
    out.xp = Math.floor(Math.min(0.99, Math.max(0, out.xp) / xpAntes) * LEVELS[out.level - 1].xpToNext);
  }
  // campos que faltarem dentro dos prêmios (saves mexidos à mão) voltam ao começo
  // v10 -> v11: entra a segunda leva de novidades (jogos rápidos, bingo, van...)
  // v11 -> v12: as festas do bairro (entra com o começo de diversaoNova)
  // v12 -> v13: as cartas do bairro já lidas (também de diversaoNova)
  // v17 -> v18: os minigames da cidade
  out.minigames = arrumarMinigames(out.minigames);
  // v18 -> v19: energia por partida, sequência de vitórias e baús de estrelas
  out.desafio = { ...fresh.desafio, ...out.desafio };
  // v19 -> v20: a fuga surpresa do mascote e do Toninho
  out.fuga = arrumarFuga(out.fuga);
  // v16 -> v17: o cantinho da adoção
  out.adocao = { ...fresh.adocao, ...out.adocao };
  // v15 -> v16: os ajudantes
  if (!out.ajudantes || typeof out.ajudantes !== 'object') out.ajudantes = {};
  // v14 -> v15: o recorde do plantão relâmpago (de diversaoNova)
  // v13 -> v14: as semanas do bairro, depois do final da história
  out.historia = { ...fresh.historia, ...out.historia };
  out.diversao = { ...diversaoNova(), ...out.diversao };
  out.premios = { ...premiosNovos(Date.now()), ...out.premios };
  // v20 -> v21: o Grande Apagão. A energia guardada vira moedas, uma vez só, e a rede volta poste por poste
  if (data.version < 21) return virarEnergia(out);
  out.apagao = { ...apagaoNovo(), ...out.apagao };
  return out;
}
