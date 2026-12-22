// Regras do Rota dos dados (sem Phaser): os pacotes descem pelos cabos e cada chave manda para a esquerda ou a direita.
import { ROTA, type CfgRota } from '../data/rota';
import { seeded, type Rng } from './rng';

export interface No {
  id: number;
  /** De 0 a 1, na área do jogo. */
  x: number;
  y: number;
  /** Chave: os dois lados. Servidor: null. */
  filhos: [number, number] | null;
  /** Para onde a chave aponta. */
  lado: 0 | 1;
  /** Cor do servidor. */
  cor: number;
}

export interface Pacote {
  id: number;
  cor: number;
  urgente: boolean;
  /** De que nó saiu (-1 = da entrada), para qual vai e quanto já andou no cabo. */
  de: number;
  para: number;
  t: number;
}

export type EventoRota =
  | { tipo: 'saiu'; pacote: Pacote }
  | { tipo: 'chegou'; pacote: Pacote; servidor: number; certo: boolean };

export class RotaDosDados {
  readonly nos: No[] = [];
  readonly pacotes: Pacote[] = [];
  /** Onde fica a entrada. */
  entrada = { x: 0.5, y: 0 };
  saidos = 0;
  certos = 0;
  erros = 0;
  vidas = ROTA.vidas;
  seguidos = 0;
  melhor = 0;
  private espera = 0.6;
  private proximo = 1;
  private readonly rng: Rng;
  private anterior = -1;

  constructor(readonly cfg: CfgRota, semente: number) {
    this.rng = seeded(semente * 8117 + 29);
    this.montar();
  }

  /** Árvore de chaves com um servidor em cada ponta; as folhas ficam lado a lado, embaixo. */
  private montar() {
    const n = this.cfg.servidores;
    const cores = Array.from({ length: 7 }, (_, i) => i);
    for (let i = cores.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [cores[i], cores[j]] = [cores[j], cores[i]];
    }
    // o mais raso que dá: com 7 servidores, no máximo 3 chaves até o fundo
    const max = Math.ceil(Math.log2(n)) + (n < 7 && n > 3 ? 1 : 0);
    let folha = 0;
    const criar = (de: number, ate: number, nivel: number): number => {
      const id = this.nos.length;
      const no: No = { id, x: 0, y: 0, filhos: null, lado: 0, cor: -1 };
      this.nos.push(no);
      const q = ate - de;
      if (q === 1) {
        Object.assign(no, { x: (folha++ + 0.5) / n, y: 1, cor: cores[de] });
        return id;
      }
      // cada lado precisa caber na altura que resta
      const cabe = 2 ** (max - nivel - 1);
      const min = Math.max(1, q - cabe);
      const maxEsq = Math.min(q - 1, cabe);
      const esq = min + Math.floor(this.rng() * (maxEsq - min + 1));
      const a = criar(de, de + esq, nivel + 1);
      const b = criar(de + esq, ate, nivel + 1);
      Object.assign(no, { filhos: [a, b], x: (this.nos[a].x + this.nos[b].x) / 2, y: (nivel + 0.55) / (max + 0.35), lado: this.rng() < 0.5 ? 0 : 1 });
      return id;
    };
    criar(0, n, 0);
    this.entrada = { x: this.nos[0].x, y: 0 };
  }

  get chaves(): No[] {
    return this.nos.filter((n) => n.filhos);
  }
  get servidores(): No[] {
    return this.nos.filter((n) => !n.filhos);
  }

  virar(id: number): boolean {
    const n = this.nos[id];
    if (!n?.filhos) return false;
    n.lado = n.lado ? 0 : 1;
    return true;
  }

  /** Onde o pacote está agora. */
  lugar(p: Pacote): { x: number; y: number } {
    const a = p.de < 0 ? this.entrada : this.nos[p.de];
    const b = this.nos[p.para];
    return { x: a.x + (b.x - a.x) * p.t, y: a.y + (b.y - a.y) * p.t };
  }

  private comprimento(p: Pacote): number {
    const a = p.de < 0 ? this.entrada : this.nos[p.de];
    const b = this.nos[p.para];
    return Math.max(0.08, Math.hypot((b.x - a.x) * 0.75, b.y - a.y));
  }

  passo(s: number): EventoRota[] {
    const ev: EventoRota[] = [];
    if (this.acabou) return ev;
    for (const p of [...this.pacotes]) {
      let anda = s * this.cfg.ritmo * (p.urgente ? ROTA.urgente : 1);
      while (anda > 0) {
        const falta = (1 - p.t) * this.comprimento(p);
        if (anda < falta) {
          p.t += anda / this.comprimento(p);
          break;
        }
        anda -= falta;
        const n = this.nos[p.para];
        if (n.filhos) {
          Object.assign(p, { de: n.id, para: n.filhos[n.lado], t: 0 });
          continue;
        }
        p.t = 1;
        this.pacotes.splice(this.pacotes.indexOf(p), 1);
        const certo = n.cor === p.cor;
        if (certo) {
          this.certos++;
          this.melhor = Math.max(this.melhor, ++this.seguidos);
        } else {
          this.erros++;
          this.seguidos = 0;
        }
        ev.push({ tipo: 'chegou', pacote: p, servidor: n.id, certo });
        if (this.perdeu) return ev;
        break;
      }
    }
    this.espera -= s;
    if (this.espera <= 0 && this.saidos < this.cfg.pacotes) {
      const parte = this.saidos / this.cfg.pacotes;
      this.espera += this.cfg.intervalo[0] + (this.cfg.intervalo[1] - this.cfg.intervalo[0]) * parte;
      const cores = this.servidores.map((q) => q.cor);
      let cor = cores[Math.floor(this.rng() * cores.length)];
      // repetir a mesma cor não pede nenhuma chave: só de vez em quando
      if (cor === this.anterior && this.rng() < 0.7) cor = cores[(cores.indexOf(cor) + 1 + Math.floor(this.rng() * (cores.length - 1))) % cores.length];
      this.anterior = cor;
      const p: Pacote = { id: this.proximo++, cor, urgente: this.saidos > 3 && this.rng() < this.cfg.urgentes, de: -1, para: 0, t: 0 };
      this.saidos++;
      this.pacotes.push(p);
      ev.push({ tipo: 'saiu', pacote: p });
    }
    return ev;
  }

  /** Lados que levam da chave `id` até o servidor da cor, ou null se ele não está embaixo dela. */
  caminho(cor: number, id = 0): { chave: number; lado: 0 | 1 }[] | null {
    const n = this.nos[id];
    if (!n.filhos) return n.cor === cor ? [] : null;
    for (const lado of [0, 1] as const) {
      const c = this.caminho(cor, n.filhos[lado]);
      if (c) return [{ chave: id, lado }, ...c];
    }
    return null;
  }

  get perdeu(): boolean {
    return this.erros >= this.vidas;
  }
  get acabou(): boolean {
    return this.perdeu || (this.saidos >= this.cfg.pacotes && !this.pacotes.length);
  }

  /** Segunda chance: mais um erro permitido, com os cabos limpos. */
  socorrer() {
    this.vidas++;
    this.saidos -= this.pacotes.length;
    this.pacotes.length = 0;
    this.espera = 1;
  }

  estrelas(): number {
    return this.perdeu ? 0 : Math.max(1, 3 - this.erros);
  }
}
