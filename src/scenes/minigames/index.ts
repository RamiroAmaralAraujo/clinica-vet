// Telas dos minigames da cidade, pelo nome que elas têm no Phaser.
import type * as Phaser from 'phaser';
import { cenaDoMinigame, type MinigameId } from '../../data/minigames';
import { BanhoScene } from './BanhoScene';
import { CorridaScene } from './CorridaScene';
import { VacinaScene } from './VacinaScene';
import { FisioScene } from './FisioScene';
import { RaioXScene } from './RaioXScene';
import { AmbulanciaScene } from './AmbulanciaScene';
import { SalaScene } from './SalaScene';
import { AcheScene } from './AcheScene';
import { RacaoScene } from './RacaoScene';
import { CoralScene } from './CoralScene';
import { TrilhaScene } from './TrilhaScene';
import { EsteiraScene } from './EsteiraScene';
import { AcupunturaScene } from './AcupunturaScene';
import { LaserScene } from './LaserScene';
import { CavaletesScene } from './CavaletesScene';
import { BandagemScene } from './BandagemScene';
import { DesfazNoScene } from './DesfazNoScene';
import { OndaScene } from './OndaScene';
import { QuenteFrioScene } from './QuenteFrioScene';
import { CadeirinhaScene } from './CadeirinhaScene';
import { BugsScene } from './BugsScene';
import { CodigoScene } from './CodigoScene';
import { BlocosScene } from './BlocosScene';
import { RotaScene } from './RotaScene';

const TELAS: Record<MinigameId, new () => Phaser.Scene> = {
  banho: BanhoScene,
  corrida: CorridaScene,
  vacina: VacinaScene,
  fisio: FisioScene,
  raiox: RaioXScene,
  ambulancia: AmbulanciaScene,
  sala: SalaScene,
  ache: AcheScene,
  racao: RacaoScene,
  coral: CoralScene,
  trilha: TrilhaScene,
  esteira: EsteiraScene,
  acupuntura: AcupunturaScene,
  laser: LaserScene,
  cavaletes: CavaletesScene,
  bandagem: BandagemScene,
  desfazno: DesfazNoScene,
  onda: OndaScene,
  gel: QuenteFrioScene,
  cadeirinha: CadeirinhaScene,
  bugs: BugsScene,
  codigo: CodigoScene,
  blocos: BlocosScene,
  rota: RotaScene,
};

export const CENAS_DE_MINIGAME: Record<string, new () => Phaser.Scene> = Object.fromEntries(
  Object.entries(TELAS).map(([id, Cena]) => [cenaDoMinigame(id as MinigameId), Cena]),
);
