// Plantão relâmpago: os pacientes chegam um atrás do outro pedindo um item, e é preciso tocar no certo.
// Só as regras; a tela fica em src/scenes/DiversaoScene.ts.
import type { ChainId } from '../data/chains';
import { PLANTAO } from '../data/diversao';
import { PATIENTS } from '../data/patients';
import { pick, randInt, type Rng } from './rng';
import type { OrderItem } from './types';

export class Plantao {
  tempo = PLANTAO.segundos;
  pontos = 0;
  atendidos = 0;
  sequencia = 0;
  paciente = '';
  pedido!: OrderItem;
  opcoes: OrderItem[] = [];

  constructor(private chains: ChainId[], private rng: Rng) {
    this.chamar();
  }

  /** Quantos pontos vale o próximo acerto: a sequência aumenta. */
  get valor() {
    return Math.min(PLANTAO.maxPorAcerto, 1 + Math.floor(this.sequencia / PLANTAO.sobeACada));
  }

  /** Depois de alguns pacientes o balão some depressa (segundos à mostra), ou null enquanto fica o tempo todo. */
  get balaoSome(): number | null {
    const alem = this.atendidos - PLANTAO.balaoSomeDepois;
    return alem < 0 ? null : Math.max(PLANTAO.balaoMinimo, PLANTAO.balaoComeca - alem * 0.05);
  }

  get acabou() {
    return this.tempo <= 0;
  }

  passar(segundos: number) {
    this.tempo = Math.max(0, this.tempo - segundos);
  }

  /** Entrega a opção `i`. Errar tira tempo e zera a sequência, e o mesmo paciente continua esperando. */
  entregar(i: number): boolean {
    if (this.acabou) return false;
    const o = this.opcoes[i];
    if (!o || o.chain !== this.pedido.chain || o.level !== this.pedido.level) {
      this.sequencia = 0;
      this.passar(PLANTAO.erro);
      return false;
    }
    this.pontos += this.valor;
    this.sequencia++;
    this.atendidos++;
    this.chamar();
    return true;
  }

  private chamar() {
    const antes = this.paciente;
    this.paciente = pick(PATIENTS.filter((p) => p.sprite !== antes), this.rng).sprite;
    const chain = pick(this.chains, this.rng);
    this.pedido = { chain, level: randInt(1, 8, this.rng) };
    // no começo as opções são de famílias misturadas; depois são todas da mesma, bem parecidas
    const parecidas = this.atendidos >= PLANTAO.parecidasDepois;
    const outras: OrderItem[] = [];
    while (outras.length < PLANTAO.opcoes - 1) {
      const o = { chain: parecidas ? chain : pick(this.chains, this.rng), level: randInt(1, 8, this.rng) };
      if ([this.pedido, ...outras].some((x) => x.chain === o.chain && x.level === o.level)) continue;
      outras.push(o);
    }
    outras.splice(randInt(0, outras.length, this.rng), 0, this.pedido);
    this.opcoes = outras;
  }
}
