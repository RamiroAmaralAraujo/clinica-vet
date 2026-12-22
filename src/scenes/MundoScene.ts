// Mini mundo 2.5D: a tela que abre o jogo. A clínica e os arredores numa ilhinha isométrica,
// a Fabrine andando por ali e cada minigame como um ícone em cima de um objeto do mapa.
// A cada tarefa de reforma feita no tabuleiro, o mapa mostra a mudança acontecendo.
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import { gradeDaTela, profundidadeDeQuemAnda, telaDaGrade, type Ponto } from '../core/construcao';
import { afastarIcones, camadasVisiveis, choveAgora, cidadeDaHistoria, figurantes, luzDaHora, limitarCamera, mudancaDaTarefa, pontosDeInteresse, profundidade, sentido } from '../core/mundo';
import { etapaAtual, guiaPronto } from '../core/guia';
import { decisaoNaRua } from '../core/decisoes';
import { acharMedalha, medalhaEscondida, medalhasAbertas, medalhasAchadas, medalhasDoBairro } from '../core/medalhas';
import { writeSave } from '../core/save';
import { COLUNAS } from '../data/construcao';
import { ARTE_OBJETOS, CHAO } from '../data/construcaoArte';
import { FOCO_DA_TAREFA, REGRAS_CAMADAS, type PontoDeInteresse } from '../data/mundo';
import { AREA_CAMERA, CAMADAS, ESCALA_ARTE, FOLHAS, GUIA, ORIGEM, PONTOS, TAMANHO_MAPA } from '../data/mundoCamadas';
import { CAPITULOS, PERSONAGENS } from '../data/historia';
import { PECAS_DA_HISTORIA, type PecaDaHistoria } from '../data/historiaCidade';
import { TAREFAS_REFORMA } from '../data/reforma';
import { confettiFx, floatText, heartsFx } from '../ui/fx';
import { button, FONT, goTo, hudPill, iconButton, outlinedText, preloadAssets, ribbon, mostrarMoedas } from '../ui/kit';
import { guardarFundos, soltarFundos } from '../ui/fundos';
import { alertaVermelho, balaoDoMapa, botaoDiversao, botaoCartas, botaoFesta, botaoGuia, botaoPremios, retratoDaDoutora } from '../ui/botoes';
import { COR, TXT } from '../ui/paleta';
import { encaixada } from '../ui/premio';
import { diaDe } from '../core/dia';
import { temNovidades } from '../core/novidades';
import { som } from '../ui/som';
import { Terreno } from '../ui/terreno';
import { EdicaoTerreno } from './EdicaoTerreno';
import { animarPersonagens, carregarPersonagens, ESCALA_FABRINE, ESCALA_MASCOTE, tocar } from '../ui/personagens';
import { chuva } from '../ui/dialogo';
import { tirarFoto } from '../ui/foto';
import { PATIENTS } from '../data/patients';
import { frasesDaRua } from '../data/vizinhanca';
import { abrirDiversao } from './DiversaoScene';
import { abrirPremios } from './PremiosScene';

import { W, ALTURA as H, prepararCameraDoMapa as prepararCamera, toqueNoMapa as toque } from '../ui/tela';
const MAPA_Y = 0; // a cidade ocupa a tela toda; o topo (HUD) fica por cima dela
/** As camadas são renderizadas com mais pixels que o tamanho lógico (para a tela nítida). */
const ESCALA = ESCALA_ARTE;
const ALTURA_FABRINE = 150; // altura do quadro (o corpo fica com uns 105 px; o resto é a folga do aceno)
const VELOCIDADE = 170; // px por segundo
const ICONES = 5000; // profundidade dos ícones (acima de tudo do mapa)

/** O que a Fabrine diz em cada capítulo (a cidade aparece do 2 em diante). */
const FALAS = [
  '', 'Falta pouco para comprar a clínica!', 'A reforma está a todo vapor!', 'A clínica está linda. Bora atender?',
  'Eles têm relógio. A gente tem tempo.', 'Vasilha limpa e cabeça fria!', 'Esse céu está estranho...',
  'Hoje a clínica vai de carro!', 'Alguém viu uma medalha azul?', 'A rua inteira está com a gente!',
];

/** Ponto do mapa em coordenadas do mundo do Phaser. */
/** Onde fica a lâmpada dentro da imagem de um poste. */
const LAMPADA = { x: 0.507, y: 0.25 };
/** Lugar da peça grande da festa, na areia da praça, e as bolinhas da árvore (px do desenho). */
const PECA_DA_FESTA = { x: 925, y: 1150 };
const BOLINHAS = [[78, 190], [120, 144], [92, 96], [142, 186], [60, 150], [112, 200], [84, 140], [118, 96], [40, 196], [100, 170], [138, 150], [104, 66]];
/** Cantos da cidade onde o bichinho perdido pode estar. */
const ESCONDERIJOS = [
  { x: 1185, y: 1070 }, // do lado do banco da praça
  { x: 1575, y: 1010 }, // canteiro da praça
  { x: 1440, y: 960 }, // embaixo da árvore redonda da praça
  { x: 292, y: 470 }, // jardim do prédio
  { x: 800, y: 345 }, // atrás da mercearia
  { x: 470, y: 1035 }, // cerca da casa azul
  { x: 885, y: 1325 }, // gramado da padaria
  { x: 1690, y: 615 }, // jardim das flores
  { x: 1355, y: 500 }, // cerca da casa amarela
];
const CALCADA_DO_VIZINHO = { x: 800, y: 1090 };
const CARRO = { x: 640, y: 985 };
const LADO_CARRO = 297; // px na tela; o meio da imagem é o chão embaixo do carro

function ponto(nome: string) {
  const p = PONTOS[nome];
  return { x: p.x, y: p.y + MAPA_Y };
}

/** Meio de uma casa da grade no mapa (a linha -1 é a calçada). */
function casaNaTela(c: Ponto) {
  return telaDaGrade(c.x + 0.5, c.y + 0.5);
}

/** Casa da grade embaixo de um ponto do mapa. */
function casaDoPonto(nome: string): Ponto {
  const p = ponto(nome);
  const g = gradeDaTela(p.x, p.y);
  return { x: Math.floor(g.x), y: Math.floor(g.y) };
}

const CALCADA: Ponto = { x: Math.floor(COLUNAS / 2), y: -1 };

export class MundoScene extends Phaser.Scene {
  private g!: Game;
  private camadas = new Map<string, Phaser.GameObjects.Image>();
  private icones: Phaser.GameObjects.Container[] = [];
  private fabrine!: Phaser.GameObjects.Sprite;
  private fabCasa: Ponto = CALCADA;
  private terreno!: Terreno;
  private construir!: Phaser.GameObjects.Container;
  private modoEdicao = false;
  private modoFoto = false;
  private inicioCamera?: { x: number; y: number };
  private andando = false;
  private indo = false; // a caminho de um minigame, do toque no ícone até a tela trocar
  private balaoAberto = false;
  private guia?: Phaser.GameObjects.Container;
  private vizinho?: Phaser.GameObjects.Container;
  private contaMedalhas?: Phaser.GameObjects.Text;
  private conversa?: Phaser.GameObjects.Container;
  private arrasto: { x: number; y: number; sx: number; sy: number; moveu: boolean } | null = null;
  private revelando = false;
  private mascote?: Phaser.GameObjects.Sprite;
  private carteira!: { moedas: Phaser.GameObjects.Text; patinhas?: Phaser.GameObjects.Text; alerta: Phaser.GameObjects.Container; diversao?: Phaser.GameObjects.Container; festa?: Phaser.GameObjects.Container; cartas?: Phaser.GameObjects.Container; ajudantes?: Phaser.GameObjects.Container; guia?: Phaser.GameObjects.Container };

  constructor() {
    super('mundo');
  }

  init(dados: { editar?: boolean; foto?: boolean; camera?: { x: number; y: number } } = {}) {
    this.modoEdicao = !!dados.editar;
    this.modoFoto = !!dados.foto;
    this.inicioCamera = dados.camera;
    this.g = this.registry.get('game');
    this.camadas = new Map();
    this.icones = [];
    this.andando = false;
    this.indo = false;
    this.balaoAberto = false;
    this.arrasto = null;
    this.revelando = false;
  }

  preload() {
    prepararCamera(this);
    if (this.textures.exists('mundo-chao-verde')) return;
    const barra = this.add.graphics();
    const txt = this.add.text(W / 2, H / 2 - 50, 'Carregando...', { fontFamily: FONT, fontSize: '30px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0.5);
    this.load.on('progress', (v: number) => {
      barra.clear();
      barra.fillStyle(COR.lavandaMedia, 1).fillRoundedRect(160, H / 2, 400, 26, 13);
      barra.fillStyle(COR.roxo, 1).fillRoundedRect(160, H / 2, Math.max(26, 400 * v), 26, 13);
    });
    this.load.once('complete', () => {
      barra.destroy();
      txt.destroy();
    });
    if (!this.textures.exists('hud-moeda')) preloadAssets(this);
    soltarFundos(this, []);
    const base = 'assets/mundo/';
    // o que a reforma já tirou da cidade não volta: fica fora da memória do celular
    const feitas = Math.min(this.g.state.mundoVisto, this.g.state.reforma.length);
    const sumiu = new Set(REGRAS_CAMADAS.filter((r) => r.ate !== undefined && feitas >= r.ate).map((r) => r.camada));
    for (const n of Object.keys(CAMADAS)) if (!sumiu.has(n)) this.load.image(`mundo-${n}`, `${base}${n}.webp`);
    carregarPersonagens(this);
    for (const [n, f] of Object.entries(FOLHAS)) if (!this.textures.exists(`mundo-${n}`)) this.load.spritesheet(`mundo-${n}`, `${base}${n}.webp`, { frameWidth: f.w, frameHeight: f.h });
    for (const n of Object.keys(PECAS_DA_HISTORIA)) this.load.image(`mundo-historia-${n}`, `${base}historia-${n}.webp`);
    for (const n of Object.keys(CHAO)) if (!sumiu.has(n)) this.load.image(`mundo-${n}`, `${base}${n}.webp`);
    for (const n of Object.keys(ARTE_OBJETOS)) if (!this.textures.exists(`mundo-obj-${n}`)) this.load.image(`mundo-obj-${n}`, `${base}obj-${n}.webp`);
    this.load.image('mundo-icone-maca', `${base}icone-maca.webp`);
    if (!this.textures.exists('carro-prata-x-menos')) this.load.image('carro-prata-x-menos', `${base}carro-prata-x-menos.webp`);
  }

  create() {
    prepararCamera(this);
    this.cameras.main.fadeIn(260, 243, 231, 254);
    // o mapa do capítulo 1 não aparece mais: libera a memória dele
    if (this.textures.exists('domicilio')) this.textures.remove('domicilio');
    guardarFundos();
    this.criarAnimacoes();
    this.ceu();
    const visto = Math.min(this.g.state.mundoVisto, this.g.state.reforma.length);
    for (const n of camadasVisiveis(visto)) this.porCamada(n);
    this.terreno = new Terreno(this, this.g.construcao, visto >= TAREFAS_REFORMA.length, !this.modoEdicao);
    if (this.modoEdicao) {
      this.criarEdicao();
      return;
    }
    this.carroDaFabrine();
    this.momentoDaHistoria();
    this.enfeitarParaFesta();
    this.climaDaCidade();
    this.criarPersonagens(visto);
    if (this.modoFoto) return this.criarFoto();
    this.criarHud();
    this.bichinhoPerdido();
    this.medalhaNaRua();
    this.vizinhoNaCalcada();
    // sem setBounds: com a câmera ampliada pela nitidez, a rolagem é limitada à mão (limitarCamera)
    // começa mostrando a Fabrine e os ícones do capítulo juntos, se couberem na tela
    const alvos = [casaNaTela(this.fabCasa), ...pontosDeInteresse(this.g.estadoMundo()).map((p) => this.ancora(p))];
    const xs = alvos.map((a) => a.x);
    const ys = alvos.map((a) => a.y);
    if (this.inicioCamera) this.rolar(this.inicioCamera.x, this.inicioCamera.y);
    // no meio e um pouco para baixo: as colunas de botões dos dois lados não cobrem os ícones
    else this.rolar((Math.min(...xs) + Math.max(...xs)) / 2 - W / 2 - 8, (Math.min(...ys) + Math.max(...ys)) / 2 - H * 0.6);
    this.arrastar();
    this.ambiente();
    this.transito();
    if (this.g.revelacaoPendente()) this.time.delayedCall(700, () => this.revelarProxima());
    else {
      this.montarIcones();
      this.falar(FALAS[this.g.chapter() - 1]);
    }
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.oferecerPremio() });
    const aoVoltar = () => {
      this.atualizarHud();
      this.vizinhoNaCalcada();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, aoVoltar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, aoVoltar));
  }

  // =============================================================== modo construção

  /** Só o terreno e a cidade apagada em volta: sem gente, sem ícones e sem o topo do mapa. */
  private criarEdicao() {
    for (const [n, img] of this.camadas) if (!n.startsWith('chao-')) img.setTint(0x8a86b8);
    if (this.inicioCamera) this.rolar(this.inicioCamera.x, this.inicioCamera.y);
    else {
      const m = telaDaGrade(COLUNAS / 2, 5);
      this.rolar(m.x - W / 2, m.y - H * 0.42);
    }
    new EdicaoTerreno(this, this.g, this.terreno);
  }

  private abrirEdicao() {
    if (!this.g.construcao.aberta()) {
      som('erro');
      this.aviso(this.g.state.clinicaComprada ? 'Limpe o terreno na reforma para construir!' : 'Abre quando a clínica for sua e o terreno, limpo!');
      return;
    }
    const cam = this.cameras.main;
    this.scene.restart({ editar: true, camera: { x: cam.scrollX, y: cam.scrollY } });
  }

  sairDaEdicao() {
    const cam = this.cameras.main;
    this.scene.restart({ camera: { x: cam.scrollX, y: cam.scrollY } });
  }

  /** Ponta do balão de um ícone: em cima do objeto dele, onde quer que esteja, ou no ponto fixo do mapa. */
  private ancora(p: PontoDeInteresse): Ponto {
    const o = p.objeto ? this.g.construcao.primeiro(p.objeto) : undefined;
    const a = o ? this.terreno.alto(o.id) : ponto(p.ancora);
    // objeto alto no fundo do terreno: o balão desce para não sumir embaixo do topo da tela
    return { x: a.x + (p.desvio ?? 0), y: Math.max(a.y, AREA_CAMERA.y + 330) };
  }

  /** Mostra sozinho o que rendeu enquanto o jogador esteve fora e, uma vez por dia, o presente diário. */
  private oferecerPremio() {
    this.atualizarHud();
    if (this.revelando || this.indo || this.andando || this.arrasto || this.g.revelacaoPendente() || this.registry.get('trocandoTela')) return;
    const pr = this.g.premios;
    if (this.g.state.premios.ausencia.moedas > 0) return abrirPremios(this, 'fora');
    if (temNovidades(this.g)) return abrirDiversao(this, 'novidades');
    const hoje = diaDe(Date.now());
    if (!pr.podePegarDiario() || this.g.state.ordersCompleted < 1 || this.registry.get('diarioMostrado') === hoje) return;
    this.registry.set('diarioMostrado', hoje);
    abrirPremios(this, 'diario');
  }

  private atualizarHud() {
    mostrarMoedas(this.carteira.moedas, this.g.state.coins, 126);
    this.carteira.patinhas?.setText(String(this.g.state.patinhas));
    this.carteira.alerta.setVisible(this.g.premios.pendentes().length > 0);
    this.carteira.festa?.setVisible(this.g.festas.temPremio());
    this.carteira.ajudantes?.setVisible(this.g.ajudantes.algumPode());
    this.carteira.cartas?.setVisible(this.g.cartas.fechadas() > 0);
    this.carteira.guia?.setVisible(guiaPronto(this.g));
    if (this.contaMedalhas?.active) this.contaMedalhas.setText(`${medalhasDoBairro(this.g)} / 999`);
    // o último presente foi pego: a bússola sai do canto
    if (this.guia?.active && etapaAtual(this.g) < 0) this.guia.setVisible(false);
    this.carteira.diversao?.setVisible(this.g.diversao.pendentes().length > 0);
  }

  // =============================================================== mapa

  private ceu() {
    const sky = this.add.graphics().setScrollFactor(0).setDepth(-10);
    sky.fillGradientStyle(0x9fd2f5, 0x9fd2f5, 0xe6f4ff, 0xe6f4ff, 1).fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      const n = this.add.image(Phaser.Math.Between(-100, TAMANHO_MAPA.w), Phaser.Math.Between(80, H - 120), 'fumaca').setAlpha(0.75).setScale(Phaser.Math.FloatBetween(1.6, 2.6)).setDepth(-9).setScrollFactor(0.35);
      this.tweens.add({ targets: n, x: n.x + 900, duration: Phaser.Math.Between(50000, 80000), repeat: -1, onRepeat: () => (n.x = -300) });
    }
  }

  // =============================================================== a história na cidade

  private cidadeAgora() {
    return cidadeDaHistoria({ capitulo: this.g.chapter(), atendidos: this.g.state.historia.atendidos, completa: this.g.historiaCompleta() });
  }

  /** Prédio da Rede, tenda de triagem, reboque e medalhas azuis: a cidade muda com os capítulos. */
  private momentoDaHistoria() {
    const h = this.cidadeAgora();
    const por = (n: PecaDaHistoria) => {
      const p = PECAS_DA_HISTORIA[n];
      return this.add.image(p.x, MAPA_Y + p.y, `mundo-historia-${n}`).setOrigin(0).setScale(1 / ESCALA).setDepth(profundidade(p.base));
    };
    if (h.rede) {
      this.camadas.get('cidade-casa-4')?.setVisible(false); // a Rede comprou a casa da esquina
      por(h.rede);
    }
    if (h.toldo) por('toldo');
    if (h.reboque) por('reboque');
    if (h.medalhas) {
      const [a, b] = ['cidade-praca-poste-1', 'cidade-praca-poste-2'].map((n) => this.topoDoPoste(n));
      const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(a.x, a.y), new Phaser.Math.Vector2((a.x + b.x) / 2, (a.y + b.y) / 2 + 70), new Phaser.Math.Vector2(b.x, b.y));
      const g = this.add.graphics().setDepth(ICONES - 4);
      g.lineStyle(2.5, 0x4a3a5e, 0.9).strokePoints(curva.getPoints(30));
      const n = Math.round(curva.getLength() / 34);
      for (let k = 1; k < n; k++) {
        const v = curva.getPoint(k / n);
        const m = this.add.graphics().setPosition(v.x, v.y).setDepth(ICONES - 4);
        m.fillStyle(0xe8b54a, 1).fillCircle(0, 15, 11).fillStyle(0x3f7fd8, 1).fillCircle(0, 15, 8.5).lineStyle(2, 0x4a3a5e, 0.9).lineBetween(0, 0, 0, 5);
        m.fillStyle(0xffffff, 0.95).fillEllipse(0, 17, 7, 5.5).fillCircle(-4, 13, 1.7).fillCircle(-1.4, 11, 1.7).fillCircle(1.4, 11, 1.7).fillCircle(4, 13, 1.7);
        this.tweens.add({ targets: m, angle: { from: -8, to: 8 }, duration: 1100 + (k % 4) * 140, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
  }

  /** Onde os cordões se prendem, em cima da lâmpada. */
  private topoDoPoste(n: string) {
    return { x: CAMADAS[n].x + CAMADAS[n].w * LAMPADA.x, y: MAPA_Y + CAMADAS[n].y + CAMADAS[n].h * LAMPADA.y - 16 };
  }

  // =============================================================== festa da época

  /** Cordões de luzinhas ou bandeirinhas de poste a poste e, em algumas festas, uma peça grande na praça. */
  private enfeitarParaFesta() {
    const f = this.g.festas.placar();
    if (!f) return;
    const { tipo, cores } = f.def.cordao;
    for (const [a, b] of [['poste-0', 'poste-1'], ['poste-2', 'poste-3'], ['poste-0', 'cidade-praca-poste-1'], ['poste-3', 'cidade-praca-poste-2']]) {
      const [p, q] = [this.topoDoPoste(a), this.topoDoPoste(b)];
      const meio = new Phaser.Math.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2 + 46);
      const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(p.x, p.y), meio, new Phaser.Math.Vector2(q.x, q.y));
      const g = this.add.graphics().setDepth(ICONES - 4);
      g.lineStyle(2.5, 0x4a3a5e, 0.9).strokePoints(curva.getPoints(20));
      const n = Math.round(curva.getLength() / 21);
      for (let k = 1; k < n; k++) {
        const v = curva.getPoint(k / n);
        const cor = cores[k % cores.length];
        if (tipo === 'bandeira') {
          g.fillStyle(cor, 1).fillPoints([{ x: v.x - 7, y: v.y }, { x: v.x + 7, y: v.y }, { x: v.x + 7, y: v.y + 18 }, { x: v.x, y: v.y + 12 }, { x: v.x - 7, y: v.y + 18 }] as Phaser.Math.Vector2[], true);
          continue;
        }
        g.fillStyle(cor, 1).fillCircle(v.x, v.y + 5, 4.5).fillStyle(0xffffff, 0.8).fillCircle(v.x - 1.5, v.y + 3.5, 1.5);
        if (this.cidadeAgora().apagao) continue; // sem luz no bairro, as lâmpadas ficam apagadas
        // acima da noite, para brilhar no escuro
        const luz = this.add.image(v.x, v.y + 5, 'brilho').setDisplaySize(34, 34).setTint(cor).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: luz, alpha: 0.25, duration: 520, delay: (k % cores.length) * 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
    if (!f.def.peca) return;
    const { x, y } = PECA_DA_FESTA;
    const peca = this.add.image(x, MAPA_Y + y, f.def.peca).setOrigin(0.5, 0.95).setDepth(profundidade(y));
    peca.setScale((f.def.peca === 'praca-natal' ? 175 : 96) / peca.height);
    if (f.def.peca === 'praca-junina') {
      this.tweens.add({ targets: peca, scaleY: peca.scaleY * 1.07, scaleX: peca.scaleX * 0.98, duration: 240, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.add.image(x, MAPA_Y + y - 40, 'brilho').setDisplaySize(230, 230).setTint(0xff9a3c).setAlpha(0.6).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
      return;
    }
    // a árvore enche de bolinhas conforme o bairro junta os enfeites
    const quantas = Math.ceil((BOLINHAS.length * Math.min(f.enfeites, f.total)) / f.total);
    for (const [bx, by] of BOLINHAS.slice(0, quantas)) {
      const b = this.add.image(peca.x + (bx - 100) * peca.scaleX, peca.y + (by - peca.height * 0.95) * peca.scaleY, f.def.icone).setDisplaySize(21, 21).setDepth(peca.depth + 0.1);
      this.tweens.add({ targets: b, angle: { from: -9, to: 9 }, duration: 900 + bx * 3, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    this.add.image(peca.x, peca.y - peca.displayHeight * 0.88, 'brilho').setDisplaySize(90, 90).setTint(0xffe58a).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
  }

  // =============================================================== hora, chuva, bichinho perdido e foto

  /** A cidade acompanha o relógio do aparelho: entardecer, noite com os postes acesos e, às vezes, chuva. */
  private climaDaCidade() {
    const agora = Date.now();
    // no apagão do capítulo 7 é sempre noite, e só a clínica tem luz (o gerador do Mestre Jorge)
    const { apagao } = this.cidadeAgora();
    const luz = apagao ? { cor: 0x5a62a8, postes: false } : luzDaHora(new Date(agora).getHours());
    if (apagao) {
      const p = ponto('icone-clinica');
      for (const [lado, alfa] of [[620, 0.55], [300, 0.5]]) this.add.image(p.x, p.y + 200, 'brilho').setDisplaySize(lado, lado * 0.8).setTint(0xffc46a).setAlpha(alfa).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
    }
    if (luz) {
      this.add.rectangle(W / 2, H / 2, W, H, luz.cor).setScrollFactor(0).setDepth(ICONES - 2).setBlendMode(Phaser.BlendModes.MULTIPLY);
      if (luz.postes) {
        for (const [nome, c] of Object.entries(CAMADAS)) {
          if (!nome.includes('poste')) continue;
          const [x, y] = [c.x + c.w * LAMPADA.x, MAPA_Y + c.y + c.h * LAMPADA.y];
          this.add.image(x, y, 'brilho').setDisplaySize(210, 210).setTint(0xffd98a).setAlpha(0.75).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
          this.add.image(x, y, 'brilho').setDisplaySize(70, 70).setTint(0xfff6d8).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
        }
      }
    }
    if (choveAgora(agora, this.g.chapter())) {
      if (!luz) this.add.rectangle(W / 2, H / 2, W, H, 0xc4cbe4).setScrollFactor(0).setDepth(ICONES - 2).setBlendMode(Phaser.BlendModes.MULTIPLY);
      const c = chuva(this).setDepth(ICONES - 1).setAlpha(0.7);
      c.setScrollFactor(0, 0, true);
    }
  }

  /** Um paciente se esconde num canto diferente da cidade todo dia. */
  private bichinhoPerdido() {
    const k = this.g.diversao.perdidoDeHoje(ESCONDERIJOS.length);
    if (k === null) return;
    const e = ESCONDERIJOS[k];
    const pet = PATIENTS[(new Date().getDate() + k) % PATIENTS.length];
    const img = this.add.image(e.x, MAPA_Y + e.y, pet.sprite).setOrigin(0.5, 1).setDisplaySize(66, 66).setDepth(profundidade(e.y));
    this.tweens.add({ targets: img, angle: { from: -5, to: 5 }, duration: 380, yoyo: true, repeat: -1, repeatDelay: 900, ease: 'Sine.InOut' });
    const zona = this.add.rectangle(e.x, MAPA_Y + e.y - 34, 96, 96, 0, 0).setDepth(ICONES - 1).setInteractive({ useHandCursor: true });
    zona.on('pointerup', () => {
      if (this.arrasto?.moveu || this.indo || this.revelando) return;
      const premio = this.g.diversao.acharPerdido();
      if (!premio) return;
      this.arrasto = null;
      this.revelando = true; // a cidade espera o prêmio fechar
      zona.destroy();
      writeSave(this.g.state);
      heartsFx(this, img.x, img.y - 60, 8);
      this.tweens.killTweensOf(img);
      this.tweens.add({ targets: img.setAngle(0), y: img.y - 40, duration: 180, yoyo: true, repeat: 2, ease: 'Quad.Out' });
      this.time.delayedCall(1150, () => {
        img.destroy();
        abrirDiversao(this, undefined, premio);
        this.revelando = false;
      });
    });
    if (this.registry.get('avisoPerdido') === k) return;
    this.registry.set('avisoPerdido', k);
    this.time.delayedCall(6500, () => !this.revelando && !this.indo && this.aviso('Um bichinho se perdeu na cidade! Passeie pelo mapa e procure.'));
  }

  /** Um vizinho espera na calçada: com "?" quer uma decisão, com o coração veio contar no que ela deu. */
  private vizinhoNaCalcada() {
    this.vizinho?.destroy();
    this.vizinho = undefined;
    const d = decisaoNaRua(this.g);
    if (!d) return;
    const def = PERSONAGENS[d.decisao.quem];
    const { x, y } = CALCADA_DO_VIZINHO;
    const c = this.add.container(x, MAPA_Y + y).setDepth(ICONES - 2);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.2).fillEllipse(0, 66, 64, 18);
    g.fillStyle(def.cor, 1).fillTriangle(-20, 34, 20, 34, 0, 64).fillCircle(0, 0, 50);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 44);
    const selo = this.add.circle(38, -36, 21, d.tipo === 'pedido' ? 0xffa62b : 0xff5b7f).setStrokeStyle(4, 0xffffff);
    c.add([g, encaixada(this, 0, 0, `${def.sprite}-rosto`, 86), selo]);
    c.add(d.tipo === 'pedido' ? outlinedText(this, 38, -37, '?', 28, '#ffffff', '#00000055') : encaixada(this, 38, -36, 'combina-coracao', 30));
    this.tweens.add({ targets: c, y: c.y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    c.setSize(120, 130).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.arrasto?.moveu || this.indo || this.revelando) return;
      this.arrasto = null;
      som('toque');
      abrirDiversao(this, 'decisao');
    });
    this.vizinho = c;
  }

  /** Capítulos 9 e 10: uma medalha azul brilha em algum canto da cidade. */
  private medalhaNaRua() {
    if (!medalhaEscondida(this.g)) return;
    const pulo = medalhasAchadas(this.g).length;
    // passeia pelos cantos sem cair no lugar do bichinho perdido de hoje
    const ocupado = this.g.diversao.perdidoDeHoje(ESCONDERIJOS.length);
    let k = (pulo * 4 + 2) % ESCONDERIJOS.length;
    if (k === ocupado) k = (k + 1) % ESCONDERIJOS.length;
    const e = ESCONDERIJOS[k];
    const y = MAPA_Y + e.y - 26;
    const img = this.add.image(e.x, y, 'medalha-azul').setDisplaySize(46, 46).setDepth(profundidade(e.y));
    const brilho = this.add.star(e.x + 14, y - 16, 4, 3, 13, 0xffffff).setDepth(img.depth + 0.1).setScale(0);
    this.tweens.add({ targets: brilho, scale: 1, angle: 90, duration: 420, yoyo: true, repeat: -1, repeatDelay: 1300 });
    this.tweens.add({ targets: img, y: y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const zona = this.add.rectangle(e.x, y, 92, 92, 0, 0).setDepth(ICONES - 1).setInteractive({ useHandCursor: true });
    zona.on('pointerup', () => {
      if (this.arrasto?.moveu || this.indo || this.revelando) return;
      const r = acharMedalha(this.g);
      if (!r) return;
      this.arrasto = null;
      this.revelando = true;
      zona.destroy();
      brilho.destroy();
      writeSave(this.g.state);
      som('premio');
      confettiFx(this, img.x, img.y, 14, ICONES);
      floatText(this, img.x, img.y - 40, `+${r.premio.patinhas} patinhas`, '#ffe14d', ICONES + 1);
      this.tweens.killTweensOf(img);
      this.tweens.add({ targets: img.setDepth(ICONES), scale: img.scale * 2.2, y: y - 60, duration: 500, ease: 'Back.Out' });
      this.time.delayedCall(1100, () => {
        img.destroy();
        this.revelando = false;
        this.atualizarHud();
        this.medalhaNaRua();
        abrirDiversao(this, 'medalhas', r.todas ?? undefined);
      });
    });
  }

  /** Modo foto: só a cidade, sem ícones nem botões do jogo, e um botão de tirar a foto. */
  private criarFoto() {
    const alvo = this.terreno.alto(this.g.construcao.primeiro('clinica')!.id);
    this.rolar(alvo.x - W / 2, alvo.y - H * 0.34);
    this.arrastar();
    this.ambiente();
    this.transito();
    const tirar = button(this, W / 2 + 60, H - 90, 340, 96, 'Tirar foto', COR.verde, COR.verdeEscuro, () => {
      botoes.forEach((b) => b.setVisible(false));
      som('tique');
      // espera um quadro sem os botões antes de copiar a tela
      this.time.delayedCall(80, () =>
        tirarFoto(this, `Capítulo ${this.g.chapter()}: ${CAPITULOS[this.g.chapter() - 1].titulo}`, () => botoes.forEach((b) => b.setVisible(true))),
      );
    }, 36);
    const voltar = iconButton(this, 90, H - 90, 'casa', () => goTo(this, 'mundo'));
    const dica = outlinedText(this, W / 2, 70, 'Arraste para enquadrar', 28, '#ffffff', TXT.contorno);
    const botoes = [tirar, voltar, dica];
    botoes.forEach((b) => b.setScrollFactor(0).setDepth(ICONES + 100));
  }

  /** O carro prateado da avó, parado na guia em frente à clínica. */
  private carroDaFabrine() {
    if (!this.textures.exists('carro-prata-x-menos')) return;
    const { x, y } = CARRO;
    const img = this.add.image(x, MAPA_Y + y, 'carro-prata-x-menos').setDisplaySize(LADO_CARRO, LADO_CARRO);
    img.setDepth(this.profundidadeEm(img));
  }

  private porCamada(nome: string, aparecer = false) {
    const c: { x: number; y: number; w: number; h: number; base?: number } | undefined = CAMADAS[nome] ?? CHAO[nome];
    if (!c || this.camadas.has(nome)) return;
    const img = this.add.image(c.x + c.w / 2, MAPA_Y + c.y + c.h, `mundo-${nome}`).setOrigin(0.5, 1);
    const cheia = c.w / img.width; // na publicação as peças da cidade ficam menores que 2x
    img.setScale(cheia);
    // o chão da cidade fica embaixo de tudo, depois o terreno da clínica, depois o resto pela base
    img.setDepth(nome === 'cidade-chao' ? 0.5 : nome.startsWith('chao-') ? 1 : profundidade(c.base));
    if (nome === 'entulho') img.setDepth(2);
    this.camadas.set(nome, img);
    if (nome === 'van') this.tweens.add({ targets: img, y: img.y - 2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (aparecer) {
      img.setAlpha(0).setScale(0.6 * cheia);
      this.tweens.add({ targets: img, alpha: 1, duration: 300 });
      this.tweens.add({ targets: img, scale: cheia, duration: 700, ease: 'Back.Out' });
    }
  }

  private tirarCamada(nome: string) {
    const img = this.camadas.get(nome);
    if (!img) return;
    this.camadas.delete(nome);
    this.tweens.killTweensOf(img);
    this.tweens.add({ targets: img, alpha: 0, scale: img.scale * 0.9, duration: 450, onComplete: () => img.destroy() });
  }

  /** Vida no mapa: folhas caindo das árvores, brilho na piscina e borboletas nos canteiros. */
  private ambiente() {
    this.time.addEvent({
      delay: 1400,
      loop: true,
      callback: () => {
        const arvores = this.imagensDe('arvore', 'arvore-alta');
        if (!arvores.length) return;
        const c = Phaser.Utils.Array.GetRandom(arvores).getBounds();
        const f = this.add.ellipse(c.x + c.width * Phaser.Math.FloatBetween(0.2, 0.6), c.y + c.height * 0.35, 9, 5, 0x5cc46a).setDepth(ICONES - 1);
        this.tweens.add({ targets: f, y: f.y + c.height * 0.55, duration: 2600, ease: 'Sine.In', onComplete: () => f.destroy() });
        this.tweens.add({ targets: f, x: f.x + 24, angle: 180, duration: 650, yoyo: true, repeat: 1, ease: 'Sine.InOut' });
        this.tweens.add({ targets: f, alpha: 0, delay: 2000, duration: 600 });
      },
    });
    this.time.addEvent({
      delay: 700,
      loop: true,
      callback: () => {
        const aguas = this.imagensDe('piscina', 'fonte');
        if (!aguas.length) return;
        const p = Phaser.Utils.Array.GetRandom(aguas).getBounds();
        const s = this.add.image(p.x + p.width * Phaser.Math.FloatBetween(0.3, 0.65), p.y + p.height * Phaser.Math.FloatBetween(0.3, 0.55), 'brilho').setScale(0).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: s, scale: 0.18, duration: 350, yoyo: true, onComplete: () => s.destroy() });
      },
    });
    for (let i = 0; i < 3; i++) this.borboleta(i);
  }

  /** Imagens dos objetos destes tipos que estão no terreno. */
  private imagensDe(...tipos: string[]) {
    return this.g.construcao.s.itens.filter((i) => tipos.includes(i.tipo)).map((i) => this.terreno.imagens.get(i.id)!).filter(Boolean);
  }

  private borboleta(i: number) {
    const cores = [0xff9fcf, 0xffe066, 0xb9a0ff];
    const b = this.add.container(0, 0).setDepth(ICONES - 2);
    const asaE = this.add.ellipse(-4, 0, 9, 12, cores[i]);
    const asaD = this.add.ellipse(4, 0, 9, 12, cores[i]);
    b.add([asaE, asaD]);
    this.tweens.add({ targets: [asaE, asaD], scaleX: 0.25, duration: 110, yoyo: true, repeat: -1 });
    const voar = () => {
      const arbustos = this.imagensDe('arbusto', 'flores');
      if (!arbustos.length) {
        b.setVisible(false);
        this.time.delayedCall(4000, voar);
        return;
      }
      const c = Phaser.Utils.Array.GetRandom(arbustos);
      if (!b.visible) b.setPosition(c.x, c.y - 60);
      b.setVisible(true);
      this.tweens.add({ targets: b, x: c.x + Phaser.Math.Between(-20, 20), y: c.y - 40 + Phaser.Math.Between(-15, 15), duration: Phaser.Math.Between(2500, 4000), ease: 'Sine.InOut', onComplete: () => this.time.delayedCall(Phaser.Math.Between(800, 2500), voar) });
    };
    b.setVisible(false);
    voar();
  }

  // =============================================================== personagens

  private criarAnimacoes() {
    const quadros = (k: string, fps: number) => {
      if (!this.anims.exists(k)) this.anims.create({ key: k, frames: this.anims.generateFrameNumbers(`mundo-${k}`, {}), frameRate: fps, repeat: -1 });
    };
    // figurantes da cidade: tudo que tem várias folhas e anda (pedestres, passeios com cachorro)
    for (const [k, f] of Object.entries(FOLHAS)) if (f.quadros > 1 && /^(pedestre|passeio)-/.test(k)) quadros(k, k.includes('-cao-') ? 12 : 10);
    animarPersonagens(this);
  }

  private criarPersonagens(visto: number) {
    const cap = this.g.chapter();
    const clinica = this.g.construcao.primeiro('clinica')!;
    const porta = this.g.construcao.frente(clinica);
    const quer = (this.registry.get('fabrineCasa') as Ponto | undefined) ?? (cap <= 2 ? CALCADA : porta);
    // a casa pode ter sido ocupada no modo construção: fica na mais perto que dê para chegar
    this.fabCasa = this.livre(quer);
    const p = casaNaTela(this.fabCasa);
    this.fabrine = this.add.sprite(p.x, p.y, 'mundo-fabrine-parada').setScale(ESCALA_FABRINE);
    this.fabrine.setDepth(this.profundidadeEm(p));
    this.sombra(this.fabrine, 68);
    this.destacar(this.fabrine);
    this.respirar();
    this.fabrine.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.arrasto?.moveu || this.andando || this.indo) return;
      this.acenar();
      this.falar(FALAS[this.g.chapter() - 1]);
    });

    // o mascote: com a bola na porta da clínica pronta; antes disso, abanando o rabo perto da casinha
    const pronta = visto >= TAREFAS_REFORMA.length;
    const casinha = this.g.construcao.primeiro('casinha');
    const mc = this.livre(pronta ? this.aoLadoDaPorta() : casinha ? this.g.construcao.frente(casinha) : casaDoPonto('mascote-casinha'));
    const mp = casaNaTela(mc);
    const m = tocar(this.add.sprite(mp.x, mp.y, 'mundo-mascote-bola').setScale(ESCALA_MASCOTE), pronta ? 'mascote-bola' : 'mascote-abanando');
    this.mascote = m;
    m.setDepth(this.profundidadeEm(mp));
    if (pronta) this.balancarNaBola(m);
    this.sombra(m, 60);
    m.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.arrasto?.moveu) return;
      heartsFx(this, m.x, m.y - m.displayHeight, 5);
      this.tweens.add({ targets: m, y: m.y - 16, duration: 160, yoyo: true, ease: 'Quad.Out' });
    });
  }

  /** Em cima da bola: ela amassa um pouquinho e ele se inclina para manter o equilíbrio. */
  private balancarNaBola(m: Phaser.GameObjects.Sprite) {
    m.setAngle(-2);
    this.tweens.add({ targets: m, scaleY: ESCALA_MASCOTE * 0.97, scaleX: ESCALA_MASCOTE * 1.02, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.tweens.add({ targets: m, angle: 2.5, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  /** Casa livre, que dá para alcançar a pé da calçada, mais perto de `c`. */
  private livre(c: Ponto): Ponto {
    return this.g.construcao.caminho(CALCADA, c).at(-1)!;
  }

  /** Um pouco para o lado da porta da clínica, para o mascote não ficar em cima da Fabrine. */
  private aoLadoDaPorta(): Ponto {
    const clinica = this.g.construcao.primeiro('clinica')!;
    const f = this.g.construcao.frente(clinica);
    return clinica.giro % 2 ? { x: f.x, y: f.y - 3 } : { x: f.x + 2, y: f.y };
  }

  private profundidadeEm(p: Ponto) {
    return profundidadeDeQuemAnda(p, this.terreno.obstaculos);
  }

  /** Sombrinha no chão que acompanha o personagem. */
  private sombra(s: Phaser.GameObjects.Sprite, largura = s.displayWidth * 0.7) {
    const sh = this.add.ellipse(s.x, s.y - 2, largura, 14, 0x2b1e38, 0.25).setDepth(s.depth - 0.5);
    const seguir = () => sh.setPosition(s.x, s.y - 2).setDepth(s.depth - 0.5).setVisible(s.visible && s.alpha > 0.5);
    this.events.on('update', seguir);
    this.events.once('shutdown', () => this.events.off('update', seguir));
  }

  /**
   * A Fabrine é a personagem do jogador: um anel lilás pulsando no chão e uma setinha
   * em cima da cabeça fazem ela aparecer no meio do cenário.
   */
  private destacar(s: Phaser.GameObjects.Sprite) {
    const anel = this.add.graphics();
    anel.fillStyle(0xb98cff, 0.35).fillEllipse(0, 0, 92, 34);
    anel.lineStyle(4, 0xffffff, 0.95).strokeEllipse(0, 0, 92, 34);
    anel.lineStyle(3, 0x8a4fe0, 1).strokeEllipse(0, 0, 80, 28);
    this.tweens.add({ targets: anel, scaleX: 1.12, scaleY: 1.12, alpha: 0.7, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const seta = this.add.graphics();
    seta.fillStyle(0x6a2fc0, 1).fillTriangle(-22, -6, 22, -6, 0, 24);
    seta.fillStyle(0xffe14d, 1).fillTriangle(-15, -2, 15, -2, 0, 17);
    let sobe = 0;
    this.tweens.add({ targets: { v: 0 }, v: 1, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut', onUpdate: (tw) => (sobe = (tw.getValue() ?? 0) * 10) });
    const seguir = () => {
      anel.setPosition(s.x, s.y - 4).setDepth(s.depth - 0.6);
      seta.setPosition(s.x, s.y - ALTURA_FABRINE * 0.72 - 24 - sobe).setDepth(s.depth + 0.4).setVisible(!this.balaoAberto);
    };
    this.events.on('update', seguir);
    this.events.once('shutdown', () => this.events.off('update', seguir));
  }

  private respirar() {
    this.tweens.killTweensOf(this.fabrine);
    tocar(this.fabrine, 'fabrine-parada');
  }

  private acenar(depois?: () => void) {
    this.tweens.killTweensOf(this.fabrine);
    tocar(this.fabrine, 'fabrine-acenando');
    this.fabrine.once('animationcomplete-fabrine-acenando', () => this.respirar());
    // quem vai para outra tela não espera o aceno terminar
    if (depois) this.time.delayedCall(850, depois);
  }

  /** Anda pelo terreno até a casa `destino`, desviando dos objetos. */
  private andarAte(destino: Ponto, chegou: () => void) {
    const rota = this.g.construcao.caminho(this.fabCasa, destino);
    if (rota.length <= 1) {
      chegou();
      return;
    }
    this.andando = true;
    this.tweens.killTweensOf(this.fabrine);
    tocar(this.fabrine, 'fabrine-andando');
    const passo = (i: number) => {
      if (i >= rota.length) {
        this.andando = false;
        this.fabCasa = rota[rota.length - 1];
        this.registry.set('fabrineCasa', this.fabCasa);
        this.fabrine.setFlipX(false);
        this.respirar();
        chegou();
        return;
      }
      const alvo = casaNaTela(rota[i]);
      const dist = Phaser.Math.Distance.Between(this.fabrine.x, this.fabrine.y, alvo.x, alvo.y);
      // os quadros andam para a direita (rumo à câmera); para a esquerda, espelha
      this.fabrine.setFlipX(alvo.x < this.fabrine.x - 1);
      this.tweens.add({
        targets: this.fabrine,
        x: alvo.x,
        y: alvo.y,
        duration: (dist / VELOCIDADE) * 1000,
        onUpdate: () => {
          this.fabrine.setDepth(this.profundidadeEm(this.fabrine));
          const cam = this.cameras.main;
          const fx = this.fabrine.x - cam.scrollX;
          const fy = this.fabrine.y - cam.scrollY;
          if (fx < 140 || fx > W - 140 || fy < 320 || fy > H - 160) this.rolar(this.fabrine.x - W / 2, this.fabrine.y - H * 0.6);
        },
        onComplete: () => passo(i + 1),
      });
    };
    passo(1);
  }

  private falar(texto: string) {
    const f = this.fabrine;
    const c = this.balaoDeFala(f.x, f.y - ALTURA_FABRINE * 0.72 - 30, texto);
    this.balaoAberto = true;
    this.tweens.add({ targets: c, alpha: 0, delay: 3400, duration: 400, onComplete: () => { c.destroy(); this.balaoAberto = false; } });
  }

  /** Quem passa na calçada responde ao toque; o balão acompanha a caminhada. */
  private conversar(s: Phaser.GameObjects.Sprite, comCachorro: boolean) {
    if (this.arrasto?.moveu || this.conversa?.active) return;
    som('toque');
    const alto = s.displayHeight + 14;
    const c = this.balaoDeFala(s.x, s.y - alto, Phaser.Utils.Array.GetRandom(frasesDaRua(this.g.chapter(), comCachorro, this.g.historiaCompleta())));
    this.conversa = c;
    const meia = c.getData('altura') / 2;
    // perto da borda da tela, o balão encosta em vez de cortar o texto
    const lado = c.getData('largura') / 2 + 14;
    const seguir = () => {
      if (!s.active) return;
      const v = this.cameras.main.worldView;
      c.setPosition(Phaser.Math.Clamp(s.x, v.x + lado, v.right - lado), s.y - alto - meia);
    };
    seguir();
    this.events.on('update', seguir);
    c.once('destroy', () => this.events.off('update', seguir));
    this.tweens.add({ targets: c, alpha: 0, delay: 2600, duration: 350, onComplete: () => c.destroy() });
  }

  /** Balão de fala com a ponta em (x, y). */
  private balaoDeFala(x: number, y: number, texto: string) {
    const c = this.add.container(x, y).setDepth(ICONES + 10);
    const t = this.add.text(0, 0, texto, { fontFamily: FONT, fontSize: '22px', color: TXT.texto, fontStyle: 'bold', align: 'center', wordWrap: { width: 250 } }).setOrigin(0.5);
    const bw = t.width + 36;
    const bh = t.height + 26;
    const g = this.add.graphics();
    g.fillStyle(COR.roxoBorda, 1).fillRoundedRect(-bw / 2 - 3, -bh / 2 - 3, bw + 6, bh + 6, 22);
    g.fillStyle(0xfff8ec, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 20);
    g.fillStyle(0xfff8ec, 1).fillTriangle(-12, bh / 2 - 2, 12, bh / 2 - 2, 0, bh / 2 + 16);
    c.add([g, t]).setScale(0);
    c.setData({ altura: bh, largura: bw });
    c.y -= bh / 2;
    this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.Out' });
    return c;
  }

  // =============================================================== ícones

  private montarIcones() {
    for (const i of this.icones) i.destroy();
    const ps = pontosDeInteresse(this.g.estadoMundo());
    const lugares = afastarIcones(ps.map((p) => this.ancora(p)));
    this.icones = ps.map((p, k) => this.icone(p, k, lugares[k]));
  }

  private icone(p: PontoDeInteresse, k: number, a: Ponto) {
    const c = balaoDoMapa(this, a.x, a.y, p).setDepth(ICONES + k);
    this.tweens.add({ targets: c, y: a.y - 8, duration: 1100 + k * 130, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    c.setScale(0);
    this.tweens.add({ targets: c, scale: 1, duration: 320, delay: 150 + k * 90, ease: 'Back.Out' });
    c.on('pointerup', () => {
      if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
      som('toque');
      this.tweens.add({ targets: c, scale: 0.9, duration: 80, yoyo: true });
      this.tocar(p);
    });
    return c;
  }

  private tocar(p: PontoDeInteresse) {
    if (p.acao === 'combina' && p.trancado) {
      this.aviso('O Combina Pet abre quando a clínica for sua!');
      return;
    }
    this.indo = true;
    const alvo = p.objeto ? this.g.construcao.primeiro(p.objeto) : undefined;
    this.andarAte(alvo ? this.g.construcao.frente(alvo) : casaDoPonto(p.destino), () =>
      this.acenar(() => {
        writeSave(this.g.state);
        if (p.acao === 'pescaria') {
          this.indo = false;
          abrirDiversao(this, 'pesca');
        } else if (p.acao === 'combina') goTo(this, 'combina');
        else if (p.acao === 'atendimentos') goTo(this, 'board');
        else goTo(this, 'board', { abrir: 'historia' });
      }),
    );
  }

  // =============================================================== reforma acontecendo

  private revelarProxima() {
    const k = this.g.revelacaoPendente();
    if (!k) {
      this.revelando = false;
      this.montarIcones();
      return;
    }
    this.revelando = true;
    const m = mudancaDaTarefa(k);
    const tarefa = TAREFAS_REFORMA[k - 1];
    // o objeto da tarefa entra na grade agora; só aparece depois da poeira
    const novos = this.g.marcarRevelado();
    writeSave(this.g.state);
    const foco = novos.length ? casaNaTela(this.g.construcao.item(novos[0])!) : FOCO_DA_TAREFA[tarefa.id] ? ponto(FOCO_DA_TAREFA[tarefa.id]) : null;
    const alvo = novos[0] ?? this.g.construcao.primeiro('clinica')!.id;
    const arte = this.terreno.dadosDaArte(this.g.construcao.item(alvo)!.tipo, this.g.construcao.item(alvo)!.giro);
    const topo = this.terreno.alto(alvo);
    const cx = foco && !novos.length ? foco.x : topo.x;
    const cy = foco && !novos.length ? foco.y : topo.y + arte.alto * 0.7;
    const c = { w: foco && !novos.length ? 420 : arte.w };
    const cam = this.cameras.main;
    this.tweens.add({
      targets: cam,
      scrollX: this.limite(cx - W / 2, cy - H / 2).x,
      scrollY: this.limite(cx - W / 2, cy - H / 2).y,
      duration: 700,
      ease: 'Sine.InOut',
      onComplete: () => {
        // poeira de obra, as peças trocam e chove confete
        for (let i = 0; i < 12; i++) {
          const f = this.add.image(cx + Phaser.Math.Between(-c.w * 0.35, c.w * 0.35), cy + Phaser.Math.Between(-40, 40), 'fumaca').setScale(0.3).setAlpha(0).setDepth(ICONES - 3);
          this.tweens.add({ targets: f, alpha: 0.95, scale: Phaser.Math.FloatBetween(0.8, 1.4), duration: 420, delay: i * 40, ease: 'Quad.Out' });
          this.tweens.add({ targets: f, alpha: 0, y: f.y - 50, duration: 500, delay: 900 + i * 20, onComplete: () => f.destroy() });
        }
        this.time.delayedCall(650, () => {
          for (const n of m.saem) this.tirarCamada(n);
          for (const n of m.entram) this.porCamada(n, true);
          if (k >= TAREFAS_REFORMA.length) {
            this.terreno.clinicaNova = true;
            this.mascoteNaPorta();
          }
          this.terreno.atualizar();
          for (const id of k >= TAREFAS_REFORMA.length ? [alvo] : novos) {
            const img = this.terreno.imagens.get(id)!;
            const s = img.scale;
            img.setAlpha(0).setScale(s * 0.6);
            this.tweens.add({ targets: img, alpha: 1, duration: 300 });
            this.tweens.add({ targets: img, scale: s, duration: 700, ease: 'Back.Out' });
          }
        });
        this.time.delayedCall(1100, () => {
          som('festa');
          confettiFx(this, cx, cy - 80, 60, ICONES + 15);
          floatText(this, Phaser.Math.Clamp(cx, cam.scrollX + 200, cam.scrollX + W - 200), Phaser.Math.Clamp(cy - 60, cam.scrollY + 260, cam.scrollY + H - 200), `${tarefa.nome}: pronto!`, '#ffe14d', ICONES + 20);
          // a primeira tarefa destranca o modo construção
          this.construir.destroy();
          this.construir = this.botaoConstruir(656, 346).setScrollFactor(0).setDepth(ICONES + 100);
          if (k === 1) this.aviso('Toque em Construir para arrumar o terreno!');
          else if (tarefa.id === 'jardim') this.aviso('Mudas de presente: estão em Construir, Guardados!');
        });
        this.time.delayedCall(2300, () => this.revelarProxima());
      },
    });
  }

  /** Quando a fachada nova aparece, o mascote sai da casinha correndo até a porta e pega a bola. */
  private mascoteNaPorta() {
    const m = this.mascote;
    if (!m) return;
    const g = gradeDaTela(m.x, m.y);
    const rota = this.g.construcao.caminho({ x: Math.floor(g.x), y: Math.floor(g.y) }, this.livre(this.aoLadoDaPorta())).map(casaNaTela);
    tocar(m, 'mascote-andando');
    const correr = (i: number) => {
      if (i >= rota.length) {
        tocar(m.setFlipX(false), 'mascote-bola');
        heartsFx(this, m.x, m.y - m.displayHeight, 4);
        this.balancarNaBola(m);
        return;
      }
      const alvo = rota[i];
      // os quadros andam para a esquerda; para a direita, espelha
      m.setFlipX(alvo.x > m.x + 1);
      const dist = Phaser.Math.Distance.Between(m.x, m.y, alvo.x, alvo.y);
      this.tweens.add({
        targets: m,
        x: alvo.x,
        y: alvo.y,
        duration: (dist / (VELOCIDADE * 1.6)) * 1000,
        onUpdate: () => m.setDepth(this.profundidadeEm(m)),
        onComplete: () => correr(i + 1),
      });
    };
    correr(0);
  }

  // =============================================================== a cidade em movimento

  /** Carros na rua, pedestres nas calçadas e gente passeando com cachorro, sem parar. */
  private transito() {
    const tem = (n: string) => n in FOLHAS && this.textures.exists(`mundo-${n}`);
    const faixa = (n: string) => (PONTOS[`${n}-ini`] && PONTOS[`${n}-fim`] ? { ini: ponto(`${n}-ini`), fim: ponto(`${n}-fim`) } : null);
    const ruas = ['rua-a', 'rua-b'].map(faixa).filter((f) => f !== null);
    const calcadas = ['calcada-1', 'calcada-2'].map(faixa).filter((f) => f !== null);
    const carros = figurantes(['carro-1', 'carro-2', 'carro-3', 'carro-4'], tem);
    const pedestres = figurantes(['pedestre-1', 'pedestre-2', 'pedestre-3', 'pedestre-4', 'pedestre-5', 'pedestre-6'], tem);
    const passeios = ['passeio-1', 'passeio-2', 'passeio-3'].filter((p) => figurantes([`${p}-pessoa`, `${p}-cao`], tem).length === 2);

    type Rota = { ini: { x: number; y: number }; fim: { x: number; y: number } };
    // começa no meio do caminho (para a cidade já abrir cheia de gente) e desloca um pouco para o lado
    const trecho = (f: Rota, t0: number, lado = 0): Rota => ({
      ini: { x: Phaser.Math.Linear(f.ini.x, f.fim.x, t0), y: Phaser.Math.Linear(f.ini.y, f.fim.y, t0) + lado },
      fim: { x: f.fim.x, y: f.fim.y + lado },
    });

    // cada faixa da rua tem a sua velocidade, então um carro nunca atravessa o da frente
    ruas.forEach((f, k) => {
      if (!carros.length) return;
      const vel = 150 + k * 25;
      const carro = (t0: number) => this.passar(`${Phaser.Utils.Array.GetRandom(carros)}-${sentido(f.ini, f.fim)}`, trecho(f, t0), vel, false);
      carro(Phaser.Math.FloatBetween(0.3, 0.6));
      const vem = () => {
        carro(0);
        this.time.delayedCall(Phaser.Math.Between(2600, 6500), vem);
      };
      this.time.delayedCall(Phaser.Math.Between(200, 2500), vem);
    });
    calcadas.forEach((f) => {
      const alguem = (t0: number) => {
        const ida = Math.random() < 0.5;
        const lado = sentido(ida ? f.ini : f.fim, ida ? f.fim : f.ini);
        // quem desce anda um pouco mais perto da rua: os dois sentidos não se atropelam
        const rota = trecho(ida ? f : { ini: f.fim, fim: f.ini }, t0, lado === 'desce' ? 5 : -3);
        if (passeios.length && Math.random() < 0.35) this.passear(Phaser.Utils.Array.GetRandom(passeios), lado, rota);
        else if (pedestres.length) this.passar(`${Phaser.Utils.Array.GetRandom(pedestres)}-${lado}`, rota, Phaser.Math.Between(42, 58), true);
      };
      for (let k = 0; k < 4; k++) alguem(Phaser.Math.FloatBetween(0.15, 0.85));
      const vem = () => {
        alguem(0);
        this.time.delayedCall(Phaser.Math.Between(3500, 8000), vem);
      };
      this.time.delayedCall(Phaser.Math.Between(300, 3000), vem);
    });
  }

  /** Um figurante atravessa a faixa e some no fim. */
  private passar(chave: string, f: { ini: { x: number; y: number }; fim: { x: number; y: number } }, vel: number, anda: boolean, atras = 0) {
    const o = ORIGEM[chave] ?? { x: 0.5, y: 1 };
    const s = this.add.sprite(f.ini.x, f.ini.y, `mundo-${chave}`).setOrigin(o.x, o.y).setScale(1 / ESCALA);
    if (anda) {
      s.play({ key: chave, startFrame: Phaser.Math.Between(0, FOLHAS[chave].quadros - 1) });
      s.setInteractive({ useHandCursor: true }).on('pointerup', () => this.conversar(s, chave.startsWith('passeio-')));
    }
    // um balanço leve: carro na rua, gente andando
    if (!anda) this.tweens.add({ targets: s, scaleY: (1 / ESCALA) * 1.015, duration: 180, yoyo: true, repeat: -1 });
    const dist = Phaser.Math.Distance.BetweenPoints(f.ini, f.fim);
    const pos = { t: -atras / dist };
    const sombra = this.add.ellipse(0, 0, s.displayWidth * (anda ? 0.55 : 0.8), anda ? 12 : 22, 0x2b1e38, 0.22);
    const mover = () => {
      const t = Phaser.Math.Clamp(pos.t, 0, 1);
      s.setPosition(Phaser.Math.Linear(f.ini.x, f.fim.x, t), Phaser.Math.Linear(f.ini.y, f.fim.y, t));
      s.setDepth(this.profundidadeEm(s));
      sombra.setPosition(s.x, s.y - 3).setDepth(s.depth - 0.5);
    };
    mover();
    this.tweens.add({
      targets: pos,
      t: 1,
      duration: (dist / vel) * 1000 * (1 + atras / dist),
      onUpdate: mover,
      onComplete: () => {
        s.destroy();
        sombra.destroy();
      },
    });
    return s;
  }

  /** Uma pessoa com o cachorro na guia: o cachorro vai um pouco à frente, do lado da câmera. */
  private passear(nome: string, lado: 'desce' | 'sobe', f: { ini: { x: number; y: number }; fim: { x: number; y: number } }) {
    const vel = 44;
    const ladoCamera = { ini: { x: f.ini.x, y: f.ini.y + 5 }, fim: { x: f.fim.x, y: f.fim.y + 5 } };
    const cao = this.passar(`${nome}-cao-${lado}`, ladoCamera, vel, true);
    const pessoa = this.passar(`${nome}-pessoa-${lado}`, f, vel, true, 16);
    const mao = GUIA[`${nome}-pessoa-${lado}`] ?? { x: 0, y: -45 };
    const coleira = GUIA[`${nome}-cao-${lado}`] ?? { x: 0, y: -10 };
    const guia = this.add.graphics();
    const desenhar = () => {
      if (!pessoa.active || !cao.active) {
        guia.destroy();
        this.events.off('update', desenhar);
        return;
      }
      const m = { x: pessoa.x + mao.x / ESCALA, y: pessoa.y + mao.y / ESCALA };
      const c = { x: cao.x + coleira.x / ESCALA, y: cao.y + coleira.y / ESCALA };
      const meio = { x: (m.x + c.x) / 2, y: Math.max(m.y, c.y) + 6 };
      guia.clear().lineStyle(2, 0xd2335f, 1);
      new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(m.x, m.y), new Phaser.Math.Vector2(meio.x, meio.y), new Phaser.Math.Vector2(c.x, c.y)).draw(guia, 12);
      guia.setDepth(Math.max(pessoa.depth, cao.depth) + 0.1);
    };
    this.events.on('update', desenhar);
    this.events.once('shutdown', () => this.events.off('update', desenhar));
  }

  // =============================================================== topo e arrastar

  private criarHud() {
    const s = this.g.state;
    const fixo = (o: Phaser.GameObjects.GameObject & { setScrollFactor: (v: number) => unknown; setDepth: (v: number) => unknown }) => {
      o.setScrollFactor(0);
      o.setDepth(ICONES + 100);
      return o;
    };
    fixo(hudPill(this, 52, 52, 170));
    fixo(this.add.image(42, 52, 'hud-moeda').setDisplaySize(62, 62));
    const moedas = outlinedText(this, 126, 52, String(s.coins), 28, TXT.texto, '#ffffff');
    fixo(moedas);
    let patinhas: Phaser.GameObjects.Text | undefined;
    let ajudantes: Phaser.GameObjects.Container | undefined;
    if (this.g.chapter() >= 2) {
      fixo(hudPill(this, 262, 52, 150));
      fixo(this.add.image(252, 52, 'combina-patinha').setDisplaySize(54, 54));
      patinhas = outlinedText(this, 326, 52, String(s.patinhas), 28, TXT.texto, '#ffffff');
      fixo(patinhas);
      if (this.g.ajudantes.abertos()) {
        // depois da reforma, as patinhas são dos ajudantes: tocar nelas abre a lista
        ajudantes = fixo(alertaVermelho(this, 404, 30)) as Phaser.GameObjects.Container;
        const area = fixo(this.add.rectangle(330, 52, 180, 70, 0, 0)) as Phaser.GameObjects.Rectangle;
        area.setInteractive({ useHandCursor: true }).on('pointerup', () => {
          if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
          som('toque');
          this.arrasto = null;
          abrirDiversao(this, 'ajudantes');
        });
      }
    }
    fixo(iconButton(this, 668, 52, 'engrenagem', () => window.dispatchEvent(new CustomEvent('open-menu'))));
    fixo(retratoDaDoutora(this, 566, 52, s.level, () => {
      if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
      som('toque');
      this.arrasto = null;
      abrirDiversao(this, 'carteirinha');
    }));
    const { botao, alerta } = botaoPremios(this, 656, 218, () => {
      if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
      som('toque');
      this.arrasto = null;
      abrirPremios(this);
    });
    fixo(botao);
    this.construir = fixo(this.botaoConstruir(656, 346)) as Phaser.GameObjects.Container;
    let diversao: Phaser.GameObjects.Container | undefined;
    if (this.g.diversao.aberta()) {
      const d = botaoDiversao(this, 656, 474, () => {
        if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
        som('toque');
        this.arrasto = null;
        abrirDiversao(this);
      });
      fixo(d.botao);
      diversao = d.alerta;
    }
    let festa: Phaser.GameObjects.Container | undefined;
    const f = this.g.festas.atual();
    if (f) {
      const b = botaoFesta(this, 64, 222, f.def.icone, f.def.cordao.cores[0], () => {
        if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
        som('toque');
        this.arrasto = null;
        abrirDiversao(this, 'festa');
      });
      fixo(b.botao);
      festa = b.alerta;
    }
    let cartas: Phaser.GameObjects.Container | undefined;
    if (this.g.cartas.chegaram().length) {
      const b = botaoCartas(this, 64, f ? 350 : 222, () => {
        if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
        som('toque');
        this.arrasto = null;
        abrirDiversao(this, 'cartas');
      });
      fixo(b.botao);
      cartas = b.alerta;
    }
    let guia: Phaser.GameObjects.Container | undefined;
    if (etapaAtual(this.g) >= 0) {
      const b = botaoGuia(this, 64, 222 + 128 * (Number(!!f) + Number(!!cartas)), () => {
        if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
        som('toque');
        this.arrasto = null;
        abrirDiversao(this, 'guia');
      });
      this.guia = fixo(b.botao) as Phaser.GameObjects.Container;
      guia = b.alerta;
    }
    this.carteira = { moedas, patinhas, alerta, diversao, festa, cartas, ajudantes, guia };
    this.atualizarHud();
    const cap = this.g.chapter();
    const rotulo = this.g.semana()?.def.nome ?? `Capítulo ${cap}: ${CAPITULOS[cap - 1].titulo}`;
    const faixa = this.add.container(W / 2, 132);
    faixa.add([ribbon(this, Phaser.Math.Clamp(rotulo.length * 16 + 80, 360, 600), 50, COR.ciano, COR.cianoEscuro), outlinedText(this, 0, -2, rotulo, Math.min(25, 900 / rotulo.length), '#ffffff', TXT.cianoEscuro)]);
    fixo(faixa);
    if (medalhasAbertas(this.g)) {
      // a busca do bairro, embaixo do nome do capítulo
      const c = this.add.container(W / 2, 190);
      this.contaMedalhas = outlinedText(this, 16, 0, '', 22, '#ffffff', '#1d437f');
      c.add([this.add.graphics().fillStyle(0x23519a, 0.92).fillRoundedRect(-92, -20, 184, 40, 20), this.add.image(-74, -2, 'medalha-azul').setDisplaySize(46, 46), this.contaMedalhas]);
      c.setSize(200, 56).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
        som('toque');
        this.arrasto = null;
        abrirDiversao(this, 'medalhas');
      });
      fixo(c);
      this.atualizarHud();
    }
    faixa.setScale(0);
    this.tweens.add({ targets: faixa, scale: 1, duration: 380, delay: 200, ease: 'Back.Out' });
    const dica = outlinedText(this, W / 2, H - 70, 'Arraste para passear e toque nos ícones', 24, '#ffffff', TXT.contorno);
    fixo(dica);
    this.tweens.add({ targets: dica, alpha: 0, delay: 5000, duration: 800 });
  }

  /** Martelo no canto: abre o modo construção (com cadeado até o terreno ficar limpo). */
  private botaoConstruir(x: number, y: number) {
    const aberta = this.g.construcao.aberta();
    const botao = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.25).fillRoundedRect(-44, -38, 88, 88, 26);
    g.fillStyle(aberta ? COR.cianoEscuro : 0x7d7390, 1).fillRoundedRect(-44, -42, 88, 88, 26);
    g.fillStyle(aberta ? COR.ciano : 0xaaa0b9, 1).fillRoundedRect(-44, -44, 88, 82, 26);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(-34, -39, 68, 12, 6);
    const ic = this.add.image(0, -6, 'hud-martelo').setDisplaySize(70, 70);
    botao.add([g, ic]);
    if (!aberta) {
      ic.setAlpha(0.55);
      const cad = this.add.graphics();
      cad.lineStyle(6, 0x6a5e80, 1).beginPath().arc(26, 8, 10, Math.PI, 0).strokePath();
      cad.fillStyle(0xffc83c, 1).fillRoundedRect(12, 8, 28, 24, 6);
      botao.add(cad);
    }
    botao.add(outlinedText(this, 0, 44, 'Construir', 20, '#ffffff', aberta ? TXT.cianoEscuro : '#5d5470'));
    botao.setSize(92, 96).setInteractive({ useHandCursor: true });
    botao.on('pointerup', () => {
      if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
      som('toque');
      this.arrasto = null;
      this.abrirEdicao();
    });
    return botao;
  }

  /** Rolagem permitida: a tela nunca passa da área da cidade (AREA_CAMERA, que começa em MAPA_Y). */
  private limite(x: number, y: number) {
    // celular muito alto: em vez de céu acima da cidade, mostra um pouco mais dela embaixo
    return limitarCamera(x, y, { ...AREA_CAMERA, y: MAPA_Y + AREA_CAMERA.y, h: Math.min(TAMANHO_MAPA.h, Math.max(AREA_CAMERA.h, H)) }, W, H);
  }

  rolar(x: number, y: number) {
    const l = this.limite(x, y);
    this.cameras.main.setScroll(l.x, l.y);
  }

  private arrastar() {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const t = toque(p);
      const cam = this.cameras.main;
      this.arrasto = { x: t.x, y: t.y, sx: cam.scrollX, sy: cam.scrollY, moveu: false };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.arrasto || !p.isDown || this.revelando) return;
      const t = toque(p);
      const dx = t.x - this.arrasto.x;
      const dy = t.y - this.arrasto.y;
      if (Math.hypot(dx, dy) > 12) this.arrasto.moveu = true;
      if (this.arrasto.moveu) this.rolar(this.arrasto.sx - dx, this.arrasto.sy - dy);
    });
    // o "moveu" vale até o fim deste toque (os objetos leem no pointerup)
    this.input.on('pointerup', () => this.time.delayedCall(0, () => (this.arrasto = null)));
  }

  private aviso(msg: string) {
    const c = this.add.container(W / 2, H - 150).setDepth(ICONES + 200).setScrollFactor(0);
    const t = outlinedText(this, 0, 0, msg, 26, '#ffffff', TXT.contorno);
    const g = this.add.graphics();
    g.fillStyle(COR.texto, 0.85).fillRoundedRect(-t.width / 2 - 24, -30, t.width + 48, 60, 30);
    c.add([g, t]).setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, y: c.y - 40, delay: 1300, duration: 350, onComplete: () => c.destroy() });
  }
}
