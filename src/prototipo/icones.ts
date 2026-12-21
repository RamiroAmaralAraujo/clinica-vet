// Gera (uma vez, ao abrir) os ícones 2.5D de todas as entidades.
import { ENTIDADES } from './modelos/catalogo';
import { foto } from './estudio';

const icones = new Map<string, string>();

export async function gerarIcones(progresso: (p: number) => void) {
  // ?tam=512 gera ícones maiores (usado na exportação da arte)
  const tam = Number(new URLSearchParams(location.search).get('tam')) || 256;
  for (let i = 0; i < ENTIDADES.length; i++) {
    const e = ENTIDADES[i];
    const cenario = e.grupo === 'Cenário';
    icones.set(e.id, foto(e.build, tam, { rotY: e.rotY, elev: cenario ? 0.6 : 0.5 }));
    progresso((i + 1) / ENTIDADES.length);
    // devolve o controle ao navegador para a barra andar
    await new Promise((r) => setTimeout(r, 0));
  }
}

export function icone(id: string): string {
  return icones.get(id) ?? '';
}

export function todosIcones(): Record<string, string> {
  return Object.fromEntries(icones);
}
