// Regras da Fisioterapia na bola (sem Phaser): um pêndulo de cabeça para baixo, com esbarrões e petiscos para alcançar.
import { FISIO } from '../data/fisio';

export interface Petisco {
  angulo: number;
  resta: number; // segundos no ar
  perto: number; // segundos que ele já ficou ao alcance
}
export type AcontecimentoFisio = 'caiu' | 'petisco' | 'escapou' | 'aviso' | 'esbarrao' | 'murchou' | 'encheu' | 'fim';

export class Equilibrio {
  angulo = 0;
  giro = 0;
  tempo = 0;
  quedas = 0;
  pegos = 0;
  petisco: Petisco | null = null;
  subindo = 0; // segundos até voltar para a bola
  /** Próximo esbarrão: lado (-1 ou 1) e em quantos segundos. */
  esbarrao: { lado: number; em: number };
  acabou = false;
  murcha = 0; // segundos que faltam para a bola encher de novo
  private proximaMurcha: number;
  private proximoPetisco = 1.6;
  private avisado = false;
  private servidos = 0;

  constructor(readonly cfg: { segundos: number; bambo: number; empurrao: number; cada: number; petiscos: number; murchaCada: number }, private rng: () => number = Math.random) {
    this.esbarrao = this.sortear();
    this.proximaMurcha = cfg.murchaCada * 0.6;
  }

  /** Inclinação em que ele escorrega agora. */
  get limite(): number {
    return this.murcha > 0 ? FISIO.caiMurcha : FISIO.cai;
  }

  private sortear() {
    this.avisado = false;
    return { lado: this.rng() < 0.5 ? -1 : 1, em: this.cfg.cada * (0.8 + this.rng() * 0.5) };
  }

  /** `controle`: para onde o dedo puxa, de -1 a 1. */
  passar(s: number, controle: number): AcontecimentoFisio[] {
    const out: AcontecimentoFisio[] = [];
    if (this.acabou) return out;
    if (this.subindo > 0) {
      this.subindo -= s; // enquanto ele sobe de novo, o tempo da sessão espera
      return out;
    }
    this.tempo += s;
    const u = Math.max(-1, Math.min(1, controle));
    this.giro += (this.cfg.bambo * Math.sin(this.angulo) * 2 + FISIO.forca * u - FISIO.freio * this.giro) * s;
    this.esbarrao.em -= s;
    if (!this.avisado && this.esbarrao.em < 0.8) {
      this.avisado = true;
      out.push('aviso');
    }
    if (this.esbarrao.em <= 0) {
      this.giro += this.esbarrao.lado * this.cfg.empurrao;
      this.esbarrao = this.sortear();
      out.push('esbarrao');
    }
    this.angulo += this.giro * s;
    this.murchar(s, out);
    this.petiscar(s, out);
    if (Math.abs(this.angulo) > this.limite) {
      this.quedas++;
      out.push('caiu');
      Object.assign(this, { angulo: 0, giro: 0, subindo: FISIO.volta, petisco: null, proximoPetisco: 1.2 });
      this.esbarrao = this.sortear();
      if (this.quedas >= FISIO.quedas) {
        this.acabou = true;
        out.push('fim');
      }
    } else if (this.tempo >= this.cfg.segundos) {
      this.acabou = true;
      out.push('fim');
    }
    return out;
  }

  private murchar(s: number, out: AcontecimentoFisio[]) {
    if (!this.cfg.murchaCada) return;
    if (this.murcha > 0) {
      this.murcha = Math.max(0, this.murcha - s);
      if (!this.murcha) out.push('encheu');
      return;
    }
    this.proximaMurcha -= s;
    // só murcha com ele perto do meio: ninguém cai por surpresa
    if (this.proximaMurcha > 0 || Math.abs(this.angulo) > FISIO.caiMurcha * 0.6) return;
    this.murcha = FISIO.murcha;
    this.proximaMurcha = this.cfg.murchaCada;
    out.push('murchou');
  }

  /** Segunda chance: um coração de volta, ou mais tempo para os petiscos que faltaram. */
  voltar() {
    if (this.quedas >= FISIO.quedas) this.quedas = FISIO.quedas - 1;
    else {
      this.tempo = Math.max(0, this.tempo - 12);
      this.servidos = Math.min(this.servidos, this.cfg.petiscos - 3);
      this.proximoPetisco = 0.4;
    }
    this.acabou = false;
  }

  private petiscar(s: number, out: AcontecimentoFisio[]) {
    const p = this.petisco;
    if (!p) {
      this.proximoPetisco -= s;
      if (this.proximoPetisco > 0 || this.servidos >= this.cfg.petiscos) return;
      this.servidos++;
      const lado = this.rng() < 0.5 ? -1 : 1;
      this.petisco = { angulo: lado * (0.12 + this.rng() * 0.18), resta: FISIO.petisco.dura, perto: 0 };
      return;
    }
    p.resta -= s;
    p.perto = Math.abs(this.angulo - p.angulo) <= FISIO.petisco.perto ? p.perto + s : Math.max(0, p.perto - s);
    if (p.perto >= FISIO.petisco.segura) {
      this.pegos++;
      out.push('petisco');
    } else if (p.resta <= 0) out.push('escapou');
    else return;
    this.petisco = null;
    // o que falta servir se espalha pelo tempo que falta
    const faltam = this.cfg.petiscos - this.servidos;
    this.proximoPetisco = faltam ? Math.max(0.4, (this.cfg.segundos - this.tempo) / faltam - FISIO.petisco.dura * 0.75) : 0;
  }

  /** Uma por terminar com metade dos petiscos, uma por não cair e uma pelos petiscos. */
  estrelas(): number {
    if (!this.acabou || this.quedas >= FISIO.quedas || this.pegos < Math.ceil(this.cfg.petiscos * FISIO.minimo)) return 0;
    return 1 + (this.quedas === 0 ? 1 : 0) + (this.pegos >= Math.ceil(this.cfg.petiscos * FISIO.meta) ? 1 : 0);
  }
}
