// Regras do Laser que alivia (sem Phaser): virar espelhos para a luz passar por todos os pontos doloridos.
import { CUSTO_DA_DICA_DO_LASER, type CfgLaser } from '../data/laser';
import { Limite } from './limite';
import { seeded } from './rng';

/** Lados: 0 cima, 1 direita, 2 baixo, 3 esquerda. */
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export interface Espelho {
  casa: number;
  /** false: "/"; true: "\". */
  virado: boolean;
  /** Cristal: a luz bate e também atravessa. */
  cristal: boolean;
}
/** Um trecho reto da luz, em casas (o começo pode ficar fora do quadro). */
export interface Trecho {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Para onde a luz vai depois de bater. */
export const rebater = (lado: number, virado: boolean) => (virado ? [3, 2, 1, 0] : [1, 0, 3, 2])[lado];

export class Laser {
  readonly espelhos: Espelho[] = [];
  readonly dores: number[] = [];
  /** Áreas sensíveis: com a luz em cima de uma delas, o tratamento não vale. */
  readonly sensiveis: number[] = [];
  limite!: Limite;
  /** De onde sai a luz: a casa de entrada e o rumo. */
  saida = { casa: 0, lado: 1 };
  toques = 0;
  ideal = 0;

  constructor(readonly cfg: CfgLaser, semente: number) {
    const rng = seeded(semente * 4241 + 59);
    while (!this.montar(rng));
    this.limite = new Limite(this.ideal, cfg.folga, 3);
  }

  private montar(rng: () => number): boolean {
    const { colunas, linhas, espelhos, cristais, falsos, dores, minimo } = this.cfg;
    const ale = (n: number) => Math.floor(rng() * n);
    this.espelhos.length = this.dores.length = this.sensiveis.length = 0;
    const lado = ale(4);
    this.saida = { lado, casa: lado === 1 ? ale(linhas) * colunas : lado === 3 ? ale(linhas) * colunas + colunas - 1 : lado === 2 ? ale(colunas) : (linhas - 1) * colunas + ale(colunas) };
    // a luz anda e, de tempos em tempos, ganha um espelho pela frente
    const iluminadas: number[] = [];
    const pontas = [{ x: this.saida.casa % colunas - DX[lado], y: Math.floor(this.saida.casa / colunas) - DY[lado], lado }];
    let faltam = espelhos;
    let cristaisFaltam = cristais;
    while (pontas.length) {
      const p = pontas.shift()!;
      let livres = 0;
      const casas: number[] = [];
      for (let x = p.x + DX[p.lado], y = p.y + DY[p.lado]; x >= 0 && y >= 0 && x < colunas && y < linhas; x += DX[p.lado], y += DY[p.lado]) {
        const c = y * colunas + x;
        if (this.espelhos.some((e) => e.casa === c)) break; // bateria num espelho já posto: a luz some ali na conta, e a conferência final decide
        casas.push(c);
        livres++;
      }
      if (!livres) continue;
      if (!faltam) {
        iluminadas.push(...casas);
        continue;
      }
      const k = Math.min(livres - 1, 1 + ale(3));
      const c = casas[k];
      iluminadas.push(...casas.slice(0, k));
      if (iluminadas.includes(c)) continue;
      const cristal = cristaisFaltam > 0 && rng() < 0.5;
      if (cristal) cristaisFaltam--;
      faltam--;
      const virado = rng() < 0.5;
      this.espelhos.push({ casa: c, virado, cristal });
      const [x, y] = [c % colunas, Math.floor(c / colunas)];
      pontas.push({ x, y, lado: rebater(p.lado, virado) });
      if (cristal) pontas.push({ x, y, lado: p.lado });
    }
    if (faltam || cristaisFaltam) return false;
    const luz = this.luz();
    // as dores ficam onde a luz passa, de preferência perto do fim do caminho
    const boas = [...new Set(luz.casas)].filter((c) => !this.espelhos.some((e) => e.casa === c));
    if (boas.length < dores + 1) return false;
    this.dores.push(boas.pop()!);
    while (this.dores.length < dores) this.dores.push(boas.splice(ale(boas.length), 1)[0]);
    for (let k = 0; k < falsos; k++) {
      const vagas = Array.from({ length: colunas * linhas }, (_, i) => i).filter((i) => !luz.casas.includes(i) && !this.dores.includes(i) && !this.espelhos.some((e) => e.casa === i));
      if (!vagas.length) return false;
      this.espelhos.push({ casa: vagas[ale(vagas.length)], virado: rng() < 0.5, cristal: false });
    }
    if (this.cfg.sensiveis) {
      // casas que a luz só alcança quando os espelhos estão errados
      const certo = this.espelhos.map((e) => e.virado);
      const erradas = new Set<number>();
      for (let t = 0; t < 24; t++) {
        for (const e of this.espelhos) e.virado = rng() < 0.5;
        for (const c of this.luz().casas) if (!luz.casas.includes(c) && this.espelhoEm(c) < 0) erradas.add(c);
      }
      this.espelhos.forEach((e, i) => (e.virado = certo[i]));
      const vagas = [...erradas];
      if (vagas.length < this.cfg.sensiveis) return false;
      while (this.sensiveis.length < this.cfg.sensiveis) this.sensiveis.push(vagas.splice(ale(vagas.length), 1)[0]);
    }
    // embaralha, até ficar longe de qualquer solução
    for (let t = 0; t < 12; t++) {
      for (const e of this.espelhos) if (rng() < 0.55) e.virado = !e.virado;
      const s = this.maisPerto();
      if (s && s.length >= minimo) {
        this.ideal = s.length;
        return true;
      }
    }
    return false;
  }

  espelhoEm(casa: number): number {
    return this.espelhos.findIndex((e) => e.casa === casa);
  }

  /** Segue a luz por todos os espelhos. */
  luz(): { trechos: Trecho[]; casas: number[]; acesas: number[]; feridas: number[] } {
    const { colunas, linhas } = this.cfg;
    const trechos: Trecho[] = [];
    const casas: number[] = [];
    const visto = new Set<number>();
    const { casa, lado } = this.saida;
    const pontas = [{ x: (casa % colunas) - DX[lado], y: Math.floor(casa / colunas) - DY[lado], lado }];
    while (pontas.length) {
      const p = pontas.shift()!;
      let { x, y } = p;
      for (;;) {
        x += DX[p.lado];
        y += DY[p.lado];
        if (x < 0 || y < 0 || x >= colunas || y >= linhas) break;
        const c = y * colunas + x;
        casas.push(c);
        const e = this.espelhos[this.espelhoEm(c)];
        if (!e) continue;
        const v = c * 4 + p.lado;
        if (!visto.has(v)) {
          visto.add(v);
          pontas.push({ x, y, lado: rebater(p.lado, e.virado) });
          if (e.cristal) pontas.push({ x, y, lado: p.lado });
        }
        break;
      }
      trechos.push({ x1: p.x, y1: p.y, x2: x, y2: y });
    }
    return { trechos, casas, acesas: this.dores.filter((d) => casas.includes(d)), feridas: this.sensiveis.filter((d) => casas.includes(d)) };
  }

  get resolvido(): boolean {
    const { acesas, feridas } = this.luz();
    return acesas.length === this.dores.length && !feridas.length;
  }

  /** Os espelhos que faltam virar na solução mais próxima. */
  private maisPerto(): number[] | null {
    const n = this.espelhos.length;
    const antes = this.espelhos.map((e) => e.virado);
    let melhor: number[] | null = null;
    for (let m = 0; m < 1 << n; m++) {
      const troca = [...Array(n).keys()].filter((i) => m & (1 << i));
      if (melhor && troca.length >= melhor.length) continue;
      this.espelhos.forEach((e, i) => (e.virado = antes[i] !== !!(m & (1 << i))));
      if (this.resolvido) melhor = troca;
    }
    this.espelhos.forEach((e, i) => (e.virado = antes[i]));
    return melhor;
  }

  get perdeu(): boolean {
    return !this.limite.resta(this.toques) && !this.resolvido;
  }

  virar(i: number) {
    this.espelhos[i].virado = !this.espelhos[i].virado;
    this.toques++;
  }

  /** Vira um espelho da solução mais próxima e devolve qual foi. */
  dica(): number {
    const s = this.maisPerto();
    if (!s?.length) return -1;
    this.virar(s[0]);
    this.toques += CUSTO_DA_DICA_DO_LASER - 1;
    return s[0];
  }

  estrelas(): number {
    return this.limite.estrelas(this.toques);
  }
}
