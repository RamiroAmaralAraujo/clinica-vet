// Regras da Esteira aquática (sem Phaser): seguir o programa de velocidade segurando e soltando o dedo, e cuidar da água.
import { ESTEIRA, type CfgEsteira } from '../data/esteira';
import { seeded } from './rng';

export interface Patinho {
  em: number; // segundo da sessão
  v: number; // altura na escala de velocidade
  pego: boolean | null; // null: ainda não passou
}
export interface Torneira {
  em: number;
  /** A água está baixa (abrir) ou alta (escoar). */
  pede: 'mais' | 'menos';
  resta: number;
}
export interface Correnteza {
  em: number;
  /** 1 empurra para mais rápido; -1, para mais devagar. */
  rumo: 1 | -1;
}
export type AcontecimentoEsteira = 'correnteza' | 'cansou' | 'patinho' | 'perdeu-patinho' | 'torneira' | 'esqueceu' | 'fim';

export class Esteira {
  v = ESTEIRA.comeca;
  private impulso = 0;
  tempo = 0;
  naFaixa = 0;
  multa = 0;
  pegos = 0;
  /** Nível da água: 0 baixa, 1 no ponto, 2 alta. */
  nivel = 1;
  torneira: Torneira | null = null;
  acabou = false;
  /** De 1 a 0: some fora da faixa e volta aos poucos dentro dela. Em zero, ele cansa e para. */
  folego = 1;
  cansou = false;
  readonly correntezas: Correnteza[] = [];
  private avisadas = 0;
  readonly patinhos: Patinho[] = [];
  private readonly programa: number[] = []; // um valor a cada meio segundo
  private readonly pedidos: Torneira[] = [];

  constructor(readonly cfg: CfgEsteira, semente: number) {
    const rng = seeded(semente * 5077 + 3);
    let alvo: number = ESTEIRA.comeca + 0.1;
    const n = Math.ceil((cfg.segundos + ESTEIRA.janela) * 2) + 2;
    let rumo = 1;
    let falta = 0;
    for (let k = 0; k < n; k++) {
      // sobe, desce ou fica reto por um tempo, sem encostar nas pontas da escala
      if (falta-- <= 0) {
        rumo = [1, -1, 1, -1, 0][Math.floor(rng() * 5)] * (0.55 + rng() * 0.45);
        falta = 2 + Math.floor(rng() * 4);
      }
      if (alvo > 0.8 && rumo > 0) rumo = -Math.abs(rumo);
      if (alvo < 0.22 && rumo < 0) rumo = Math.abs(rumo);
      this.programa.push(alvo);
      if (k >= 3) alvo = Math.min(0.84, Math.max(0.18, alvo + rumo * cfg.muda * 0.5));
    }
    for (let k = 0; k < cfg.patinhos; k++) {
      const em = 3 + ((k + 0.2 + rng() * 0.6) * (cfg.segundos - 4)) / cfg.patinhos;
      this.patinhos.push({ em, v: this.alvo(em) + (rng() - 0.5) * cfg.faixa * 1.1, pego: null });
    }
    for (let k = 0; k < cfg.torneiras; k++) {
      this.pedidos.push({ em: 4 + ((k + rng() * 0.5) * (cfg.segundos - 8)) / cfg.torneiras, pede: rng() < 0.5 ? 'mais' : 'menos', resta: ESTEIRA.tempoDaTorneira });
    }
    for (let k = 0; k < cfg.correntezas; k++) {
      // de preferência longe da hora de mexer na água
      let em = 0;
      for (let t = 0; t < 12; t++) {
        em = 4 + ((k + 0.1 + rng() * 0.8) * (cfg.segundos - 6)) / cfg.correntezas;
        if (this.pedidos.every((p) => Math.abs(p.em - em) > 3)) break;
      }
      this.correntezas.push({ em, rumo: rng() < 0.5 ? 1 : -1 });
    }
  }

  /** A correnteza de agora: já empurrando ou ainda no aviso. */
  get correnteza(): (Correnteza & { empurra: boolean }) | null {
    const { avisa, dura } = ESTEIRA.correnteza;
    const c = this.correntezas.find((q) => this.tempo >= q.em - avisa && this.tempo < q.em + dura);
    return c ? { ...c, empurra: this.tempo >= c.em } : null;
  }

  /** Segunda chance: recupera parte do fôlego e a sessão continua. */
  respirar() {
    this.folego = 0.7;
    this.acabou = this.cansou = false;
  }

  /** Velocidade que o programa pede num instante. */
  alvo(t: number): number {
    const x = Math.max(0, Math.min(this.programa.length - 1.001, t * 2));
    const k = Math.floor(x);
    const f = x - k;
    const s = f * f * (3 - 2 * f);
    return this.programa[k] + (this.programa[k + 1] - this.programa[k]) * s;
  }

  /** Quanto ele está fora da faixa: negativo é devagar demais, positivo é rápido demais. */
  get fora(): number {
    const d = this.v - this.alvo(this.tempo);
    return Math.abs(d) <= this.cfg.faixa ? 0 : d - Math.sign(d) * this.cfg.faixa;
  }

  passar(s: number, segurando: boolean): AcontecimentoEsteira[] {
    const out: AcontecimentoEsteira[] = [];
    if (this.acabou) return out;
    this.tempo += s;
    const agua = this.correnteza;
    if (this.avisadas < this.correntezas.length && this.tempo >= this.correntezas[this.avisadas].em - ESTEIRA.correnteza.avisa) {
      this.avisadas++;
      out.push('correnteza');
    }
    this.impulso += ((segurando ? ESTEIRA.sobe : -ESTEIRA.desce) + (agua?.empurra ? agua.rumo * this.cfg.forca : 0) - ESTEIRA.freio * this.impulso) * s;
    this.v += this.impulso * s;
    if (this.v < 0.03 || this.v > 0.97) {
      this.v = Math.min(0.97, Math.max(0.03, this.v));
      this.impulso = 0;
    }
    if (!this.fora) this.naFaixa += s;
    this.folego = Math.min(1, this.folego + (this.fora ? -s : s * ESTEIRA.descansa) / this.cfg.folego);
    for (const p of this.patinhos) {
      if (p.pego !== null || p.em > this.tempo) continue;
      p.pego = Math.abs(this.v - p.v) < 0.1;
      if (p.pego) this.pegos++;
      out.push(p.pego ? 'patinho' : 'perdeu-patinho');
    }
    if (this.torneira) {
      this.torneira.resta -= s;
      if (this.torneira.resta <= 0) {
        this.multa += ESTEIRA.erroDaTorneira;
        this.torneira = null;
        this.nivel = 1;
        out.push('esqueceu');
      }
    } else if (this.pedidos.length && this.pedidos[0].em <= this.tempo && this.tempo < this.cfg.segundos - ESTEIRA.tempoDaTorneira) {
      this.torneira = this.pedidos.shift()!;
      this.nivel = this.torneira.pede === 'mais' ? 0 : 2;
      out.push('torneira');
    }
    if (this.folego <= 0) {
      this.folego = 0;
      this.acabou = this.cansou = true;
      out.push('cansou');
    } else if (this.tempo >= this.cfg.segundos) {
      this.acabou = true;
      out.push('fim');
    }
    return out;
  }

  /** Tocou num registro da água. Certo resolve; errado gasta um segundo do prazo. */
  mexerNaAgua(qual: 'mais' | 'menos'): boolean {
    if (!this.torneira) return false;
    if (this.torneira.pede !== qual) {
      this.torneira.resta -= 1;
      return false;
    }
    this.torneira = null;
    this.nivel = 1;
    return true;
  }

  /** Parte da sessão feita no ritmo certo, de 0 a 1, com o bônus dos patinhos. */
  nota(): number {
    return Math.max(0, Math.min(1, (this.naFaixa - this.multa) / Math.min(this.tempo || 1, this.cfg.segundos) + this.pegos * ESTEIRA.patinho));
  }

  estrelas(): number {
    return this.cansou ? 0 : ESTEIRA.metas.filter((m) => this.nota() >= m).length;
  }
}
