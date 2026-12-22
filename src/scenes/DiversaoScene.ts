// Central de jogos: abre por cima do mapa ou do tabuleiro (que ficam pausados embaixo).
// Jogos rápidos pagos com ingressos, desafios do dia e da semana, lojinha e coisas da clínica.
// Regras em src/core/Diversao.ts; conteúdo em src/data/diversao.ts.
import * as Phaser from 'phaser';
import { faltaDaSemana } from '../core/dia';
import { carteirinha } from '../core/carreira';
import type { Dica, PainelDiversao } from '../core/Diversao';
import type { Game } from '../core/Game';
import type { Plantao } from '../core/plantao';
import { etapaAberta, etapaAtual, etapaCheia, passoFeito, passoPego, pegarEtapaDoGuia, pegarPasso } from '../core/guia';
import { ENXOVAL, familiaCerta } from '../core/adocao';
import { decisaoNaRua, escolher, ouvirVolta, podePagar } from '../core/decisoes';
import { listaDeNovidades, verNovidades } from '../core/novidades';
import { medalhasAchadas, medalhasDoBairro } from '../core/medalhas';
import { guardarProntuario, prontuarios, type Prontuario } from '../core/prontuarios';
import { writeSave } from '../core/save';
import type { OrderItem } from '../core/types';
import { itemDef, itemSprite } from '../data/chains';
import { FASES } from '../data/combina';
import {
  BINGO, CHARME, INGREDIENTES, LADEIRA, MEMORIA, MUTIRAO, PASSEIOS, PESCA, PLANTAO, PREMIO_FASE_DO_DIA, PREMIO_PESCA_COMPLETA, TEMAS, VAN,
} from '../data/diversao';
import { cenaDoMinigame, MINIGAMES, minigamesDoCapitulo } from '../data/minigames';
import { carregarMinigames } from './minigames/base';
import { ADOCOES, PREMIO_ADOCAO, type AdocaoDef } from '../data/adocao';
import { AJUDANTES, PRECO_AJUDANTE } from '../data/ajudantes';
import { CARTAS, type CartaDef } from '../data/cartas';
import { FESTA } from '../data/festas';
import { GUIA_DA_CLINICA, type PassoDoGuia } from '../data/guia';
import { type PersonagemId, CENAS, PERSONAGENS, type CenaDef } from '../data/historia';
import { PATIENTS } from '../data/patients';
import type { Premio } from '../data/premios';
import { DECISOES, PREMIO_TODAS_AS_DECISOES, type CaminhoDef } from '../data/decisoes';
import { MEDALHAS, TOTAL_DE_MEDALHAS } from '../data/medalhas';
import { NOTAS, PATINHAS_DO_PRONTUARIO } from '../data/prontuarios';
import { boasVindas } from '../ui/boasVindas';
import { tocarCena } from '../ui/dialogo';
import { confettiFx, floatText } from '../ui/fx';
import { button, closeButton, FONT, goTo, hudPill, mostrarMoedas, outlinedText, plainText, popupFrame, ribbon, type Popup } from '../ui/kit';
import { pedirFundos } from '../ui/fundos';
import { COR, TXT } from '../ui/paleta';
import { encaixada, fileiraDePremio, mostrarGanho, partesDoPremio } from '../ui/premio';
import { barra, botao, caixa, prazo, visto } from '../ui/quadros';
import { som, vibrar } from '../ui/som';
import { ALTURA, cobrir, FOLGA, H, prepararCamera, W } from '../ui/tela';

const QUADROS: { id: PainelDiversao; nome: string; icone: string }[] = [
  { id: 'minigames', nome: 'Minigames', icone: 'mg-esponja' },
  { id: 'cavar', nome: 'Escavação', icone: 'pa' },
  { id: 'receita', nome: 'Receita secreta', icone: 'remedios-5' },
  { id: 'plantao', nome: 'Plantão', icone: 'plantao' },
  { id: 'pesca', nome: 'Pescaria', icone: 'combina-peixe' },
  { id: 'memoria', nome: 'Memória do dia', icone: 'memoria' },
  { id: 'pergunta', nome: 'Pergunta do dia', icone: 'pergunta' },
  { id: 'fasedodia', nome: 'Fase do dia', icone: 'combina-novelo' },
  { id: 'ladeira', nome: 'Ladeira', icone: 'hud-bandeira' },
  { id: 'bingo', nome: 'Bingo', icone: 'bingo' },
  { id: 'van', nome: 'Van de doações', icone: 'fig-van' },
  { id: 'adocao', nome: 'Adoção', icone: 'adocao' },
  { id: 'mutirao', nome: 'Mutirão', icone: 'lurdes-rosto' },
  { id: 'lojinha', nome: 'Lojinha do Téo', icone: 'teo-rosto' },
  { id: 'passeio', nome: 'Passeio', icone: 'fig-mascote-bola' },
  { id: 'charme', nome: 'Charme', icone: 'hud-estrela' },
  { id: 'temas', nome: 'Tabuleiros', icone: 'paleta' },
  { id: 'historias', nome: 'Histórias', icone: 'livro' },
  { id: 'prontuarios', nome: 'Prontuários', icone: 'prontuario' },
  { id: 'foto', nome: 'Foto da clínica', icone: 'foto' },
];

const COR_DICA: Record<Dica, number> = { certo: 0x7ed957, lugar: 0xffd23f, nao: 0xc9bdd6 };

/** Abre a central por cima de `de`, que fica pausada e recebe o evento "resume" ao voltar. Com `achado`, só mostra esse prêmio e volta (ou segue para o painel, se vierem os dois). */
export function abrirDiversao(de: Phaser.Scene, painel?: PainelDiversao, achado?: Premio) {
  if (de.scene.isActive('diversao')) return;
  de.scene.launch('diversao', { de: de.scene.key, painel, achado });
  de.scene.bringToTop('diversao');
  de.scene.pause();
}

export class DiversaoScene extends Phaser.Scene {
  /** Aba aberta na lista de minigames. */
  private abaFisio = false;
  private g!: Game;
  private de = 'mundo';
  private painel?: PainelDiversao;
  private achado?: Premio;
  private grade!: Phaser.GameObjects.Container;
  private carteira!: { moedas: Phaser.GameObjects.Text; energia: Phaser.GameObjects.Text; ingressos: Phaser.GameObjects.Text };
  private pagina = 0;

  constructor() {
    super('diversao');
  }

  init(d: { de: string; painel?: PainelDiversao; achado?: Premio }) {
    this.g = this.registry.get('game');
    this.de = d.de;
    this.painel = d.painel;
    this.achado = d.achado;
    this.pagina = 0;
  }

  preload() {
    pedirFundos(this, ['fundo-parque', 'fundo-hidro']);
    carregarMinigames(this);
  }

  create() {
    prepararCamera(this);
    this.scene.bringToTop();
    this.cameras.main.fadeIn(180, 26, 15, 46);
    const direto = this.painel ?? this.achado;
    this.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, direto ? 0.55 : 1).setInteractive();
    if (!direto) {
      cobrir(this.add.image(0, 0, this.textures.exists('fundo-parque') ? 'fundo-parque' : 'fundo-bairro'));
      const veu = this.add.graphics();
      veu.fillGradientStyle(COR.noite, COR.noite, COR.noite, COR.noite, 0.3, 0.3, 0.72, 0.72).fillRect(0, -FOLGA, W, ALTURA);
    }
    this.grade = this.add.container(0, 0);
    const conta = (x: number, w: number, icone: string) => {
      hudPill(this, x, 52, w);
      encaixada(this, x + 4, 52, icone, 58);
      return outlinedText(this, x + w / 2 + 14, 52, '', 27, TXT.texto, '#ffffff');
    };
    this.carteira = { moedas: conta(40, 140, 'hud-moeda'), energia: conta(214, 126, 'hud-energia'), ingressos: conta(374, 116, 'ingresso') };
    if (this.achado && this.painel) mostrarGanho(this, this.achado, 'Coleção completa!', () => this.abrir(this.painel!));
    else if (this.achado) mostrarGanho(this, this.achado, 'Você me achou!', () => this.sair());
    else if (this.painel) this.abrir(this.painel);
    else {
      closeButton(this, W - 52, 56, () => this.sair());
      const f = this.add.container(W / 2, 138);
      f.add([ribbon(this, 420, 74, COR.roxo, COR.roxoBorda), outlinedText(this, 0, -2, 'Diversão', 44, TXT.dourado, TXT.roxoEscuro)]);
      this.montarGrade();
      const b = botao(this, 566, 52, 130, 62, '     Prêmios', true, () => {
        writeSave(this.g.state);
        this.scene.start('premios', { de: this.de });
      }, 18);
      b.add(this.add.image(-44, -3, 'tile-presente').setDisplaySize(32, 32));
      boasVindas(this, this.g, 'diversao');
    }
    this.atualizar();
  }

  private sair() {
    writeSave(this.g.state);
    this.scene.resume(this.de);
    this.scene.stop();
  }

  /** Vai para outra tela, fechando também a que ficou pausada embaixo. */
  private irPara(tela: string, dados?: object) {
    writeSave(this.g.state);
    if (this.registry.get('trocandoTela')) return;
    this.scene.stop(this.de);
    goTo(this, tela, dados);
  }

  private atualizar() {
    mostrarMoedas(this.carteira.moedas, this.g.state.coins, 86);
    this.carteira.energia.setText(String(this.g.state.energy));
    this.carteira.ingressos.setText(String(this.g.state.diversao.ingressos));
  }

  // =============================================================== grade

  private montarGrade() {
    this.grade.removeAll(true);
    const hoje = this.g.diversao.hoje();
    const faixa = this.add.container(W / 2, 222);
    faixa.add(caixa(this, 0, 0, 640, 66, 0xfff1b8, 0xffb020, 26));
    faixa.add(encaixada(this, -282, -2, hoje.icone, 48));
    faixa.add(this.add.text(-244, -13, hoje.nome, { fontFamily: FONT, fontSize: '22px', color: '#8a4a00', fontStyle: 'bold' }).setOrigin(0, 0.5));
    faixa.add(this.add.text(-244, 14, hoje.texto, { fontFamily: FONT, fontSize: '18px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0, 0.5));
    this.grade.add(faixa);
    const pend = this.g.diversao.pendentes();
    const lw = 208;
    const lh = 130;
    QUADROS.forEach((q, k) => {
      const trava = this.trava(q.id);
      const c = this.add.container(W / 2 + ((k % 3) - 1) * (lw + 12), 334 + Math.floor(k / 3) * (lh + 11));
      const tem = !trava && pend.includes(q.id);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.3).fillRoundedRect(-lw / 2, -lh / 2 + 7, lw, lh, 26);
      g.fillStyle(tem ? 0xc98a12 : trava ? 0x7d7390 : COR.roxoBorda, 1).fillRoundedRect(-lw / 2, -lh / 2 + 4, lw, lh, 26);
      g.fillStyle(tem ? 0xffd23f : trava ? 0xaaa0b9 : COR.roxo, 1).fillRoundedRect(-lw / 2, -lh / 2, lw, lh, 26);
      g.fillStyle(trava ? 0xe1dbe9 : 0xfff8ec, 1).fillRoundedRect(-lw / 2 + 7, -lh / 2 + 7, lw - 14, lh - 14, 20);
      const ic = encaixada(this, 0, -25, q.icone, 60);
      if (trava) ic.setTint(0x8a8398);
      const nome = plainText(this, 0, 20, q.nome, 21, TXT.roxoEscuro);
      nome.setScale(Math.min(1, (lw - 24) / nome.width));
      const resumo = plainText(this, 0, 44, trava ?? this.resumo(q.id), 17, TXT.suave);
      resumo.setScale(Math.min(1, (lw - 24) / resumo.width));
      c.add([g, ic, nome, resumo]);
      if (tem) {
        this.tweens.add({ targets: ic, angle: { from: -6, to: 6 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        const a = this.add.graphics();
        a.fillStyle(0xffffff, 1).fillCircle(lw / 2 - 14, -lh / 2 + 12, 18).fillStyle(0xd7263d, 1).fillCircle(lw / 2 - 14, -lh / 2 + 12, 14);
        c.add([a, outlinedText(this, lw / 2 - 14, -lh / 2 + 11, '!', 22, '#ffffff', '#8a1020')]);
      }
      c.setSize(lw, lh).setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => c.setScale(0.96));
      c.on('pointerout', () => c.setScale(1));
      c.on('pointerup', () => {
        c.setScale(1);
        som(trava ? 'erro' : 'toque');
        if (!trava) this.abrir(q.id);
      });
      this.grade.add(c);
    });
  }

  /** O que falta para o quadro abrir, ou null se já está aberto. */
  private trava(id: PainelDiversao): string | null {
    const d = this.g.diversao;
    if (id === 'bingo' && !d.bingoLiberado()) return `Abre no nível ${BINGO.desdeNivel}`;
    if (id === 'van' && !d.vanLiberada()) return `Abre no capítulo ${VAN.desdeCapitulo}`;
    if (id === 'adocao' && !this.g.adocao.aberta()) return `Abre no capítulo ${ADOCOES[0].desdeCapitulo}`;
    if (id === 'pesca' && !d.podePescar()) return 'Abre com a piscina';
    if ((id === 'ladeira' || id === 'fasedodia' || id === 'charme') && !this.g.state.clinicaComprada) return 'Abre no capítulo 3';
    return null;
  }

  /** Linha curta com a situação de cada quadro. */
  private resumo(id: PainelDiversao): string {
    const d = this.g.diversao;
    const s = this.g.state.diversao;
    switch (id) {
      case 'minigames': return `${MINIGAMES.filter((m) => this.g.minigames.aberto(m)).length} na cidade`;
      case 'cavar': return `Canteiro ${s.cavar.nivel + 1}`;
      case 'receita': return s.receita.tentativas.length ? `${s.receita.tentativas.length} tentativas` : 'Receita nova';
      case 'plantao': return s.plantao.recorde ? `Recorde: ${s.plantao.recorde}` : 'Jogo novo';
      case 'pesca': return `${Object.keys(s.pesca).length} de ${PESCA.length} achados`;
      case 'memoria': return d.podeMemoria() ? 'Esperando você' : 'Volta amanhã';
      case 'pergunta': return d.podeResponder() ? 'Esperando você' : 'Volta amanhã';
      case 'fasedodia': return d.podeFaseDoDia() ? 'Prêmio de hoje' : 'Vencida!';
      case 'ladeira': return s.ladeira.ativa ? `${s.ladeira.passo} de ${LADEIRA.vitorias} vitórias` : 'Comece a subir';
      case 'bingo': return `${d.bingo().feitos.length} de ${BINGO.lado ** 2}`;
      case 'van': {
        const v = d.van();
        return v ? `${v.feitos.length} de ${VAN.caixas} caixas` : `Volta em ${prazo(s.van.voltaEm - Date.now())}`;
      }
      case 'mutirao': return `${d.placarDoMutirao().total} de ${MUTIRAO.meta}`;
      case 'lojinha': return `${d.ofertas().filter((o) => !o.comprada).length} ofertas`;
      case 'passeio': return !s.passeio ? 'Pronto para sair' : d.voltouDoPasseio() ? 'Voltou!' : prazo(s.passeio.ate - Date.now());
      case 'charme': return `${d.charme().nivel} ${d.charme().nivel === 1 ? 'estrela' : 'estrelas'}`;
      case 'temas': return d.tema().nome;
      case 'historias': return `${this.cenasVistas().length} cenas`;
      case 'adocao': return this.g.adocao.atual() ? `${this.g.adocao.atual()!.nome} espera você` : `${this.g.adocao.adotados().length} com família`;
      case 'prontuarios': {
        const n = prontuarios(this.g).length;
        return n === 1 ? '1 paciente' : `${n} pacientes`;
      }
      case 'foto': return 'Sorria!';
      case 'festa': case 'carteirinha': case 'cartas': case 'ajudantes': case 'guia': case 'medalhas': case 'decisao': case 'novidades': case 'minigamesNovos': return ''; // têm o próprio botão na cidade
    }
  }

  private abrir(id: PainelDiversao) {
    const telas: Record<PainelDiversao, () => void> = {
      minigames: () => this.telaMinigames(),
      cavar: () => this.telaCavar(),
      receita: () => this.telaReceita(),
      pesca: () => this.telaPesca(),
      memoria: () => this.telaMemoria(),
      pergunta: () => this.telaPergunta(),
      fasedodia: () => this.telaFaseDoDia(),
      ladeira: () => this.telaLadeira(),
      bingo: () => this.telaBingo(),
      van: () => this.telaVan(),
      mutirao: () => this.telaMutirao(),
      lojinha: () => this.telaLojinha(),
      passeio: () => this.telaPasseio(),
      charme: () => this.telaCharme(),
      temas: () => this.telaTemas(),
      historias: () => this.telaHistorias(),
      foto: () => this.irPara('mundo', { foto: true }),
      festa: () => this.telaFesta(),
      carteirinha: () => this.telaCarteirinha(),
      cartas: () => this.telaCartas(),
      plantao: () => this.telaPlantao(),
      ajudantes: () => this.telaAjudantes(),
      prontuarios: () => this.telaProntuarios(),
      guia: () => this.telaGuia(),
      adocao: () => this.telaAdocao(),
      medalhas: () => this.telaMedalhas(),
      decisao: () => this.telaDecisao(),
      novidades: () => this.telaNovidades(),
      minigamesNovos: () => this.telaMinigamesNovos(),
    };
    telas[id]();
  }

  private quadro(titulo: string, h: number, cy = 670): Popup {
    return popupFrame(this, titulo, 680, h, () => (this.painel ? this.sair() : this.montarGrade()), { cy });
  }

  /** Troca o painel por ele mesmo, já com os números novos (sem a animação de entrada). */
  private refazer(p: Popup, tela: () => void) {
    p.layer.destroy();
    tela();
    const novo = this.children.list.at(-1) as Phaser.GameObjects.Container;
    const card = novo.list[1] as Phaser.GameObjects.Container;
    this.tweens.killTweensOf(card);
    card.setScale(1);
  }

  /** Mostra o que chegou, salva e redesenha o painel. */
  private ganhou(premio: Premio, p: Popup, tela: () => void, titulo?: string) {
    writeSave(this.g.state);
    this.atualizar();
    mostrarGanho(this, premio, titulo, () => this.refazer(p, tela));
  }

  /** Saldo de ingressos e de onde eles vêm, no pé dos jogos rápidos. */
  private rodapeDeIngressos(p: Popup, y: number) {
    const n = this.g.state.diversao.ingressos;
    p.card.add([encaixada(this, -230, y, 'ingresso', 54), outlinedText(this, -178, y, String(n), 30, TXT.texto, '#ffffff')]);
    p.card.add(plainText(this, 66, y, n ? 'Atenda pacientes e vença fases para ganhar mais ingressos.' : 'Acabaram! Cada paciente atendido rende ingressos.', 19, TXT.suave, 400));
  }

  private semIngresso(x: number, y: number) {
    som('erro');
    floatText(this, x, y, 'Sem ingressos!', '#ffb3c0', 260);
  }

  // --------------------------------------------------------------- minigames da cidade

  /** Todos os minigames numa tela só, para quem não quer procurar no mapa. */
  private telaMinigames() {
    const lista = MINIGAMES.filter((m) => !!m.fisio === this.abaFisio);
    const linhas = Math.ceil(lista.length / 3);
    const alto = 270 + linhas * 200;
    const p = this.quadro('Minigames', alto);
    p.card.add(plainText(this, 0, -alto / 2 + 78, 'A primeira vitória do dia em cada um rende um extra.', 22, TXT.roxoEscuro, 600));
    for (const [x, nome, fisio] of [[-154, 'Pela cidade', false], [154, 'Fisioterapia', true]] as const) {
      const aqui = fisio === this.abaFisio;
      p.card.add(button(this, x, -alto / 2 + 138, 292, 66, nome, aqui ? COR.roxo : 0xb9a8cf, aqui ? COR.roxoEscuro : 0x8e7ca3, () => {
        if (aqui) return;
        this.abaFisio = fisio;
        this.refazer(p, () => this.telaMinigames());
      }, 25));
    }
    lista.forEach((m, k) => {
      const aberto = this.g.minigames.aberto(m);
      const s = this.g.minigames.progresso(m.id);
      const c = this.add.container(((k % 3) - 1) * 206, -alto / 2 + 282 + Math.floor(k / 3) * 200);
      c.add(caixa(this, 0, 0, 194, 188, aberto ? 0xf3e7fe : 0xe1dbe9, aberto ? 0xcdb8e6 : 0xb9b0c6, 26));
      const ic = encaixada(this, 0, -30, m.icone, 92);
      if (!aberto) ic.setTint(0x8a8398);
      const nome = plainText(this, 0, 38, m.nome, 20, TXT.roxoEscuro);
      nome.setScale(Math.min(1, 176 / nome.width));
      const linha = !aberto ? `Abre no capítulo ${m.desdeCapitulo}` : m.recorde ? (s.recorde ? `Recorde: ${s.recorde}` : 'Jogo novo') : `Fase ${s.nivel}`;
      const sub = plainText(this, 0, 66, linha, 17, TXT.suave);
      sub.setScale(Math.min(1, 176 / sub.width));
      c.add([ic, nome, sub]);
      if (aberto && this.g.minigames.temExtra(m.id)) c.add(encaixada(this, 72, -68, 'ingresso', 40));
      c.setSize(194, 188).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        som(aberto ? 'toque' : 'erro');
        if (aberto) this.irPara(cenaDoMinigame(m.id));
      });
      p.card.add(c);
    });
  }

  // --------------------------------------------------------------- escavação

  private telaCavar() {
    const p = this.quadro('Escavação', 960);
    const { card } = p;
    const { def, tesouros, abertas } = this.g.diversao.canteiro();
    const n = def.lado;
    const cel = Math.floor(520 / n);
    const x0 = -(cel * n) / 2;
    const y0 = -336;
    card.add(plainText(this, 0, -382, 'O mascote enterrou os brinquedos. Cave para achar todos!', 23, TXT.roxoEscuro, 600));
    // terra, brinquedos e, por cima, a grama das casas fechadas
    const terra = this.add.graphics();
    terra.fillStyle(0x5a9a3c, 1).fillRoundedRect(x0 - 12, y0 - 12, cel * n + 24, cel * n + 28, 22);
    for (let i = 0; i < n * n; i++) {
      const [x, y] = [x0 + (i % n) * cel, y0 + Math.floor(i / n) * cel];
      terra.fillStyle(0x7a4a26, 1).fillRoundedRect(x + 2, y + 2, cel - 4, cel - 4, 14);
      terra.fillStyle(0xa06a3c, 1).fillRoundedRect(x + 7, y + 9, cel - 14, cel - 16, 12);
    }
    card.add(terra);
    for (const t of tesouros) {
      const img = this.add.image(x0 + (t.x + t.w / 2) * cel, y0 + (t.y + t.h / 2) * cel, t.textura);
      const [w, h] = [t.w * cel - 14, t.h * cel - 14];
      // brinquedo comprido fica atravessado; os quadrados só crescem
      img.setScale(Math.min(Math.max(w, h) / img.width, (Math.min(w, h) * 1.25) / img.height));
      if (t.h > t.w) img.setAngle(90);
      card.add(img);
      if (t.achado) this.tweens.add({ targets: img, angle: img.angle + 5, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    let ocupado = false;
    for (let i = 0; i < n * n; i++) {
      if (abertas.includes(i)) continue;
      const cx = x0 + (i % n) * cel + cel / 2;
      const cy = y0 + Math.floor(i / n) * cel + cel / 2;
      const c = this.add.container(cx, cy);
      const g = this.add.graphics();
      g.fillStyle(0x5a9a3c, 1).fillRect(-cel / 2, -cel / 2, cel, cel); // sem fresta: nada de espiar o brinquedo
      g.fillStyle(0x3f7d2a, 1).fillRoundedRect(-cel / 2 + 2, -cel / 2 + 5, cel - 4, cel - 5, 14);
      g.fillStyle((i + Math.floor(i / n)) % 2 ? 0x86cf5a : 0x78c24d, 1).fillRoundedRect(-cel / 2 + 2, -cel / 2 + 2, cel - 4, cel - 8, 14);
      g.lineStyle(4, 0x5fa53a, 1);
      for (const [dx, dy] of [[-0.2, 0.05], [0.18, -0.12], [0.05, 0.22]]) g.lineBetween(dx * cel, dy * cel, dx * cel - 6, dy * cel - 13).lineBetween(dx * cel, dy * cel, dx * cel + 6, dy * cel - 13);
      c.add(g).setSize(cel, cel).setInteractive({ useHandCursor: true });
      c.on('pointerup', () => {
        if (ocupado) return;
        const r = this.g.diversao.cavar(i);
        if (!r) return this.semIngresso(W / 2 + cx, 670 + cy);
        ocupado = true;
        writeSave(this.g.state);
        this.atualizar();
        const pa = this.add.image(W / 2 + cx + 40, 670 + cy - 60, 'pa').setDisplaySize(110, 110).setDepth(250).setAngle(-30);
        this.tweens.add({ targets: pa, x: W / 2 + cx, y: 670 + cy, angle: 25, duration: 190, ease: 'Quad.In', onComplete: () => pa.destroy() });
        this.time.delayedCall(190, () => {
          som(r.achou ? 'premio' : 'toque');
          vibrar(15);
          this.torroes(W / 2 + cx, 670 + cy);
          this.tweens.add({ targets: c, scale: 0, angle: 40, duration: 160 });
        });
        this.time.delayedCall(480, () => (r.premio ? this.ganhou(r.premio, p, () => this.telaCavar(), 'Achou tudo!') : this.refazer(p, () => this.telaCavar())));
      });
      card.add(c);
    }
    // o que falta achar e o prêmio
    const yy = 278;
    card.add(caixa(this, 0, yy, 600, 128, 0xf3e7fe, 0xcdb8e6, 24));
    tesouros.forEach((t, k) => {
      const x = -254 + k * 78;
      const ic = encaixada(this, x, yy - 4, t.textura, 60);
      if (!t.achado) ic.setTint(0x5a4a78).setTintMode(Phaser.TintModes.FILL).setAlpha(0.4);
      card.add(ic);
      if (t.achado) card.add(visto(this, x + 22, yy + 22, 13));
    });
    card.add(fileiraDePremio(this, 200, yy - 12, def.premio, 58, 90));
    this.rodapeDeIngressos(p, 384);
  }

  private torroes(x: number, y: number) {
    for (let k = 0; k < 9; k++) {
      const t = this.add.circle(x, y, Phaser.Math.Between(5, 11), k % 3 ? 0x7a4a26 : 0x86cf5a).setDepth(251);
      const a = Phaser.Math.FloatBetween(-Math.PI, 0);
      const d = Phaser.Math.Between(50, 110);
      this.tweens.add({ targets: t, x: x + Math.cos(a) * d, y: { value: y + Math.sin(a) * d + 60, ease: 'Back.In' }, alpha: 0, duration: 420, onComplete: () => t.destroy() });
    }
  }

  // --------------------------------------------------------------- receita secreta

  private escolha: number[] = [];

  private telaReceita() {
    const p = this.quadro('Receita secreta', 1000);
    const { card } = p;
    const d = this.g.diversao;
    const vagas = d.vagasDaReceita();
    const tent = this.g.state.diversao.receita.tentativas;
    const lado = 90;
    const px = (k: number, n: number, passo: number) => (k - (n - 1) / 2) * passo;
    card.add(plainText(this, 0, -404, 'Descubra a mistura da vovó: quais ingredientes e em que ordem?', 22, TXT.roxoEscuro, 600));
    // legenda
    ([['certo', 'no lugar certo'], ['lugar', 'em outro lugar'], ['nao', 'não vai na receita']] as [Dica, string][]).forEach(([k, txt], i) => {
      const x = -262 + [0, 180, 356][i];
      const g = this.add.graphics();
      g.fillStyle(0x8e7ca3, 1).fillCircle(x, -356, 12).fillStyle(COR_DICA[k], 1).fillCircle(x, -356, 10);
      card.add([g, this.add.text(x + 20, -356, txt, { fontFamily: FONT, fontSize: '18px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5)]);
    });
    // últimas tentativas, a mais nova embaixo
    const linhas = tent.slice(-4);
    for (let l = 0; l < 4; l++) {
      const y = -296 + l * (lado + 6);
      const t = linhas[l];
      const dicas = t && d.dicas(t);
      for (let k = 0; k < vagas; k++) {
        const x = px(k, vagas, lado + 14);
        card.add(caixa(this, x, y, lado, lado - 6, dicas ? COR_DICA[dicas[k]] : 0xf3e7fe, dicas ? 0x8e7ca3 : 0xe0d2f0, 20));
        if (t) card.add(encaixada(this, x, y - 1, INGREDIENTES[t[k]], 72));
      }
    }
    // montagem da vez
    if (this.escolha.length > vagas) this.escolha = [];
    const ym = 120;
    card.add(caixa(this, 0, ym, vagas * (lado + 14) + 26, lado + 26, 0xd8f5fb, COR.ciano, 26));
    const montar = this.add.container(0, 0);
    card.add(montar);
    const desenhar = () => {
      montar.removeAll(true);
      for (let k = 0; k < vagas; k++) {
        const x = px(k, vagas, lado + 14);
        const c = this.add.container(x, ym);
        c.add(caixa(this, 0, 0, lado, lado, 0xffffff, 0x9adbe8, 20));
        if (this.escolha[k] !== undefined) {
          c.add(encaixada(this, 0, 0, INGREDIENTES[this.escolha[k]], 76));
          c.setSize(lado, lado).setInteractive({ useHandCursor: true }).on('pointerup', () => {
            this.escolha.splice(k, 1);
            som('toque');
            desenhar();
          });
        } else c.add(outlinedText(this, 0, 0, '?', 44, '#ffffff', '#9adbe8'));
        montar.add(c);
      }
      const pronto = this.escolha.length === vagas;
      montar.add(botao(this, 0, 336, 330, 80, pronto ? 'Provar' : 'Escolha os itens', pronto, provar, 30));
    };
    const provar = () => {
      const r = d.tentarReceita(this.escolha);
      if (!r) return this.semIngresso(W / 2, 1000);
      this.escolha = [];
      this.atualizar();
      if (r.premio) this.ganhou(r.premio, p, () => this.telaReceita(), 'Receita certa!');
      else {
        som('juntar');
        writeSave(this.g.state);
        this.refazer(p, () => this.telaReceita());
      }
    };
    INGREDIENTES.forEach((tex, i) => {
      const c = this.add.container(px(i, INGREDIENTES.length, 100), 236);
      c.add([caixa(this, 0, 0, 90, 90, 0xfff1d6, 0xe0c79a, 22), encaixada(this, 0, -1, tex, 70)]);
      c.setSize(90, 90).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (this.escolha.length >= vagas) return som('erro');
        this.escolha.push(i);
        som('toque');
        this.tweens.add({ targets: c, scale: 1.12, duration: 80, yoyo: true });
        desenhar();
      });
      card.add(c);
    });
    desenhar();
    this.rodapeDeIngressos(p, 420);
  }

  // --------------------------------------------------------------- memória do dia

  private telaMemoria() {
    const p = this.quadro('Memória do dia', 960);
    const { card } = p;
    if (!this.g.diversao.podeMemoria()) return this.ateAmanha(p, 'memoria', 'A memória de hoje já foi. Amanhã as cartas embaralham de novo!');
    const texto = plainText(this, 0, -386, 'Ache os oito pares. Quanto menos erros, melhor o prêmio!', 23, TXT.roxoEscuro, 600);
    card.add(texto);
    const cartas = this.g.diversao.cartasDaMemoria();
    const lado = 132;
    const alt = 158;
    let abertas: { c: Phaser.GameObjects.Container; i: number }[] = [];
    let ocupado = false;
    let pares = 0;
    let erros = 0;
    const virar = (c: Phaser.GameObjects.Container, frente: boolean) =>
      this.tweens.add({
        targets: c,
        scaleX: 0,
        duration: 110,
        ease: 'Quad.In',
        onComplete: () => {
          (c.getData('frente') as Phaser.GameObjects.Container).setVisible(frente);
          (c.getData('verso') as Phaser.GameObjects.Container).setVisible(!frente);
          this.tweens.add({ targets: c, scaleX: 1, duration: 130, ease: 'Quad.Out' });
        },
      });
    cartas.forEach((tex, i) => {
      const c = this.add.container(((i % 4) - 1.5) * (lado + 16), -260 + Math.floor(i / 4) * (alt + 14));
      const verso = this.add.container(0, 0, [caixa(this, 0, 0, lado, alt, COR.roxo, COR.roxoBorda, 22), this.add.image(0, 0, 'combina-patinha').setDisplaySize(72, 72).setTint(0xffffff).setAlpha(0.85)]);
      const frente = this.add.container(0, 0, [caixa(this, 0, 0, lado, alt, 0xfffdf8, 0xffb020, 22), encaixada(this, 0, -2, tex, 112)]).setVisible(false);
      c.add([verso, frente]).setData({ verso, frente });
      c.setSize(lado, alt).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (ocupado || c.getData('achada') || abertas.some((a) => a.i === i)) return;
        som('toque');
        virar(c, true);
        abertas.push({ c, i });
        if (abertas.length < 2) return;
        const [a, b] = abertas;
        abertas = [];
        ocupado = true;
        if (cartas[a.i] === cartas[b.i]) {
          this.time.delayedCall(330, () => {
            som('juntar', Math.min(6, pares));
            for (const x of [a.c, b.c]) {
              x.setData('achada', true);
              this.tweens.add({ targets: x, scale: 1.1, duration: 130, yoyo: true });
              x.setAlpha(0.85);
            }
            pares++;
            ocupado = false;
            if (pares < MEMORIA.cartas.length) return;
            const premio = this.g.diversao.terminarMemoria(erros);
            if (premio) this.time.delayedCall(350, () => this.ganhou(premio, p, () => this.telaMemoria(), erros <= 6 ? 'Que memória!' : 'Todos os pares!'));
          });
        } else {
          erros++;
          texto.setText(`Erros: ${erros}. Até 6, o prêmio é o maior!`);
          this.time.delayedCall(750, () => {
            virar(a.c, false);
            virar(b.c, false);
            this.time.delayedCall(260, () => (ocupado = false));
          });
        }
      });
      card.add(c);
    });
  }

  private ateAmanha(p: Popup, icone: string, texto: string) {
    const ic = encaixada(this, 0, -130, icone, 230);
    this.tweens.add({ targets: ic, y: -146, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    p.card.add([this.add.image(0, -130, 'brilho').setDisplaySize(420, 420).setTint(0x9be3f0), ic]);
    p.card.add(plainText(this, 0, 80, texto, 27, TXT.texto, 520));
    p.card.add(botao(this, 0, 230, 300, 86, 'Combinado', true, p.close, 32));
  }

  // --------------------------------------------------------------- pescaria

  private telaPesca() {
    const p = this.quadro('Pescaria', 980);
    const { card } = p;
    const d = this.g.diversao;
    const s = this.g.state.diversao;
    // a piscina
    const [w, h] = [600, 400];
    const y0 = -210;
    if (this.textures.exists('fundo-hidro')) {
      const img = this.add.image(0, 0, 'fundo-hidro');
      const esc = w / img.width;
      const ch = h / esc;
      const cy = img.height * 0.3;
      img.setScale(esc).setCrop(0, cy, img.width, ch).setPosition(0, y0 + (img.height / 2 - cy - ch / 2) * esc);
      card.add(img);
    }
    const agua = this.add.graphics();
    agua.fillGradientStyle(0x7be0f2, 0x7be0f2, 0x2a9fb6, 0x2a9fb6, 0.75).fillRect(-w / 2, y0 - 20, w, h / 2 + 20);
    agua.lineStyle(10, 0xffffff, 1).strokeRoundedRect(-w / 2 - 4, y0 - h / 2 - 4, w + 8, h + 8, 26);
    agua.lineStyle(6, COR.cianoEscuro, 1).strokeRoundedRect(-w / 2 - 9, y0 - h / 2 - 9, w + 18, h + 18, 30);
    card.add(agua);
    PESCA.slice(0, 6).forEach((f, k) => {
      const sombra = encaixada(this, -230 + k * 92, y0 + 60 + (k % 3) * 40, f.textura, 54).setTint(0x17607a).setTintMode(Phaser.TintModes.FILL).setAlpha(0.35);
      card.add(sombra);
      this.tweens.add({ targets: sombra, x: sombra.x + 40, y: sombra.y + 10, duration: 1800 + k * 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    const boia = this.add.graphics({ x: 0, y: y0 + 6 });
    boia.fillStyle(0xffffff, 1).fillCircle(0, 0, 20).fillStyle(0xff4d6d, 1).slice(0, 0, 20, Math.PI, 0, false).fillPath();
    boia.lineStyle(3, 0x4a2d78, 0.6).lineBetween(0, -20, 60, -190);
    card.add(boia);
    this.tweens.add({ targets: boia, y: y0 + 16, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // a mira: um peixinho corre na barra; quanto mais perto do meio, melhor o achado
    const by = 50;
    const bw = 540;
    const mira = this.add.graphics();
    mira.fillStyle(0x4a2d78, 1).fillRoundedRect(-bw / 2 - 8, by - 26, bw + 16, 52, 26);
    for (const [parte, cor] of [[1, 0xff8097], [0.75, 0xffd23f], [0.4, 0x7ed957], [0.12, 0x42c9e0]] as [number, number][]) mira.fillStyle(cor, 1).fillRoundedRect((-bw / 2) * parte, by - 18, bw * parte, 36, 16);
    const peixe = this.add.image(-bw / 2, by, 'combina-peixe').setDisplaySize(62, 62);
    card.add([mira, peixe]);
    const anda = this.tweens.add({ targets: peixe, x: bw / 2, duration: 820, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    let puxando = false;
    card.add(botao(this, 0, 138, 330, 88, 'Puxar a linha', s.ingressos > 0, () => {
      if (puxando) return;
      const m = 1 - Math.abs(peixe.x) / (bw / 2);
      const r = d.pescar(m);
      if (!r) return this.semIngresso(W / 2, 800);
      puxando = true;
      anda.pause();
      writeSave(this.g.state);
      this.atualizar();
      this.tweens.add({ targets: boia, y: y0 + 60, duration: 160, yoyo: true });
      const cx = W / 2;
      const cy = 670 + y0;
      if (!r.peixe) {
        som('erro');
        floatText(this, cx, cy - 20, 'Escapou!', '#ffffff', 260);
        this.time.delayedCall(700, () => this.refazer(p, () => this.telaPesca()));
        return;
      }
      const achado = encaixada(this, cx, cy + 20, r.peixe.textura, 150).setDepth(255);
      const alvo = achado.scale;
      achado.setScale(alvo * 0.3);
      som('premio');
      vibrar(20);
      this.tweens.add({ targets: achado, scale: alvo, y: cy - 130, duration: 480, ease: 'Back.Out' });
      floatText(this, cx, cy - 30, r.novo ? `Novo: ${r.peixe.nome}!` : r.peixe.nome, r.novo ? '#ffe14d' : '#ffffff', 262);
      floatText(this, cx, cy + 50, partesDoPremio(r.peixe.premio).map(([, t]) => t).join('  '), '#c8f7a0', 262);
      this.time.delayedCall(1250, () => {
        achado.destroy();
        this.refazer(p, () => this.telaPesca());
      });
    }, 32));
    // coleção
    PESCA.forEach((f, k) => {
      const x = ((k % 8) - 3.5) * 74;
      card.add(caixa(this, x, 240, 68, 72, s.pesca[f.id] ? 0xfff1b8 : 0xf3e7fe, s.pesca[f.id] ? 0xffb020 : 0xcdb8e6, 16));
      const ic = encaixada(this, x, 238, f.textura, 52);
      if (!s.pesca[f.id]) ic.setTint(0x5a4a78).setTintMode(Phaser.TintModes.FILL).setAlpha(0.35);
      card.add(ic);
    });
    if (d.pescaCompleta()) card.add(botao(this, 0, 324, 380, 72, 'Coleção completa!', true, () => {
      const premio = d.pegarPesca();
      if (premio) this.ganhou(premio, p, () => this.telaPesca(), 'Coleção completa!');
    }));
    else card.add(plainText(this, 0, 322, s.pescaPega ? 'Coleção completa! Continue pescando pelos prêmios.' : `Ache os oito para ganhar ${PREMIO_PESCA_COMPLETA.moedas} moedas, um baú e um coringa.`, 20, TXT.suave, 580));
    this.rodapeDeIngressos(p, 400);
  }

  // --------------------------------------------------------------- ajudantes

  private telaAjudantes() {
    const p = this.quadro('Ajudantes', 1070, 660);
    const { card } = p;
    const aj = this.g.ajudantes;
    card.add(plainText(this, -60, -452, 'Os vizinhos querem ajudar! Cada nível vale para sempre.', 21, TXT.roxoEscuro, 420));
    card.add([encaixada(this, 208, -452, 'combina-patinha', 50), outlinedText(this, 262, -452, String(this.g.state.patinhas), 28, TXT.texto, '#ffffff')]);
    AJUDANTES.forEach((a, k) => {
      const y = -346 + k * 146;
      const nivel = aj.nivel(a);
      const preco = aj.preco(a);
      const chegou = this.g.chapter() >= a.desdeCapitulo;
      const quem = PERSONAGENS[a.quem];
      card.add(caixa(this, 0, y, 620, 134, chegou ? 0xf3e7fe : 0xe1dbe9, chegou ? 0xcdb8e6 : 0xaaa0b9, 26));
      const roda = this.add.graphics();
      roda.fillStyle(chegou ? quem.cor : 0x9b93a8, 1).fillCircle(-244, y, 54);
      const rosto = encaixada(this, -244, y, `${quem.sprite}-rosto`, 98);
      if (!chegou) rosto.setTint(0x5a4a78).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45);
      card.add([roda, rosto]);
      const linha = (dy: number, t: string, tam: number, cor: string, w = 316) => {
        const o = this.add.text(-176, y + dy, t, { fontFamily: FONT, fontSize: `${tam}px`, color: cor, fontStyle: 'bold' }).setOrigin(0, 0.5);
        card.add(o.setScale(Math.min(1, w / o.width)));
      };
      linha(-38, a.titulo, 25, TXT.roxoEscuro);
      if (!chegou) return linha(6, `Chega no capítulo ${a.desdeCapitulo}`, 20, TXT.suave);
      linha(-6, preco === null ? a.texto(nivel * a.porNivel) : a.texto((nivel + 1) * a.porNivel), 20, preco === null ? '#3f7d1e' : TXT.texto);
      // bolinhas: uma por nível
      const bolas = this.add.graphics();
      PRECO_AJUDANTE.forEach((_, i) => {
        bolas.fillStyle(i < nivel ? COR.verdeEscuro : 0xb9a9c9, 1).fillCircle(-164 + i * 32, y + 33, 12);
        bolas.fillStyle(i < nivel ? COR.verde : 0xffffff, 1).fillCircle(-164 + i * 32, y + 32, 9);
      });
      card.add(bolas);
      if (preco === null) return card.add(visto(this, 226, y, 28));
      const b = botao(this, 222, y, 150, 76, `    ${preco}`, aj.pode(a), () => {
        if (!aj.melhorar(a)) return;
        writeSave(this.g.state);
        this.atualizar();
        som('premio');
        vibrar(20);
        confettiFx(this, W / 2 - 244, 660 + y, 24, 332);
        floatText(this, W / 2 - 40, 660 + y - 30, nivel ? `Nível ${nivel + 1}!` : 'Obrigada pela ajuda!', '#ffe14d', 334);
        this.refazer(p, () => this.telaAjudantes());
      }, 28);
      b.add(this.add.image(-40, -2, 'combina-patinha').setDisplaySize(42, 42));
      return card.add(b);
    });
  }

  // --------------------------------------------------------------- plantão relâmpago

  private telaPlantao() {
    const p = this.quadro('Plantão', 960);
    const { card } = p;
    const d = this.g.diversao;
    const s = this.g.state.diversao;
    card.add(encaixada(this, 0, -350, 'plantao', 116));
    card.add(plainText(this, 0, -190, 'A sala de espera encheu! Cada paciente mostra o que precisa. Toque no item certo o mais rápido que puder.', 25, TXT.roxoEscuro, 560));
    card.add(plainText(this, 0, -92, `São ${PLANTAO.segundos} segundos. Acertos seguidos valem mais, e errar tira ${PLANTAO.erro} segundos.`, 21, TXT.texto, 560));
    PLANTAO.premios.forEach((x, i) => {
      const y = -6 + i * 74;
      const feito = s.plantao.recorde >= x.pontos;
      card.add(caixa(this, 0, y, 540, 64, feito ? 0xfff1b8 : 0xf3e7fe, feito ? 0xffb020 : 0xcdb8e6, 20));
      card.add(this.add.text(-246, y, x.pontos === 1 ? 'Participar' : `${x.pontos} pontos`, { fontFamily: FONT, fontSize: '23px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add(fileiraDePremio(this, 130, y - 9, x.premio, 36, 84));
    });
    if (s.plantao.recorde) card.add(outlinedText(this, 0, -268, `Seu recorde: ${s.plantao.recorde}`, 27, TXT.dourado, TXT.roxoEscuro));
    card.add(botao(this, 0, 326, 320, 88, 'Começar', s.ingressos > 0, () => {
      const jogo = d.comecarPlantao();
      if (!jogo) return this.semIngresso(W / 2, 960);
      writeSave(this.g.state);
      this.atualizar();
      p.layer.destroy();
      this.jogarPlantao(jogo);
    }, 34));
    this.rodapeDeIngressos(p, 412);
  }

  private jogarPlantao(jogo: Plantao) {
    const p = popupFrame(this, 'Plantão', 680, 960, () => {}, { cy: 670, closable: false });
    const { card } = p;
    const tempo = this.add.container(0, -392);
    const pontos = outlinedText(this, -210, -330, '0', 46, TXT.dourado, TXT.roxoEscuro);
    const vale = outlinedText(this, 210, -330, '', 34, '#ffffff', TXT.roxo);
    card.add([tempo, pontos, vale]);
    const chao = this.add.graphics();
    chao.fillStyle(0xe3d0f7, 1).fillEllipse(-110, 24, 260, 56);
    card.add(chao);
    const balao = this.add.graphics();
    balao.fillStyle(0xcdb8e6, 1).fillRoundedRect(50, -262, 220, 206, 40).fillStyle(0xffffff, 1).fillRoundedRect(56, -256, 208, 194, 36);
    balao.fillStyle(0xffffff, 1).fillTriangle(62, -150, 62, -100, 20, -108);
    card.add(balao);
    const cena = this.add.container(0, 0);
    card.add(cena);
    let travado = false;
    let barraDoTempo = -1;
    const pintarTempo = () => {
      const parte = Math.ceil((jogo.tempo / PLANTAO.segundos) * 100);
      if (parte === barraDoTempo) return;
      barraDoTempo = parte;
      tempo.removeAll(true);
      tempo.add([barra(this, 0, 0, 560, 34, parte / 100, parte > 25 ? COR.verde : 0xff5a6e), outlinedText(this, 0, 0, `${Math.ceil(jogo.tempo)} s`, 24, '#ffffff', TXT.contorno)]);
    };
    const pintar = () => {
      cena.removeAll(true);
      pontos.setText(String(jogo.pontos));
      vale.setText(jogo.valor > 1 ? `vale ${jogo.valor}` : '');
      const pet = this.add.image(-110, 30, jogo.paciente).setOrigin(0.5, 1);
      pet.setScale(270 / pet.height);
      const altura = pet.scaleY;
      pet.setScale(pet.scaleX, altura * 0.85);
      this.tweens.add({ targets: pet, scaleY: altura, duration: 180, ease: 'Back.Out' });
      const item = encaixada(this, 160, -159, itemSprite(jogo.pedido.chain, jogo.pedido.level), 156);
      cena.add([pet, item]);
      if (jogo.balaoSome !== null) {
        const duvida = outlinedText(this, 160, -159, '?', 110, '#ffffff', TXT.roxo).setAlpha(0);
        cena.add(duvida);
        this.tweens.add({ targets: item, alpha: 0, delay: jogo.balaoSome * 1000, duration: 120 });
        this.tweens.add({ targets: duvida, alpha: 1, delay: jogo.balaoSome * 1000, duration: 120 });
      }
      jogo.opcoes.forEach((o, i) => {
        const b = this.add.container(i % 2 ? 145 : -145, 148 + Math.floor(i / 2) * 186);
        const fundo = this.add.graphics();
        fundo.fillStyle(COR.ciano, 1).fillRoundedRect(-132, -80, 264, 168, 32).fillStyle(0xeafaff, 1).fillRoundedRect(-132, -84, 264, 166, 32);
        b.add([fundo, encaixada(this, 0, -2, itemSprite(o.chain, o.level), 136)]);
        b.setSize(264, 168).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          if (travado || jogo.acabou) return;
          const valia = jogo.valor;
          if (jogo.entregar(i)) {
            som('moeda');
            vibrar(10);
            floatText(this, W / 2 - 110, 520, `+${valia}`, '#ffe14d', 262);
            return pintar();
          }
          // errado: o balão volta a aparecer para o mesmo paciente
          travado = true;
          som('erro');
          floatText(this, W / 2, 330, `-${PLANTAO.erro} s`, '#ffb3c0', 262);
          this.tweens.add({ targets: b, x: b.x + 10, duration: 50, yoyo: true, repeat: 3, onComplete: () => { travado = false; if (!jogo.acabou) pintar(); } });
        });
        cena.add(b);
      });
    };
    const passar = (_t: number, ms: number) => {
      jogo.passar(ms / 1000);
      pintarTempo();
      if (!jogo.acabou) return;
      this.events.off(Phaser.Scenes.Events.UPDATE, passar);
      travado = true;
      const { premio, recorde } = this.g.diversao.terminarPlantao(jogo);
      const titulo = recorde ? `Recorde: ${jogo.pontos} pontos!` : `${jogo.pontos} ${jogo.pontos === 1 ? 'ponto' : 'pontos'}!`;
      som('festa');
      this.time.delayedCall(500, () => {
        if (premio) this.ganhou(premio, p, () => this.telaPlantao(), titulo);
        else {
          writeSave(this.g.state);
          this.refazer(p, () => this.telaPlantao());
        }
      });
    };
    pintar();
    pintarTempo();
    this.events.on(Phaser.Scenes.Events.UPDATE, passar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, passar));
  }

  // --------------------------------------------------------------- pergunta da doutora

  private telaPergunta() {
    const p = this.quadro('Pergunta do dia', 900);
    const { card } = p;
    const d = this.g.diversao;
    if (!d.podeResponder()) return this.ateAmanha(p, 'pergunta', 'Você já respondeu a de hoje. Amanhã a Dra. Fabrine traz outra!');
    const q = d.perguntaDeHoje();
    const rg = this.add.graphics();
    rg.fillStyle(COR.roxo, 1).fillCircle(-230, -300, 66);
    card.add([rg, this.add.image(-230, -300, 'fabrine-rosto').setDisplaySize(122, 122)]);
    card.add(caixa(this, 74, -290, 440, 170, 0xf3e7fe, 0xcdb8e6, 26));
    card.add(plainText(this, 74, -290, q.texto, 26, TXT.texto, 400));
    q.opcoes.forEach((o, i) => {
      const c = this.add.container(0, -126 + i * 108);
      const g = this.add.graphics();
      const pintar = (fill: number, borda: number) => g.clear().fillStyle(borda, 1).fillRoundedRect(-290, -40, 580, 90, 26).fillStyle(fill, 1).fillRoundedRect(-290, -44, 580, 88, 26);
      pintar(0xd8f5fb, COR.ciano);
      c.add([g, plainText(this, 0, 0, o, 27, TXT.texto, 540)]);
      c.setSize(580, 92).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        const r = d.responder(i);
        if (!r) return;
        writeSave(this.g.state);
        som(r.certo ? 'premio' : 'erro');
        pintar(r.certo ? 0xb9f0a0 : 0xffc4cd, r.certo ? 0x5fa52c : 0xc23a55);
        if (!r.certo) card.add(visto(this, 250, -126 + q.certa * 108, 22));
        else confettiFx(this, W / 2, 500, 40);
        card.add([caixa(this, 0, 224, 600, 116, 0xfff1b8, 0xffb020, 24), plainText(this, 0, 224, `${r.certo ? 'Isso mesmo!' : 'Quase!'} ${q.porque}`, 22, TXT.texto, 560)]);
        card.add(botao(this, 0, 342, 300, 84, 'Continuar', true, () => this.ganhou(r.premio, p, () => this.telaPergunta(), r.certo ? 'Acertou!' : 'Valeu a tentativa!'), 32));
      });
      card.add(c);
    });
  }

  // --------------------------------------------------------------- fase do dia e ladeira

  private telaFaseDoDia() {
    const p = this.quadro('Fase do dia', 780);
    const { card } = p;
    const d = this.g.diversao;
    if (!d.podeFaseDoDia()) return this.ateAmanha(p, 'combina-novelo', 'Fase de hoje vencida! Amanhã tem outra.');
    const ic = this.add.image(0, -190, 'combina-novelo').setDisplaySize(190, 190);
    this.tweens.add({ targets: ic, angle: 360, duration: 9000, repeat: -1 });
    card.add([this.add.image(0, -190, 'brilho').setDisplaySize(360, 360).setTint(0xff9fd0), ic]);
    card.add(plainText(this, 0, -40, 'Uma fase do Combina Pet escolhida para hoje, sem gastar nada e sem mexer no seu mapa.\nVença para levar:', 24, TXT.texto, 560));
    card.add(fileiraDePremio(this, 0, 76, PREMIO_FASE_DO_DIA, 80, 150));
    card.add(botao(this, 0, 240, 320, 92, 'Jogar', true, () => this.irPara('combina', { fase: d.faseDoDia(FASES.length), dia: true }), 36));
  }

  private telaLadeira() {
    const p = this.quadro('Desafio da ladeira', 1000);
    const { card } = p;
    const d = this.g.diversao;
    const l = this.g.state.diversao.ladeira;
    const n = LADEIRA.vitorias;
    card.add(plainText(this, 0, -400, `Vença ${n} fases novas do Combina Pet seguidas. Perdeu uma, volta ao pé da ladeira!`, 23, TXT.roxoEscuro, 600));
    const passo = { x: 78, y: 62 };
    const base = { x: -270, y: 170 };
    const g = this.add.graphics();
    card.add(g);
    for (let k = 0; k <= n; k++) {
      const x = base.x + k * passo.x;
      const y = base.y - k * passo.y;
      const feito = k <= l.passo && l.ativa;
      g.fillStyle(feito ? 0x5fa52c : 0xa58bc6, 1).fillRoundedRect(x - 38, y, 76, 232 + (k * passo.y) - 0 > 0 ? 210 - y : 0, 8);
      g.fillStyle(feito ? 0x8ee07a : 0xd8c6ee, 1).fillRoundedRect(x - 38, y, 76, 22, 8);
      if (k) card.add(outlinedText(this, x, y + 46, String(k), 26, '#ffffff', feito ? TXT.verdeEscuro : TXT.contorno));
      const premio = LADEIRA.premios[k];
      if (premio) {
        const pego = l.pegos.includes(k);
        const pres = this.add.image(x, y - 32, k === n ? 'tile-bau' : 'tile-presente').setDisplaySize(62, 62).setAlpha(pego ? 0.35 : 1);
        card.add(pres);
        if (pego) card.add(visto(this, x + 18, y - 14, 12));
      }
    }
    const eu = this.add.container(base.x + l.passo * passo.x, base.y - l.passo * passo.y - (LADEIRA.premios[l.passo] ? 92 : 44));
    const rg = this.add.graphics();
    rg.fillStyle(COR.roxo, 1).fillCircle(0, 0, 40).fillStyle(0xffffff, 1).fillCircle(0, 0, 36);
    eu.add([rg, this.add.image(0, 0, 'fabrine-rosto').setDisplaySize(70, 70)]);
    card.add(eu);
    this.tweens.add({ targets: eu, y: eu.y - 8, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add(plainText(this, 0, 258, l.ativa ? `Ainda na subida: você e mais ${d.turmaNaLadeira()} vizinhos` : `${LADEIRA.turma} vizinhos do bairro estão no pé da ladeira`, 23, TXT.suave, 580));
    const premio = d.premioDaLadeira();
    if (premio !== null) {
      card.add(botao(this, 0, 370, 420, 88, `Prêmio de ${premio} vitórias`, true, () => {
        const pr = d.pegarLadeira();
        if (pr) this.ganhou(pr, p, () => this.telaLadeira(), premio === n ? 'Chegou ao topo!' : 'Subindo!');
      }, 32));
    } else {
      card.add(botao(this, 0, 370, 360, 88, l.ativa ? 'Jogar fase' : 'Começar', true, () => {
        if (l.ativa) return this.irPara('combina', {});
        d.comecarLadeira();
        writeSave(this.g.state);
        this.refazer(p, () => this.telaLadeira());
      }, 34));
    }
  }

  // --------------------------------------------------------------- bingo e van

  /** Uma casa que pede um item do tabuleiro: verde quando ele está lá, com o visto quando já foi. */
  private casaDeEntrega(x: number, y: number, lado: number, it: OrderItem, feita: boolean, entregar: () => void) {
    const tem = !feita && this.g.diversao.temNoTabuleiro(it);
    const c = this.add.container(x, y);
    c.add([caixa(this, 0, 0, lado, lado, feita ? 0xffe08a : tem ? 0xc9f2b0 : 0xfffdf8, feita ? 0xc98a12 : tem ? 0x5fa52c : 0xcdb8e6, 20), encaixada(this, 0, -8, itemSprite(it.chain, it.level), lado * 0.66).setAlpha(feita ? 0.4 : 1)]);
    if (feita) c.add(visto(this, 0, 0, lado * 0.2));
    else c.add(outlinedText(this, 0, lado / 2 - 18, `Nv.${it.level}`, 17, '#ffffff', TXT.contorno));
    if (feita) return c;
    if (tem) this.tweens.add({ targets: c, scale: 1.05, duration: 460, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    c.setSize(lado, lado).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (tem) return entregar();
      som('erro');
      const def = itemDef(it.chain, it.level);
      const m = c.getWorldTransformMatrix();
      floatText(this, W / 2, m.ty / (this.cameras.main.zoom || 1) - 60, `Falta: ${def.name} Nv.${it.level}`, '#ffe14d', 260);
    });
    return c;
  }

  private telaBingo() {
    const p = this.quadro('Bingo da clínica', 980);
    const { card } = p;
    const d = this.g.diversao;
    const b = d.bingo();
    card.add(plainText(this, 0, -382, `Entregue itens do tabuleiro e feche linhas. Cartela nova em ${prazo(faltaDaSemana(Date.now()))}.`, 22, TXT.roxoEscuro, 600));
    const lado = 128;
    const n = BINGO.lado;
    b.itens.forEach((it, i) => {
      card.add(this.casaDeEntrega(((i % n) - (n - 1) / 2) * (lado + 10), -264 + Math.floor(i / n) * (lado + 10), lado, it, b.feitos.includes(i), () => {
        const r = d.entregarNoBingo(i);
        if (!r) return;
        som('entregar');
        vibrar(20);
        this.atualizar();
        floatText(this, W / 2, 640, `+${r.moedas}`, '#ffd23f', 260);
        if (r.cheia) this.ganhou(BINGO.cheia, p, () => this.telaBingo(), 'Cartela cheia!');
        else if (r.linhas) this.ganhou({ moedas: BINGO.linha.moedas! * r.linhas, ingressos: BINGO.linha.ingressos! * r.linhas }, p, () => this.telaBingo(), r.linhas > 1 ? `${r.linhas} linhas!` : 'Linha!');
        else {
          writeSave(this.g.state);
          this.refazer(p, () => this.telaBingo());
        }
      }));
    });
    card.add([caixa(this, -152, 352, 290, 130, 0xf3e7fe, 0xcdb8e6, 24), plainText(this, -152, 310, 'Cada linha', 21, TXT.suave), fileiraDePremio(this, -152, 350, BINGO.linha, 50, 100)]);
    card.add([caixa(this, 152, 352, 290, 130, b.cheia ? 0xe6f9a8 : 0xfff1b8, 0xffb020, 24), plainText(this, 152, 310, 'Cartela cheia', 21, TXT.suave), fileiraDePremio(this, 152, 350, BINGO.cheia, 48, 68)]);
  }

  private telaVan() {
    const p = this.quadro('Van de doações', 860);
    const { card } = p;
    const d = this.g.diversao;
    const v = d.van();
    card.add(caixa(this, 0, -238, 330, 256, 0xffffff, COR.ciano, 30));
    const van = encaixada(this, 0, -240, 'fig-van', 232);
    card.add(van);
    if (!v) {
      van.setAlpha(0.5);
      card.add(plainText(this, 0, -50, 'A van está entregando as doações no abrigo.', 26, TXT.texto, 540));
      card.add(outlinedText(this, 0, 50, `Volta em ${prazo(this.g.state.diversao.van.voltaEm - Date.now())}`, 38, TXT.dourado, TXT.roxoEscuro));
      card.add(botao(this, 0, 230, 300, 86, 'Combinado', true, p.close, 32));
      return;
    }
    this.tweens.add({ targets: van, y: -246, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add(plainText(this, 0, -76, 'O abrigo do bairro precisa destes itens. Encha as cinco caixas e a van parte!', 23, TXT.texto, 580));
    const lado = 112;
    v.itens.forEach((it, i) => {
      card.add(this.casaDeEntrega((i - 2) * (lado + 10), 34, lado, it, v.feitos.includes(i), () => {
        const r = d.entregarNaVan(i);
        if (!r) return;
        som('entregar');
        vibrar(20);
        this.atualizar();
        floatText(this, W / 2, 600, `+${r.moedas}`, '#ffd23f', 260);
        if (r.partiu) {
          writeSave(this.g.state);
          this.tweens.killTweensOf(van);
          this.tweens.add({ targets: van, x: 700, duration: 900, ease: 'Back.In', onComplete: () => this.ganhou(VAN.premio, p, () => this.telaVan(), 'Lá vai a van!') });
        } else {
          writeSave(this.g.state);
          this.refazer(p, () => this.telaVan());
        }
      }));
    });
    card.add([caixa(this, 0, 208, 500, 150, 0xfff1b8, 0xffb020, 26), plainText(this, 0, 156, 'Van cheia', 22, TXT.suave), fileiraDePremio(this, 0, 206, VAN.premio, 64, 140)]);
    card.add(plainText(this, 0, 324, 'Os itens saem do tabuleiro. Cada um também paga moedas.', 20, TXT.suave, 560));
  }

  // --------------------------------------------------------------- mutirão

  private telaMutirao() {
    const p = this.quadro('Mutirão da semana', 940);
    const { card } = p;
    const d = this.g.diversao;
    const s = d.placarDoMutirao();
    card.add(plainText(this, 0, -366, `O bairro junta caixas de doação. Cada paciente vale 1 e cada fase, 2. Termina em ${prazo(faltaDaSemana(Date.now()))}.`, 22, TXT.roxoEscuro, 600));
    const bw = 560;
    const y = -186;
    card.add([barra(this, 0, y, bw, 40, s.total / MUTIRAO.meta, 0xffb020), outlinedText(this, 0, y, `${s.total} / ${MUTIRAO.meta}`, 25, '#ffffff', TXT.contorno)]);
    MUTIRAO.marcos.forEach((m, i) => {
      const x = -bw / 2 + (bw * m.em) / MUTIRAO.meta - (i === MUTIRAO.marcos.length - 1 ? 26 : 0);
      const pego = this.g.state.diversao.mutirao.pegos.includes(i);
      const pronto = d.marcoPronto(i);
      const pres = this.add.image(x, y - 66, i === 2 ? 'tile-bau' : 'tile-presente').setDisplaySize(74, 74).setAlpha(pego ? 0.4 : 1);
      card.add([pres, outlinedText(this, x, y - 24, String(m.em), 20, '#ffffff', TXT.contorno)]);
      if (pego) card.add(visto(this, x + 22, y - 46, 14));
      if (pronto) this.tweens.add({ targets: pres, angle: { from: -10, to: 10 }, duration: 260, yoyo: true, repeat: -1 });
    });
    const gente = [{ rosto: 'fabrine-rosto', nome: 'Você', n: s.eu }, ...s.vizinhos.map((v) => ({ rosto: `${PERSONAGENS[v.quem].sprite}-rosto`, nome: PERSONAGENS[v.quem].nome, n: v.n }))].sort((a, b) => b.n - a.n);
    gente.forEach((x, k) => {
      const yy = -84 + k * 88;
      const eu = x.nome === 'Você';
      card.add([caixa(this, 0, yy, 580, 78, eu ? 0xd8f5fb : 0xf3e7fe, eu ? COR.ciano : 0xcdb8e6, 24), encaixada(this, -244, yy, x.rosto, 64)]);
      card.add(this.add.text(-196, yy, x.nome, { fontFamily: FONT, fontSize: '26px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add([encaixada(this, 190, yy, 'tile-caixa', 46), outlinedText(this, 244, yy, String(x.n), 28, TXT.texto, '#ffffff')]);
    });
    const pronto = MUTIRAO.marcos.findIndex((_, i) => d.marcoPronto(i));
    const prox = MUTIRAO.marcos.findIndex((_, i) => !this.g.state.diversao.mutirao.pegos.includes(i));
    if (prox >= 0) card.add(fileiraDePremio(this, -160, 316, MUTIRAO.marcos[Math.max(prox, pronto)].premio, 54, 96));
    card.add(botao(this, prox >= 0 ? 160 : 0, 326, 260, 84, pronto >= 0 ? 'Pegar' : prox < 0 ? 'Tudo pego!' : 'Quase lá', pronto >= 0, () => {
      const premio = d.pegarMarco(pronto);
      if (premio) this.ganhou(premio, p, () => this.telaMutirao(), 'O bairro agradece!');
    }, 32));
  }

  // --------------------------------------------------------------- festa da época

  private telaFesta() {
    const f = this.g.festas.placar();
    if (!f) return this.sair();
    const p = this.quadro(f.def.nome, 960);
    const { card } = p;
    const giro = this.add.image(0, -286, 'raios').setDisplaySize(330, 330).setAlpha(0.5).setTint(f.def.cordao.cores[0]);
    this.tweens.add({ targets: giro, angle: 360, duration: 14000, repeat: -1 });
    const ic = encaixada(this, 0, -286, f.def.icone, 150);
    this.tweens.add({ targets: ic, angle: { from: -7, to: 7 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add([giro, ic, plainText(this, 0, -164, f.def.texto, 23, TXT.texto, 580)]);
    card.add([barra(this, 0, -94, 560, 40, f.enfeites / f.total, f.def.cordao.cores[0]), outlinedText(this, 0, -94, `${Math.min(f.enfeites, f.total)} / ${f.total}`, 25, '#ffffff', TXT.contorno)]);
    FESTA.marcos.forEach((m, i) => {
      const y = -22 + i * 84;
      const pego = f.pegos.includes(i);
      const pronto = this.g.festas.pronto(i);
      card.add([caixa(this, 0, y, 610, 76, pego ? 0xe3dcea : pronto ? 0xe6f9a8 : 0xf3e7fe, pronto ? 0x5fa52c : 0xcdb8e6, 22), encaixada(this, -272, y, f.def.icone, 44).setAlpha(pego ? 0.4 : 1), outlinedText(this, -222, y, String(m.em), 28, TXT.texto, '#ffffff')]);
      const premio = fileiraDePremio(this, -40, y - 6, m.premio, 42, 76);
      card.add(Array.isArray(premio) ? premio.map((x) => x.setAlpha(pego ? 0.4 : 1)) : premio);
      if (pego) card.add(visto(this, 222, y, 20));
      else card.add(botao(this, 222, y, 140, 56, pronto ? 'Pegar' : `faltam ${m.em - f.enfeites}`, pronto, () => {
        const ganho = this.g.festas.pegar(i);
        if (ganho) this.ganhou(ganho, p, () => this.telaFesta(), 'Viva a festa!');
      }, pronto ? 26 : 19));
    });
    card.add(plainText(this, 0, 402, `Paciente vale ${FESTA.porPedido}, caso especial ${FESTA.porCaso} e fase vencida ${FESTA.porFase}. Termina em ${prazo(f.fim - Date.now())}.`, 19, TXT.suave, 580));
  }

  // --------------------------------------------------------------- lojinha

  private telaLojinha() {
    const p = this.quadro('Lojinha do Téo', 980);
    const { card } = p;
    const d = this.g.diversao;
    if (this.textures.exists('teo')) {
      const teo = this.add.image(-222, -152, 'teo').setOrigin(0.5, 1);
      teo.setScale(250 / teo.height);
      card.add(teo);
    }
    card.add([caixa(this, 86, -290, 400, 120, 0xffffff, 0xcdb8e6, 26), plainText(this, 86, -290, 'Moça, hoje separei quatro coisas boas! Amanhã troca tudo.', 23, TXT.texto, 360)]);
    d.ofertas().forEach((o, k) => {
      const y = -80 + k * 126;
      const pode = !o.comprada && this.g.state.coins >= o.preco;
      card.add([caixa(this, 0, y, 610, 114, o.comprada ? 0xe3dcea : 0xf3e7fe, 0xcdb8e6, 26), encaixada(this, -244, y, partesDoPremio(o.premio)[0][0], 80).setAlpha(o.comprada ? 0.45 : 1)]);
      card.add(this.add.text(-186, y - 16, o.nome, { fontFamily: FONT, fontSize: '25px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add(this.add.text(-186, y + 18, o.texto, { fontFamily: FONT, fontSize: '20px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5));
      if (o.comprada) return card.add(visto(this, 210, y, 26));
      const b = botao(this, 206, y, 172, 74, `    ${o.preco}`, pode, () => {
        const premio = d.comprarOferta(o.id);
        if (premio) this.ganhou(premio, p, () => this.telaLojinha(), 'Boa compra!');
      }, 28);
      b.add(this.add.image(-50, -2, 'hud-moeda').setDisplaySize(44, 44));
      return card.add(b);
    });
  }

  // --------------------------------------------------------------- passeio do mascote

  private telaPasseio() {
    const p = this.quadro('Passeio do mascote', 880);
    const { card } = p;
    const d = this.g.diversao;
    const s = this.g.state.diversao.passeio;
    const lugar = this.textures.exists('fundo-parque') ? 'fundo-parque' : 'fundo-bairro';
    const img = this.add.image(0, 0, lugar);
    const esc = 600 / img.width;
    const ch = 270 / esc;
    const cy = img.height * 0.42;
    img.setScale(esc).setCrop(0, cy, img.width, ch).setPosition(0, -246 + (img.height / 2 - cy - ch / 2) * esc);
    const moldura = this.add.graphics();
    moldura.lineStyle(10, COR.roxo, 1).strokeRoundedRect(-304, -385, 608, 278, 24);
    card.add([img, moldura]);
    const voltou = d.voltouDoPasseio();
    if (!s || voltou) {
      const cao = encaixada(this, 0, -210, 'fig-mascote-bola', 190);
      card.add(cao);
      this.tweens.add({ targets: cao, y: -224, duration: 380, yoyo: true, repeat: -1, ease: 'Quad.Out' });
    }
    if (voltou) {
      card.add(plainText(this, 0, 0, 'O mascote voltou cheio de folhas no pelo e com um presente na boca!', 26, TXT.texto, 560));
      card.add(fileiraDePremio(this, 0, 110, PASSEIOS.find((x) => x.id === s!.id)!.premio, 76, 140));
      card.add(botao(this, 0, 262, 340, 92, 'Bom menino!', true, () => {
        const premio = d.receberMascote();
        if (premio) this.ganhou(premio, p, () => this.telaPasseio(), 'Que passeio!');
      }, 34));
      return;
    }
    if (s) {
      const def = PASSEIOS.find((x) => x.id === s.id)!;
      card.add(outlinedText(this, 0, -40, def.nome, 36, '#ffffff', TXT.roxo));
      card.add(barra(this, 0, 40, 480, 36, 1 - (s.ate - Date.now()) / (def.min * 60_000), COR.ciano));
      card.add(outlinedText(this, 0, 40, `Volta em ${prazo(s.ate - Date.now())}`, 23, '#ffffff', TXT.contorno));
      card.add(plainText(this, 0, 130, 'Pode fechar o jogo: ele sabe o caminho de casa.', 23, TXT.suave, 520));
      card.add(botao(this, 0, 262, 300, 86, 'Combinado', true, p.close, 32));
      return;
    }
    PASSEIOS.forEach((x, k) => {
      const y = -30 + k * 138;
      card.add(caixa(this, 0, y, 610, 126, 0xf3e7fe, 0xcdb8e6, 26));
      card.add(this.add.text(-284, y - 34, x.nome, { fontFamily: FONT, fontSize: '24px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add(this.add.text(-284, y + 26, prazo(x.min * 60_000), { fontFamily: FONT, fontSize: '22px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add(fileiraDePremio(this, 20, y + 14, x.premio, 40, 68));
      card.add(botao(this, 230, y + 8, 134, 68, 'Ir', true, () => {
        if (!d.sairParaPasseio(x.id)) return;
        writeSave(this.g.state);
        som('juntar');
        this.refazer(p, () => this.telaPasseio());
      }, 30));
    });
  }

  // --------------------------------------------------------------- charme

  // --------------------------------------------------------------- correio do bairro

  /** Carta fechada primeiro; sem nenhuma, a caixa com as que já foram lidas. */
  private telaCartas() {
    const nova = this.g.cartas.proxima();
    if (nova) return this.telaCarta(nova);
    const { layer, card } = this.quadro('Cartas do bairro', 1000);
    const lidas = this.g.cartas.chegaram().reverse();
    const porPagina = 6;
    const paginas = Math.max(1, Math.ceil(lidas.length / porPagina));
    this.pagina = Phaser.Math.Clamp(this.pagina, 0, paginas - 1);
    card.add(plainText(this, 0, -400, lidas.length ? lidas.length === CARTAS.length ? 'Todas as cartas do bairro. Toque numa para reler.' : `${lidas.length} de ${CARTAS.length} cartas. Atenda pacientes para receber mais.` : 'O correio chega com os atendimentos. Volte logo!', 23, TXT.roxoEscuro, 600));
    lidas.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina).forEach((c, k) => {
      const linha = this.add.container(0, -310 + k * 116);
      linha.add([caixa(this, 0, 0, 610, 106, 0xfff6e0, 0xe0b878, 24), encaixada(this, -250, 0, this.rostoDe(c.de), 80)]);
      linha.add(this.add.text(-196, -20, c.titulo, { fontFamily: FONT, fontSize: '23px', color: '#7a4a12', fontStyle: 'bold' }).setOrigin(0, 0.5));
      linha.add(this.add.text(-196, 16, `De ${PERSONAGENS[c.de].nome}, capítulo ${c.quando.capitulo}`, { fontFamily: FONT, fontSize: '19px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5));
      linha.setSize(610, 106).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        som('toque');
        layer.destroy();
        this.telaCarta(c);
      });
      card.add(linha);
    });
    this.paginador(card, 420, paginas, (d) => {
      this.pagina += d;
      layer.destroy();
      this.telaCartas();
    });
  }

  private rostoDe(quem: CartaDef['de']) {
    const rosto = `${PERSONAGENS[quem].sprite}-rosto`;
    return this.textures.exists(rosto) ? rosto : 'carta';
  }

  private telaCarta(c: CartaDef) {
    const lida = this.g.cartas.foiLida(c.id);
    const p = this.quadro('Carta para você', 940);
    const { card } = p;
    // papel pautado, com o selo de quem escreveu
    const papel = this.add.graphics();
    papel.fillStyle(0xd9b27a, 1).fillRoundedRect(-300, -356, 600, 588, 16).fillStyle(0xfffaf0, 1).fillRoundedRect(-300, -362, 600, 588, 16);
    papel.lineStyle(2, 0xcfe0f2, 1);
    for (let y = -150; y < 212; y += 38) papel.lineBetween(-272, y, 272, y);
    papel.lineStyle(2, 0xf2b6bf, 1).lineBetween(-272, -196, 272, -196);
    papel.fillStyle(0xe2476c, 1).fillRect(176, -346, 108, 122).fillStyle(0xffffff, 1).fillRect(182, -340, 96, 110).fillStyle(0xf3e7fe, 1).fillRect(187, -335, 86, 100);
    card.add([papel, encaixada(this, 230, -284, this.rostoDe(c.de), 84)]);
    const titulo = this.add.text(-272, -300, c.titulo, { fontFamily: FONT, fontSize: '28px', color: '#7a4a12', fontStyle: 'bold', wordWrap: { width: 430 } }).setOrigin(0, 0.5);
    card.add([titulo, this.add.text(-272, -232, `De ${PERSONAGENS[c.de].nome}`, { fontFamily: FONT, fontSize: '21px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5)]);
    const texto = this.add.text(-268, -182, c.texto, { fontFamily: FONT, fontSize: '25px', color: TXT.texto, wordWrap: { width: 540 } }).setOrigin(0, 0);
    // cada linha do texto assenta numa linha do papel
    texto.setLineSpacing(38 - (texto.height / texto.getWrappedText().length));
    card.add(texto);
    if (lida) {
      card.add(botao(this, 0, 340, 300, 84, 'Voltar', true, () => {
        p.layer.destroy();
        this.telaCartas();
      }, 32));
      return;
    }
    card.add(plainText(this, -150, 262, 'Veio junto:', 23, TXT.roxoEscuro));
    card.add(fileiraDePremio(this, -150, 332, c.premio, 60, 100));
    card.add(botao(this, 176, 340, 240, 84, 'Guardar', true, () => {
      const premio = this.g.cartas.abrir(c.id);
      if (!premio) return;
      writeSave(this.g.state);
      this.atualizar();
      mostrarGanho(this, premio, 'Presente do bairro!', () => {
        p.layer.destroy();
        this.telaCartas();
      });
    }, 32));
  }

  private paginador(card: Phaser.GameObjects.Container, y: number, paginas: number, ir: (d: number) => void) {
    card.add(botao(this, -210, y, 150, 72, 'Antes', this.pagina > 0, () => ir(-1)));
    card.add(outlinedText(this, 0, y, `${this.pagina + 1} / ${paginas}`, 28, '#ffffff', TXT.contorno));
    card.add(botao(this, 210, y, 150, 72, 'Depois', this.pagina < paginas - 1, () => ir(1)));
  }

  /** Os números da carreira da doutora: abre pelo retrato no alto da cidade. */
  private telaCarteirinha() {
    const { card } = this.quadro('Carteirinha', 960);
    const c = carteirinha(this.g);
    card.add(caixa(this, 0, -270, 610, 244, 0xfff1b8, 0xffb020, 30));
    const moldura = this.add.graphics();
    moldura.fillStyle(COR.roxoBorda, 1).fillCircle(-196, -270, 98).fillStyle(0xf3e7fe, 1).fillCircle(-196, -270, 90);
    card.add([moldura, encaixada(this, -196, -270, 'fabrine-rosto', 168)]);
    const linha = (y: number, t: string, tam: number, cor: string) => {
      const o = this.add.text(-76, y, t, { fontFamily: FONT, fontSize: `${tam}px`, color: cor, fontStyle: 'bold' }).setOrigin(0, 0.5);
      return o.setScale(Math.min(1, 366 / o.width));
    };
    card.add([linha(-358, 'Dra. Fabrine', 34, TXT.roxoEscuro), linha(-318, c.titulo, 24, '#8a4a00'), linha(-280, `Capítulo ${c.capitulo.numero}: ${c.capitulo.titulo}`, 20, TXT.texto)]);
    card.add([barra(this, 100, -236, 352, 32, c.falta ? c.xp / c.falta : 1, 0xffb020), outlinedText(this, 100, -236, c.falta ? `Nível ${c.nivel}  ·  ${c.xp} / ${c.falta}` : `Nível ${c.nivel}: o maior de todos!`, 20, '#ffffff', TXT.contorno)]);
    card.add(linha(-192, c.proximo ? `No nível ${c.proximo.nivel}: ${c.proximo.nome}` : 'Todos os títulos conquistados!', 18, TXT.suave));
    c.numeros.forEach((n, k) => {
      const x = k % 2 ? 156 : -156;
      const y = -84 + Math.floor(k / 2) * 98;
      card.add([caixa(this, x, y, 298, 84, 0xffffff, 0xd9c9ef, 22), encaixada(this, x - 108, y, n.icone, 60)]);
      card.add(outlinedText(this, x + 34, y - 13, n.valor, 28, '#ffffff', TXT.roxo));
      card.add(plainText(this, x + 34, y + 20, n.nome, 19, TXT.suave));
    });
    const p = c.preferido;
    card.add(caixa(this, 0, 336, 610, 112, 0xe7fbff, COR.ciano, 26));
    if (p) card.add(encaixada(this, -236, 334, p.paciente.sprite, 96));
    card.add(plainText(this, p ? 46 : 0, 334, p ? `Paciente mais fiel: ${p.vezes} ${p.vezes === 1 ? 'atendimento' : 'atendimentos'}` : 'Atenda o primeiro paciente para começar a sua história!', 24, TXT.texto, p ? 440 : 540));
  }

  private telaCharme() {
    const p = this.quadro('Charme da clínica', 860);
    const { card } = p;
    const c = this.g.diversao.charme();
    const total = CHARME.metas.length;
    CHARME.metas.forEach((_, k) => {
      const est = this.add.image(((k % 5) - 2) * 104, -290 + Math.floor(k / 5) * 100, 'hud-estrela').setDisplaySize(88, 88);
      if (k >= c.nivel) est.setTint(0x9a8aa8).setAlpha(0.45);
      card.add(est);
    });
    card.add(outlinedText(this, 0, -90, `${c.pontos} pontos de charme`, 36, '#ffffff', TXT.roxo));
    card.add([barra(this, 0, -34, 500, 36, c.proxima ? c.pontos / c.proxima : 1, 0xffb020), outlinedText(this, 0, -34, c.proxima ? `${c.pontos} / ${c.proxima}` : 'Charme máximo!', 23, '#ffffff', TXT.contorno)]);
    const porcento = Math.round(c.nivel * CHARME.moedasPorNivel * 100);
    card.add([caixa(this, 0, 74, 580, 110, 0xfff1b8, 0xffb020, 26), plainText(this, 0, 74, c.nivel ? `Clínica bonita atrai mais gente:\n+${porcento}% de moedas em cada pedido` : 'Cada estrela rende 2% a mais de moedas em todos os pedidos.', 24, TXT.texto, 540)]);
    card.add(plainText(this, 0, 178, 'Plantas, bancos, casinhas e enfeites colocados no terreno dão pontos. Quanto mais caro, mais charme.', 21, TXT.suave, 560));
    const pego = this.g.state.diversao.charmePego;
    if (c.pronto) {
      card.add(botao(this, 0, 300, 420, 90, `Prêmio da estrela ${pego + 1}`, true, () => {
        const premio = this.g.diversao.pegarCharme();
        if (premio) this.ganhou(premio, p, () => this.telaCharme(), 'Que charme!');
      }, 32));
    } else {
      const pode = this.g.construcao.aberta();
      card.add(botao(this, 0, 300, 380, 90, pego >= total ? 'Tudo pego!' : pode ? 'Enfeitar o terreno' : 'Limpe o terreno antes', pode && pego < total, () => this.irPara('mundo', { editar: true }), 30));
    }
  }

  // --------------------------------------------------------------- temas do tabuleiro

  private telaTemas() {
    const p = this.quadro('Tabuleiros', 960);
    const { card } = p;
    const s = this.g.state.diversao;
    TEMAS.forEach((t, i) => {
      const x = i % 2 ? 156 : -156;
      const y = -270 + Math.floor(i / 2) * 280;
      const meu = s.temas.includes(t.id);
      const usando = s.tema === t.id;
      card.add(caixa(this, x, y, 296, 264, usando ? 0xe6f9a8 : 0xf3e7fe, usando ? 0x5fa52c : 0xcdb8e6, 26));
      const g = this.add.graphics();
      g.fillStyle(t.borda, 1).fillRoundedRect(x - 89, y - 119, 178, 142, 14).fillStyle(t.moldura, 1).fillRoundedRect(x - 85, y - 115, 170, 134, 11);
      for (let k = 0; k < 12; k++) g.fillStyle((k + Math.floor(k / 4)) % 2 ? t.escura : t.clara, 1).fillRect(x - 80 + (k % 4) * 40, y - 110 + Math.floor(k / 4) * 41, 40, 41);
      card.add([g, encaixada(this, x - 20, y - 48, 'curativos-3', 36), encaixada(this, x + 60, y - 90, 'petshop-4', 36), encaixada(this, x + 20, y - 8, 'remedios-2', 36)]);
      card.add(plainText(this, x, y + 45, t.nome, 23, TXT.roxoEscuro));
      if (usando) return card.add(plainText(this, x, y + 92, 'Em uso', 24, TXT.verdeEscuro));
      const b = botao(this, x, y + 92, 200, 62, meu ? 'Usar' : `    ${t.preco}`, meu || this.g.state.coins >= t.preco, () => {
        if (!this.g.diversao.usarTema(t.id)) return;
        som('premio');
        writeSave(this.g.state);
        this.atualizar();
        this.refazer(p, () => this.telaTemas());
      }, 27);
      if (!meu) b.add(this.add.image(-56, -2, 'hud-moeda').setDisplaySize(40, 40));
      return card.add(b);
    });
  }

  // --------------------------------------------------------------- cantinho da adoção

  private telaAdocao() {
    const ad = this.g.adocao;
    const a = ad.atual();
    if (!a) return this.telaAdotados();
    const p = this.quadro('Adoção', 1070, 660);
    const { card } = p;
    this.fichaDeAdocao(card, a, -376, a.historia);
    if (ad.pronto()) this.escolhaDaFamilia(p, a);
    else this.cuidadosDaAdocao(p, a);
    if (ad.adotados().length) {
      card.add(button(this, 0, 456, 330, 66, `Ver os adotados (${ad.adotados().length})`, COR.roxo, COR.roxoBorda, () => {
        p.layer.destroy();
        this.telaAdotados();
      }, 24));
    }
  }

  private spriteDoBicho(a: AdocaoDef) {
    return PATIENTS.find((d) => d.id === a.patientId)?.sprite ?? 'adocao';
  }

  /** Foto, nome e uma frase sobre o bichinho. */
  private fichaDeAdocao(card: Phaser.GameObjects.Container, a: AdocaoDef, y: number, texto: string) {
    const foto = this.add.graphics();
    foto.fillStyle(0xe2476c, 1).fillCircle(-212, y, 88).fillStyle(0xffe3ec, 1).fillCircle(-212, y, 80);
    card.add([caixa(this, 0, y, 620, 192, 0xfff6e0, 0xe0b878, 28), foto, encaixada(this, -212, y, this.spriteDoBicho(a), 138)]);
    card.add(this.add.text(-104, y - 62, a.nome, { fontFamily: FONT, fontSize: '32px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5));
    card.add(this.add.text(-104, y - 34, texto, { fontFamily: FONT, fontSize: '22px', color: TXT.texto, wordWrap: { width: 396 } }).setOrigin(0, 0));
  }

  private cuidadosDaAdocao(p: Popup, a: AdocaoDef) {
    const { card } = p;
    const ad = this.g.adocao;
    card.add(plainText(this, 0, -240, 'Antes de ganhar uma família, falta cuidar:', 25, TXT.roxoEscuro, 580));
    const feito = (i: number) => {
      if (!ad.cuidar(i)) return;
      writeSave(this.g.state);
      som('entregar');
      vibrar(20);
      this.atualizar();
      floatText(this, W / 2, 560, ad.pronto() ? 'Tudo pronto!' : 'Que cuidado bom!', '#ffd23f', 300);
      this.refazer(p, () => this.telaAdocao());
    };
    const lado = 168;
    a.itens.forEach((it, i) => card.add(this.casaDeEntrega(-206 + i * 206, -108, lado, it, ad.cuidou(i), () => feito(i))));
    // enxoval: caminha, ração e coleira
    const x = 206;
    const pago = ad.cuidou(ENXOVAL);
    const pode = ad.podeCuidar(ENXOVAL);
    const c = this.add.container(x, -108);
    c.add([caixa(this, 0, 0, lado, lado, pago ? 0xffe08a : pode ? 0xc9f2b0 : 0xfffdf8, pago ? 0xc98a12 : pode ? 0x5fa52c : 0xcdb8e6, 20), encaixada(this, 0, -14, 'hud-moeda', lado * 0.56).setAlpha(pago ? 0.4 : 1)]);
    c.add(pago ? visto(this, 0, 0, lado * 0.2) : outlinedText(this, 0, lado / 2 - 24, a.enxoval.toLocaleString('pt-BR'), 26, '#ffffff', TXT.contorno));
    if (!pago) {
      c.setSize(lado, lado).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (pode) return feito(ENXOVAL);
        som('erro');
        floatText(this, W / 2, 470, 'Ainda faltam moedas', '#ffe14d', 260);
      });
      if (pode) this.tweens.add({ targets: c, scale: 1.05, duration: 460, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    card.add(c);
    const nome = { petshop: 'Um agrado', remedios: 'Remédio', curativos: 'Curativo', fisio: 'Exercício' };
    [nome[a.itens[0].chain], nome[a.itens[1].chain], 'Enxoval'].forEach((t, i) => card.add(plainText(this, -206 + i * 206, 2, t, 21, TXT.suave, 190)));
    card.add(plainText(this, 0, 74, 'Os itens saem do tabuleiro. Depois, três famílias vêm conhecer o bichinho e você escolhe a certa.', 22, TXT.texto, 570));
    card.add([caixa(this, 0, 240, 560, 176, 0xfff1b8, 0xffb020, 26), plainText(this, 0, 176, 'Quando a família chegar', 22, TXT.suave), fileiraDePremio(this, 0, 236, PREMIO_ADOCAO, 70, 150)]);
    card.add(plainText(this, 0, 366, 'Acertar a família na primeira rende ingressos também.', 20, TXT.suave, 560));
  }

  private escolhaDaFamilia(p: Popup, a: AdocaoDef) {
    const { card } = p;
    const ad = this.g.adocao;
    card.add(caixa(this, 0, -196, 620, 136, 0xe7fbff, COR.ciano, 26));
    a.pistas.forEach((t, i) => {
      const y = -236 + i * 40;
      card.add([encaixada(this, -272, y, 'combina-coracao', 28), this.add.text(-248, y, t, { fontFamily: FONT, fontSize: '24px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5)]);
    });
    card.add(plainText(this, 0, -102, `Qual família combina com ${a.nome}?`, 25, TXT.roxoEscuro, 580));
    a.familias.forEach((f, i) => {
      const y = 4 + i * 150;
      const nao = ad.recusou(i);
      const linha = this.add.container(0, y);
      linha.add([caixa(this, 0, 0, 620, 138, nao ? 0xe1dbe9 : 0xf3e7fe, nao ? 0xaaa0b9 : 0xcdb8e6, 24), this.casinha(-246, 6, nao ? 0xaaa0b9 : [0xff8fb5, 0x42c9e0, 0xffb020][i])]);
      linha.add(this.add.text(-180, -58, f.nome, { fontFamily: FONT, fontSize: '25px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0));
      linha.add(this.add.text(-180, -24, nao ? f.porqueNao! : f.texto, { fontFamily: FONT, fontSize: '21px', color: nao ? '#8a1f3f' : TXT.texto, wordWrap: { width: 470 } }).setOrigin(0, 0));
      if (!nao) {
        linha.setSize(620, 138).setInteractive({ useHandCursor: true });
        linha.on('pointerdown', () => linha.setScale(0.98));
        linha.on('pointerout', () => linha.setScale(1));
        linha.on('pointerup', () => this.entregarParaFamilia(p, a, i));
      }
      card.add(linha);
    });
  }

  private casinha(x: number, y: number, cor: number) {
    const g = this.add.graphics();
    g.fillStyle(0xfffaf0, 1).fillRoundedRect(x - 34, y - 8, 68, 48, 8);
    g.fillStyle(cor, 1).fillTriangle(x - 48, y - 4, x + 48, y - 4, x, y - 46);
    g.fillStyle(0x7a4a12, 1).fillRoundedRect(x - 10, y + 12, 20, 28, 6);
    g.fillStyle(0x9fdcf0, 1).fillRoundedRect(x - 28, y + 6, 14, 14, 3).fillRoundedRect(x + 14, y + 6, 14, 14, 3);
    return g;
  }

  private entregarParaFamilia(p: Popup, a: AdocaoDef, i: number) {
    const r = this.g.adocao.escolher(i);
    if (!r) return;
    writeSave(this.g.state);
    if (!r.certo) {
      som('erro');
      vibrar(30);
      this.refazer(p, () => this.telaAdocao());
      return;
    }
    som('festa');
    confettiFx(this, W / 2, 420, 40, 332);
    this.atualizar();
    mostrarGanho(this, r.premio, `${a.nome} tem uma família!`, () => {
      const fim = () => {
        p.layer.destroy();
        this.telaAdotado(a);
      };
      if (r.todos) mostrarGanho(this, r.todos, 'Todos com família!', fim);
      else fim();
    });
  }

  /** O que aconteceu depois da adoção. */
  private telaAdotado(a: AdocaoDef) {
    const p = this.quadro(a.nome, 720);
    const { card } = p;
    this.fichaDeAdocao(card, a, -190, a.historia);
    card.add([caixa(this, 0, 60, 620, 236, 0xe9f9df, 0x8fce6b, 28), this.casinha(-236, 58, 0xff8fb5)]);
    card.add(this.add.text(-164, -34, a.familias[familiaCerta(a)].nome, { fontFamily: FONT, fontSize: '27px', color: '#3f7d1e', fontStyle: 'bold' }).setOrigin(0, 0.5));
    card.add(this.add.text(-164, -8, a.final, { fontFamily: FONT, fontSize: '24px', color: TXT.texto, wordWrap: { width: 450 } }).setOrigin(0, 0));
    card.add(botao(this, 0, 258, 300, 84, 'Continuar', true, () => {
      p.layer.destroy();
      if (this.g.adocao.atual()) this.telaAdocao();
      else this.telaAdotados();
    }, 32));
  }

  private telaAdotados() {
    const ad = this.g.adocao;
    const p = this.quadro('Com família', 1000);
    const { card } = p;
    const prox = ad.proximo();
    const aviso = !prox ? 'Todos os bichinhos encontraram uma casa. Obrigada, doutora!' : ad.atual() ? `${prox.nome} ainda espera por você.` : `O próximo bichinho chega no capítulo ${prox.desdeCapitulo}.`;
    card.add(plainText(this, 0, -396, aviso, 23, TXT.roxoEscuro, 600));
    ADOCOES.forEach((a, k) => {
      const tem = this.g.state.adocao.feitas.includes(a.id);
      const c = this.add.container(-206 + (k % 3) * 206, -268 + Math.floor(k / 3) * 186);
      const retrato = encaixada(this, 0, -22, this.spriteDoBicho(a), 104);
      if (!tem) retrato.setTint(0x5a4a78).setTintMode(Phaser.TintModes.FILL).setAlpha(0.3);
      const nome = plainText(this, 0, 58, tem ? a.nome : '?', 23, TXT.roxoEscuro);
      nome.setScale(Math.min(1, 170 / nome.width));
      c.add([caixa(this, 0, 0, 194, 174, tem ? 0xffe3ec : 0xe1dbe9, tem ? 0xe2476c : 0xaaa0b9, 26), retrato, nome]);
      if (tem) {
        c.setSize(194, 174).setInteractive({ useHandCursor: true }).on('pointerup', () => {
          som('toque');
          p.layer.destroy();
          this.telaAdotado(a);
        });
      }
      card.add(c);
    });
    if (ad.atual()) {
      card.add(botao(this, 0, 446, 300, 72, 'Voltar', true, () => {
        p.layer.destroy();
        this.telaAdocao();
      }, 28));
    }
  }

  // --------------------------------------------------------------- medalhas azuis

  private telaMedalhas() {
    const p = this.quadro('Medalhas azuis', 1000);
    const { card } = p;
    const n = medalhasDoBairro(this.g);
    const achadas = medalhasAchadas(this.g);
    card.add([encaixada(this, -236, -362, 'medalha-azul', 110), outlinedText(this, 60, -388, `${n} de ${TOTAL_DE_MEDALHAS}`, 38, '#ffffff', TXT.contorno), barra(this, 60, -340, 420, 34, n / TOTAL_DE_MEDALHAS, 0x3f7fd8)]);
    card.add(plainText(this, 0, -268, achadas.length === MEDALHAS.length ? 'Você achou todas as que estavam na rua!' : `Você achou ${achadas.length} na rua. Atenda pacientes e procure outras pela cidade.`, 21, TXT.roxoEscuro, 590));
    const porPagina = 4;
    const paginas = Math.max(1, Math.ceil(achadas.length / porPagina));
    this.pagina = Phaser.Math.Clamp(this.pagina, 0, paginas - 1);
    achadas.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina).forEach((m, k) => {
      const y = -152 + k * 144;
      card.add([caixa(this, 0, y, 610, 132, 0xe7f0ff, 0x3f7fd8, 24), encaixada(this, -246, y - 14, 'medalha-azul', 74), outlinedText(this, -246, y + 40, `Nº ${m.numero}`, 21, '#ffffff', '#1d437f')]);
      card.add(this.add.text(-184, y, m.texto, { fontFamily: FONT, fontSize: '21px', color: TXT.texto, wordWrap: { width: 474 } }).setOrigin(0, 0.5));
    });
    if (paginas > 1) {
      this.paginador(card, 430, paginas, (d) => {
        this.pagina += d;
        this.refazer(p, () => this.telaMedalhas());
      });
    }
  }

  // --------------------------------------------------------------- novidades

  private telaNovidades() {
    verNovidades(this.g);
    writeSave(this.g.state);
    const p = this.quadro('Novidades', 1000);
    const { card } = p;
    const lista = listaDeNovidades(this.g);
    const porPagina = 6;
    const paginas = Math.ceil(lista.length / porPagina);
    this.pagina = Phaser.Math.Clamp(this.pagina, 0, paginas - 1);
    card.add(plainText(this, 0, -396, 'O bairro cresceu! Veja o que chegou e onde achar.', 24, TXT.roxoEscuro, 600));
    lista.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina).forEach((n, k) => {
      const y = -306 + k * 122;
      const aberta = this.g.chapter() >= n.desdeCapitulo;
      card.add([caixa(this, 0, y, 610, 110, aberta ? 0xf3e7fe : 0xece8ef, aberta ? 0xcdb8e6 : 0xcfc8d6, 24), encaixada(this, -248, y, n.icone, 80).setAlpha(aberta ? 1 : 0.5)]);
      const nome = this.add.text(-190, y - 24, n.nome, { fontFamily: FONT, fontSize: '27px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5);
      const texto = this.add.text(-190, y + 20, aberta ? n.texto : `Chega no capítulo ${n.desdeCapitulo} da história.`, { fontFamily: FONT, fontSize: '20px', color: TXT.texto, wordWrap: { width: 480 } }).setOrigin(0, 0.5);
      card.add([nome.setScale(Math.min(1, 480 / nome.width)), texto]);
    });
    this.paginador(card, 432, paginas, (d) => {
      this.pagina += d;
      this.refazer(p, () => this.telaNovidades());
    });
  }

  /** Os minigames que o capítulo acabou de abrir, com um atalho para cada um. */
  private telaMinigamesNovos() {
    const novos = this.g.minigames.novos();
    if (!novos.length) return this.sair();
    this.g.minigames.verNovos();
    writeSave(this.g.state);
    som('festa');
    const cap = this.g.chapter();
    const seguinte = minigamesDoCapitulo(cap + 1).length;
    const alto = 250 + novos.length * 176;
    const { card } = this.quadro('Minigames novos!', alto);
    card.add(plainText(this, 0, -alto / 2 + 84, `O capítulo ${cap} abriu ${novos.length === 1 ? 'um jogo' : `${novos.length} jogos`} na cidade.`, 25, TXT.roxoEscuro, 600));
    novos.forEach((m, k) => {
      const y = -alto / 2 + 206 + k * 176;
      const nome = this.add.text(-166, y - 48, m.nome, { fontFamily: FONT, fontSize: '28px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5);
      const como = this.add.text(-166, y + 18, m.como, { fontFamily: FONT, fontSize: '18px', color: TXT.texto, wordWrap: { width: 330 } }).setOrigin(0, 0.5);
      card.add([caixa(this, 0, y, 620, 162, 0xf3e7fe, 0xcdb8e6, 26), encaixada(this, -240, y, m.icone, 112), nome.setScale(Math.min(1, 330 / nome.width)), como]);
      card.add(botao(this, 240, y, 118, 74, 'Jogar', true, () => this.irPara(cenaDoMinigame(m.id)), 26));
    });
    card.add(plainText(this, 0, -alto / 2 + 148 + novos.length * 176, seguinte ? `O capítulo ${cap + 1} abre mais ${seguinte}!` : 'Agora todos os minigames estão abertos!', 23, TXT.roxoEscuro, 600));
  }

  // --------------------------------------------------------------- decisões do bairro

  /** Rosto de quem fala, nome e o balão com o texto. */
  private falaDoVizinho(p: Popup, quem: PersonagemId, texto: string, y = -196) {
    const def = PERSONAGENS[quem];
    p.card.add([caixa(this, 0, y, 610, 330, 0xfff8ec, def.cor, 30), encaixada(this, -216, y - 32, `${def.sprite}-rosto`, 150), outlinedText(this, -216, y + 66, def.nome, 23, '#ffffff', Phaser.Display.Color.IntegerToColor(def.cor).darken(30).rgba)]);
    p.card.add(this.add.text(-122, y, texto, { fontFamily: FONT, fontSize: '25px', color: TXT.texto, fontStyle: 'bold', wordWrap: { width: 404 }, lineSpacing: 5 }).setOrigin(0, 0.5));
  }

  private telaDecisao() {
    const agora = decisaoNaRua(this.g);
    if (!agora) return this.sair();
    const { decisao } = agora;
    const p = this.quadro(decisao.titulo, 860);
    const { card } = p;
    if (agora.tipo === 'volta') {
      this.falaDoVizinho(p, decisao.quem, agora.caminho.volta);
      card.add([plainText(this, 0, 16, `Você escolheu: ${agora.caminho.texto[0].toLowerCase() + agora.caminho.texto.slice(1)}`, 22, TXT.suave, 590), fileiraDePremio(this, 0, 100, agora.caminho.premio, 84)]);
      if (decisao === DECISOES[DECISOES.length - 1]) card.add([plainText(this, 0, 186, 'E, por ter ajudado o bairro inteiro:', 22, TXT.roxoEscuro, 590), fileiraDePremio(this, 0, 238, PREMIO_TODAS_AS_DECISOES, 56)]);
      card.add(botao(this, 0, 336, 420, 92, 'Receber', true, () => {
        const premio = ouvirVolta(this.g);
        if (!premio) return;
        writeSave(this.g.state);
        this.atualizar();
        mostrarGanho(this, premio, 'Obrigado, doutora!', () => this.sair());
      }, 34));
      return;
    }
    this.falaDoVizinho(p, decisao.quem, decisao.pedido);
    card.add(plainText(this, 0, 6, 'O que você decide?', 27, TXT.roxoEscuro, 590));
    decisao.caminhos.forEach((c, k) => this.caminho(p, 104 + k * 138, c, k as 0 | 1, decisao.quem));
    card.add(plainText(this, 0, 352, 'Não existe escolha errada. Alguns atendimentos depois, o vizinho volta para contar no que deu.', 19, TXT.suave, 590));
  }

  /** Botão de um caminho, com o que ele custa. */
  private caminho(p: Popup, y: number, c: CaminhoDef, k: 0 | 1, quem: PersonagemId) {
    const pode = podePagar(this.g, c);
    const [cor, borda] = k ? [COR.roxo, COR.roxoBorda] : [COR.ciano, COR.cianoEscuro];
    const b = button(this, 0, y, 600, 118, '', pode ? cor : 0xb9a9c9, pode ? borda : 0x8e7ca3, () => {
      if (!pode) {
        som('erro');
        return floatText(this, W / 2, 670 + y, 'Ainda falta para este caminho', '#ffb3c0', 260);
      }
      if (!escolher(this.g, k)) return;
      writeSave(this.g.state);
      this.atualizar();
      this.refazer(p, () => {
        const q = this.quadro('Combinado!', 700);
        this.falaDoVizinho(q, quem, c.resposta, -96);
        q.card.add([plainText(this, 0, 118, 'Continue atendendo: daqui a pouco tem notícia!', 22, TXT.suave, 590), botao(this, 0, 226, 360, 88, 'Voltar', true, () => this.sair(), 32)]);
      });
    });
    const [tex, custo] = c.custo?.moedas ? ['hud-moeda', c.custo.moedas] : c.custo?.energia ? ['hud-energia', c.custo.energia] : c.custo?.patinhas ? ['combina-patinha', c.custo.patinhas] : ['', 0];
    const titulo = outlinedText(this, 0, -20, c.texto, 31, '#ffffff', '#00000066');
    const preco = outlinedText(this, tex ? 16 : 0, 28, tex ? `Custa ${custo}` : 'De graça', 23, pode ? '#fff3c4' : '#ffd6de', '#00000066');
    b.add([titulo, preco]);
    if (tex) b.add(encaixada(this, -preco.width / 2 - 14, 28, tex, 38));
    p.card.add(b);
  }

  // --------------------------------------------------------------- guia da clínica

  private telaGuia() {
    const atual = etapaAtual(this.g);
    if (atual < 0) return this.sair();
    const e = GUIA_DA_CLINICA[atual];
    const aberta = etapaAberta(this.g, atual);
    const p = this.quadro('Guia da clínica', 980);
    const { card } = p;
    card.add([caixa(this, 0, -336, 610, 124, 0xe7fbff, COR.ciano, 28), encaixada(this, -236, -338, `${PERSONAGENS[e.quem].sprite}-rosto`, 112)]);
    const linha = (y: number, t: string, tam: number, cor: string) => {
      const o = this.add.text(-164, y, t, { fontFamily: FONT, fontSize: `${tam}px`, color: cor, fontStyle: 'bold' }).setOrigin(0, 0.5);
      card.add(o.setScale(Math.min(1, 450 / o.width)));
    };
    linha(-360, `${atual + 1}. ${e.nome}`, 28, TXT.roxoEscuro);
    linha(-318, aberta ? e.fala : `Esta parte começa no capítulo ${e.desdeCapitulo}.`, 21, TXT.texto);
    e.passos.forEach((x, k) => {
      const y = -196 + k * 130;
      const pego = passoPego(this.g, x.id);
      const feito = aberta && passoFeito(this.g, x.id);
      card.add([caixa(this, 0, y, 610, 116, pego ? 0xe9f9df : feito ? 0xfff1b8 : 0xf3e7fe, pego ? 0x8fce6b : feito ? 0xffb020 : 0xcdb8e6, 24), encaixada(this, -248, y, x.icone, 80)]);
      card.add(this.add.text(-192, y - 24, x.texto, { fontFamily: FONT, fontSize: '23px', color: TXT.roxoEscuro, fontStyle: 'bold', wordWrap: { width: 320 } }).setOrigin(0, 0.5));
      if (pego) return card.add(visto(this, 226, y, 26));
      const [tex, txt] = partesDoPremio(x.premio)[0];
      card.add([encaixada(this, -174, y + 31, tex, 38), outlinedText(this, -148, y + 31, txt, 23, '#7a4a12', '#ffffff').setOrigin(0, 0.5)]);
      if (feito) {
        return card.add(botao(this, 220, y, 144, 70, 'Pegar', true, () => {
          const r = pegarPasso(this.g, x.id);
          if (r) this.ganhou(r, p, () => this.telaGuia());
        }, 27));
      }
      if (aberta) card.add(button(this, 220, y, 144, 70, 'Ir', COR.roxo, COR.roxoBorda, () => this.irDoGuia(x.id), 27));
      return card;
    });
    if (etapaCheia(this.g, atual)) {
      card.add(botao(this, 0, 386, 460, 92, 'Pegar o presente da etapa', true, () => {
        const r = pegarEtapaDoGuia(this.g, atual);
        if (!r) return;
        writeSave(this.g.state);
        this.atualizar();
        mostrarGanho(this, r, 'Etapa completa!', () => {
          p.layer.destroy();
          this.telaGuia();
        });
      }, 30));
      return;
    }
    card.add([plainText(this, -190, 386, 'Os quatro juntos rendem:', 22, TXT.roxoEscuro, 200), fileiraDePremio(this, 90, 382, e.premio, 62, 112)]);
  }

  /** Leva direto à tela que o passo apresenta. */
  private irDoGuia(id: PassoDoGuia) {
    const aqui: Partial<Record<PassoDoGuia, PainelDiversao>> = { carta: 'cartas', memoria: 'memoria', canteiro: 'cavar', receita: 'receita', plantao: 'plantao', ajudante: 'ajudantes', van: 'van', prontuario: 'prontuarios' };
    const painel = aqui[id];
    if (painel) this.scene.restart({ de: this.de, painel });
    else if (id === 'fases') this.irPara('combina');
    else this.scene.start('premios', { de: this.de, painel: id === 'figurinha' ? 'album' : id });
  }

  // --------------------------------------------------------------- prontuários dos pacientes especiais

  private telaProntuarios() {
    const p = this.quadro('Prontuários', 1000);
    const { card } = p;
    const lista = prontuarios(this.g);
    const porPagina = 8;
    const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
    this.pagina = Phaser.Math.Clamp(this.pagina, 0, paginas - 1);
    card.add(plainText(this, 0, -400, lista.length ? 'Os pacientes que fizeram a história da clínica.' : 'Resolva um caso especial para abrir o primeiro prontuário.', 23, TXT.roxoEscuro, 600));
    lista.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina).forEach((x, k) => {
      const pronto = x.completo && !x.guardado;
      const c = this.add.container(k % 2 ? 156 : -156, -290 + Math.floor(k / 2) * 172);
      c.add([caixa(this, 0, 0, 298, 158, pronto ? 0xfff1b8 : x.guardado ? 0xe9f9df : 0xe7fbff, pronto ? 0xffb020 : x.guardado ? 0x8fce6b : COR.ciano, 26), encaixada(this, -82, 0, this.retratoDo(x), 112)]);
      const nome = this.add.text(-18, -36, x.pet, { fontFamily: FONT, fontSize: '25px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5);
      nome.setScale(Math.min(1, 156 / nome.width));
      const tutor = this.add.text(-18, -4, PERSONAGENS[x.quem].nome, { fontFamily: FONT, fontSize: '18px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5);
      tutor.setScale(Math.min(1, 156 / tutor.width));
      c.add([nome, tutor, barra(this, 58, 36, 150, 28, x.paginas.length / x.total, x.completo ? 0x7ed957 : 0xffb020), outlinedText(this, 58, 36, `${x.paginas.length} de ${x.total}`, 18, '#ffffff', TXT.contorno)]);
      if (x.guardado) c.add(visto(this, 126, -56, 15));
      if (pronto) this.tweens.add({ targets: c, scale: 1.03, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      c.setSize(298, 158).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        som('toque');
        p.layer.destroy();
        this.telaProntuario(x.pet);
      });
      card.add(c);
    });
    this.paginador(card, 420, paginas, (d) => {
      this.pagina += d;
      this.refazer(p, () => this.telaProntuarios());
    });
  }

  private retratoDo(x: Prontuario) {
    return PATIENTS.find((d) => d.id === x.patientId)?.sprite ?? 'prontuario';
  }

  /** As anotações da Fabrine sobre um paciente, uma página por caso. */
  private telaProntuario(pet: string) {
    const x = prontuarios(this.g).find((q) => q.pet === pet);
    if (!x) return this.telaProntuarios();
    const p = this.quadro(x.pet, 1000);
    const { card } = p;
    card.add([caixa(this, 0, -346, 610, 124, 0xe7fbff, COR.ciano, 26), encaixada(this, -236, -348, this.retratoDo(x), 104)]);
    card.add(this.add.text(-164, -368, `Quem traz: ${PERSONAGENS[x.quem].nome}`, { fontFamily: FONT, fontSize: '24px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5));
    card.add(this.add.text(-164, -330, x.completo ? 'História completa' : `${x.paginas.length} de ${x.total} páginas escritas`, { fontFamily: FONT, fontSize: '21px', color: TXT.suave, fontStyle: 'bold' }).setOrigin(0, 0.5));
    x.paginas.forEach((c, k) => {
      const y = -216 + k * 118;
      card.add(caixa(this, 0, y, 610, 108, 0xfffaf0, 0xe0b878, 22));
      card.add(this.add.text(-284, y - 32, `Cap. ${c.capitulo}: ${c.titulo}`, { fontFamily: FONT, fontSize: '22px', color: '#7a4a12', fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add(this.add.text(-284, y + 15, NOTAS[c.id], { fontFamily: FONT, fontSize: '20px', color: TXT.texto, wordWrap: { width: 568 } }).setOrigin(0, 0.5));
    });
    if (x.paginas.length < x.total) card.add(plainText(this, 0, -216 + x.paginas.length * 118, 'As próximas páginas vêm com a história...', 21, TXT.suave, 560));
    const voltar = () => {
      p.layer.destroy();
      this.telaProntuarios();
    };
    if (!x.completo || x.guardado) {
      card.add(botao(this, 0, 412, 300, 84, 'Voltar', true, voltar, 32));
      return;
    }
    const b = botao(this, 0, 412, 440, 88, `Guardar   +${PATINHAS_DO_PRONTUARIO}      `, true, () => {
      if (!guardarProntuario(this.g, pet)) return;
      writeSave(this.g.state);
      som('premio');
      confettiFx(this, W / 2, H / 2 - 100);
      this.atualizar();
      voltar();
    }, 32);
    b.add(this.add.image(146, -4, 'combina-patinha').setDisplaySize(50, 50));
    card.add(b);
  }

  // --------------------------------------------------------------- caderno de histórias

  private cenasVistas(): CenaDef[] {
    return CENAS.filter((c) => this.g.state.seenChapters.includes(c.id));
  }

  private telaHistorias() {
    const p = this.quadro('Histórias', 1000);
    const { card } = p;
    const lista = this.cenasVistas();
    const porPagina = 6;
    const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
    this.pagina = Phaser.Math.Clamp(this.pagina, 0, paginas - 1);
    card.add(plainText(this, 0, -400, lista.length ? 'Toque numa cena para ver de novo.' : 'As cenas da história aparecem aqui depois de vistas.', 23, TXT.roxoEscuro, 600));
    lista.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina).forEach((c, k) => {
      const y = -310 + k * 116;
      const linha = this.add.container(0, y);
      const quem = c.falas.find((f) => f.quem !== 'narrador' && f.quem !== 'fabrine')?.quem ?? 'fabrine';
      const rosto = quem === 'narrador' ? 'fabrine-rosto' : `${PERSONAGENS[quem].sprite}-rosto`;
      const n = CENAS.filter((x) => x.quando.capitulo === c.quando.capitulo).indexOf(c) + 1;
      const inicio = c.falas[0].texto;
      linha.add([caixa(this, 0, 0, 610, 106, 0xf3e7fe, 0xcdb8e6, 24), encaixada(this, -250, 0, this.textures.exists(rosto) ? rosto : 'fabrine-rosto', 80)]);
      linha.add(this.add.text(-196, -28, `Capítulo ${c.quando.capitulo}, cena ${n}`, { fontFamily: FONT, fontSize: '21px', color: TXT.roxoEscuro, fontStyle: 'bold' }).setOrigin(0, 0.5));
      linha.add(this.add.text(-196, 14, inicio.length > 78 ? `${inicio.slice(0, 76)}...` : inicio, { fontFamily: FONT, fontSize: '19px', color: TXT.texto, wordWrap: { width: 480 } }).setOrigin(0, 0.5));
      linha.setSize(610, 106).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        som('toque');
        const s = this.g.state;
        tocarCena(this, c, !s.clinicaComprada || c.quando.capitulo <= 2 ? 'cena-clinica-venda' : this.textures.exists('mundo-obj-clinica-nova-0') ? (c.quando.capitulo > 3 ? 'mundo-obj-clinica-nova-0' : 'mundo-obj-clinica-velha-0') : 'cena-clinica-venda', () => {});
      });
      card.add(linha);
    });
    this.paginador(card, 420, paginas, (d) => {
      this.pagina += d;
      this.refazer(p, () => this.telaHistorias());
    });
  }
}
