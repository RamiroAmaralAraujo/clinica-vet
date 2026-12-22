import { describe, expect, it } from 'vitest';
import { MemoriaCheia } from '../src/core/blocos';
import { CacaBugs } from '../src/core/bugs';
import { CodigoDoToninho } from '../src/core/codigo';
import { RotaDosDados } from '../src/core/rota';
import { faseDosBlocos } from '../src/data/blocos';
import { BUGS, CACA, faseDosBugs } from '../src/data/bugs';
import { faseDoCodigo } from '../src/data/codigo';
import { dureza } from '../src/data/desafio';
import { faseDaRota, ROTA } from '../src/data/rota';

const FASES = [1, 2, 3, 5, 6, 8, 10, 13, 17, 20, 25];

describe('Caça-bugs', () => {
  /** Joga uma fase inteira: `alcance` diz com que x o jogador consegue tocar, e `ritmo` os toques por segundo. */
  const jogar = (fase: number, toques: number) => {
    const c = new CacaBugs(faseDosBugs(dureza(fase)), fase);
    for (let t = 0, falta = 0; !c.acabou && t < 400; t += 1 / 30) {
      c.passo(1 / 30);
      falta -= 1 / 30;
      if (falta > 0) continue;
      const alvo = c.bugs.filter((b) => b.tipo !== 'borboleta' && b.x < 0.93).sort((a, b) => a.x / BUGS[a.tipo].ritmo - b.x / BUGS[b.tipo].ritmo)[0];
      if (!alvo) continue;
      c.tocar(alvo.id);
      falta = 1 / toques;
    }
    return c;
  };

  it('quem toca rápido vence toda fase, e quem não toca perde', () => {
    for (const f of FASES) {
      const c = jogar(f, 4);
      expect(c.acabou, `fase ${f}`).toBe(true);
      expect(c.estrelas(), `fase ${f}`).toBe(3);
      const p = new CacaBugs(faseDosBugs(dureza(f)), f);
      for (let t = 0; !p.acabou && t < 200; t += 0.05) p.passo(0.05);
      expect(p.perdeu).toBe(true);
      expect(p.estrelas()).toBe(0);
    }
  });

  it('fases altas não perdoam quem é lento', () => {
    expect(jogar(20, 1).perdeu).toBe(true);
  });

  it('borboleta é funcionalidade: tocar estraga, deixar passar não', () => {
    const c = new CacaBugs({ ...faseDosBugs(5), tipos: ['borboleta'] }, 3);
    const viu = [];
    while (!c.bugs.some((b) => b.tipo === 'borboleta')) {
      c.passo(0.1);
      for (const b of [...c.bugs]) if (b.tipo !== 'borboleta') c.tocar(b.id);
    }
    const b = c.bugs[0];
    expect(c.tocar(b.id)).toMatchObject({ tipo: 'engano' });
    expect(c.estragos).toBe(1);
    while (!c.acabou) viu.push(...c.passo(0.1));
    expect(c.estragos).toBe(1);
    expect(viu.some((e) => e.tipo === 'saiu')).toBe(true);
    expect(c.estrelas()).toBe(2);
  });

  it('o casca aguenta dois toques, e o duplo vira dois menores', () => {
    const c = new CacaBugs(faseDosBugs(20), 1);
    const novo = (tipo: 'casca' | 'duplo') => {
      const b = { id: 900 + c.bugs.length, tipo, linha: 0, x: 0.5, vida: BUGS[tipo].vida, filhote: false };
      c.bugs.push(b);
      return b;
    };
    const casca = novo('casca');
    expect(c.tocar(casca.id)).toMatchObject({ tipo: 'trincou' });
    expect(c.tocar(casca.id)).toMatchObject({ tipo: 'pegou', filhotes: [] });
    const r = c.tocar(novo('duplo').id);
    expect(r).toMatchObject({ tipo: 'pegou' });
    expect(r?.tipo === 'pegou' && r.filhotes.map((f) => f.linha)).toEqual([0, 1]);
  });

  it('a caneca enche com os bugs e congela todo mundo', () => {
    const c = new CacaBugs(faseDosBugs(1), 2);
    expect(c.cafe()).toBe(false);
    while (!c.canecas) {
      c.passo(0.1);
      for (const b of [...c.bugs]) c.tocar(b.id);
    }
    expect(c.pegos).toBe(CACA.cafe);
    while (!c.bugs.length) c.passo(0.1);
    expect(c.cafe()).toBe(true);
    const x = c.bugs[0].x;
    c.passo(1);
    expect(c.bugs[0].x).toBe(x);
    const ev = c.passo(CACA.pausa);
    expect(ev).toEqual([{ tipo: 'acordou' }]);
  });
});

describe('Toninho no código', () => {
  it('toda fase tem resposta dentro das vagas, e rodar a resposta pega todos os ossos', () => {
    for (let f = 1; f <= 40; f++) {
      const c = new CodigoDoToninho(faseDoCodigo(dureza(f)), f);
      expect(c.ossos.length).toBe(c.cfg.ossos);
      expect(c.resposta.principal.length).toBeLessThanOrEqual(c.vagas);
      for (const q of c.resposta.principal) expect(c.por(q, 'principal')).toBe(true);
      for (const q of c.resposta.truque) expect(c.por(q, 'truque')).toBe(true);
      expect(c.rodar()!.fim, `fase ${f}`).toBe('pegou');
      expect(c.estrelas()).toBe(3);
    }
  });

  it('as fases com truque precisam dele: sem o truque não cabem na lista', () => {
    const c = new CodigoDoToninho(faseDoCodigo(10), 7);
    const aberto = c.resposta.principal.flatMap((q) => (q === 'truque' ? c.resposta.truque : [q]));
    expect(aberto.length).toBeGreaterThan(c.vagas);
    expect(c.por('truque', 'truque')).toBe(false);
  });

  it('lista cheia não aceita mais, e as tentativas acabam', () => {
    const c = new CodigoDoToninho(faseDoCodigo(1), 1);
    expect(c.rodar()).toBeNull();
    while (c.por('esquerda', 'principal'));
    expect(c.principal.length).toBe(c.vagas);
    for (let k = 0; k < c.cfg.tentativas; k++) expect(c.rodar()!.fim).toBe('faltou');
    expect(c.perdeu).toBe(true);
    expect(c.rodar()).toBeNull();
    c.socorrer();
    expect(c.perdeu).toBe(false);
  });

  it('a dica escreve o começo certo, uma vez só, e tira uma estrela', () => {
    const c = new CodigoDoToninho(faseDoCodigo(3), 4);
    expect(c.dica(2)).toBe(true);
    expect(c.principal).toEqual(c.resposta.principal.slice(0, 2));
    expect(c.dica(2)).toBe(false);
    for (const q of c.resposta.principal.slice(2)) c.por(q, 'principal');
    expect(c.rodar()!.fim).toBe('pegou');
    expect(c.estrelas()).toBe(2);
  });

  it('a mesma fase é sempre igual', () => {
    const [a, b] = [0, 1].map(() => new CodigoDoToninho(faseDoCodigo(9), 6));
    expect(a.chao).toEqual(b.chao);
    expect(a.ossos).toEqual(b.ossos);
  });
});

describe('Memória cheia', () => {
  it('toda fase é possível: um robô simples tira todas as pastas dentro do limite', () => {
    for (const f of FASES) {
      const m = new MemoriaCheia(faseDosBlocos(dureza(f)), f);
      expect(m.pastas.size).toBe(m.cfg.pastas);
      while (!m.venceu) {
        const j = m.melhorJogada();
        expect(j, `fase ${f} travou`).not.toBeNull();
        expect(m.por(j!.k, j!.x, j!.y)).not.toBeNull();
      }
      expect(m.usadas).toBe(m.limite.ideal);
      expect(m.estrelas()).toBe(3);
    }
  });

  it('linha completa se apaga e leva as pastas; fora da grade ou por cima não encaixa', () => {
    const m = new MemoriaCheia(faseDosBlocos(1), 1);
    m.grade.fill(0);
    m.pastas.clear();
    for (let x = 0; x < 7; x++) m.grade[x] = 1;
    m.pastas.add(3);
    m.pastas.add(40);
    m.grade[40] = 2;
    m.bandeja = [{ forma: 0, cor: 2 }, { forma: 3, cor: 1 }, null];
    expect(m.pode(0, 3, 0)).toBe(false);
    expect(m.pode(1, 6, 3)).toBe(false);
    expect(m.pode(2, 0, 4)).toBe(false);
    expect(m.previa(0, 7, 0).length).toBe(8);
    const r = m.por(0, 7, 0)!;
    expect(r).toMatchObject({ linhas: [0], colunas: [], pastas: [3] });
    expect(m.grade.slice(0, 8)).toEqual(Array(8).fill(0));
    expect([...m.pastas]).toEqual([40]);
    expect(m.bandeja[0]).toBeNull();
  });

  it('acabaram as peças: perde, e a segunda chance dá mais e abre espaço', () => {
    const m = new MemoriaCheia(faseDosBlocos(4), 2);
    m.usadas = m.limite.total;
    expect(m.perdeu).toBe(true);
    m.grade.fill(1);
    m.socorrer();
    expect(m.perdeu).toBe(false);
    expect(m.travou).toBe(false);
  });
});

describe('Rota dos dados', () => {
  it('cada chave tem dois lados, cada servidor uma cor, e nada fica fora da tela', () => {
    for (let f = 1; f <= 30; f++) {
      const r = new RotaDosDados(faseDaRota(dureza(f)), f);
      expect(r.servidores.length).toBe(r.cfg.servidores);
      expect(r.chaves.length).toBe(r.cfg.servidores - 1);
      expect(new Set(r.servidores.map((s) => s.cor)).size).toBe(r.cfg.servidores);
      for (const n of r.nos) {
        expect(n.x).toBeGreaterThan(0);
        expect(n.x).toBeLessThan(1);
        expect(n.y).toBeLessThanOrEqual(1);
        for (const q of n.filhos ?? []) expect(r.nos[q].y).toBeGreaterThan(n.y + 0.1);
      }
      for (const s of r.servidores) expect(r.caminho(s.cor)).not.toBeNull();
    }
  });

  it('quem vira a chave a tempo, com pressa de gente, entrega tudo', () => {
    for (const f of FASES) {
      const r = new RotaDosDados(faseDaRota(dureza(f)), f);
      let falta = 0;
      while (!r.acabou) {
        r.passo(1 / 60);
        falta -= 1 / 60;
        if (falta > 0) continue;
        // olha a próxima chave de cada pacote, do mais perto para o mais longe
        const p = r.pacotes.filter((q) => r.nos[q.para].filhos).sort((a, b) => (1 - a.t) - (1 - b.t)).find((q) => {
          const c = r.caminho(q.cor, q.para);
          return c && r.nos[q.para].lado !== c[0].lado && !r.pacotes.some((o) => o !== q && o.para === q.para && o.t > q.t);
        });
        if (!p) continue;
        r.virar(p.para);
        falta = 0.25;
      }
      expect(r.erros, `fase ${f}`).toBe(0);
      expect(r.certos).toBe(r.cfg.pacotes);
      expect(r.estrelas()).toBe(3);
    }
  });

  it('sem mexer nas chaves, a rede cai; a segunda chance limpa os cabos', () => {
    const r = new RotaDosDados(faseDaRota(4), 4);
    while (!r.acabou) r.passo(0.05);
    expect(r.erros).toBe(ROTA.vidas);
    expect(r.perdeu).toBe(true);
    r.socorrer();
    expect(r.perdeu).toBe(false);
    expect(r.pacotes).toEqual([]);
  });
});
