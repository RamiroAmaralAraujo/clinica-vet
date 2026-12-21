import { Game, SAVE_VERSION } from './Game';
import type { SaveData } from './types';

const KEY = 'clinica-vet-save';

export function loadSave(): SaveData | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    return migrate(JSON.parse(raw));
  } catch {
    return undefined;
  }
}

let locked = false;

/** Impede novos salvamentos (antes de recarregar a página depois de importar ou reiniciar). */
export function lockSaves() {
  locked = true;
}

export function writeSave(data: SaveData, force = false) {
  if (locked && !force) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Sem espaço ou modo privado: o jogo continua, só não salva.
  }
}

export function clearSave() {
  localStorage.removeItem(KEY);
}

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
function migrate(data: any): SaveData | undefined {
  if (!data || typeof data.version !== 'number') return undefined;
  if (data.version > SAVE_VERSION) return undefined;
  const fresh = Game.newState();
  // v1 -> v2: casas bloqueadas e itens embalados. Saves antigos seguem sem itens embalados.
  return { ...fresh, ...data, version: SAVE_VERSION };
}
