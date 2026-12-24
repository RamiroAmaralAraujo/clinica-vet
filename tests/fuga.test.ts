import { describe, expect, it } from 'vitest';
import { ladrilhoEm, naCamera } from '../src/core/cidade';
import { PREDIOS } from '../src/core/cidadePredios';
import { CENA_DO_RAMIRO, pista } from '../src/core/fuga';
import { Game, SAVE_VERSION } from '../src/core/Game';
import { aoLadoDoAmigo, casasLivres, estaLivre, passeioAteOAmigo, pegaPega, proximaBrincadeira } from '../src/core/mascote';
import { seeded } from '../src/core/rng';
import { migrate } from '../src/core/save';
import { pularParaCapitulo } from '../src/core/teste';
import { ESCONDERIJOS } from '../src/data/cidadeLugares';
import { DISTANCIA_DA_FUGA, ESCONDERIJOS_DA_FUGA, FUGA, PISTAS } from '../src/data/fuga';

const agora = new Date(2026, 11, 22, 12).getTime();
const novo = (cap = 4) => {
  const g = new Game(undefined, () => 0.5, agora);
  pularParaCapitulo(g, cap);
  return g;
};

describe('A fuga surpresa', () => {
  it('no capítulo 1 ninguém foge; na cidade, a primeira vem depois de um tempinho', () => {
    const g = new Game(undefined, () => 0.5, agora);
    expect(g.fugas.tentar(agora)).toBeNull();
    expect(g.state.fuga.proxima).toBe(0);
    pularParaCapitulo(g, 2);
    expect(g.fugas.tentar(agora)).toBeNull();
    expect(g.fugas.tentar(agora + FUGA.primeira - 1)).toBeNull();
    expect(g.fugas.tentar(agora + FUGA.primeira)).toBe('mascote');
  });

  it('o Toninho só foge depois de aparecer na história, e só um foge por vez', () => {
    const sem = novo(2);
    for (let i = 0; i < 40; i++) expect(sem.fugas.fugir(seeded(i))).toBe('mascote');
    const g = novo(5);
    g.markSceneSeen(CENA_DO_RAMIRO);
    const quem = new Set(Array.from({ length: 40 }, (_, i) => g.fugas.fugir(seeded(i))));
    expect(quem).toEqual(new Set(['mascote', 'toninho']));
    expect(g.fugas.tentar(agora + 1e9)).toBeNull();
  });

  it('o esconderijo do começo é longe da clínica e nunca em cima de outra coisa', () => {
    const g = novo();
    for (let i = 0; i < 60; i++) {
      g.fugas.fugir(seeded(i), [4, 5]);
      const e = ESCONDERIJOS_DA_FUGA[g.state.fuga.lugar];
      expect(Math.hypot(e.x, e.y - 3)).toBeGreaterThanOrEqual(DISTANCIA_DA_FUGA);
      expect([4, 5]).not.toContain(g.state.fuga.lugar);
    }
  });

  it('achado, ele ainda corre uma ou duas vezes; depois volta, rende prêmio e marca a próxima fuga', () => {
    const g = novo();
    g.fugas.fugir(seeded(3));
    const { saltos } = g.state.fuga;
    expect(saltos).toBeGreaterThanOrEqual(1);
    for (let k = 0; k < saltos; k++) {
      const antes = g.state.fuga.lugar;
      const r = g.fugas.tocar(agora, seeded(k));
      expect(r).toHaveProperty('correu');
      expect(g.state.fuga.lugar).not.toBe(antes);
    }
    g.state.energy = 0;
    const m = g.state.coins;
    const r = g.fugas.tocar(agora, seeded(9));
    expect(r).toMatchObject({ quem: 'mascote', premio: { moedas: 80 } });
    expect(g.state.coins).toBe(m + 80);
    expect(g.fugas.fujao).toBeNull();
    expect(g.fugas.tocar(agora)).toBeNull();
    expect(g.state.fuga.proxima).toBeGreaterThanOrEqual(agora + FUGA.espera[0]);
    expect(g.state.fuga.proxima).toBeLessThanOrEqual(agora + FUGA.espera[1]);
    g.state.fuga.achados = FUGA.especial.cada - 1;
    g.fugas.fugir(seeded(4));
    g.state.fuga.saltos = 0;
    expect(g.fugas.tocar(agora)).toMatchObject({ premio: FUGA.especial.premio });
  });

  it('os esconderijos ficam na cidade, fora do asfalto, à vista, longe uns dos outros e sem prédio em cima', () => {
    expect(ESCONDERIJOS_DA_FUGA.slice(0, ESCONDERIJOS.length)).toEqual(ESCONDERIJOS);
    ESCONDERIJOS_DA_FUGA.forEach((e, i) => {
      expect(naCamera(e, -40), `${i} na câmera`).toBe(true);
      expect('RVabL'.includes(ladrilhoEm(e.x, e.y)), `${i} no ladrilho ${ladrilhoEm(e.x, e.y)}`).toBe(false);
      for (let j = i + 1; j < ESCONDERIJOS_DA_FUGA.length; j++) expect(Math.hypot(e.x - ESCONDERIJOS_DA_FUGA[j].x, e.y - ESCONDERIJOS_DA_FUGA[j].y), `${i} e ${j}`).toBeGreaterThan(3);
    });
    expect(PREDIOS.length).toBeGreaterThan(0);
  });

  it('save antigo ganha a fuga, e um save estragado não prende ninguém fora de casa', () => {
    const velho = JSON.parse(JSON.stringify(novo().state));
    velho.version = 19;
    delete velho.fuga;
    expect(migrate(velho)).toMatchObject({ version: SAVE_VERSION, fuga: { quem: '', proxima: 0 } });
    velho.version = 20;
    velho.fuga = { quem: 'toninho', lugar: 999 };
    expect(migrate(velho)!.fuga.quem).toBe('');
  });

  it('o relógio que volta para trás não adia a fuga para sempre', () => {
    const g = novo();
    g.state.fuga.proxima = agora + 1e12;
    expect(g.fugas.tentar(agora)).toBeNull();
    expect(g.state.fuga.proxima).toBe(agora + FUGA.espera[1]);
  });

  it('o termômetro esquenta de perto', () => {
    expect(pista(0).nome).toBe('Pelando!');
    expect(pista(1e6).nome).toBe('Gelado');
    expect(PISTAS.map((p) => p.ate)).toEqual([...PISTAS.map((p) => p.ate)].sort((a, b) => a - b));
  });
});

describe('O mascote e o Toninho juntos', () => {
  const l = casasLivres(new Game(undefined, () => 0, 0).construcao);
  const sortes = Array.from({ length: 40 }, (_, i) => i / 40);

  it('fazem de tudo e nunca repetem a brincadeira', () => {
    expect(new Set(sortes.map((r) => proximaBrincadeira(null, r)))).toEqual(new Set(['pegapega', 'bola', 'carinho', 'soneca']));
    for (const r of sortes) expect(proximaBrincadeira('pegapega', r)).not.toBe('pegapega');
  });

  it('um para do lado do outro, sem pisar nele', () => {
    const rota = aoLadoDoAmigo(l, { x: 0, y: 0 }, { x: 4, y: 4 })!;
    const f = rota.at(-1)!;
    expect(Math.max(Math.abs(f.x - 4), Math.abs(f.y - 4))).toBe(1);
    expect(rota).not.toContainEqual({ x: 4, y: 4 });
  });

  it('no pega-pega, quem corre atrás para antes de quem foge', () => {
    let deu = 0;
    for (const r of sortes) {
      const p = pegaPega(l, { x: 2, y: 4 }, { x: 1, y: 5 }, r);
      if (!p) continue;
      deu++;
      expect(p.pega.at(-1)).not.toEqual(p.foge.at(-1));
      expect(p.foge).not.toContainEqual({ x: 1, y: 5 });
      for (const c of [...p.foge, ...p.pega]) expect(estaLivre(l, c)).toBe(true);
    }
    expect(deu).toBeGreaterThan(30);
  });

  it('o passeio junto termina perto do amigo, mas não em cima', () => {
    for (const r of sortes) {
      const p = passeioAteOAmigo(l, { x: 0, y: 0 }, { x: 4, y: 4 }, r);
      const d = Math.abs(p.x - 4) + Math.abs(p.y - 4);
      expect(d).toBeGreaterThan(0);
      expect(d).toBeLessThanOrEqual(3);
    }
  });
});
