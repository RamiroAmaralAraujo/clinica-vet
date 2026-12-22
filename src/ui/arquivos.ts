// Endereço final de cada imagem. Na publicação (vite.config.ts) elas viram WebP com um carimbo do conteúdo;
// no modo de desenvolvimento não há lista e vale o arquivo original.
import * as Phaser from 'phaser';

const lista = (typeof window !== 'undefined' && (window as unknown as { ARQUIVOS?: Record<string, string> }).ARQUIVOS) || {};
const publicado = Object.keys(lista).length > 0;
export const endereco = (url: string) => lista[url] ?? url;
/** Falso só quando o jogo publicado sabe que essa arte ainda não chegou. */
export const existe = (url: string) => !publicado || !!lista[url];

/** Faz todo carregamento do Phaser passar pela lista. Chamar uma vez, antes de criar o jogo. */
export function usarImagensLeves() {
  const p = Phaser.Loader.LoaderPlugin.prototype;
  const original = p.addFile;
  p.addFile = function (file: Phaser.Loader.File | Phaser.Loader.File[]) {
    // arte que ainda não existe nem é pedida: a tela já sabe usar outra no lugar
    const pedidos = [file].flat().filter((f) => !publicado || typeof f.url !== 'string' || !f.url.startsWith('assets/') || lista[f.url]);
    for (const f of pedidos) if (typeof f.url === 'string') f.url = endereco(f.url);
    if (pedidos.length) original.call(this, pedidos as unknown as Phaser.Loader.File);
  };
}
