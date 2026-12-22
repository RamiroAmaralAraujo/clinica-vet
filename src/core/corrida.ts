// Regras da Corrida do mascote (sem Phaser): distância, pulo, obstáculos sorteados com espaço para pular, ossinhos e vidas.
import { CORRIDA, OBSTACULOS, type Obstaculo } from '../data/corrida';

export interface NaPista {
  id: number;
  tipo: Obstaculo['tipo'] | 'osso' | 'coracao';
  x: number; // px desde a largada (centro)
  y: number; // px acima do chão (base)
  larg: number;
  alto: number;
}

export type Acontecimento = { tipo: 'osso' | 'coracao' | 'tropeco' | 'fim'; id: number };

export class Corrida {
  x = 0; // quanto já correu, em px
  y = 0; // altura das patas
  vy = 0;
  pulos = 0; // pulos dados desde que saiu do chão
  vidas = CORRIDA.vidas;
  ossos = 0;
  protegido = 0;
  tempo = 0;
  acabou = false;
  readonly pista: NaPista[] = [];
  private proximoId = 1;
  private sorteado = 700; // até onde a pista já foi montada

  constructor(private rng: () => number = Math.random) {
    this.montarAte(2200);
  }

  get velocidade(): number {
    return Math.min(CORRIDA.maxima, CORRIDA.velocidade + this.tempo * CORRIDA.acelera);
  }

  get metros(): number {
    return Math.floor(this.x / CORRIDA.px);
  }

  get pontos(): number {
    return this.metros + this.ossos * CORRIDA.osso;
  }

  estrelas(): number {
    return CORRIDA.metas.filter((m) => this.pontos >= m).length;
  }

  /** Px percorridos durante um pulo simples, na velocidade de agora. */
  private vao(): number {
    return this.velocidade * ((2 * CORRIDA.pulo) / CORRIDA.gravidade);
  }

  private por(tipo: NaPista['tipo'], x: number, y: number, larg: number, alto: number) {
    this.pista.push({ id: this.proximoId++, tipo, x, y, larg, alto });
  }

  /** Põe obstáculos e ossinhos à frente. Entre dois obstáculos sempre cabem a queda, um respiro e o próximo pulo. */
  private montarAte(ate: number) {
    while (this.sorteado < ate) {
      const m = this.sorteado / CORRIDA.px;
      const jeitos = OBSTACULOS.filter((o) => m >= o.desde);
      const o = jeitos[Math.floor(this.rng() * jeitos.length)];
      const x = this.sorteado;
      this.por(o.tipo, x, 0, o.larg, o.alto);
      const vao = this.vao();
      const r = this.rng();
      if (r < 0.45) {
        // arco de ossinhos por cima do obstáculo: o caminho do pulo certo
        for (let k = -2; k <= 2; k++) this.por('osso', x + (k * vao) / 5.5, o.alto + 62 - k * k * 14, 44, 40);
      }
      const espaco = vao * (1.25 + this.rng() * 0.9) + this.velocidade * 0.3;
      if (r > 0.6) for (let k = 0; k < 3; k++) this.por('osso', x + espaco / 2 + (k - 1) * 58, 14, 44, 40);
      else if (r > 0.57 && m > 100) this.por('coracao', x + espaco / 2, 120, 46, 44);
      this.sorteado += espaco;
    }
  }

  pular(): boolean {
    if (this.acabou || this.pulos >= 2) return false;
    this.vy = this.pulos === 0 ? CORRIDA.pulo : CORRIDA.puloNoAr;
    this.pulos++;
    return true;
  }

  /** Soltou o dedo cedo: o pulo fica mais baixo. */
  soltar() {
    if (this.pulos === 1 && this.vy > CORRIDA.pulo * 0.45) this.vy = CORRIDA.pulo * 0.45;
  }

  passar(s: number): Acontecimento[] {
    if (this.acabou) return [];
    const out: Acontecimento[] = [];
    this.tempo += s;
    this.x += this.velocidade * s;
    this.protegido = Math.max(0, this.protegido - s);
    if (this.pulos > 0) {
      this.vy -= CORRIDA.gravidade * s;
      this.y += this.vy * s;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.pulos = 0;
      }
    }
    this.montarAte(this.x + 1600);
    const { larg, alto } = CORRIDA.corpo;
    for (let i = this.pista.length - 1; i >= 0; i--) {
      const p = this.pista[i];
      if (p.x < this.x - 500) {
        this.pista.splice(i, 1);
        continue;
      }
      if (Math.abs(p.x - this.x) >= (p.larg + larg) / 2 || this.y >= p.y + p.alto || this.y + alto <= p.y) continue;
      if (p.tipo === 'osso' || p.tipo === 'coracao') {
        this.pista.splice(i, 1);
        if (p.tipo === 'osso') this.ossos++;
        else this.vidas = Math.min(CORRIDA.vidas, this.vidas + 1);
        out.push({ tipo: p.tipo, id: p.id });
      } else if (this.protegido <= 0) {
        this.vidas--;
        this.protegido = CORRIDA.protegido;
        out.push({ tipo: 'tropeco', id: p.id });
        if (this.vidas <= 0) {
          this.acabou = true;
          out.push({ tipo: 'fim', id: p.id });
          break;
        }
      }
    }
    return out;
  }
}
