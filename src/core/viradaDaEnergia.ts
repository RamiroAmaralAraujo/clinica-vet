// A virada da versão 1.1.0 para quem já jogava: o progresso fica igual, e a energia guardada é paga em moedas.
import { MOEDAS_POR_ENERGIA } from '../data/apagao';
import { BALANCE } from '../data/balance';
import { DECISOES } from '../data/decisoes';
import { BAU_DE_ESTRELAS } from '../data/desafio';
import { DIARIAS, PREMIO_DIA_COMPLETO } from '../data/diarias';
import { MUTIRAO, PASSEIOS } from '../data/diversao';
import { FESTA } from '../data/festas';
import { GUIA_DA_CLINICA } from '../data/guia';
import { ALBUM, PASSE, PREMIO_ALBUM, PREMIOS_AMIZADE } from '../data/premios';
import { apagaoNovo } from './apagao';
import { decisaoEsperandoVolta } from './decisoes';
import { Game } from './Game';
import { etapaAberta, etapaCheia, etapaPega, passoFeito, passoPego } from './guia';
import type { SaveData } from './types';

/** Quanto cada prêmio de energia valia até a versão 1.0. Fica parado aqui: não acompanha o balanceamento. */
const ANTES = {
  cartas: { 'lurdes-receita': 30, 'marina-fornada': 40, 'lurdes-vela': 50 } as Record<string, number>,
  juncoes: 20,
  diaCompleto: 30,
  passe: [25, 50],
  paginas: [40, 60, 80],
  album: 100,
  amizade: 30,
  guiaPassos: { roleta: 20, plantao: 30, van: 40 } as Record<string, number>,
  guiaEtapas: [40, 50, 80],
  festa: 40,
  mutirao: 30,
  passeios: { parque: 20, praia: 40 } as Record<string, number>,
  bau: 30,
};
/** Prêmios das voltas das decisões, na ordem em que aparecem em decisoes.ts. */
const DECISOES_ANTES = [60, 70, 90, 100, 110, 90];

const copia = (s: SaveData): SaveData => JSON.parse(JSON.stringify(s));

/** Energia que falta nos prêmios já ganhos e ainda não pegos, porque eles encolheram. */
export function energiaQueEncolheu(save: SaveData, now = Date.now()): number {
  const g = new Game(copia(save), undefined, now);
  let soma = 0;
  const falta = (antes: number | undefined, agora: number | undefined) => void (soma += Math.max(0, (antes ?? 0) - (agora ?? 0)));

  for (const c of g.cartas.chegaram()) if (!g.cartas.foiLida(c.id)) falta(ANTES.cartas[c.id], c.premio.energia);
  if (g.dailyTasks(now).some((t) => t.def.id === 'juncoes' && t.ready)) falta(ANTES.juncoes, DIARIAS.find((d) => d.id === 'juncoes')!.premio.energia);
  if (!g.state.diarias.resgatadas.includes('dia') && g.dailyTasks(now).every((t) => t.claimed || t.ready)) falta(ANTES.diaCompleto, PREMIO_DIA_COMPLETO.energia);

  const comEnergia = <T,>(lista: T[], e: (x: T) => number | undefined, pronto: (i: number) => boolean, antes: number[]) => {
    let k = 0;
    lista.forEach((x, i) => {
      if (!e(x)) return;
      const era = antes[k++];
      if (pronto(i)) falta(era, e(x));
    });
  };
  // o passe entrega sozinho, na virada da semana, o que ficou por pegar: olha antes de virar
  comEnergia(PASSE.etapas, (p) => p.energia, (i) => save.premios.passe.pontos >= (i + 1) * PASSE.pontosPorEtapa && !save.premios.passe.pegos.includes(i), ANTES.passe);
  comEnergia(ALBUM, (p) => p.premio.energia, (i) => g.premios.colecaoPronta(ALBUM[i].id), ANTES.paginas);
  if (g.premios.colecaoPronta('album')) falta(ANTES.album, PREMIO_ALBUM.energia);
  const coracao = PREMIOS_AMIZADE.findIndex((p) => p.energia);
  for (const id of Object.keys(save.premios.amizade)) {
    const a = g.premios.amizade(id);
    if (a.pegos <= coracao && a.coracoes > coracao) falta(ANTES.amizade, PREMIOS_AMIZADE[coracao].energia);
  }
  GUIA_DA_CLINICA.forEach((etapa, i) => {
    if (!etapaAberta(g, i) || etapaPega(g, i)) return;
    for (const p of etapa.passos) if (!passoPego(g, p.id) && passoFeito(g, p.id)) falta(ANTES.guiaPassos[p.id], p.premio.energia);
    if (etapaCheia(g, i) || etapa.passos.every((p) => passoFeito(g, p.id))) falta(ANTES.guiaEtapas[i], etapa.premio.energia);
  });
  comEnergia(FESTA.marcos, (m) => m.premio.energia, (i) => g.festas.pronto(i, now), [ANTES.festa]);
  comEnergia(MUTIRAO.marcos, (m) => m.premio.energia, (i) => g.diversao.marcoPronto(i, now), [ANTES.mutirao]);
  const passeio = save.diversao.passeio;
  if (passeio) falta(ANTES.passeios[passeio.id], PASSEIOS.find((p) => p.id === passeio.id)?.premio.energia);
  let k = 0;
  const espera = decisaoEsperandoVolta(g);
  for (const d of DECISOES) for (const c of d.caminhos) if (c.premio.energia) {
    const era = DECISOES_ANTES[k++];
    if (espera === c) falta(era, c.premio.energia);
  }
  soma += g.minigames.bau().prontos * (ANTES.bau - Math.max(...BAU_DE_ESTRELAS.premios.map((p) => p.energia ?? 0)));
  return soma;
}

/** Energia que o save tinha pelas regras antigas: 1 a cada 60 s (menos a fornada), até 100 mais o café, com o jogo fechado também. */
export function energiaAntiga(s: SaveData, niveis: Record<string, number>, now = Date.now()): number {
  const tem = Math.max(0, Math.floor(Number(s.energy) || 0));
  const max = 100 + 10 * (niveis.energiaMax ?? 0);
  if (tem >= max) return tem;
  const periodo = (60 - 3 * (niveis.recarga ?? 0)) * 1000;
  return Math.min(max, tem + Math.max(0, Math.floor((now - (Number(s.energyUpdatedAt) || now)) / periodo)));
}

/** Converte um save de antes da versão 1.1.0. Só mexe em energia, moedas (o pagamento), lanches do dia e no nome do café. */
export function virarEnergia(s: SaveData, now = Date.now()): SaveData {
  const energia = energiaAntiga(s, s.ajudantes, now);
  const { energiaMax: cafe, ...ajudantes } = s.ajudantes;
  const out: SaveData = { ...s, ajudantes: cafe ? { ...ajudantes, cafe } : ajudantes, desafio: { ...s.desafio, compras: 0, diaDaCompra: '' }, apagao: apagaoNovo(), energyUpdatedAt: now };
  let aMais = 0;
  try {
    aMais = energiaQueEncolheu({ ...out, energy: 0 }, now);
  } catch {
    // save mexido à mão: fica sem a diferença dos prêmios, mas o progresso abre
  }
  if (new Game(copia({ ...out, energy: 0 }), undefined, now).chapter() >= 2) {
    // a cidade já existe para este jogador: o apagão acontece agora
    const moedas = (energia + aMais) * MOEDAS_POR_ENERGIA;
    out.apagao = { ...apagaoNovo(), fase: 'queda', energia, moedas };
    out.coins += moedas;
    out.energy = 0;
    return out;
  }
  // no capítulo 1 ainda não há cidade: a energia fica, e só o que passa do limite vira moedas
  const passou = Math.max(0, energia - BALANCE.energyMax);
  out.energy = energia - passou;
  out.apagao.energia = passou;
  out.apagao.moedas = (passou + aMais) * MOEDAS_POR_ENERGIA;
  out.coins += out.apagao.moedas;
  return out;
}
