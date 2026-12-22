// Desenho dos objetos do terreno: uma imagem por objeto da grade, na ordem certa de profundidade.
// O mapa e o modo construção usam a mesma classe.
import * as Phaser from 'phaser';
import type { Construcao, Lugar, Pegada } from '../core/construcao';
import { centroNaTela, pegada, profundidades, telaDaGrade } from '../core/construcao';
import { objeto } from '../data/construcao';
import { ARTE_OBJETOS, type ArteObjeto } from '../data/construcaoArte';
import { ESCALA_ARTE } from '../data/mundoCamadas';

const PROF_PISO = 1.5; // em cima da grama, embaixo de tudo

export class Terreno {
  readonly imagens = new Map<number, Phaser.GameObjects.Image>();
  /** Pegada e profundidade dos objetos em pé: quem anda pelo mapa usa para passar atrás e na frente. */
  obstaculos: { p: Pegada; prof: number }[] = [];
  private ventos = new Map<number, Phaser.Tweens.Tween>();

  constructor(
    private cena: Phaser.Scene,
    private c: Construcao,
    public clinicaNova: boolean,
    private vento = true,
  ) {
    this.atualizar();
  }

  /** Nome da imagem de um objeto num giro. */
  arte(tipo: string, giro: number): string {
    return `${tipo === 'clinica' ? (this.clinicaNova ? 'clinica-nova' : 'clinica-velha') : tipo}-${giro}`;
  }

  dadosDaArte(tipo: string, giro: number): ArteObjeto {
    return ARTE_OBJETOS[this.arte(tipo, giro)];
  }

  /** Põe a imagem no lugar da grade. A origem dela é o meio da pegada, no chão. */
  posicionar(img: Phaser.GameObjects.Image, tipo: string, l: Lugar) {
    const a = this.dadosDaArte(tipo, l.giro);
    const m = centroNaTela(pegada(objeto(tipo)!, l));
    img.setTexture(`mundo-obj-${this.arte(tipo, l.giro)}`).setOrigin(-a.dx / a.w, -a.dy / a.h).setScale(1 / ESCALA_ARTE).setPosition(m.x, m.y);
  }

  /** Refaz o desenho a partir do estado. */
  atualizar() {
    const itens = this.c.s.itens;
    const vivos = new Set(itens.map((i) => i.id));
    for (const [id, img] of this.imagens) {
      if (vivos.has(id)) continue;
      this.ventos.get(id)?.remove();
      this.ventos.delete(id);
      this.imagens.delete(id);
      img.destroy();
    }
    const emPe = itens.filter((i) => !objeto(i.tipo)!.piso);
    const ps = emPe.map((i) => this.c.pegadaDe(i));
    const profs = profundidades(ps);
    this.obstaculos = ps.map((p, k) => ({ p, prof: profs[k] }));
    const prof = new Map(emPe.map((i, k) => [i.id, profs[k]]));
    for (const i of itens) {
      let img = this.imagens.get(i.id);
      if (!img) {
        img = this.cena.add.image(0, 0, '__WHITE');
        this.imagens.set(i.id, img);
        if (this.vento && objeto(i.tipo)!.balanca) {
          const amp = i.tipo === 'arbusto' ? 0.6 : 1.1;
          this.ventos.set(i.id, this.cena.tweens.add({ targets: img, angle: { from: -amp, to: amp }, duration: Phaser.Math.Between(2400, 3400), yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: Phaser.Math.Between(0, 1500) }));
        }
      }
      this.posicionar(img, i.tipo, i);
      img.setDepth(prof.get(i.id) ?? PROF_PISO);
    }
  }

  /** Objeto desenhado embaixo do ponto do mapa (os da frente primeiro; a sombra não conta). */
  objetoEm(x: number, y: number): number | null {
    const lista = [...this.imagens].sort((a, b) => b[1].depth - a[1].depth);
    for (const [id, img] of lista) {
      const tx = (x - img.x) * ESCALA_ARTE + img.width * img.originX;
      const ty = (y - img.y) * ESCALA_ARTE + img.height * img.originY;
      if (tx < 0 || ty < 0 || tx >= img.width || ty >= img.height) continue;
      if ((this.cena.textures.getPixelAlpha(Math.floor(tx), Math.floor(ty), img.texture.key) ?? 0) > 160) return id;
    }
    return null;
  }

  /** Ponto no alto do objeto, para prender um balão. */
  alto(id: number): { x: number; y: number } {
    const i = this.c.item(id)!;
    const m = centroNaTela(this.c.pegadaDe(i));
    return { x: m.x, y: m.y - this.dadosDaArte(i.tipo, i.giro).alto };
  }
}

/** Contorno de uma pegada na tela, no sentido do relógio a partir da casa da frente à esquerda. */
export function losango(p: Pegada): Phaser.Math.Vector2[] {
  return [[p.x, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h], [p.x + p.w, p.y]].map(([x, y]) => {
    const t = telaDaGrade(x, y);
    return new Phaser.Math.Vector2(t.x, t.y);
  });
}
