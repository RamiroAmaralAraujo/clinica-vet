import { describe, expect, it } from 'vitest';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { energiaAntiga } from '../src/core/viradaDaEnergia';
import { BATERIA, CENA_DA_VOLTA, cenaDaQueda, CONSERTOS, EMPURRAO, MOEDAS_POR_ENERGIA } from '../src/data/apagao';
import { BALANCE } from '../src/data/balance';
import { POSTES } from '../src/data/cidadeLugares';
import { FUNDOS, PERSONAGENS } from '../src/data/historia';
import { MINIGAMES } from '../src/data/minigames';

const T0 = 1_800_000_000_000;
const jogo = (cap: number) => {
  const g = new Game(undefined, () => 0.5, T0);
  pularParaCapitulo(g, cap);
  return g;
};

/** Um save como a versão 1.0 gravava, com um pouco de tudo. */
function save10(cap: number, energia = 350): any {
  const g = jogo(cap);
  const s: any = JSON.parse(JSON.stringify(g.state));
  delete s.apagao;
  s.version = 20;
  s.energy = energia;
  s.energyUpdatedAt = Date.now();
  s.coins = 4321;
  s.patinhas = 77;
  s.xp = 9;
  s.inventario = [{ chain: 'curativos', level: 4 }];
  s.discovered = ['curativos:1', 'curativos:2', 'remedios:3'];
  s.colecaoResgatada = ['curativos:1'];
  s.combina = { nivel: 23, estrelas: [3, 2, 3, 1], sequencia: 2 };
  s.minigames = Object.fromEntries(MINIGAMES.map((m, k) => [m.id, { nivel: k + 2, estrelas: [3, 1, 2], recorde: 40 + k, partidas: 9, dia: '2026-12-20' }]));
  s.desafio = { seguidas: 4, baus: 999, compras: 2, diaDaCompra: '2026-12-24' };
  s.premios.album = { tem: { [Object.keys(PERSONAGENS)[0]]: 1 }, pacotes: 3, cola: 5, pegos: [] };
  s.premios.cofre = { moedas: 120, quebras: 2 };
  s.adocao = { feitas: ['a'], cuidados: [1], erradas: [] };
  s.ajudantes = cap >= 4 ? { energiaMax: 3, moedas: 2 } : {};
  s.fuga = { quem: '', lugar: 0, saltos: 0, proxima: 5, achados: 6 };
  return s;
}

/** O que a virada pode mudar. O resto do progresso sai idêntico. */
function semEnergia(s: any) {
  const { version, energy, energyUpdatedAt, coins, apagao, ajudantes, desafio, ...resto } = JSON.parse(JSON.stringify(s));
  const { energiaMax, cafe, ...outros } = ajudantes;
  return { ...resto, ajudantes: outros, cafe: energiaMax ?? cafe, seguidas: desafio.seguidas, baus: desafio.baus };
}

describe('a virada para quem já joga', () => {
  for (let cap = 1; cap <= 10; cap++) {
    it(`capítulo ${cap}: só a energia muda, e ela é paga em moedas`, () => {
      const velho = save10(cap);
      const foto = JSON.stringify(velho);
      const s = migrate(velho)!;
      expect(JSON.stringify(velho)).toBe(foto); // o save original não é tocado
      expect(s.version).toBe(SAVE_VERSION);
      expect(semEnergia(s)).toEqual(semEnergia(velho));
      expect(new Game(JSON.parse(JSON.stringify(s))).chapter()).toBe(cap);
      if (cap === 1) {
        expect(s.energy).toBe(BALANCE.energyMax);
        expect(s.apagao).toMatchObject({ fase: 'antes', energia: 250 });
      } else {
        expect(s.energy).toBe(0);
        expect(s.apagao).toMatchObject({ fase: 'queda', postes: 0, energia: 350 });
      }
      expect(s.apagao.moedas).toBeGreaterThanOrEqual((cap === 1 ? 250 : 350) * MOEDAS_POR_ENERGIA);
      expect(s.coins).toBe(4321 + s.apagao.moedas);
    });
  }

  it('acontece uma vez só: abrir de novo não zera nem paga outra vez', () => {
    const s = migrate(save10(6))!;
    s.energy = 13;
    const de = JSON.parse(JSON.stringify(s));
    expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(de);
  });

  it('conta a energia que voltou com o jogo fechado, no ritmo e no limite antigos', () => {
    const s = { energy: 40, energyUpdatedAt: T0 } as any;
    expect(energiaAntiga(s, {}, T0 + 10 * 60_000)).toBe(50);
    expect(energiaAntiga(s, {}, T0 + 999 * 60_000)).toBe(100);
    expect(energiaAntiga(s, { energiaMax: 2, recarga: 5 }, T0 + 999 * 60_000)).toBe(120);
    expect(energiaAntiga({ ...s, energy: 800 }, {}, T0 + 999 * 60_000)).toBe(800);
    expect(energiaAntiga({ ...s, energy: Number.NaN }, {}, T0)).toBe(0);
  });

  it('prêmio já ganho e não pego recebe em moedas a parte que encolheu', () => {
    const velho = save10(5, 0);
    const base = migrate(velho)!.apagao.moedas;
    const com = JSON.parse(JSON.stringify(velho));
    com.diversao.passeio = { id: 'praia', ate: 1 };
    expect(migrate(com)!.apagao.moedas - base).toBe(20 * MOEDAS_POR_ENERGIA);
    com.diversao.cartas.push('lurdes-receita'); // já lida: não paga de novo
    expect(migrate(com)!.apagao.moedas - base).toBe((20 - 15) * MOEDAS_POR_ENERGIA);
  });

  it('save muito antigo também passa pela virada', () => {
    const velho = save10(4);
    for (const k of ['fuga', 'desafio', 'minigames', 'adocao', 'ajudantes', 'historia']) delete velho[k];
    velho.version = 9;
    const s = migrate(velho)!;
    expect(s.apagao.fase).toBe('queda');
    expect(s.coins).toBe(4321 + s.apagao.moedas);
    expect(s.combina).toEqual(velho.combina);
  });
});

describe('o Grande Apagão', () => {
  it('quem começa agora vive o apagão depois da inauguração', () => {
    expect(jogo(3).apagao.deveComecar()).toBe(false);
    const g = jogo(4);
    expect(g.apagao.deveComecar()).toBe(true);
    g.state.energy = 60;
    g.state.energyUpdatedAt = T0;
    const m = g.state.coins;
    g.apagao.comecar(T0);
    expect(g.state.energy).toBe(0);
    expect(g.state.coins).toBe(m + 60 * MOEDAS_POR_ENERGIA);
    g.apagao.comecar(T0);
    expect(g.state.coins).toBe(m + 60 * MOEDAS_POR_ENERGIA);
  });

  it('a bateria cresce de 20 a 100, um poste por vez, e o primeiro é de graça', () => {
    const g = jogo(5);
    g.apagao.comecar(T0);
    expect(g.apagao.acender(T0)).toBeNull(); // a cena vem antes
    g.apagao.verQueda();
    CONSERTOS.forEach((p, k) => {
      expect(g.energiaMax()).toBe(BATERIA[k]);
      expect(g.apagao.proximo()).toBe(p);
      for (let n = 0; n < p.meta; n++) {
        expect(g.apagao.acender(T0)).toBeNull();
        g.apagao.ajudar();
      }
      const r = g.apagao.acender(T0)!;
      expect(r.poste).toBe(p);
      expect(!!r.premio).toBe(k === CONSERTOS.length - 1);
      if (k === 0) expect(g.state.energy).toBe(EMPURRAO);
    });
    expect(g.energiaMax()).toBe(100);
    expect(g.state.apagao.fase).toBe('volta');
    g.apagao.verVolta();
    expect(g.state.apagao.fase).toBe('fim');
    expect(g.apagao.deveComecar()).toBe(false);
  });

  it('paciente atendido e minigame vencido contam para o conserto; derrota não', () => {
    const g = jogo(5);
    g.apagao.comecar(T0);
    g.apagao.verQueda();
    g.apagao.acender(T0);
    g.minigames.terminar('laser', 1, 0, 0, T0);
    expect(g.state.apagao.pontos).toBe(0);
    g.minigames.terminar('laser', 1, 2, 0, T0);
    expect(g.state.apagao.pontos).toBe(1);
    g.premios.aoJogarFase(true, T0);
    expect(g.apagao.pronto()).toBe(true);
  });

  it('na escuridão a energia volta só até o tamanho da bateria', () => {
    const g = jogo(5);
    g.apagao.comecar(T0);
    g.tickEnergy(T0 + 10 * BALANCE.energyRegenSeconds * 1000);
    expect(g.state.energy).toBe(10);
    g.tickEnergy(T0 + 24 * 3_600_000);
    expect(g.state.energy).toBe(20);
  });

  it('nada passa do limite: a sobra vira moedas e a tela é avisada', () => {
    const g = jogo(3);
    g.state.energy = 90;
    const m = g.state.coins;
    const sobras: number[] = [];
    g.on((e) => e.type === 'energyOverflow' && sobras.push(e.coins));
    g.darPremio({ energia: 40 });
    expect(g.state.energy).toBe(100);
    expect(g.state.coins).toBe(m + 30);
    expect(sobras).toEqual([30]);
  });

  it('postes, cenas e personagens existem', () => {
    expect(BATERIA).toHaveLength(CONSERTOS.length + 1);
    expect(BATERIA.at(-1)).toBe(BALANCE.energyMax);
    for (const p of CONSERTOS) expect(POSTES[p.poste], p.poste).toBeDefined();
    for (const c of [cenaDaQueda({ ramiro: true, energia: 350, moedas: 2800 }), cenaDaQueda({ ramiro: false, energia: 0, moedas: 0 }), CENA_DA_VOLTA]) {
      expect(FUNDOS).toContain(c.fundo);
      for (const f of c.falas) {
        if (f.quem !== 'narrador') expect(PERSONAGENS[f.quem]).toBeDefined();
        expect(f.texto.length, f.texto).toBeLessThanOrEqual(190);
      }
    }
    expect(cenaDaQueda({ ramiro: false, energia: 0, moedas: 0 }).falas.some((f) => f.quem === 'ramiro')).toBe(false);
  });
});
