// Conteúdo do Rota dos dados: as cores dos servidores e o quanto cada fase corre.

export interface ServidorDef { nome: string; cor: number; clara: number; borda: number }

export const SERVIDORES: ServidorDef[] = [
  { nome: 'fotos', cor: 0xf0384f, clara: 0xff9aa6, borda: 0x9c1428 },
  { nome: 'músicas', cor: 0x2f8bff, clara: 0xa3cdff, borda: 0x1a57a8 },
  { nome: 'mapas', cor: 0xffb41f, clara: 0xffe19a, borda: 0xa86a00 },
  { nome: 'receitas', cor: 0x2fbf5b, clara: 0xa2ecb8, borda: 0x1b7f3a },
  { nome: 'jogos', cor: 0x9a5cf0, clara: 0xd2b8ff, borda: 0x5f2fae },
  { nome: 'cartas', cor: 0xff7ab8, clara: 0xffcbe2, borda: 0xb03a75 },
  { nome: 'vídeos', cor: 0x22c3d6, clara: 0xa6f0f7, borda: 0x0f7d8a },
];

export interface CfgRota {
  servidores: number;
  pacotes: number;
  /** Quanto do caminho (da entrada ao fundo) um pacote anda por segundo. */
  ritmo: number;
  /** Segundos entre um pacote e outro, no começo e no fim. */
  intervalo: [number, number];
  /** Pacotes urgentes, que andam mais depressa: parte do total. */
  urgentes: number;
}

export function faseDaRota(n: number): CfgRota {
  return {
    servidores: n < 3 ? 3 : n < 6 ? 4 : n < 12 ? 5 : n < 20 ? 6 : 7,
    pacotes: Math.min(44, 14 + Math.round(n * 1.1)),
    ritmo: Math.min(0.3, 0.15 + n * 0.0045),
    intervalo: [Math.max(1.5, 2.9 - n * 0.05), Math.max(0.95, 1.9 - n * 0.035)],
    urgentes: n < 6 ? 0 : Math.min(0.25, 0.08 + n * 0.006),
  };
}

export const ROTA = {
  /** Entregas erradas que derrubam a rede. */
  vidas: 3,
  urgente: 1.45,
};
