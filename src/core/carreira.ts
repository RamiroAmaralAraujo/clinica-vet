// Junta os números da carreira da doutora para a carteirinha (sem Phaser, só leitura do estado).
import { TITULOS } from '../data/carreira';
import { CAPITULOS } from '../data/historia';
import { LEVELS } from '../data/progression';
import { CONQUISTAS, FIGURINHAS } from '../data/premios';
import { PATIENTS } from '../data/patients';
import { FASES } from '../data/combina';
import { totalDeEstrelas } from './combina';
import type { Game } from './Game';

export function tituloDoNivel(nivel: number) {
  const k = TITULOS.filter((t) => nivel >= t.nivel).length - 1;
  return { titulo: TITULOS[Math.max(0, k)].nome, proximo: TITULOS[k + 1] ?? null };
}

export function carteirinha(g: Game) {
  const s = g.state;
  const def = LEVELS.find((l) => l.level === s.level);
  // sem falta para o último nível: a barra fica cheia
  const falta = LEVELS.some((l) => l.level === s.level + 1) && def ? def.xpToNext : 0;
  const amigos = PATIENTS.map((p) => ({ paciente: p, vezes: s.premios.amizade[p.id] ?? 0 })).sort((a, b) => b.vezes - a.vezes);
  return {
    ...tituloDoNivel(s.level),
    nivel: s.level,
    xp: s.xp,
    falta,
    capitulo: CAPITULOS[g.chapter() - 1],
    /** O paciente mais atendido, ou null antes do primeiro atendimento. */
    preferido: amigos[0]?.vezes ? amigos[0] : null,
    numeros: [
      { nome: 'Pacientes', valor: String(s.ordersCompleted), icone: 'pet-cachorro' },
      { nome: 'Itens juntados', valor: String(s.premios.conta.juncoes ?? 0), icone: 'curativos-5' },
      { nome: 'Fases vencidas', valor: `${s.combina.estrelas.filter((e) => e > 0).length} de ${FASES.length}`, icone: 'combina-novelo' },
      { nome: 'Estrelas', valor: `${totalDeEstrelas(s.combina)} de ${FASES.length * 3}`, icone: 'hud-estrela' },
      { nome: 'Figurinhas', valor: `${g.premios.figurinhasDiferentes()} de ${FIGURINHAS.length}`, icone: 'hud-figurinhas' },
      { nome: 'Conquistas', valor: `${CONQUISTAS.reduce((t, c) => t + (s.premios.conquistas[c.id] ?? 0), 0)} de ${CONQUISTAS.length * 3}`, icone: 'hud-trofeu' },
      { nome: 'Elogios', valor: String(s.premios.conta.elogios ?? 0), icone: 'combina-coracao' },
      { nome: 'Dias de clínica', valor: String(s.premios.conta.dias ?? 0), icone: 'hud-calendario' },
    ],
  };
}
