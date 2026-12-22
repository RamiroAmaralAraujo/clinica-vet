// Cenários pintados e retratos grandes: cada um ocupa de 2 a 4 MB da memória do iPhone, então só entram quando a tela vai usar.
import * as Phaser from 'phaser';
import { FUNDOS, HUMORES, PERSONAGENS } from '../data/historia';
import { MINIGAMES } from '../data/minigames';
import { existe, endereco } from './arquivos';

/** Os que substituem qualquer outro que falte: carregam com o jogo e ficam. */
export const FUNDOS_FIXOS: readonly string[] = ['fundo-bairro', 'fundo-sala', 'fundo-clinica-dentro'];
/** Retratos grandes das conversas. Os rostos pequenos aparecem em toda parte e carregam com o jogo. */
const RETRATOS: readonly string[] = [...Object.values(PERSONAGENS).map((p) => p.sprite), ...HUMORES.map((h) => `fabrine-${h}`)];
const FIXAS: readonly string[] = [...FUNDOS_FIXOS, 'fabrine'];
/** Cenários que só os minigames usam. */
const DOS_MINIGAMES: readonly string[] = [...new Set(MINIGAMES.map((m) => m.fundo))].filter((f) => !(FUNDOS as readonly string[]).includes(f));
const PINTURAS: readonly string[] = [...FUNDOS, ...DOS_MINIGAMES, ...RETRATOS];
const caminho = (id: string) => (RETRATOS.includes(id) ? `assets/personagens/${id}.png` : `assets/cenario/${id}.jpg`);

/** Para o preload de uma tela: põe na fila os que ela vai mostrar e ainda não estão na memória. */
export function pedirFundos(scene: Phaser.Scene, ids: string[]) {
  for (const id of new Set(ids)) if (PINTURAS.includes(id) && !scene.textures.exists(id)) scene.load.image(id, caminho(id));
}

/** Chama `pronto` quando a pintura estiver na memória, ou assim que souber que ele não vem (sem internet, pintura que falta). */
export function comPintura(scene: Phaser.Scene, id: string, pronto: () => void) {
  if (!PINTURAS.includes(id) || scene.textures.exists(id) || !existe(caminho(id))) return pronto();
  const certo = `filecomplete-image-${id}`;
  const fim = () => {
    scene.load.off(certo, fim);
    scene.load.off('loaderror', erro);
    pronto();
  };
  const erro = (f: Phaser.Loader.File) => {
    if (f.key === id) fim();
  };
  scene.load.on(certo, fim);
  scene.load.on('loaderror', erro);
  scene.load.image(id, caminho(id));
  if (!scene.load.isLoading()) scene.load.start();
}

/** Ao entrar numa tela cheia: tira da memória as pinturas que ela não usa. Com outra tela aberta junto, não mexe. */
export function soltarFundos(scene: Phaser.Scene, manter: string[]) {
  const outras = scene.scene.manager.getScenes(true).filter((s) => s !== scene);
  if (outras.length) return;
  for (const id of PINTURAS) if (!FIXAS.includes(id) && !manter.includes(id) && scene.textures.exists(id)) scene.textures.remove(id);
}

let guardou = false;
/** Com o jogo já aberto e parado, baixa as outras pinturas para o aparelho, um por vez: assim elas aparecem mesmo sem internet. */
export function guardarFundos() {
  if (guardou || typeof caches === 'undefined') return;
  guardou = true;
  window.setTimeout(async () => {
    for (const id of PINTURAS) {
      if (FIXAS.includes(id) || !existe(caminho(id))) continue;
      try {
        await (await fetch(endereco(caminho(id)))).blob();
      } catch {
        return; // sem internet: na próxima vez que abrir o jogo tenta de novo
      }
    }
  }, 12000);
}
