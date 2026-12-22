// Cenários pintados: cada um ocupa uns 5 MB da memória do iPhone, então só entram quando a tela vai usar.
import * as Phaser from 'phaser';
import { FUNDOS, type FundoId } from '../data/historia';
import { existe, endereco } from './arquivos';

/** Os que substituem qualquer outro que falte: carregam com o jogo e ficam. */
export const FUNDOS_FIXOS: readonly string[] = ['fundo-bairro', 'fundo-sala', 'fundo-clinica-dentro'];
const caminho = (id: string) => `assets/cenario/${id}.jpg`;
const ehPintura = (id: string) => (FUNDOS as readonly string[]).includes(id);

/** Para o preload de uma tela: põe na fila os que ela vai mostrar e ainda não estão na memória. */
export function pedirFundos(scene: Phaser.Scene, ids: string[]) {
  for (const id of new Set(ids)) if (ehPintura(id) && !scene.textures.exists(id)) scene.load.image(id, caminho(id));
}

/** Chama `pronto` quando o cenário estiver na memória, ou assim que souber que ele não vem (sem internet, pintura que falta). */
export function comFundo(scene: Phaser.Scene, id: FundoId | string, pronto: () => void) {
  if (!ehPintura(id) || scene.textures.exists(id) || !existe(caminho(id))) return pronto();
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

/** Ao entrar numa tela cheia: tira da memória os cenários que ela não usa. Com outra tela aberta junto, não mexe. */
export function soltarFundos(scene: Phaser.Scene, manter: string[]) {
  const outras = scene.scene.manager.getScenes(true).filter((s) => s !== scene);
  if (outras.length) return;
  for (const id of FUNDOS) if (!FUNDOS_FIXOS.includes(id) && !manter.includes(id) && scene.textures.exists(id)) scene.textures.remove(id);
}

let guardou = false;
/** Com o jogo já aberto e parado, baixa os outros cenários para o aparelho, um por vez: assim eles aparecem mesmo sem internet. */
export function guardarFundos() {
  if (guardou || typeof caches === 'undefined') return;
  guardou = true;
  window.setTimeout(async () => {
    for (const id of FUNDOS) {
      if (FUNDOS_FIXOS.includes(id) || !existe(caminho(id))) continue;
      try {
        await (await fetch(endereco(caminho(id)))).blob();
      } catch {
        return; // sem internet: na próxima vez que abrir o jogo tenta de novo
      }
    }
  }, 12000);
}
