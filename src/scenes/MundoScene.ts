// Mini mundo 2.5D: a tela que abre o jogo. A clínica e os arredores numa ilhinha isométrica,
// a Fabrine andando por ali e cada minigame como um ícone em cima de um objeto do mapa.
// A cada tarefa de reforma feita no tabuleiro, o mapa mostra a mudança acontecendo.
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import { gradeDaTela, profundidadeDeQuemAnda, telaDaGrade, type Ponto } from '../core/construcao';
import { ajusteDaFaixa, CALCADAS, CARRO_NO_CHAO, FAIXAS, mundoNaTela, VAGAS, VAGAS_DOS_VIZINHOS, VOLTAS, type PontoMundo } from '../core/cidade';
import { PREDIOS } from '../core/cidadePredios';
import { Percurso } from '../core/percurso';
import { casasLivres } from '../core/mascote';
import { afastarIcones, camadasVisiveis, choveAgora, cidadeDaHistoria, luzDaHora, limitarCamera, mudancaDaTarefa, pontosDeInteresse, pontosDosMinigames, profundidade, sortearElenco, type Elenco } from '../core/mundo';
import { etapaAtual, guiaPronto } from '../core/guia';
import { decisaoNaRua } from '../core/decisoes';
import { acharMedalha, medalhaEscondida, medalhasAbertas, medalhasAchadas, medalhasDoBairro } from '../core/medalhas';
import { writeSave } from '../core/save';
import { COLUNAS } from '../data/construcao';
import { ARTE_OBJETOS, CHAO } from '../data/construcaoArte';
import { BOLINHAS_NATAL, ENFEITES } from '../data/enfeitesArte';
import { MATO } from '../data/mato';
import { FOCO_DA_TAREFA, REGRAS_CAMADAS, type PontoDeInteresse } from '../data/mundo';
import { ARTE_CIDADE, SOLO } from '../data/cidadeArte';
import { CONSERTOS } from '../data/apagao';
import { balaoDoPoste, clarao, lampadaDo } from '../ui/conserto';
import { CHAFARIZ, CORDOES, ESCONDERIJOS, NATAL_NA_PRACA, PALCO_DA_FESTA, POSTES, PRACA } from '../data/cidadeLugares';
import { AREA_CAMERA, CAMADAS, ESCALA_ARTE, FOLHAS, GUIA, MAPA, ORIGEM, PONTOS } from '../data/mundoCamadas';
import { CAPITULOS, PERSONAGENS } from '../data/historia';
import { PECAS_DA_HISTORIA, type PecaDaHistoria } from '../data/historiaCidade';
import { cenaDoMinigame, type MinigameId } from '../data/minigames';
import { carregarMinigames } from './minigames/base';
import { TAREFAS_REFORMA } from '../data/reforma';
import { confettiFx, floatText, heartsFx } from '../ui/fx';
import { button, FONT, goTo, hudPill, iconButton, outlinedText, preloadAssets, ribbon, mostrarMoedas } from '../ui/kit';
import { avatar } from '../ui/avatar';
import { guardarFundos, soltarFundos } from '../ui/fundos';
import { alertaVermelho, balaoDoMapa, botaoDiversao, botaoCartas, botaoConserto, botaoFesta, botaoGuia, botaoPremios, retratoDaDoutora } from '../ui/botoes';
import { COR, TXT } from '../ui/paleta';
import { encaixada } from '../ui/premio';
import { diaDe } from '../core/dia';
import { temNovidades } from '../core/novidades';
import { som, vibrar, voz } from '../ui/som';
import { Terreno } from '../ui/terreno';
import { EdicaoTerreno } from './EdicaoTerreno';
import { animarPersonagens, carregarPersonagens, ESCALA_FABRINE, sombra, tocar } from '../ui/personagens';
import { CaesDaCidade } from '../ui/caesDaCidade';
import { FujaoNaCidade } from '../ui/fujao';
import { chuva } from '../ui/dialogo';
import { tirarFoto } from '../ui/foto';
import { PATIENTS } from '../data/patients';
import { FALAS_DO_RAMIRO, frasesDaRua } from '../data/vizinhanca';
import { FUJOES } from '../data/fuga';
import { abrirDiversao } from './DiversaoScene';
import { abrirPremios } from './PremiosScene';

import { W, ALTURA as H, prepararCameraDoMapa as prepararCamera, toqueNoMapa as toque } from '../ui/tela';
const MAPA_Y = 0; // a cidade ocupa a tela toda; o topo (HUD) fica por cima dela
/** As camadas são renderizadas com mais pixels que o tamanho lógico (para a tela nítida). */
const ESCALA = ESCALA_ARTE;
const ALTURA_FABRINE = 80; // px do pé ao alto da cabeça
const VELOCIDADE = 170; // px por segundo
/** Faixa da calçada (na ordem de CALCADAS, ida e volta) por onde o Ramiro passeia: a da frente da clínica. */
const DO_RAMIRO = 0;
const ICONES = 5000; // profundidade dos ícones (acima de tudo do mapa)

/** O que a Fabrine diz em cada capítulo (a cidade aparece do 2 em diante). */
const FALAS = [
  '', 'Falta pouco para comprar a clínica!', 'A reforma está a todo vapor!', 'A clínica está linda. Bora atender?',
  'Eles têm relógio. A gente tem tempo.', 'Vasilha limpa e cabeça fria!', 'Esse céu está estranho...',
  'Hoje a clínica vai de carro!', 'Alguém viu uma medalha azul?', 'A rua inteira está com a gente!',
];

/** Altura da lâmpada de um poste, em px a partir do pé. */
const LAMPADA = 97;
/** A árvore da praça é bem maior que as do terreno. */
const ESCALA_NATAL = 1.5;
/** De quanto em quanto além da tela a cidade continua desenhada. */
const FOLGA_VISIVEL = 60;
const CALCADA_DO_VIZINHO = { x: 800, y: 1090 };
const LADO_CARRO = 258; // px na tela; o meio da imagem é o chão embaixo do carro

/** Ponto do mapa em coordenadas do mundo do Phaser. */
function ponto(nome: string) {
  const p = PONTOS[nome];
  return { x: p.x, y: p.y + MAPA_Y };
}

/** Meio de uma casa da grade no mapa. Na calçada (linha -1), encostado no terreno: os pedestres passam na frente. */
function casaNaTela(c: Ponto) {
  return telaDaGrade(c.x + 0.5, c.y + (c.y < 0 ? 0.86 : 0.5));
}

/** Casa da grade embaixo de um ponto do mapa. */
function casaDoPonto(nome: string): Ponto {
  const p = ponto(nome);
  const g = gradeDaTela(p.x, p.y);
  return { x: Math.floor(g.x), y: Math.floor(g.y) };
}

const CALCADA: Ponto = { x: Math.floor(COLUNAS / 2), y: -1 };

/** Quem aparece na cidade desta vez: sorteado ao abrir o jogo, vale até fechar. */
let elenco: Elenco | undefined;

/** Quem anda pela cidade: gente, cachorro ou carro. */
interface Andante {
  s: Phaser.GameObjects.Sprite;
  chao: Phaser.GameObjects.Ellipse | Phaser.GameObjects.Graphics;
  nome: string; // folha, sem o sentido
  percurso: Percurso;
  d: number; // px andados
  vel: number; // px por segundo
  volta: boolean;
  anda: boolean; // tem quadros de caminhada (carro não tem)
  desce: number;
  lado: string;
  ajustes: number[]; // de cada trecho: ver ajusteDaFaixa
  noTerreno: boolean;
  fim: boolean;
}

export class MundoScene extends Phaser.Scene {
  private g!: Game;
  private camadas = new Map<string, Phaser.GameObjects.Image>();
  private pecas: { img: Phaser.GameObjects.Image; x0: number; x1: number; y0: number; y1: number }[] = [];
  private casaDaRede?: Phaser.GameObjects.Image;
  private andantes: Andante[] = [];
  private vista: Ponto | null = null; // onde a câmera estava quando as peças da tela foram ligadas
  private icones: Phaser.GameObjects.Container[] = [];
  private fabrine!: Phaser.GameObjects.Sprite;
  private fabCasa: Ponto = CALCADA;
  private terreno!: Terreno;
  private construir!: Phaser.GameObjects.Container;
  private modoEdicao = false;
  private modoFoto = false;
  private abrirDiversao = false; // veio do "acabou a energia": abre os jogos rápidos ao chegar
  private inicioCamera?: { x: number; y: number };
  private andando = false;
  private indo = false; // a caminho de um minigame, do toque no ícone até a tela trocar
  private guia?: Phaser.GameObjects.Container;
  private vizinho?: Phaser.GameObjects.Container;
  private poste?: Phaser.GameObjects.Container; // o balão em cima do poste da vez (Grande Apagão)
  private botaoPostes?: Phaser.GameObjects.Container;
  private contaMedalhas?: Phaser.GameObjects.Text;
  private conversa?: Phaser.GameObjects.Container;
  private arrasto: { x: number; y: number; sx: number; sy: number; moveu: boolean } | null = null;
  private revelando = false;
  private caes?: CaesDaCidade;
  private medalhaEm: number | null = null; // esconderijo da medalha azul
  private solto?: FujaoNaCidade; // o cão que fugiu do quarteirão e o jogador procura
  private mato: { casa: Ponto; img: Phaser.GameObjects.Image }[] = [];
  private carteira!: { moedas: Phaser.GameObjects.Text; patinhas?: Phaser.GameObjects.Text; alerta: Phaser.GameObjects.Container; diversao?: Phaser.GameObjects.Container; festa?: Phaser.GameObjects.Container; cartas?: Phaser.GameObjects.Container; ajudantes?: Phaser.GameObjects.Container; guia?: Phaser.GameObjects.Container };

  constructor() {
    super('mundo');
  }

  init(dados: { editar?: boolean; foto?: boolean; camera?: { x: number; y: number }; diversao?: boolean } = {}) {
    this.abrirDiversao = !!dados.diversao;
    this.modoEdicao = !!dados.editar;
    this.modoFoto = !!dados.foto;
    this.inicioCamera = dados.camera;
    this.g = this.registry.get('game');
    this.camadas = new Map();
    this.icones = [];
    this.mato = [];
    this.caes = undefined;
    this.solto = undefined;
    this.poste = undefined;
    this.botaoPostes = undefined;
    this.medalhaEm = null;
    this.andando = false;
    this.indo = false;
    this.arrasto = null;
    this.revelando = false;
  }

  preload() {
    prepararCamera(this);
    if (this.textures.exists('mundo-chao-verde')) return;
    if (!this.textures.exists('hud-moeda')) preloadAssets(this);
    soltarFundos(this, []);
    const base = 'assets/mundo/';
    // o que a reforma já tirou da cidade não volta: fica fora da memória do celular
    const feitas = Math.min(this.g.state.mundoVisto, this.g.state.reforma.length);
    const sumiu = new Set(REGRAS_CAMADAS.filter((r) => r.ate !== undefined && feitas >= r.ate).map((r) => r.camada));
    for (const n of Object.keys(CAMADAS)) if (!sumiu.has(n)) this.load.image(`mundo-${n}`, `${base}${n}.webp`);
    for (const n of Object.keys(SOLO)) this.load.image(`mundo-${n}`, `${base}${n}.webp`);
    const natal = this.g.festas.placar()?.def.peca === 'arvore-natal';
    for (const n of Object.keys(ARTE_CIDADE)) if (natal || !n.startsWith('natal-')) this.load.image(`mundo-cidade-${n}`, `${base}cidade-${n}.webp`);
    carregarPersonagens(this);
    elenco ??= sortearElenco(Object.keys(FOLHAS), natal);
    const entra = new Set(Object.values(elenco).flat());
    for (const [n, f] of Object.entries(FOLHAS)) if (!this.textures.exists(`mundo-${n}`) && (entra.has(n.replace(/-(desce|sobe)$/, '')) || !/^(carro|pedestre|passeio)-/.test(n))) this.load.spritesheet(`mundo-${n}`, `${base}${n}.webp`, { frameWidth: f.w, frameHeight: f.h });
    for (const n of Object.keys(PECAS_DA_HISTORIA)) this.load.image(`mundo-historia-${n}`, `${base}historia-${n}.webp`);
    for (const n of Object.keys(CHAO)) if (!sumiu.has(n)) this.load.image(`mundo-${n}`, `${base}${n}.webp`);
    for (const n of Object.keys(ARTE_OBJETOS)) if (!this.textures.exists(`mundo-obj-${n}`)) this.load.image(`mundo-obj-${n}`, `${base}obj-${n}.webp`);
    const enfeites = Object.keys(ENFEITES).filter((n) => (n.startsWith('mato') ? !sumiu.has('mato') : natal));
    for (const n of enfeites) if (!this.textures.exists(`mundo-enfeite-${n}`)) this.load.image(`mundo-enfeite-${n}`, `${base}enfeite-${n}.webp`);
    carregarMinigames(this);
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
    this.montarCidade();
    const visto = Math.min(this.g.state.mundoVisto, this.g.state.reforma.length);
    for (const n of camadasVisiveis(visto)) this.porCamada(n);
    this.terreno = new Terreno(this, this.g.construcao, visto >= TAREFAS_REFORMA.length, !this.modoEdicao);
    if (camadasVisiveis(visto).includes('mato')) this.plantarMato();
    if (this.modoEdicao) {
      this.criarEdicao();
      return;
    }
    // a rede cai quando a cidade abre, nunca no meio da inauguração da clínica
    if (this.g.apagao.deveComecar() && !this.modoFoto && !this.g.revelacaoPendente()) {
      this.g.apagao.comecar();
      writeSave(this.g.state);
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
    this.vigiarFuga();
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
    if (this.abrirDiversao) this.time.delayedCall(320, () => abrirDiversao(this));
    this.posteDaVez();
    let fase = this.g.state.apagao.fase;
    const aoVoltar = () => {
      // a cena do apagão acabou: o balão do primeiro poste aparece, ou a cidade acende de vez
      if (fase !== this.g.state.apagao.fase) {
        if (this.g.state.apagao.fase === 'fim') return void this.scene.restart({ camera: { x: this.cameras.main.scrollX, y: this.cameras.main.scrollY } });
        fase = this.g.state.apagao.fase;
        this.posteDaVez();
        this.irAoPoste();
        this.aviso('Toque no poste para consertar!', 2600);
      }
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
    for (const p of this.pecas) p.img.setTint(0x8a86b8);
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
    if (p.lugar) return p.lugar;
    const o = p.objeto ? this.g.construcao.primeiro(p.objeto) : undefined;
    const a = o ? this.terreno.alto(o.id) : ponto(p.ancora);
    // objeto alto no fundo do terreno: o balão desce para não sumir embaixo do topo da tela
    return { x: a.x + (p.desvio ?? 0), y: Math.max(a.y, AREA_CAMERA.y + 330) };
  }

  /** Mostra sozinho o que rendeu enquanto o jogador esteve fora e, uma vez por dia, o presente diário. */
  private oferecerPremio() {
    this.atualizarHud();
    if (this.revelando || this.indo || this.andando || this.arrasto || this.g.revelacaoPendente() || this.registry.get('trocandoTela')) return;
    if (['queda', 'volta'].includes(this.g.state.apagao.fase)) return abrirDiversao(this, 'apagao');
    const pr = this.g.premios;
    if (this.g.state.premios.ausencia.moedas > 0) return abrirPremios(this, 'fora');
    if (temNovidades(this.g)) return abrirDiversao(this, 'novidades');
    if (this.g.minigames.novos().length) return abrirDiversao(this, 'minigamesNovos');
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
      const n = this.add.image(Phaser.Math.Between(-100, W * 2), Phaser.Math.Between(80, H - 120), 'fumaca').setAlpha(0.75).setScale(Phaser.Math.FloatBetween(1.6, 2.6)).setDepth(-9).setScrollFactor(0.35);
      this.tweens.add({ targets: n, x: n.x + 900, duration: Phaser.Math.Between(50000, 80000), repeat: -1, onRepeat: () => (n.x = -300) });
    }
  }

  // =============================================================== a cidade

  /** O chão, os prédios, as árvores e a praça. Só fica ligado o que está na tela: a cidade é bem maior que ela. */
  private montarCidade() {
    this.pecas = [];
    for (const [n, c] of Object.entries(SOLO)) {
      const img = this.add.image(c.x, MAPA_Y + c.y, `mundo-${n}`).setOrigin(0).setDepth(0.5);
      this.guardarPeca(img.setDisplaySize(c.w, c.h));
    }
    for (const p of PREDIOS) {
      const img = this.peca(p.arte, p, p.escala);
      if (p.cor) img.setTint(p.cor);
      if (p.id === 'casa-da-rede') this.casaDaRede = img;
    }
    this.peca('cidade-fonte', CHAFARIZ);
    for (const p of PRACA) this.peca(`obj-${p.obj}`, p, p.escala);
    for (const p of Object.values(POSTES)) this.peca('obj-poste-0', p);
    if (!this.g.festas.placar()?.def.peca) {
      // fora das festas grandes, o lugar da árvore é um canteiro redondo de flores
      this.peca('obj-arvore-0', PALCO_DA_FESTA, 1.15);
      for (let k = 0; k < 7; k++) this.peca('obj-arbusto-0', { x: PALCO_DA_FESTA.x + Math.cos(k * 0.9) * 1.7, y: PALCO_DA_FESTA.y + Math.sin(k * 0.9) * 1.7 }, 0.9);
    }
    this.vista = null;
    this.events.on('update', this.ligarVisiveis, this);
    this.events.once('shutdown', () => this.events.off('update', this.ligarVisiveis, this));
  }

  /** Uma peça da cidade com o pé no ponto `p` do mundo. */
  private peca(arte: string, p: PontoMundo, escala = 1) {
    const a = arte.startsWith('cidade-') ? ARTE_CIDADE[arte.slice(7)] : ARTE_OBJETOS[arte.slice(4)];
    const t = mundoNaTela(p);
    const img = this.add.image(t.x, MAPA_Y + t.y, `mundo-${arte}`).setOrigin(-a.dx / a.w, -a.dy / a.h).setDepth(profundidade(t.y));
    return this.guardarPeca(img.setDisplaySize(a.w * escala, a.h * escala));
  }

  private guardarPeca(img: Phaser.GameObjects.Image) {
    const x = img.x - img.displayWidth * img.originX;
    const y = img.y - img.displayHeight * img.originY;
    this.pecas.push({ img, x0: x, x1: x + img.displayWidth, y0: y, y1: y + img.displayHeight });
    return img;
  }

  private ligarVisiveis() {
    const c = this.cameras.main;
    if (this.vista && Math.abs(this.vista.x - c.scrollX) + Math.abs(this.vista.y - c.scrollY) < FOLGA_VISIVEL / 2) return;
    this.vista = { x: c.scrollX, y: c.scrollY };
    for (const p of this.pecas) p.img.setVisible(p.img !== this.casaDaRede || !this.cidadeAgora().rede ? this.naTela(p) : false);
  }

  private naTela(p: { x0: number; x1: number; y0: number; y1: number }) {
    const { scrollX: x, scrollY: y } = this.cameras.main;
    return p.x1 > x - FOLGA_VISIVEL && p.x0 < x + W + FOLGA_VISIVEL && p.y1 > y - FOLGA_VISIVEL && p.y0 < y + H + FOLGA_VISIVEL;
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
    if (h.rede) por(h.rede); // a Rede comprou a casa da esquina (ligarVisiveis esconde a casa)
    if (h.toldo) por('toldo');
    if (h.reboque) por('reboque');
    if (h.medalhas) {
      const [a, b] = ['praca-0', 'praca-1'].map((n) => this.topoDoPoste(n));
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
    const p = mundoNaTela(POSTES[n]);
    return { x: p.x, y: MAPA_Y + p.y - LAMPADA - 16 };
  }

  // =============================================================== festa da época

  /** Cordões de luzinhas ou bandeirinhas de poste a poste e, em algumas festas, uma peça grande na praça. */
  private enfeitarParaFesta() {
    const f = this.g.festas.placar();
    if (!f) return;
    const { tipo, cores } = f.def.cordao;
    for (const [a, b] of CORDOES) {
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
        if (this.cidadeAgora().apagao || this.g.apagao.escuro) continue; // sem luz no bairro, as lâmpadas ficam apagadas
        // acima da noite, para brilhar no escuro
        const luz = this.add.image(v.x, v.y + 5, 'brilho').setDisplaySize(34, 34).setTint(cor).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: luz, alpha: 0.25, duration: 520, delay: (k % cores.length) * 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
    if (!f.def.peca) return;
    const { x, y } = mundoNaTela(PALCO_DA_FESTA);
    if (f.def.peca === 'arvore-natal') for (const e of NATAL_NA_PRACA) this.peca(`cidade-${e.peca}`, e);
    if (f.def.peca === 'arvore-natal') return this.arvoreDeNatal(x, y, f.enfeites / f.total);
    const peca = this.add.image(x, MAPA_Y + y, f.def.peca).setOrigin(0.5, 0.95).setDepth(profundidade(y));
    peca.setScale(140 / peca.height);
    this.tweens.add({ targets: peca, scaleY: peca.scaleY * 1.07, scaleX: peca.scaleX * 0.98, duration: 240, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.add.image(x, MAPA_Y + y - 60, 'brilho').setDisplaySize(330, 330).setTint(0xff9a3c).setAlpha(0.6).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
  }

  private enfeite(nome: string, x: number, y: number) {
    return this.add.image(x, y, `mundo-enfeite-${nome}`).setOrigin(ENFEITES[nome].x, ENFEITES[nome].y).setScale(1 / ESCALA);
  }

  /** A árvore da praça enche de bolinhas conforme o bairro junta os enfeites (`parte` vai de 0 a 1). */
  private arvoreDeNatal(x: number, y: number, parte: number) {
    const fundo = profundidade(y);
    const arvore = this.enfeite('natal', x, MAPA_Y + y).setDepth(fundo);
    arvore.setScale(arvore.scale * ESCALA_NATAL);
    BOLINHAS_NATAL.slice(0, Math.ceil(BOLINHAS_NATAL.length * Math.min(parte, 1))).forEach((p, k) => {
      const b = this.enfeite(`natal-bola-${(k % 4) + 1}`, x + p.x * ESCALA_NATAL, MAPA_Y + y + p.y * ESCALA_NATAL).setDepth(fundo + 0.1);
      b.setScale(b.scale * ESCALA_NATAL);
      b.setOrigin(0.5, 0.1).setY(b.y - b.displayHeight * (ENFEITES['natal-bola-1'].y - 0.1)); // balança pelo ganchinho
      this.tweens.add({ targets: b, angle: { from: -8, to: 8 }, duration: 1000 + k * 90, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    const estrela = this.add.image(x, MAPA_Y + y - 158 * ESCALA_NATAL, 'brilho').setDisplaySize(130, 130).setTint(0xffe58a).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: estrela, alpha: 0.55, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  // =============================================================== mato alto do terreno abandonado

  private plantarMato() {
    this.mato = MATO.map((m) => {
      const p = telaDaGrade(m.x, m.y);
      const img = this.enfeite(`mato-${m.tipo}`, p.x, p.y).setDepth(this.profundidadeEm(p));
      if (m.espelho) img.setFlipX(true).setOrigin(1 - ENFEITES[`mato-${m.tipo}`].x, img.originY);
      // o vento passa da esquerda para a direita do terreno
      this.tweens.add({ targets: img, angle: { from: -1.6, to: 2.2 }, duration: 1500 + (m.tipo * 130), delay: m.x * 90, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      return { casa: { x: m.x, y: m.y }, img };
    });
  }

  /** Terreno limpo: o mato é cortado, uma touceira depois da outra. */
  private cortarMato() {
    this.mato.forEach(({ img }, k) => {
      this.tweens.killTweensOf(img);
      this.tweens.add({ targets: img, scaleY: 0, alpha: 0, angle: 12, delay: k * 18, duration: 320, ease: 'Quad.In', onComplete: () => img.destroy() });
    });
    this.mato = [];
  }

  // =============================================================== hora, chuva, bichinho perdido e foto

  /** A cidade acompanha o relógio do aparelho: entardecer, noite com os postes acesos e, às vezes, chuva. */
  private climaDaCidade() {
    const agora = Date.now();
    // no apagão do capítulo 7 é sempre noite, e só a clínica tem luz (o gerador do Mestre Jorge)
    const { apagao } = this.cidadeAgora();
    const luz = apagao || this.g.apagao.escuro ? { cor: 0x5a62a8, postes: false } : luzDaHora(new Date(agora).getHours());
    if (apagao) {
      const p = ponto('icone-clinica');
      for (const [lado, alfa] of [[620, 0.55], [300, 0.5]]) this.add.image(p.x, p.y + 200, 'brilho').setDisplaySize(lado, lado * 0.8).setTint(0xffc46a).setAlpha(alfa).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD);
    }
    // Grande Apagão: só os postes já consertados têm luz
    if (this.g.apagao.escuro) for (const c of CONSERTOS.slice(0, this.g.state.apagao.postes)) {
      const l = lampadaDo(c.poste, LAMPADA);
      clarao(this, l.x, l.y, ICONES - 1);
    }
    if (luz) {
      this.add.rectangle(W / 2, H / 2, W, H, luz.cor).setScrollFactor(0).setDepth(ICONES - 2).setBlendMode(Phaser.BlendModes.MULTIPLY);
      if (luz.postes) {
        for (const p of [...Object.values(POSTES), ...PREDIOS.filter((q) => q.id === 'poste')]) {
          const t = mundoNaTela(p);
          const [x, y] = [t.x, MAPA_Y + t.y - LAMPADA];
          this.guardarPeca(this.add.image(x, y, 'brilho').setDisplaySize(210, 210).setTint(0xffd98a).setAlpha(0.75).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD));
          this.guardarPeca(this.add.image(x, y, 'brilho').setDisplaySize(70, 70).setTint(0xfff6d8).setDepth(ICONES - 1).setBlendMode(Phaser.BlendModes.ADD));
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
    const e = mundoNaTela(ESCONDERIJOS[k]);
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

  // =============================================================== o Grande Apagão

  /** Balão em cima do próximo poste, com o que falta para acender. */
  private posteDaVez() {
    this.poste?.destroy();
    this.poste = undefined;
    const ap = this.g.apagao;
    const p = ap.proximo();
    this.botaoPostes?.setVisible(!!p);
    if (!p) return;
    const l = lampadaDo(p.poste, LAMPADA);
    this.poste = balaoDoPoste(this, l.x, l.y - 78, p, ap.s.pontos, () => {
      if (this.arrasto?.moveu || this.indo || this.revelando || this.andando) return;
      this.arrasto = null;
      if (ap.pronto()) return this.acenderPoste();
      const falta = p.meta - ap.s.pontos;
      som('toque');
      this.aviso(falta === 1 ? 'Falta 1 paciente ou minigame vencido!' : `Faltam ${falta} pacientes ou minigames vencidos!`, 2400);
    }).setDepth(ICONES + 60);
  }

  /** Leva a câmera até o poste da vez. */
  private irAoPoste() {
    const p = this.g.apagao.proximo();
    if (!p) return;
    const l = lampadaDo(p.poste, LAMPADA);
    const cam = this.cameras.main;
    const para = this.limite(l.x - W / 2, l.y - H * 0.42);
    const de = { x: cam.scrollX, y: cam.scrollY };
    this.tweens.addCounter({ from: 0, to: 1, duration: 600, ease: 'Sine.InOut', onUpdate: (t) => this.rolar(de.x + (para.x - de.x) * (t.getValue() ?? 0), de.y + (para.y - de.y) * (t.getValue() ?? 0)) });
  }

  private acenderPoste() {
    const r = this.g.apagao.acender();
    if (!r) return;
    writeSave(this.g.state);
    this.revelando = true;
    const l = lampadaDo(r.poste.poste, LAMPADA);
    this.poste?.destroy();
    this.poste = undefined;
    som('festa');
    vibrar(40);
    clarao(this, l.x, l.y, ICONES - 1, true);
    this.add.particles(l.x, l.y, 'faisca', { speed: { min: 120, max: 340 }, scale: { start: 0.5, end: 0 }, lifespan: 700, quantity: 26, emitting: false }).setDepth(ICONES + 50).explode(26);
    this.aviso(r.poste.fala, 2600);
    this.atualizarHud();
    this.time.delayedCall(2600, () => {
      this.revelando = false;
      if (r.premio) return abrirDiversao(this, 'apagao', r.premio);
      this.refazerBotaoDosPostes();
      this.posteDaVez();
      const p = this.g.apagao.proximo();
      if (p) this.aviso(`Agora o ${p.nome[0].toLowerCase()}${p.nome.slice(1)}: 0 de ${p.meta}`, 3000);
    });
  }

  // =============================================================== a fuga surpresa

  /** Esconderijos onde já há outra coisa para achar: o bichinho perdido e a medalha. */
  private esconderijosOcupados() {
    const perdido = this.g.diversao.perdidoDeHoje(ESCONDERIJOS.length);
    return [perdido, this.medalhaEm].filter((k): k is number => k !== null);
  }

  /** De vez em quando um dos cães escapa. Se ele já estava solto quando a cidade abriu, a busca continua. */
  private vigiarFuga() {
    const f = this.g.fugas;
    if (f.fujao) this.procurar(1200);
    this.time.addEvent({
      delay: 1500,
      loop: true,
      callback: () => {
        if (this.solto || this.arrasto || this.andando || this.indo || this.revelando || this.conversa?.active || this.g.revelacaoPendente() || ['queda', 'volta'].includes(this.g.state.apagao.fase)) return;
        const quem = f.tentar(Date.now(), Math.random, this.esconderijosOcupados());
        if (!quem) return;
        writeSave(this.g.state);
        som('vento');
        void this.caes?.cao(quem)?.fugir(CALCADA);
        this.procurar(900);
      },
    });
  }

  /** O fujão aparece no esconderijo, a Fabrine chama por ele e a busca fica no topo da tela. */
  private procurar(espera: number) {
    const f = this.g.fugas;
    const quem = f.fujao!;
    this.solto = new FujaoNaCidade(this, quem, f.s.lugar, () => !this.arrasto?.moveu && !this.indo && !this.revelando, () => this.pegar(), this.contaMedalhas ? 262 : 206);
    this.time.delayedCall(espera, () => {
      if (this.indo || this.revelando || !this.solto) return;
      voz(quem === 'toninho' ? 'cachorro' : 'salsicha');
      this.aviso(FUJOES[quem].fugiu, 2600);
      this.falar(FUJOES[quem].chama);
    });
  }

  /** Tocou nele: ou escapa para outro canto, ou volta para casa com a Fabrine. */
  private pegar() {
    const solto = this.solto;
    const r = this.g.fugas.tocar(Date.now(), Math.random, this.esconderijosOcupados());
    if (!r || !solto) return;
    writeSave(this.g.state);
    if ('correu' in r) {
      this.aviso(Phaser.Utils.Array.GetRandom(FUJOES[solto.quem].correu), 1900);
      solto.correr(r.correu);
      return;
    }
    this.arrasto = null;
    this.revelando = true; // a cidade espera o prêmio fechar
    this.solto = undefined;
    this.aviso(FUJOES[r.quem].achou, 2200);
    solto.achado(() => {
      this.caes?.cao(r.quem)?.voltar(CALCADA);
      abrirDiversao(this, undefined, r.premio);
      this.revelando = false;
    });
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
    g.fillStyle(def.cor, 1).fillTriangle(-20, 34, 20, 34, 0, 64);
    const selo = this.add.circle(38, -36, 21, d.tipo === 'pedido' ? 0xffa62b : 0xff5b7f).setStrokeStyle(4, 0xffffff);
    c.add([g, avatar(this, 0, 0, d.decisao.quem, 100), selo]);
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
    this.medalhaEm = null;
    if (!medalhaEscondida(this.g)) return;
    const pulo = medalhasAchadas(this.g).length;
    // passeia pelos cantos sem cair no lugar do bichinho perdido de hoje
    const ocupado = this.g.diversao.perdidoDeHoje(ESCONDERIJOS.length);
    let k = (pulo * 4 + 2) % ESCONDERIJOS.length;
    if (k === ocupado) k = (k + 1) % ESCONDERIJOS.length;
    // se o cão que fugiu está neste canto, a medalha vai para o outro
    if (this.g.fugas.fujao && this.g.fugas.s.lugar === k) k = (k + 1) % ESCONDERIJOS.length;
    if (k === ocupado) k = (k + 1) % ESCONDERIJOS.length;
    this.medalhaEm = k;
    const e = mundoNaTela(ESCONDERIJOS[k]);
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

  /** O carro prateado da avó, estacionado na vaga em frente à clínica. */
  private carroDaFabrine() {
    if (!this.textures.exists('carro-prata-x-menos')) return;
    const { x, y } = mundoNaTela(VAGAS[0]);
    const img = this.add.image(x, MAPA_Y + y, 'carro-prata-x-menos').setDisplaySize(LADO_CARRO, LADO_CARRO);
    img.setDepth(this.profundidadeEm(img) + ajusteDaFaixa(VAGAS[0].y));
  }

  private porCamada(nome: string, aparecer = false) {
    const c: { x: number; y: number; w: number; h: number; base?: number } | undefined = CAMADAS[nome] ?? CHAO[nome];
    if (!c || this.camadas.has(nome)) return;
    const img = this.add.image(c.x + c.w / 2, MAPA_Y + c.y + c.h, `mundo-${nome}`).setOrigin(0.5, 1);
    const cheia = c.w / img.width; // na publicação as peças da cidade ficam menores que 2x
    img.setScale(cheia);
    // o chão da cidade fica embaixo de tudo (montarCidade), depois o terreno da clínica, depois o resto pela base
    img.setDepth(nome.startsWith('chao-') ? 1 : profundidade(c.base));
    this.camadas.set(nome, img);
    if (nome === 'van') this.tweens.add({ targets: img, y: img.y - 2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (aparecer) {
      img.setAlpha(0).setScale(0.6 * cheia);
      this.tweens.add({ targets: img, alpha: 1, duration: 300 });
      this.tweens.add({ targets: img, scale: cheia, duration: 700, ease: 'Back.Out' });
    }
  }

  private tirarCamada(nome: string) {
    if (nome === 'mato') return this.cortarMato();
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
    for (const [k, f] of Object.entries(FOLHAS)) if (f.quadros > 1 && /^(pedestre-|passeio-|ramiro)/.test(k) && this.textures.exists(`mundo-${k}`)) quadros(k, k.includes('-cao') ? 12 : 10);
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
    sombra(this, this.fabrine, 40, 11);
    this.respirar();
    this.fabrine.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (this.arrasto?.moveu || this.andando || this.indo) return;
      this.acenar();
      this.falar(FALAS[this.g.chapter() - 1]);
    });

    // o mascote e o Toninho cuidam da própria vida pelo terreno; começam perto da casinha ou da porta da clínica pronta
    const pronta = visto >= TAREFAS_REFORMA.length;
    const casinha = this.g.construcao.primeiro('casinha');
    this.caes = new CaesDaCidade(
      this,
      pronta ? this.aoLadoDaPorta() : casinha ? this.g.construcao.frente(casinha) : casaDoPonto('mascote-casinha'),
      () => casasLivres(this.g.construcao, [this.fabCasa, ...this.mato.map((m) => m.casa)]),
      (p) => this.profundidadeEm(p),
      () => !this.arrasto?.moveu,
      this.g.fugas.temToninho(),
      this.g.fugas.fujao,
    );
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
    const c = this.balaoDeFala(f.x, f.y - ALTURA_FABRINE - 26, texto);
    // perto da borda da tela, o balão encosta em vez de cortar o texto
    const v = this.cameras.main.worldView;
    const lado = c.getData('largura') / 2 + 14;
    if (f.x > v.x && f.x < v.right) c.x = Phaser.Math.Clamp(f.x, v.x + lado, v.right - lado);
    this.tweens.add({ targets: c, alpha: 0, delay: 3400, duration: 400, onComplete: () => c.destroy() });
  }

  /** Quem passa na calçada responde ao toque; o balão acompanha a caminhada. */
  private conversar(s: Phaser.GameObjects.Sprite, comCachorro: boolean, falas = frasesDaRua(this.g.chapter(), comCachorro, this.g.historiaCompleta())) {
    if (this.arrasto?.moveu || this.conversa?.active) return;
    som('toque');
    const alto = s.displayHeight + 14;
    const c = this.balaoDeFala(s.x, s.y - alto, Phaser.Utils.Array.GetRandom(falas));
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
    const ps = [...pontosDosMinigames(this.g.chapter()), ...pontosDeInteresse(this.g.estadoMundo())];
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
    if (p.acao === 'minigame') {
      if (p.trancado) return this.aviso(`${p.rotulo} abre no capítulo ${p.abre}!`);
      // os minigames ficam pela cidade, longe do terreno: a Fabrine não atravessa o mapa, a tela só troca
      this.indo = true;
      writeSave(this.g.state);
      return goTo(this, cenaDoMinigame(p.id as MinigameId));
    }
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
          }
          this.terreno.atualizar();
          // na fachada nova, ele corre até a porta e sobe na bola; antes, só sai de cima do que chegou
          if (k >= TAREFAS_REFORMA.length) this.caes?.festejar(this.aoLadoDaPorta());
          else this.caes?.refazer();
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

  // =============================================================== a cidade em movimento

  /** Carros nas avenidas e nas vagas, gente nas calçadas, em volta dos quarteirões e na praça, sem parar. */
  private transito() {
    const pronto = (l: string[] = []) => l.filter((n) => this.textures.exists(`mundo-${n}-desce`) && this.textures.exists(`mundo-${n}-sobe`));
    const [carros, gente, donos, caes] = [pronto(elenco?.carros), pronto(elenco?.gente), pronto(elenco?.donos), pronto(elenco?.caes)];
    const { FloatBetween, Between } = Phaser.Math;
    // sorteia sem repetir até passar por todos: dois carros iguais seguidos chamam a atenção
    const saco = (lista: string[]) => {
      let resto: string[] = [];
      return () => (resto.length ? resto : (resto = Phaser.Utils.Array.Shuffle([...lista]))).pop()!;
    };
    const [carro, pessoa, dono, cao] = [saco(carros), saco(gente), saco(donos), saco(caes)];
    this.andantes = [];
    const alguem = (caminho: PontoMundo[], volta: boolean, d: number, vel: number) => {
      if (donos.length && caes.length && Math.random() < 0.28) this.passear(dono(), cao(), caminho, volta, d, vel);
      else if (gente.length) this.andante(pessoa(), caminho, { volta, d, vel, anda: true });
    };

    // cada faixa da rua tem a sua velocidade, então um carro nunca atravessa o da frente
    if (carros.length) FAIXAS.forEach(({ rota }, k) => {
      const caminho = [rota.ini, rota.fim];
      const vel = 150 + (k % 2) * 25;
      const total = new Percurso(caminho.map(mundoNaTela)).total;
      // a cidade já abre cheia: carros espalhados pela rua inteira
      for (let d = Between(300, 700); d < total; d += Between(520, 1100)) this.andante(carro(), caminho, { d, vel });
      const vem = () => {
        this.andante(carro(), caminho, { vel });
        this.time.delayedCall(Between(3200, 7000), vem);
      };
      this.time.delayedCall(Between(1800, 3500), vem);
    });
    // nas calçadas também: cada lado tem um sentido e um passo só, e ninguém atravessa ninguém
    let ramiro: Andante | undefined;
    CALCADAS.flatMap((c) => [c.vai, c.vem]).forEach((rota, k) => {
      const vel = 44 + (k % 3) * 4;
      const caminho = [rota.ini, rota.fim];
      const total = new Percurso(caminho.map(mundoNaTela)).total;
      // o Ramiro também passa por aqui, e ninguém anda em cima dele
      const dele = k === DO_RAMIRO && this.g.fugas.temToninho() ? total * 0.5 + Between(-260, -120) : null;
      if (dele !== null) ramiro = this.andante('ramiro', caminho, { d: dele, vel, anda: true });
      for (let d = Between(100, 400); d < total; d += Between(330, 620)) if (dele === null || Math.abs(d - dele) > 150) alguem(caminho, false, d, vel);
      const vem = () => {
        if (dele !== null && ramiro?.fim) ramiro = this.andante('ramiro', caminho, { vel, anda: true });
        else alguem(caminho, false, 0, vel);
        this.time.delayedCall(Between(8000, 14000), vem);
      };
      this.time.delayedCall(Between(3000, 8000), vem);
    });
    // em volta dos quarteirões e na praça: dão a volta e continuam
    VOLTAS.forEach((caminho, k) => {
      const total = new Percurso([...caminho, caminho[0]].map(mundoNaTela)).total;
      const n = Math.max(3, Math.round(total / 800));
      for (let i = 0; i < n; i++) alguem(caminho, true, (total * (i + FloatBetween(0.1, 0.7))) / n, 40 + (k % 4) * 3);
    });
    // os vizinhos param nas vagas da rua da clínica
    if (carros.length) for (const v of VAGAS_DOS_VIZINHOS) {
      if (Math.random() > 0.55) continue;
      const nome = `${carro()}-desce`;
      const t = mundoNaTela(v);
      const o = ORIGEM[nome];
      const img = this.add.image(t.x, MAPA_Y + t.y, `mundo-${nome}`).setOrigin(o.x, o.y).setScale(1 / ESCALA).setDepth(profundidade(t.y) + ajusteDaFaixa(v.y));
      this.guardarPeca(img);
      const chao = this.sombraDoCarro();
      chao.setPosition(img.x, img.y).setDepth(img.depth - 0.5);
    }
    this.vista = null;
    const mover = (_: number, ms: number) => {
      for (const a of this.andantes) this.mover(a, (a.vel * Math.min(ms, 100)) / 1000);
      if (this.andantes.some((a) => a.fim)) this.andantes = this.andantes.filter((a) => !a.fim);
    };
    this.events.on('update', mover);
    this.events.once('shutdown', () => this.events.off('update', mover));
  }

  /** Um figurante anda pelo caminho (unidades do mundo) e some no fim, ou dá voltas nele. `desce` põe ele uns px mais perto da câmera. */
  private andante(nome: string, caminho: PontoMundo[], o: { vel: number; d?: number; volta?: boolean; anda?: boolean; desce?: number }): Andante {
    const pontos = o.volta ? [...caminho, caminho[0]] : caminho;
    const percurso = new Percurso(pontos.map(mundoNaTela));
    const s = this.add.sprite(0, 0, `mundo-${nome}-desce`).setScale(1 / ESCALA);
    if (o.anda) s.setInteractive({ useHandCursor: true }).on('pointerup', () => this.conversar(s, nome.startsWith('passeio-'), nome === 'ramiro' ? FALAS_DO_RAMIRO : undefined));
    // um balanço leve do motor
    else this.tweens.add({ targets: s, scaleY: (1 / ESCALA) * 1.015, duration: 180, yoyo: true, repeat: -1 });
    const chao = o.anda ? this.add.ellipse(0, 0, s.displayWidth * 0.55, 10, 0x2b1e38, 0.22) : this.sombraDoCarro();
    const a: Andante = {
      s, chao, nome, percurso, vel: o.vel, d: o.d ?? 0, volta: !!o.volta, anda: !!o.anda, desce: o.desce ?? 0, lado: '', fim: false,
      ajustes: pontos.slice(1).map((p, k) => (p.y === pontos[k].y ? ajusteDaFaixa(p.y) : 0)),
      // só quem passa na frente do terreno da clínica precisa se comparar com os objetos dele
      noTerreno: !o.volta && Math.abs(caminho[0].y) < 4,
    };
    this.andantes.push(a);
    this.mover(a, 0);
    return a;
  }

  private mover(a: Andante, passo: number) {
    a.d += passo;
    const { percurso, s } = a;
    if (a.d >= percurso.total) {
      if (!a.volta) {
        a.fim = true;
        this.tweens.killTweensOf(s);
        s.destroy();
        a.chao.destroy();
        return;
      }
      a.d -= percurso.total;
    }
    const p = percurso.em(a.d);
    const y = MAPA_Y + p.y + a.desce;
    const v = this.cameras.main;
    const visivel = p.x > v.scrollX - 90 && p.x < v.scrollX + W + 90 && y > v.scrollY - 30 && y < v.scrollY + H + 130;
    s.setPosition(p.x, y).setVisible(visivel);
    a.chao.setVisible(visivel);
    if (!visivel) return;
    const lado = `${p.dy > 0 ? 'desce' : 'sobe'}${(p.dx > 0) === p.dy > 0 ? '-espelho' : ''}`;
    if (lado !== a.lado) this.virar(a, lado);
    s.setDepth((a.noTerreno ? this.profundidadeEm(s) : profundidade(y)) + a.ajustes[p.trecho]);
    a.chao.setPosition(s.x, s.y - (a.anda ? 2 : 0)).setDepth(s.depth - 0.5);
  }

  /** Troca a folha quando o caminho muda de direção. As folhas olham para x- (desce) e x+ (sobe); espelhadas, para y- e y+. */
  private virar(a: Andante, lado: string) {
    a.lado = lado;
    const espelho = lado.endsWith('-espelho');
    const chave = `${a.nome}-${lado.replace('-espelho', '')}`;
    const o = ORIGEM[chave] ?? { x: 0.5, y: 1 };
    if (a.anda) a.s.play({ key: chave, startFrame: Phaser.Math.Between(0, FOLHAS[chave].quadros - 1) });
    else a.s.setTexture(`mundo-${chave}`);
    a.s.setFlipX(espelho).setOrigin(espelho ? 1 - o.x : o.x, o.y);
  }

  /** Sombra do tamanho do carro, deitada na rua no sentido dela. */
  private sombraDoCarro() {
    const zero = mundoNaTela({ x: 0, y: 0 });
    const g = this.add.graphics().fillStyle(0x2b1e38, 0.13);
    for (const k of [1, 0.9]) {
      const [c, l] = [(CARRO_NO_CHAO.comprimento / 2) * k, (CARRO_NO_CHAO.largura / 2) * k];
      const cantos = [[-c, -l], [c, -l], [c, l], [-c, l]].map(([x, y]) => mundoNaTela({ x, y }));
      g.fillPoints(cantos.map((p) => new Phaser.Math.Vector2(p.x - zero.x, p.y - zero.y)), true);
    }
    return g;
  }

  /** Uma pessoa com o cachorro na guia: o cachorro vai um pouco à frente, do lado da câmera. */
  private passear(dono: string, cachorro: string, caminho: PontoMundo[], volta: boolean, d: number, vel: number) {
    const pessoa = this.andante(dono, caminho, { volta, d, vel, anda: true });
    const cao = this.andante(cachorro, caminho, { volta, d: d + 16, vel, anda: true, desce: 3 });
    const guia = this.add.graphics();
    /** Ponta da guia na folha que está aparecendo. */
    const ponta = (a: Andante) => {
      const g = GUIA[`${a.nome}-${a.lado.replace('-espelho', '')}`] ?? { x: 0, y: -30 };
      return { x: a.s.x + (a.s.flipX ? -g.x : g.x) / ESCALA, y: a.s.y + g.y / ESCALA };
    };
    const desenhar = () => {
      if (pessoa.fim || cao.fim) {
        guia.destroy();
        this.events.off('update', desenhar);
        return;
      }
      guia.clear();
      if (!pessoa.s.visible || !cao.s.visible) return;
      const [m, c] = [ponta(pessoa), ponta(cao)];
      const meio = { x: (m.x + c.x) / 2, y: Math.max(m.y, c.y) + 6 };
      guia.lineStyle(2, 0xd2335f, 1);
      new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(m.x, m.y), new Phaser.Math.Vector2(meio.x, meio.y), new Phaser.Math.Vector2(c.x, c.y)).draw(guia, 12);
      guia.setDepth(Math.max(pessoa.s.depth, cao.s.depth) + 0.1);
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
    this.lugarDosPostes = 222 + 128 * (Number(!!f) + Number(!!cartas) + Number(!!guia));
    this.refazerBotaoDosPostes();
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

  private lugarDosPostes = 222;
  /** Durante o apagão, o canto mostra quantos postes já acenderam; tocar leva ao próximo. */
  private refazerBotaoDosPostes() {
    this.botaoPostes?.destroy();
    this.botaoPostes = undefined;
    if (!this.g.apagao.escuro) return;
    const { botao, alerta } = botaoConserto(this, 64, this.lugarDosPostes, `Luz ${this.g.state.apagao.postes}/${CONSERTOS.length}`, () => {
      if (this.arrasto?.moveu || this.andando || this.indo || this.revelando) return;
      som('toque');
      this.arrasto = null;
      this.irAoPoste();
    });
    alerta.setVisible(this.g.apagao.pronto());
    this.botaoPostes = botao.setScrollFactor(0).setDepth(ICONES + 100);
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
    return limitarCamera(x, y, { ...AREA_CAMERA, y: MAPA_Y + AREA_CAMERA.y, h: Math.min(MAPA.y + MAPA.h - AREA_CAMERA.y, Math.max(AREA_CAMERA.h, H)) }, W, H);
  }

  rolar(x: number, y: number) {
    const l = this.limite(x, y);
    this.cameras.main.setScroll(l.x, l.y);
  }

  /** Arrastar o mapa. Ao soltar, ele ainda desliza um pouco: a cidade é grande. */
  private arrastar() {
    let vel = { x: 0, y: 0 }; // px por milissegundo
    let ultimo = { x: 0, y: 0, t: 0 };
    const parar = () => void (vel = { x: 0, y: 0 });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const t = toque(p);
      const cam = this.cameras.main;
      parar();
      ultimo = { ...t, t: this.time.now };
      this.arrasto = { x: t.x, y: t.y, sx: cam.scrollX, sy: cam.scrollY, moveu: false };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.arrasto || !p.isDown || this.revelando) return;
      const t = toque(p);
      const dx = t.x - this.arrasto.x;
      const dy = t.y - this.arrasto.y;
      if (Math.hypot(dx, dy) > 12) this.arrasto.moveu = true;
      if (!this.arrasto.moveu) return;
      this.rolar(this.arrasto.sx - dx, this.arrasto.sy - dy);
      const ms = Math.max(this.time.now - ultimo.t, 8);
      vel = { x: vel.x * 0.5 + ((ultimo.x - t.x) / ms) * 0.5, y: vel.y * 0.5 + ((ultimo.y - t.y) / ms) * 0.5 };
      ultimo = { ...t, t: this.time.now };
    });
    // o "moveu" vale até o fim deste toque (os objetos leem no pointerup)
    this.input.on('pointerup', () => {
      if (!this.arrasto?.moveu || this.time.now - ultimo.t > 90) parar(); // parou o dedo antes de soltar
      this.time.delayedCall(0, () => (this.arrasto = null));
    });
    const deslizar = (_: number, ms: number) => {
      if (this.arrasto || (!vel.x && !vel.y)) return;
      if (this.revelando || this.andando || this.indo) return parar();
      const cam = this.cameras.main;
      this.rolar(cam.scrollX + vel.x * ms, cam.scrollY + vel.y * ms);
      const freio = Math.exp(-ms / 260);
      vel = { x: vel.x * freio, y: vel.y * freio };
      if (Math.hypot(vel.x, vel.y) < 0.03) parar();
    };
    this.events.on('update', deslizar);
    this.events.once('shutdown', () => this.events.off('update', deslizar));
  }

  private aviso(msg: string, ms = 1300) {
    const c = this.add.container(W / 2, H - 150).setDepth(ICONES + 200).setScrollFactor(0);
    const t = outlinedText(this, 0, 0, msg, 26, '#ffffff', TXT.contorno);
    const g = this.add.graphics();
    g.fillStyle(COR.texto, 0.85).fillRoundedRect(-t.width / 2 - 24, -30, t.width + 48, 60, 30);
    c.add([g, t]).setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, y: c.y - 40, delay: ms, duration: 350, onComplete: () => c.destroy() });
  }
}
