// Central de prêmios: abre por cima do mapa ou do tabuleiro (que ficam pausados embaixo).
// Mostra uma grade com tudo o que rende prêmio; cada quadro abre o seu painel.
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import type { Painel } from '../core/Premios';
import { faltaDaSemana } from '../core/dia';
import { writeSave } from '../core/save';
import { PREMIO_DIA_COMPLETO } from '../data/diarias';
import { PERSONAGENS } from '../data/historia';
import { PATIENTS } from '../data/patients';
import {
  ALBUM, COLA_POR_TROCA, CONQUISTAS, CORACOES, CORRIDA, ELOGIO, FATIAS_ROLETA, FICHAS, FIGURINHAS, PASSE, PREMIO_ALBUM, PREMIOS_AMIZADE,
  PREMIOS_CONQUISTA, PRESENTES_DIARIOS, type Premio,
} from '../data/premios';
import { boasVindas } from '../ui/boasVindas';
import { FONT, button, closeButton, hudPill, outlinedText, plainText, popupFrame, ribbon, type Popup, mostrarMoedas } from '../ui/kit';
import { pedirFundos } from '../ui/fundos';
import { confettiFx } from '../ui/fx';
import { COR, TXT } from '../ui/paleta';
import { encaixada, fileiraDePremio, mostrarGanho, partesDoPremio } from '../ui/premio';
import { barra, botao, caixa, prazo, visto } from '../ui/quadros';
import { som } from '../ui/som';
import { ALTURA, cobrir, FOLGA, H, prepararCamera, W } from '../ui/tela';

export type PainelPremios = Painel | 'fora';

const QUADROS: { id: Painel; nome: string; icone: string }[] = [
  { id: 'diario', nome: 'Presente diário', icone: 'hud-calendario' },
  { id: 'tarefas', nome: 'Tarefas do dia', icone: 'hud-chave' },
  { id: 'roleta', nome: 'Roleta', icone: 'hud-roleta' },
  { id: 'cofre', nome: 'Cofrinho', icone: 'hud-cofre' },
  { id: 'passe', nome: 'Passe da semana', icone: 'hud-passe' },
  { id: 'corrida', nome: 'Corrida do bairro', icone: 'hud-bandeira' },
  { id: 'album', nome: 'Figurinhas', icone: 'hud-figurinhas' },
  { id: 'amigos', nome: 'Pacientes amigos', icone: 'combina-coracao' },
  { id: 'mural', nome: 'Mural de elogios', icone: 'hud-estrela' },
  { id: 'conquistas', nome: 'Conquistas', icone: 'hud-trofeu' },
];

/** Abre a central por cima de `de`, que fica pausada e recebe o evento "resume" ao voltar. */
export function abrirPremios(de: Phaser.Scene, painel?: PainelPremios) {
  if (de.scene.isActive('premios')) return;
  de.scene.launch('premios', { de: de.scene.key, painel });
  de.scene.bringToTop('premios');
  de.scene.pause();
}

export class PremiosScene extends Phaser.Scene {
  private g!: Game;
  private de = 'mundo';
  private painel?: PainelPremios;
  private grade!: Phaser.GameObjects.Container;
  private moedas!: Phaser.GameObjects.Text;
  private energia!: Phaser.GameObjects.Text;
  private pagina = 0; // página aberta do álbum

  constructor() {
    super('premios');
  }

  init(d: { de: string; painel?: PainelPremios }) {
    this.g = this.registry.get('game');
    this.de = d.de;
    this.painel = d.painel;
    this.pagina = 0;
  }

  preload() {
    if (!this.painel) pedirFundos(this, ['fundo-praca-festa']);
  }

  create() {
    prepararCamera(this);
    this.scene.bringToTop();
    this.cameras.main.fadeIn(180, 26, 15, 46);
    const direto = this.painel;
    this.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, direto ? 0.55 : 1).setInteractive();
    if (!direto) {
      const fundo = this.textures.exists('fundo-praca-festa') ? 'fundo-praca-festa' : 'fundo-bairro';
      cobrir(this.add.image(0, 0, fundo));
      const veu = this.add.graphics();
      veu.fillGradientStyle(COR.noite, COR.noite, COR.noite, COR.noite, 0.25, 0.25, 0.7, 0.7).fillRect(0, -FOLGA, W, ALTURA);
    }
    this.grade = this.add.container(0, 0);
    // carteira no alto, para ver o prêmio entrando
    hudPill(this, 40, 52, 140);
    this.add.image(44, 52, 'hud-moeda').setDisplaySize(60, 60);
    this.moedas = outlinedText(this, 122, 52, '', 28, TXT.texto, '#ffffff');
    hudPill(this, 214, 52, 130);
    this.add.image(218, 52, 'hud-energia').setDisplaySize(60, 60);
    this.energia = outlinedText(this, 290, 52, '', 28, TXT.texto, '#ffffff');
    if (direto) this.abrir(direto);
    else {
      closeButton(this, W - 52, 56, () => this.sair());
      const f = this.add.container(W / 2, 142);
      f.add([ribbon(this, 420, 78, COR.roxo, COR.roxoBorda), outlinedText(this, 0, -2, 'Prêmios', 46, TXT.dourado, TXT.roxoEscuro)]);
      this.montarGrade();
      // os jogos rápidos e os desafios ficam na outra central
      if (this.g.diversao.aberta()) {
        const b = botao(this, W / 2, 1238 + FOLGA / 2, 380, 70, '    Ir para a Diversão', true, () => {
          writeSave(this.g.state);
          this.scene.start('diversao', { de: this.de });
        }, 28);
        b.add(this.add.image(-152, -2, 'ingresso').setDisplaySize(56, 56));
      }
      boasVindas(this, this.g, 'premios');
    }
    this.atualizar();
  }

  private sair() {
    writeSave(this.g.state);
    this.scene.resume(this.de);
    this.scene.stop();
  }

  private atualizar() {
    mostrarMoedas(this.moedas, this.g.state.coins, 88);
    this.energia.setText(String(this.g.state.energy));
  }

  // =============================================================== grade

  private montarGrade() {
    this.grade.removeAll(true);
    const pend = this.g.premios.pendentes();
    const lw = 324;
    const lh = 186;
    QUADROS.forEach((q, k) => {
      const c = this.add.container(W / 2 + (k % 2 ? 1 : -1) * (lw / 2 + 8), 300 + Math.floor(k / 2) * (lh + 14));
      const tem = pend.includes(q.id);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.3).fillRoundedRect(-lw / 2, -lh / 2 + 8, lw, lh, 30);
      g.fillStyle(tem ? 0xc98a12 : COR.roxoBorda, 1).fillRoundedRect(-lw / 2, -lh / 2 + 4, lw, lh, 30);
      g.fillStyle(tem ? 0xffd23f : COR.roxo, 1).fillRoundedRect(-lw / 2, -lh / 2, lw, lh, 30);
      g.fillStyle(0xfff8ec, 1).fillRoundedRect(-lw / 2 + 8, -lh / 2 + 8, lw - 16, lh - 16, 24);
      const ic = encaixada(this, -lw / 2 + 72, -14, q.icone, 104);
      c.add([g, ic]);
      c.add(plainText(this, 58, -34, q.nome, 25, TXT.roxoEscuro, 180));
      c.add(plainText(this, 58, 26, this.resumo(q.id), 19, TXT.suave, 180));
      if (tem) {
        this.tweens.add({ targets: ic, angle: { from: -6, to: 6 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        const a = this.add.graphics();
        a.fillStyle(0xffffff, 1).fillCircle(lw / 2 - 16, -lh / 2 + 14, 20);
        a.fillStyle(0xd7263d, 1).fillCircle(lw / 2 - 16, -lh / 2 + 14, 16);
        c.add([a, outlinedText(this, lw / 2 - 16, -lh / 2 + 13, '!', 24, '#ffffff', '#8a1020')]);
      }
      c.setSize(lw, lh).setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => c.setScale(0.96));
      c.on('pointerout', () => c.setScale(1));
      c.on('pointerup', () => {
        c.setScale(1);
        som('toque');
        this.abrir(q.id);
      });
      this.grade.add(c);
    });
  }

  /** Linha curta com a situação de cada quadro. */
  private resumo(id: Painel): string {
    const p = this.g.premios;
    const s = this.g.state.premios;
    const agora = Date.now();
    switch (id) {
      case 'tarefas': return `${this.g.dailyTasks().filter((t) => t.claimed).length} de 3 feitas`;
      case 'diario': return p.podePegarDiario() ? `Dia ${s.login.passo + 1} esperando` : 'Volte amanhã';
      case 'roleta': return p.giros() ? `${p.giros()} ${p.giros() === 1 ? 'giro' : 'giros'}` : 'Giro grátis amanhã';
      case 'cofre': return `${s.cofre.moedas} de ${p.capacidadeDoCofre()} moedas`;
      case 'passe': return `Etapa ${Math.min(PASSE.etapas.length, Math.floor(p.passe().pontos / PASSE.pontosPorEtapa))} de ${PASSE.etapas.length}`;
      case 'corrida':
        if (!p.corridaLiberada()) return `Libera no nível ${CORRIDA.desdeNivel}`;
        if (s.corrida) return s.corrida.lugar ? `${s.corrida.lugar}º lugar!` : `${s.corrida.eu} de ${CORRIDA.meta} pedidos`;
        return p.podeCorrer() ? 'Largada aberta' : `Próxima em ${prazo(s.corridaLivreEm - agora)}`;
      case 'album': return s.album.pacotes ? `${s.album.pacotes} ${s.album.pacotes === 1 ? 'pacote' : 'pacotes'} para abrir` : `${p.figurinhasDiferentes()} de ${FIGURINHAS.length}`;
      case 'amigos': return `${PATIENTS.reduce((n, x) => n + p.amizade(x.id).coracoes, 0)} de ${PATIENTS.length * CORACOES.length} corações`;
      case 'mural': return `${s.mural.elogios} de ${p.metaDoMural()} elogios`;
      case 'conquistas': return `${CONQUISTAS.reduce((n, c) => n + p.conquista(c).etapa, 0)} de ${CONQUISTAS.length * 3} medalhas`;
    }
  }

  // =============================================================== painéis

  private abrir(id: PainelPremios) {
    const telas: Record<PainelPremios, () => void> = {
      tarefas: () => this.telaTarefas(),
      diario: () => this.telaDiario(),
      roleta: () => this.telaRoleta(),
      cofre: () => this.telaCofre(),
      passe: () => this.telaPasse(),
      album: () => this.telaAlbum(),
      conquistas: () => this.telaConquistas(),
      amigos: () => this.telaAmigos(),
      corrida: () => this.telaCorrida(),
      mural: () => this.telaMural(),
      fora: () => this.telaFora(),
    };
    telas[id]();
  }

  private quadro(titulo: string, h: number, cy = 660): Popup {
    return popupFrame(this, titulo, 680, h, () => this.voltar(), { cy });
  }

  /** Fechou um painel: volta à grade, ou ao jogo se ele foi aberto direto. */
  private voltar() {
    if (!this.painel) return this.montarGrade();
    // voltando de "enquanto você esteve fora", o presente do dia vem em seguida
    // (fechar no X também guarda as moedas: ninguém perde o que rendeu)
    if (this.painel === 'fora' && this.g.premios.pegarAusencia()) this.atualizar();
    if (this.painel === 'fora' && this.g.premios.podePegarDiario()) {
      this.painel = 'diario';
      return this.telaDiario();
    }
    this.sair();
  }

  /** Mostra o que chegou, salva e redesenha o painel. */
  private ganhou(premio: Premio, p: Popup, refazer: (() => void) | null, titulo?: string) {
    writeSave(this.g.state);
    this.atualizar();
    mostrarGanho(this, premio, titulo, () => {
      if (!refazer) return p.close();
      p.layer.destroy();
      refazer();
    });
  }

  // --------------------------------------------------------------- tarefas do dia

  private telaTarefas() {
    const p = this.quadro('Tarefas do dia', 850);
    const { card } = p;
    const linha = (y: number, nome: string, feito: number, meta: number, premio: [string, string], estado: 'andando' | 'pronto' | 'pego', pegar: () => void) => {
      card.add(caixa(this, 0, y, 612, 132, estado === 'pronto' ? 0xe6f9a8 : 0xf3e7fe, 0xcdb8e6, 26));
      card.add(this.add.text(-284, y - 32, nome, { fontFamily: FONT, fontSize: '25px', color: TXT.texto, fontStyle: 'bold' }).setOrigin(0, 0.5));
      card.add(barra(this, -119, y + 20, 330, 28, feito / meta));
      card.add(outlinedText(this, -119, y + 20, `${feito} / ${meta}`, 20, '#ffffff', TXT.contorno));
      card.add(encaixada(this, 108, y - 8, premio[0], 56));
      card.add(outlinedText(this, 108, y + 38, premio[1], 20, '#7a4a12', '#ffffff'));
      card.add(estado === 'pego' ? visto(this, 232, y, 26) : botao(this, 232, y, 130, 66, 'Pegar', estado === 'pronto', pegar, 26));
    };
    this.g.dailyTasks().forEach((t, k) =>
      linha(-270 + k * 150, t.def.nome, t.done, t.def.meta, partesDoPremio({ ...t.def.premio, presente: t.def.premio.presente ? 1 : 0 })[0], t.claimed ? 'pego' : t.ready ? 'pronto' : 'andando', () => {
        if (this.g.claimDaily(t.def.id)) this.ganhou({ ...t.def.premio, presente: t.def.premio.presente ? 1 : 0 }, p, () => this.telaTarefas());
      }),
    );
    const extra = this.g.streakBonus();
    const premio = { moedas: PREMIO_DIA_COMPLETO.moedas + extra, energia: PREMIO_DIA_COMPLETO.energia, coringa: 1 };
    const feitas = this.g.dailyTasks().filter((t) => t.claimed).length;
    const pego = this.g.state.diarias.resgatadas.includes('dia');
    linha(200, 'Dia completo', feitas, 3, ['item-coringa', 'e mais'], pego ? 'pego' : this.g.canClaimDayBonus() ? 'pronto' : 'andando', () => {
      if (this.g.claimDayBonus()) this.ganhou(premio, p, () => this.telaTarefas(), 'Dia completo!');
    });
    const seq = this.g.dailyStreak();
    card.add(plainText(this, 0, 330, seq > 0 ? `Sequência: ${seq} ${seq === 1 ? 'dia' : 'dias seguidos'}. Cada dia a mais rende mais moedas!` : 'As tarefas mudam à meia-noite. Faça as três todo dia para ganhar mais.', 22, TXT.suave, 580));
  }

  // --------------------------------------------------------------- presente diário

  private telaDiario() {
    const p = this.quadro('Presente diário', 860);
    const { card } = p;
    const s = this.g.state.premios.login;
    const pode = this.g.premios.podePegarDiario();
    // depois de pegar o 7º do dia, a fila volta ao começo: mostra a semana inteira pega até amanhã
    const pegos = !pode && s.passo === 0 ? PRESENTES_DIARIOS.length : s.passo;
    PRESENTES_DIARIOS.forEach((premio, k) => {
      const grande = k === 6;
      const x = grande ? 0 : ((k % 3) - 1) * 206;
      const y = grande ? 182 : -240 + Math.floor(k / 3) * 208;
      const w = grande ? 606 : 192;
      const vez = pode && k === s.passo;
      card.add(caixa(this, x, y, w, 192, vez ? 0xfff1b8 : k < pegos ? 0xe3dcea : 0xf3e7fe, vez ? 0xffb020 : 0xcdb8e6, 26));
      card.add(outlinedText(this, x, y - 70, `Dia ${k + 1}`, 24, '#ffffff', vez ? '#b36b00' : TXT.roxoEscuro));
      const f = fileiraDePremio(this, x, y - 2, premio, grande ? 84 : 68, grande ? 150 : 84);
      card.add(f);
      if (k < pegos) {
        f.setAlpha(0.45);
        card.add(visto(this, x + w / 2 - 28, y + 66, 20));
      } else if (vez) this.tweens.add({ targets: f, scale: 1.08, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    card.add(
      botao(this, 0, 338, 340, 86, pode ? 'Pegar' : 'Volte amanhã', pode, () => {
        const premio = this.g.premios.pegarDiario();
        if (premio) this.ganhou(premio, p, this.painel ? null : () => this.telaDiario(), 'Bom te ver!');
      }, 34),
    );
  }

  // --------------------------------------------------------------- roleta

  private telaRoleta() {
    const p = this.quadro('Roleta da sorte', 960);
    const { card } = p;
    const R = 262;
    const cy = -90;
    const n = FATIAS_ROLETA.length;
    const passo = (Math.PI * 2) / n;
    const roda = this.add.container(0, cy);
    const g = this.add.graphics();
    g.fillStyle(0xc98a12, 1).fillCircle(0, 8, R + 22);
    g.fillStyle(0xffd23f, 1).fillCircle(0, 0, R + 22);
    FATIAS_ROLETA.forEach((ft, i) => {
      const a = -Math.PI / 2 + i * passo;
      g.fillStyle(ft.cor, 1).slice(0, 0, R, a - passo / 2, a + passo / 2, false).fillPath();
      g.lineStyle(4, 0xffffff, 0.9).lineBetween(0, 0, Math.cos(a - passo / 2) * R, Math.sin(a - passo / 2) * R);
    });
    for (let k = 0; k < 16; k++) g.fillStyle(k % 2 ? 0xffffff : 0xff7aa8, 1).fillCircle(Math.cos((k * Math.PI) / 8) * (R + 11), Math.sin((k * Math.PI) / 8) * (R + 11), 6);
    roda.add(g);
    FATIAS_ROLETA.forEach((ft, i) => {
      const a = i * passo;
      const fatia = this.add.container(Math.sin(a) * R * 0.66, -Math.cos(a) * R * 0.66).setRotation(a);
      const [tex, txt] = partesDoPremio(ft.premio)[0];
      fatia.add([encaixada(this, 0, -14, tex, 72), outlinedText(this, 0, 38, txt, 24, '#ffffff', TXT.contorno)]);
      roda.add(fatia);
    });
    const centro = this.add.graphics();
    centro.fillStyle(0xc98a12, 1).fillCircle(0, 4, 44).fillStyle(0xfff8ec, 1).fillCircle(0, 0, 40);
    roda.add([centro, this.add.image(0, 0, 'combina-patinha').setDisplaySize(52, 52)]);
    const seta = this.add.graphics();
    seta.fillStyle(0x8a1020, 1).fillTriangle(-30, cy - R - 44, 30, cy - R - 44, 0, cy - R + 24);
    seta.fillStyle(0xff4d6d, 1).fillTriangle(-23, cy - R - 40, 23, cy - R - 40, 0, cy - R + 12);
    card.add([roda, seta]);
    const giros = this.g.premios.giros();
    card.add(plainText(this, 0, 262, giros ? `Você tem ${giros} ${giros === 1 ? 'giro' : 'giros'}` : 'O giro grátis volta amanhã. Fichas saem no passe, no presente diário e na corrida.', 24, TXT.suave, 560));
    let girando = false;
    card.add(
      botao(this, 0, 370, 320, 92, 'Girar', giros > 0, () => {
        if (girando) return;
        const i = this.g.premios.girar();
        if (i === null) return;
        girando = true;
        writeSave(this.g.state);
        let ultima = 0;
        this.tweens.add({
          targets: roda,
          angle: 360 * 6 - (i * 360) / n + Phaser.Math.Between(-15, 15),
          duration: 4200,
          ease: 'Quart.Out',
          onUpdate: () => {
            const f = Math.floor((roda.rotation + Math.PI * 4) / passo);
            if (f !== ultima) som('tique');
            ultima = f;
          },
          onComplete: () => this.ganhou(FATIAS_ROLETA[i].premio, p, () => this.telaRoleta()),
        });
      }, 38),
    );
  }

  // --------------------------------------------------------------- cofrinho

  private telaCofre() {
    const p = this.quadro('Cofrinho', 800);
    const { card } = p;
    const pr = this.g.premios;
    const s = this.g.state.premios.cofre;
    const cap = pr.capacidadeDoCofre();
    const cheio = pr.cofreCheio();
    card.add(this.add.image(0, -160, 'brilho').setDisplaySize(460, 460).setTint(cheio ? 0xffd23f : 0x9be3f0));
    const porco = encaixada(this, 0, -160, 'hud-cofre', 290);
    card.add(porco);
    this.tweens.add({ targets: porco, angle: { from: -4, to: 4 }, duration: cheio ? 180 : 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add([barra(this, 0, 34, 480, 40, s.moedas / cap, 0xffb020), outlinedText(this, 0, 34, `${s.moedas} / ${cap}`, 26, '#ffffff', TXT.contorno)]);
    card.add(plainText(this, 0, 122, cheio ? 'Encheu! Quebrando agora, vem um quarto a mais de moedas.' : 'Cada junção e cada pedido guardam moedas aqui. Dá para quebrar na metade, mas cheio rende um quarto a mais.', 23, TXT.suave, 560));
    card.add(
      botao(this, 0, 262, 380, 92, pr.podeQuebrarCofre() ? `Quebrar   +${pr.valorDoCofre()}` : `Faltam ${Math.ceil(cap / 2) - s.moedas}`, pr.podeQuebrarCofre(), () => {
        const v = pr.quebrarCofre();
        if (!v) return;
        som('estouro');
        this.tweens.killTweensOf(porco);
        this.tweens.add({ targets: porco, scale: porco.scale * 1.35, alpha: 0, duration: 260 });
        confettiFx(this, W / 2, 500, 40, 310);
        this.time.delayedCall(260, () => this.ganhou({ moedas: v }, p, () => this.telaCofre(), 'Cofrinho quebrado!'));
      }, 32),
    );
  }

  // --------------------------------------------------------------- passe da semana

  private telaPasse() {
    const p = this.quadro('Passe da semana', 1040, 670);
    const { card } = p;
    const s = this.g.premios.passe();
    const por = PASSE.pontosPorEtapa;
    const completas = Math.min(PASSE.etapas.length, Math.floor(s.pontos / por));
    card.add(plainText(this, 0, -436, `Termina em ${prazo(faltaDaSemana(Date.now()))}`, 22, TXT.suave));
    const fim = completas >= PASSE.etapas.length;
    card.add([barra(this, 0, -396, 560, 34, fim ? 1 : (s.pontos % por) / por, COR.ciano), outlinedText(this, 0, -396, fim ? 'Passe completo!' : `${s.pontos % por} / ${por} para a etapa ${completas + 1}`, 21, '#ffffff', TXT.contorno)]);
    PASSE.etapas.forEach((premio, i) => {
      const x = (i % 2 ? 1 : -1) * 156;
      const y = -294 + Math.floor(i / 2) * 148;
      const pego = s.pegos.includes(i);
      const pronta = this.g.premios.etapaPronta(i);
      const g = caixa(this, x, y, 300, 136, pronta ? 0xe6f9a8 : pego ? 0xe3dcea : 0xf3e7fe, pronta ? 0x5fa52c : 0xcdb8e6, 24);
      card.add(g);
      const selo = this.add.graphics();
      selo.fillStyle(i < completas ? 0xc98a12 : 0x8e7ca3, 1).fillCircle(x - 112, y + 2, 26).fillStyle(i < completas ? 0xffd23f : 0xb9a9c9, 1).fillCircle(x - 112, y - 1, 26);
      card.add([selo, outlinedText(this, x - 112, y - 2, String(i + 1), 26, '#ffffff', TXT.contorno)]);
      const f = fileiraDePremio(this, x + 28, y - 12, premio, 54, 68).setAlpha(pego ? 0.4 : 1);
      card.add(f);
      if (pego) card.add(visto(this, x + 124, y + 42, 17));
      if (pronta) {
        this.tweens.add({ targets: f, scale: 1.1, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        const z = this.add.rectangle(x, y, 300, 136, 0, 0).setInteractive({ useHandCursor: true });
        z.on('pointerup', () => {
          const r = this.g.premios.pegarEtapa(i);
          if (r) this.ganhou(r, p, () => this.telaPasse(), `Etapa ${i + 1}!`);
        });
        card.add(z);
      }
    });
    card.add(plainText(this, 0, 440, `Pedido: ${PASSE.pedido} pontos. VIP: ${PASSE.pedidoVip}. Fase do Combina Pet: ${PASSE.faseCombina}. Corrida vencida: ${PASSE.corridaVencida}.`, 20, TXT.roxoEscuro, 580));
  }

  // --------------------------------------------------------------- álbum

  private telaAlbum() {
    const p = this.quadro('Figurinhas', 1060, 670);
    const { card } = p;
    const pr = this.g.premios;
    const a = this.g.state.premios.album;
    const col = ALBUM[this.pagina];
    const refazer = () => {
      p.layer.destroy();
      this.telaAlbum();
    };
    card.add(outlinedText(this, 0, -420, col.nome, 38, '#ffffff', TXT.roxo));
    const tenho = col.figurinhas.filter((f) => a.tem[f.id]).length;
    card.add(plainText(this, 0, -376, `Página ${this.pagina + 1} de ${ALBUM.length} · ${tenho} de ${col.figurinhas.length}`, 21, TXT.suave));
    for (const dir of [-1, 1]) {
      const s = this.add.container(dir * 270, -412);
      const g = this.add.graphics();
      g.fillStyle(COR.roxoEscuro, 1).fillCircle(0, 4, 32).fillStyle(COR.roxo, 1).fillCircle(0, 0, 32);
      g.fillStyle(0xffffff, 1).fillTriangle(dir * 14, 0, -dir * 9, -14, -dir * 9, 14);
      s.add(g).setSize(76, 76).setInteractive({ useHandCursor: true });
      s.on('pointerup', () => {
        som('toque');
        this.pagina = (this.pagina + dir + ALBUM.length) % ALBUM.length;
        refazer();
      });
      card.add(s);
    }
    col.figurinhas.forEach((f, k) => card.add(this.figurinha(((k % 3) - 1) * 204, -240 + Math.floor(k / 3) * 226, f.id, a.tem[f.id] ?? 0)));
    // prêmio da página
    const pego = a.pegos.includes(col.id);
    card.add(caixa(this, 0, 174, 612, 116, pego ? 0xe3dcea : 0xfff1c2, 0xe0b95a, 24));
    card.add(plainText(this, -214, 174, 'Página completa', 22, TXT.roxoEscuro, 140));
    card.add(fileiraDePremio(this, 10, 162, col.premio, 56, 96).setAlpha(pego ? 0.4 : 1));
    if (pego) card.add(visto(this, 232, 174, 24));
    else
      card.add(botao(this, 226, 174, 140, 66, 'Pegar', pr.colecaoPronta(col.id), () => {
        const r = pr.pegarColecao(col.id);
        if (r) this.ganhou(r, p, () => this.telaAlbum(), 'Página completa!');
      }, 26));
    if (pr.colecaoPronta('album')) {
      card.add(botao(this, 0, 296, 460, 80, 'Álbum completo!', true, () => {
        if (pr.pegarColecao('album')) this.ganhou(PREMIO_ALBUM, p, () => this.telaAlbum(), 'Álbum completo!');
      }, 32));
    } else {
      card.add(plainText(this, -120, 296, `Repetidas viram cola: ${a.cola}. Com ${COLA_POR_TROCA}, troque por uma que falta.`, 21, TXT.suave, 330));
      card.add(botao(this, 196, 296, 200, 72, 'Trocar', pr.podeTrocarCola(), () => {
        const f = pr.trocarCola();
        if (f) this.revelar([{ id: f.id, nova: true }], refazer);
      }, 28));
    }
    card.add(botao(this, 0, 416, 460, 92, a.pacotes ? `Abrir pacote (${a.pacotes})` : 'Nenhum pacote', a.pacotes > 0, () => {
      const r = pr.abrirPacote();
      if (r) this.revelar(r.map((x) => ({ id: x.fig.id, nova: x.nova })), refazer);
    }, 34));
  }

  /** Um cartãozinho do álbum: colado (com a imagem) ou o lugar vazio. */
  private figurinha(x: number, y: number, id: string, tem: number) {
    const f = FIGURINHAS.find((k) => k.id === id)!;
    const c = this.add.container(x, y);
    const cores = [0, 0xb9a9c9, COR.ciano, 0xffd23f];
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillRoundedRect(-92, -100, 184, 212, 20);
    g.fillStyle(tem ? cores[f.raridade] : 0xcfc4da, 1).fillRoundedRect(-92, -106, 184, 212, 20);
    g.fillStyle(tem ? 0xffffff : 0xe6dfec, 1).fillRoundedRect(-84, -98, 168, 196, 15);
    c.add(g);
    if (tem) {
      const moldura = this.add.graphics();
      moldura.fillStyle(0xe9dcf8, 1).fillRoundedRect(-76, -90, 152, 140, 11);
      c.add([moldura, encaixada(this, 0, -20, f.textura, 134)]);
    } else c.add(outlinedText(this, 0, -20, '?', 72, '#ffffff', '#a99bbb'));
    for (let k = 0; k < f.raridade; k++) c.add(this.add.image((k - (f.raridade - 1) / 2) * 24, 52, 'hud-estrela').setDisplaySize(26, 26).setAlpha(tem ? 1 : 0.4));
    c.add(plainText(this, 0, 79, f.nome, 18, tem ? TXT.texto : TXT.suave, 164));
    if (tem > 1) {
      const s = this.add.graphics();
      s.fillStyle(0xffffff, 1).fillCircle(76, -90, 21).fillStyle(COR.roxo, 1).fillCircle(76, -90, 18);
      c.add([s, outlinedText(this, 76, -91, `x${tem}`, 18, '#ffffff', TXT.contorno)]);
    }
    return c;
  }

  /** Figurinhas saindo do pacote, uma a uma. */
  private revelar(lista: { id: string; nova: boolean }[], fim: () => void) {
    writeSave(this.g.state);
    const layer = this.add.container(0, 0).setDepth(320);
    const dim = this.add.rectangle(W / 2, H / 2, W, ALTURA, COR.noite, 0.82).setInteractive();
    const pacote = encaixada(this, W / 2, 620, 'hud-figurinhas', 320);
    layer.add([dim, pacote]);
    this.tweens.add({ targets: pacote, angle: { from: -7, to: 7 }, duration: 80, yoyo: true, repeat: 4, onComplete: () => {
      som('estouro');
      confettiFx(this, W / 2, 560, 30, 330);
      this.tweens.add({ targets: pacote, alpha: 0, scale: pacote.scale * 1.4, duration: 220 });
      lista.forEach((f, k) => {
        const x = W / 2 + (k - (lista.length - 1) / 2) * 226;
        const c = this.figurinha(W / 2, 620, f.id, 1).setScale(0);
        layer.add(c);
        this.tweens.add({ targets: c, x, scale: 1.12, duration: 420, delay: 120 + k * 260, ease: 'Back.Out', onStart: () => som('juntar', k * 2) });
        const t = outlinedText(this, x, 780, f.nova ? 'Nova!' : 'Repetida', 30, f.nova ? TXT.dourado : '#d9c9ff', TXT.contorno).setAlpha(0);
        layer.add(t);
        this.tweens.add({ targets: t, alpha: 1, duration: 200, delay: 420 + k * 260 });
      });
      this.time.delayedCall(500 + lista.length * 260, () => {
        layer.add(outlinedText(this, W / 2, 900, 'Toque para continuar', 26, '#ffffff', TXT.contorno));
        dim.once('pointerup', () => {
          layer.destroy();
          fim();
        });
      });
    } });
  }

  // --------------------------------------------------------------- conquistas

  private telaConquistas() {
    const p = this.quadro('Conquistas', 1100, 676);
    const { card } = p;
    CONQUISTAS.forEach((def, k) => {
      const c = this.g.premios.conquista(def);
      const x = (k % 2 ? 1 : -1) * 158;
      const y = -396 + Math.floor(k / 2) * 162;
      card.add(caixa(this, x, y, 306, 150, c.pronta ? 0xe6f9a8 : 0xf3e7fe, c.pronta ? 0x5fa52c : 0xcdb8e6, 24));
      card.add(encaixada(this, x - 106, y - 18, def.icone, 72));
      for (let e = 0; e < 3; e++) card.add(this.add.image(x - 130 + e * 24, y + 46, 'hud-estrela').setDisplaySize(26, 26).setTint(e < c.etapa ? 0xffffff : 0x8f82a0).setAlpha(e < c.etapa ? 1 : 0.5));
      card.add(plainText(this, x + 42, y - 48, def.nome, 20, TXT.roxoEscuro, 206));
      card.add(plainText(this, x + 42, y - 8, c.completa ? 'Tudo conquistado!' : def.descricao.replace('{n}', String(c.meta)), 17, TXT.suave, 200));
      if (c.pronta) {
        card.add(botao(this, x + 42, y + 42, 150, 50, 'Pegar', true, () => {
          const r = this.g.premios.pegarConquista(def.id);
          if (r) this.ganhou(r, p, () => this.telaConquistas(), def.nome);
        }, 22));
      } else {
        const parte = c.completa ? 1 : c.valor / c.meta;
        card.add([barra(this, x + 42, y + 44, 180, 24, parte), outlinedText(this, x + 42, y + 44, c.completa ? 'Completa' : `${c.valor} / ${c.meta}`, 16, '#ffffff', TXT.contorno)]);
      }
    });
    card.add(plainText(this, 0, 508, `Primeira estrela: ${PREMIOS_CONQUISTA[0].moedas} moedas. As próximas rendem mais.`, 19, TXT.roxoEscuro, 580));
  }

  // --------------------------------------------------------------- amizade

  private coracoes(x: number, y: number, cheios: number, lado: number) {
    return CORACOES.map((_, k) => this.add.image(x + (k - 2) * lado * 1.05, y, 'combina-coracao').setDisplaySize(lado, lado).setTint(k < cheios ? 0xffffff : 0x9a8aa8).setAlpha(k < cheios ? 1 : 0.35));
  }

  /** Nove por página; sem página pedida, abre onde há coração para receber. */
  private telaAmigos(pagina?: number) {
    const POR_PAGINA = 9;
    const pr = this.g.premios;
    const paginas = Math.ceil(PATIENTS.length / POR_PAGINA);
    const pronta = (n: number) => PATIENTS.slice(n * POR_PAGINA, (n + 1) * POR_PAGINA).some((x) => pr.amizade(x.id).pronta);
    const pag = pagina ?? Math.max(0, Array.from({ length: paginas }, (_, n) => pronta(n)).indexOf(true));
    const p = this.quadro('Pacientes amigos', 1010);
    const { card } = p;
    const conhecidos = PATIENTS.filter((x) => pr.amizade(x.id).visitas).length;
    card.add(plainText(this, 0, -420, `Cada atendimento aproxima. Você já conhece ${conhecidos} de ${PATIENTS.length}.`, 21, TXT.suave, 600));
    PATIENTS.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA).forEach((pac, k) => {
      const x = ((k % 3) - 1) * 208;
      const y = -274 + Math.floor(k / 3) * 254;
      const a = pr.amizade(pac.id);
      const c = this.add.container(x, y);
      c.add(caixa(this, 0, 0, 200, 242, a.pronta ? 0xfff1b8 : 0xf3e7fe, a.pronta ? 0xffb020 : 0xcdb8e6, 26));
      const pet = this.add.image(0, 40, pac.sprite).setOrigin(0.5, 1).setDisplaySize(142, 142);
      if (!a.visitas) pet.setTint(0x6a548f).setTintMode(Phaser.TintModes.FILL).setAlpha(0.5);
      c.add([pet, plainText(this, 0, 64, pac.species, 19, TXT.roxoEscuro, 188), ...this.coracoes(0, 100, a.coracoes, 28)]);
      if (a.pronta) this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.06, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      c.setSize(200, 242).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        som('toque');
        p.layer.destroy();
        this.telaFicha(pac.id);
      });
      card.add(c);
    });
    const ir = (n: number) => {
      p.layer.destroy();
      this.telaAmigos((n + paginas) % paginas);
    };
    card.add([
      button(this, -190, 424, 150, 70, 'Voltar', COR.roxo, COR.roxoEscuro, () => ir(pag - 1), 24),
      button(this, 190, 424, 150, 70, 'Mais', COR.roxo, COR.roxoEscuro, () => ir(pag + 1), 24),
    ]);
    // uma bolinha por página; amarela quando há coração para receber ali
    const g = this.add.graphics();
    for (let n = 0; n < paginas; n++) g.fillStyle(n === pag ? COR.roxoEscuro : pronta(n) ? 0xffb020 : 0xcdb8e6, 1).fillCircle((n - (paginas - 1) / 2) * 34, 422, n === pag ? 11 : 8);
    card.add(g);
  }

  private telaFicha(id: string) {
    const pac = PATIENTS.find((x) => x.id === id)!;
    const a = this.g.premios.amizade(id);
    const p = popupFrame(this, pac.species, 680, 1020, () => this.telaAmigos(Math.floor(PATIENTS.indexOf(pac) / 9)), { cy: 670 });
    const { card } = p;
    card.add(this.add.image(0, -290, 'brilho').setDisplaySize(330, 330).setTint(0xffd6ec));
    const pet = this.add.image(0, -170, pac.sprite).setOrigin(0.5, 1).setDisplaySize(240, 240);
    this.tweens.add({ targets: pet, scaleY: pet.scaleY * 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    card.add([pet, ...this.coracoes(0, -136, a.coracoes, 48)]);
    card.add(plainText(this, 0, -94, a.proxima ? `${a.visitas} de ${a.proxima} atendimentos para o próximo coração` : 'Melhores amigos!', 21, TXT.suave, 560));
    // o caderno do Seu Antônio: uma linha por coração
    card.add(caixa(this, 0, 124, 612, 374, 0xfffdf6, 0xe0cfa8, 20));
    FICHAS[id].forEach((linha, k) => {
      const y = -28 + k * 76;
      const aberta = k < a.coracoes;
      if (k) card.add(this.add.rectangle(0, y - 38, 560, 2, 0xe8dcc0));
      card.add(this.add.image(-270, y, 'combina-coracao').setDisplaySize(30, 30).setTint(aberta ? 0xffffff : 0x9a8aa8).setAlpha(aberta ? 1 : 0.35));
      card.add(this.add.text(-240, y, aberta ? linha : `Abre com ${k + 1} ${k ? 'corações' : 'coração'}`, { fontFamily: FONT, fontSize: '21px', color: aberta ? TXT.texto : '#a99bbb', fontStyle: aberta ? 'bold' : 'italic', wordWrap: { width: 520 } }).setOrigin(0, 0.5));
    });
    const premio = PREMIOS_AMIZADE[a.pegos];
    if (premio) {
      card.add(fileiraDePremio(this, -150, 384, premio, 64, 100));
      card.add(botao(this, 150, 394, 260, 86, a.pronta ? 'Pegar' : `Coração ${a.pegos + 1}`, a.pronta, () => {
        const r = this.g.premios.pegarAmizade(id);
        if (r) this.ganhou(r, p, () => this.telaFicha(id), 'Mais um coração!');
      }, 30));
    } else card.add(outlinedText(this, 0, 394, 'Todos os prêmios pegos', 28, '#ffffff', TXT.roxo));
  }

  // --------------------------------------------------------------- corrida

  private telaCorrida() {
    const p = this.quadro('Corrida do bairro', 960);
    const { card } = p;
    const pr = this.g.premios;
    const s = this.g.state.premios;
    const c = s.corrida;
    const pista = this.add.graphics();
    pista.fillStyle(0x3f9b6b, 1).fillRoundedRect(-306, -366, 612, 444, 30);
    pista.fillStyle(0x59b985, 1).fillRoundedRect(-306, -370, 612, 440, 30);
    card.add(pista);
    const corredores = [{ rosto: 'fabrine-rosto', nome: 'Você', n: c?.eu ?? 0, eu: true }, ...CORRIDA.rivais.map((r, i) => ({ rosto: `${PERSONAGENS[r.quem].sprite}-rosto`, nome: PERSONAGENS[r.quem].nome, n: pr.progressoDoRival(i), eu: false }))];
    corredores.forEach((x, i) => {
      const y = -312 + i * 108;
      const g = this.add.graphics();
      g.fillStyle(x.eu ? 0xe9b872 : 0xd49a5a, 1).fillRoundedRect(-292, y - 44, 584, 92, 20);
      g.lineStyle(3, 0xffffff, 0.5);
      for (let k = 0; k < 14; k++) g.lineBetween(-210 + k * 32, y + 2, -194 + k * 32, y + 2);
      for (let k = 0; k < 8; k++) g.fillStyle(k % 2 ? 0x2b1e38 : 0xffffff, 1).fillRect(238, y - 44 + k * 11.5, 12, 11.5).fillStyle(k % 2 ? 0xffffff : 0x2b1e38, 1).fillRect(250, y - 44 + k * 11.5, 12, 11.5);
      card.add(g);
      const px = -244 + (Math.min(x.n, CORRIDA.meta) / CORRIDA.meta) * 440;
      const bola = this.add.graphics();
      bola.fillStyle(x.eu ? 0xffd23f : 0xffffff, 1).fillCircle(px, y, 42);
      const rosto = this.add.image(px, y, x.rosto).setDisplaySize(76, 76);
      card.add([bola, rosto]);
      if (c && c.lugar === null) this.tweens.add({ targets: rosto, y: y - 5, duration: 260 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const tx = px > 0 ? px - 116 : px + 116;
      card.add(outlinedText(this, tx, y - 12, x.nome, 20, '#ffffff', '#6b3f12'));
      card.add(outlinedText(this, tx, y + 18, `${Math.min(x.n, CORRIDA.meta)} / ${CORRIDA.meta}`, 18, '#ffe14d', '#6b3f12'));
    });
    // prêmios por lugar
    CORRIDA.premios.slice(0, 3).forEach((premio, i) => {
      const x = (i - 1) * 204;
      const meu = c?.lugar === i + 1;
      card.add(caixa(this, x, 166, 194, 134, meu ? 0xe6f9a8 : 0xfff1c2, meu ? 0x5fa52c : 0xe0b95a, 22));
      card.add(outlinedText(this, x, 118, `${i + 1}º lugar`, 21, '#ffffff', TXT.roxoEscuro));
      card.add(fileiraDePremio(this, x, 164, premio, 44, 60));
    });
    const agora = Date.now();
    let texto = `Atenda ${CORRIDA.meta} pacientes antes da turma. Eles só andam enquanto você joga no tabuleiro.`;
    let rotulo = 'Largar!';
    let ativo = pr.podeCorrer();
    let fn = () => {
      if (!pr.comecarCorrida()) return;
      som('festa');
      writeSave(this.g.state);
      p.layer.destroy();
      this.telaCorrida();
    };
    if (!pr.corridaLiberada()) rotulo = `Nível ${CORRIDA.desdeNivel}`;
    else if (c?.lugar) {
      texto = c.lugar === 1 ? 'Vitória! A rua inteira aplaudiu.' : c.lugar === 4 ? 'A turma chegou na frente desta vez. O prêmio de participação é seu.' : `Você chegou em ${c.lugar}º lugar!`;
      rotulo = 'Pegar prêmio';
      ativo = true;
      fn = () => {
        const r = pr.pegarCorrida();
        if (r) this.ganhou(r, p, () => this.telaCorrida(), `${c.lugar}º lugar!`);
      };
    } else if (c) {
      rotulo = 'Continuar';
      ativo = true;
      fn = p.close;
    } else if (!ativo) rotulo = `Volta em ${prazo(s.corridaLivreEm - agora)}`;
    card.add(plainText(this, 0, 286, texto, 22, TXT.suave, 580));
    card.add(botao(this, 0, 382, 380, 88, rotulo, ativo, fn, 32));
  }

  // --------------------------------------------------------------- mural de elogios

  private telaMural() {
    const p = this.quadro('Mural de elogios', 780);
    const { card } = p;
    const m = this.g.state.premios.mural;
    const meta = this.g.premios.metaDoMural();
    // quadro de cortiça com um bilhete por elogio
    card.add(caixa(this, 0, -120, 612, 330, 0xd9a566, 0x9c6a34, 26));
    const cores = [0xfff3b0, 0xffd1e3, 0xc9f2f7, 0xe3d0f7, 0xd8f5c4, 0xffe0c2];
    for (let k = 0; k < meta; k++) {
      const linha = meta > 3 ? Math.floor(k / 3) : 0;
      const x = ((k % 3) - (Math.min(3, meta - linha * 3) - 1) / 2) * 184;
      const y = meta > 3 ? -196 + linha * 148 : -120;
      const b = this.add.container(x, y).setAngle((k % 3) * 5 - 5);
      const cheio = k < m.elogios;
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.15).fillRect(-62, -56, 128, 122).fillStyle(cheio ? cores[k] : 0xc48f52, 1).fillRect(-64, -60, 128, 122);
      b.add(g);
      if (cheio) b.add([this.add.image(0, -8, 'hud-estrela').setDisplaySize(70, 70), this.add.circle(0, -52, 8, 0xd7263d), plainText(this, 0, 44, ['Nota 10!', 'Obrigado!', 'Que amor!'][k % 3], 18, TXT.texto)]);
      card.add(b);
    }
    card.add(plainText(this, 0, 104, 'Pedidos com a estrelinha rendem um elogio. Encha o mural para ganhar:', 23, TXT.suave, 560));
    card.add(fileiraDePremio(this, 0, 180, ELOGIO.premio, 72, 130));
    card.add(plainText(this, 0, 290, m.cheios ? `Mural cheio ${m.cheios} ${m.cheios === 1 ? 'vez' : 'vezes'}` : 'O prêmio chega sozinho quando encher', 22, TXT.roxoEscuro));
  }

  // --------------------------------------------------------------- enquanto você esteve fora

  private telaFora() {
    const p = this.quadro('Que bom que voltou!', 800);
    const { card } = p;
    const a = this.g.state.premios.ausencia;
    const temClinica = this.g.state.clinicaComprada;
    const quem = temClinica ? 'bia' : 'lurdes';
    const img = this.add.image(-170, 60, PERSONAGENS[quem].sprite).setOrigin(0.5, 1);
    img.setScale(420 / img.height);
    card.add(img);
    const horas = a.horas >= 1 ? `${Math.floor(a.horas)} ${Math.floor(a.horas) === 1 ? 'hora' : 'horas'}` : 'um tempinho';
    card.add(plainText(this, 130, -200, temClinica ? `Cuidei da recepção por ${horas}, doutora. O caixa está aqui!` : `Os vizinhos passaram em casa por ${horas} e deixaram uma lembrança, doutora.`, 26, TXT.texto, 320));
    card.add(encaixada(this, 130, -50, 'moedas-4', 150));
    card.add(outlinedText(this, 0, 122, `+${a.moedas} moedas`, 48, TXT.dourado, TXT.roxoEscuro));
    card.add(plainText(this, 0, 182, 'Cada parte da reforma pronta faz render mais. Conta até 8 horas.', 21, TXT.suave, 560));
    card.add(botao(this, 0, 292, 340, 92, 'Pegar', a.moedas > 0, () => {
      const v = this.g.premios.pegarAusencia();
      if (v) this.ganhou({ moedas: v }, p, null, 'Obrigada!');
    }, 34));
  }
}
