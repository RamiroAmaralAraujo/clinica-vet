// Modo construção: a camada de edição que o mapa abre por cima do terreno.
// Mostra a grade, a loja embaixo e o objeto escolhido com a pegada verde (cabe) ou vermelha (não cabe).
import * as Phaser from 'phaser';
import type { Game } from '../core/Game';
import { dentro, encaixar, gradeDaTela, pegada, telaDaGrade, type Lugar } from '../core/construcao';
import { writeSave } from '../core/save';
import { CATEGORIAS, COLUNAS, LINHAS, objeto, type Categoria, type ObjetoDef } from '../data/construcao';
import { floatText } from '../ui/fx';
import { button, hudPill, outlinedText, panel, plainText, ribbon, mostrarMoedas } from '../ui/kit';
import { COR, TXT } from '../ui/paleta';
import { som } from '../ui/som';
import { losango, Terreno } from '../ui/terreno';
import { ALTURA as H, W, toqueNoMapa as toque } from '../ui/tela';

const TOPO_LOJA = H - 306; // onde começa a gaveta da loja
const PROF_GRADE = 1.8;
const PROF_PEGADA = 4000; // a pegada e o objeto na mão ficam por cima do terreno todo
const PROF_HUD = 6000;
const CARTAO = { w: 148, h: 188, passo: 160 };
const BORDA = 80; // arrastar perto da borda rola o mapa

type Aba = Categoria | 'guardados';

/** Objeto na mão do jogador, ainda não confirmado. */
interface Escolha {
  tipo: string;
  id: number | null; // null = veio da loja ou dos guardados
  origem: 'mapa' | 'loja' | 'guardados';
  lugar: Lugar;
  img: Phaser.GameObjects.Image;
}

type Gesto =
  | { tipo: 'mapa'; x: number; y: number; sx: number; sy: number; moveu: boolean; segurar?: Phaser.Time.TimerEvent }
  | { tipo: 'objeto'; dx: number; dy: number; moveu: boolean; x: number; y: number }
  | { tipo: 'loja'; x: number; y: number; rolagem: number; cartao: number; moveu: boolean };

export interface MapaEditavel extends Phaser.Scene {
  rolar(x: number, y: number): void;
  sairDaEdicao(): void;
}

export class EdicaoTerreno {
  private escolha: Escolha | null = null;
  private gesto: Gesto | null = null;
  private aba: Aba = 'plantas';
  private rolagem = 0;
  private cartoes: { def: ObjetoDef; liberado: boolean; x: number }[] = [];
  private pegadaG: Phaser.GameObjects.Graphics;
  private faixaCartoes: Phaser.GameObjects.Container;
  private abas: Phaser.GameObjects.Container;
  private barra: Phaser.GameObjects.Container;
  private dica: Phaser.GameObjects.Text;
  private moedas: Phaser.GameObjects.Text;
  private desfazer: Phaser.GameObjects.Container;
  private ultimoPasso = { x: 1, y: 0 }; // para onde repetir pisos e cercas
  private saindo = false;

  constructor(
    private cena: MapaEditavel,
    private g: Game,
    private terreno: Terreno,
  ) {
    this.desenharGrade();
    this.pegadaG = cena.add.graphics().setDepth(PROF_PEGADA);
    cena.tweens.add({ targets: this.pegadaG, alpha: { from: 1, to: 0.75 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // topo
    const fixo = <T extends Phaser.GameObjects.Container | Phaser.GameObjects.Graphics | Phaser.GameObjects.Text | Phaser.GameObjects.Image>(o: T, d = 0): T => {
      o.setScrollFactor(0);
      o.setDepth(PROF_HUD + d);
      return o;
    };
    fixo(hudPill(cena, 52, 52, 170));
    fixo(cena.add.image(42, 52, 'hud-moeda').setDisplaySize(62, 62));
    this.moedas = fixo(outlinedText(cena, 126, 52, '', 28, TXT.texto, '#ffffff'));
    fixo(button(cena, 622, 54, 160, 68, 'Pronto', COR.verde, COR.verdeEscuro, () => this.sair(), 30));
    const faixa = fixo(cena.add.container(W / 2, 136));
    faixa.add([ribbon(cena, 380, 50, COR.roxo, COR.roxoBorda), outlinedText(cena, 0, -2, 'Modo construção', 27, '#ffffff', TXT.contorno)]);
    this.desfazer = fixo(button(cena, 106, 218, 180, 58, 'Desfazer', COR.ciano, COR.cianoEscuro, () => this.voltarPasso(), 25));
    this.dica = fixo(outlinedText(cena, W / 2, TOPO_LOJA - 36, '', 23, '#ffffff', TXT.contorno));

    // gaveta da loja
    const fundo = fixo(cena.add.graphics(), 10);
    fundo.fillStyle(0x000000, 0.25).fillRoundedRect(0, TOPO_LOJA - 6, W, 340, { tl: 34, tr: 34, bl: 0, br: 0 });
    fundo.fillStyle(COR.roxoBorda, 1).fillRoundedRect(0, TOPO_LOJA, W, 330, { tl: 32, tr: 32, bl: 0, br: 0 });
    fundo.fillStyle(COR.roxo, 1).fillRoundedRect(0, TOPO_LOJA + 5, W, 330, { tl: 30, tr: 30, bl: 0, br: 0 });
    fundo.fillStyle(COR.lavanda, 1).fillRect(0, TOPO_LOJA + 78, W, 260);
    this.abas = fixo(cena.add.container(0, 0), 11);
    this.faixaCartoes = fixo(cena.add.container(0, TOPO_LOJA + 92), 12);
    this.barra = fixo(cena.add.container(W / 2, TOPO_LOJA - 62), 13);

    this.ouvir();
    this.abrirAba('plantas');
    this.atualizar();
  }

  // =============================================================== desenho

  private desenharGrade() {
    const g = this.cena.add.graphics().setDepth(PROF_GRADE);
    g.lineStyle(1.5, 0xffffff, 0.42);
    const linha = (ax: number, ay: number, bx: number, by: number) => {
      const a = telaDaGrade(ax, ay);
      const b = telaDaGrade(bx, by);
      g.lineBetween(a.x, a.y, b.x, b.y);
    };
    for (let x = 1; x < COLUNAS; x++) linha(x, 0, x, LINHAS);
    for (let y = 1; y < LINHAS; y++) linha(0, y, COLUNAS, y);
    g.lineStyle(5, COR.ciano, 1).strokePoints(losango({ x: 0, y: 0, w: COLUNAS, h: LINHAS }), true);
  }

  private desenharPegada() {
    const g = this.pegadaG.clear();
    const e = this.escolha;
    if (!e) return;
    const p = pegada(objeto(e.tipo)!, e.lugar);
    const ok = this.cabe();
    const cor = ok ? 0x2fe07a : 0xff3b4e;
    for (let y = p.y; y < p.y + p.h; y++) {
      for (let x = p.x; x < p.x + p.w; x++) {
        const casa = losango({ x: x + 0.04, y: y + 0.04, w: 0.92, h: 0.92 });
        g.fillStyle(cor, 0.78).fillPoints(casa, true);
        g.lineStyle(2, 0xffffff, 0.8).strokePoints(casa, true);
      }
    }
    // cantoneiras amarelas, como na seleção do tabuleiro
    const c = losango({ x: p.x - 0.12, y: p.y - 0.12, w: p.w + 0.24, h: p.h + 0.24 });
    g.lineStyle(6, ok ? 0xffd23f : 0xffffff, 1);
    c.forEach((v, i) => {
      for (const outro of [c[(i + 1) % 4], c[(i + 3) % 4]]) {
        const t = Math.min(0.35, 26 / v.distance(outro));
        g.lineBetween(v.x, v.y, v.x + (outro.x - v.x) * t, v.y + (outro.y - v.y) * t);
      }
    });
    this.terreno.posicionar(e.img, e.tipo, e.lugar);
    e.img.y -= 6;
    e.img.setAlpha(ok ? 1 : 0.8);
    if (ok) e.img.clearTint();
    else e.img.setTint(0xff9a9a);
  }

  private abrirAba(aba: Aba) {
    this.aba = aba;
    this.rolagem = 0;
    this.montarLoja();
  }

  private montarLoja() {
    const cena = this.cena;
    this.abas.removeAll(true);
    const guardados = this.g.construcao.guardados();
    const total = guardados.reduce((n, o) => n + o.quantos, 0);
    const lista: { id: Aba; nome: string }[] = [...CATEGORIAS, { id: 'guardados', nome: 'Guardados' }];
    const larguras = [126, 98, 110, 108, 190];
    let x = 14;
    lista.forEach((a, i) => {
      const w = larguras[i];
      const ativa = a.id === this.aba;
      const fundo = cena.add.graphics();
      fundo.fillStyle(ativa ? COR.lavanda : COR.roxoEscuro, 1).fillRoundedRect(x, TOPO_LOJA + 20, w, 60, { tl: 18, tr: 18, bl: 0, br: 0 });
      const t = plainText(cena, x + w / 2 - (a.id === 'guardados' && total ? 16 : 0), TOPO_LOJA + 50, a.nome, 23, ativa ? TXT.roxoEscuro : '#ffffff');
      this.abas.add([fundo, t]);
      if (a.id === 'guardados' && total) {
        const b = cena.add.graphics();
        b.fillStyle(0xe2463f, 1).fillCircle(x + w - 26, TOPO_LOJA + 50, 17);
        this.abas.add([b, plainText(cena, x + w - 26, TOPO_LOJA + 50, String(total), 20, '#ffffff')]);
      }
      x += w + 10;
    });

    this.faixaCartoes.removeAll(true);
    const itens = this.aba === 'guardados'
      ? guardados.map((o) => ({ def: o.def, liberado: true, falta: '', quantos: o.quantos }))
      : this.g.construcao.loja(this.aba).map((o) => ({ ...o, quantos: 0 }));
    this.cartoes = itens.map((o, i) => ({ def: o.def, liberado: o.liberado, x: 18 + i * CARTAO.passo }));
    itens.forEach((o, i) => this.faixaCartoes.add(this.cartao(o, this.cartoes[i].x)));
    if (!itens.length) this.faixaCartoes.add(plainText(cena, W / 2, 90, 'Nada guardado. O que você tirar do terreno vem para cá.', 24, TXT.suave, 520));
    this.rolar(this.rolagem);
  }

  private cartao(o: { def: ObjetoDef; liberado: boolean; falta: string; quantos: number }, x: number) {
    const cena = this.cena;
    const c = cena.add.container(x, 0);
    c.add(panel(cena, 0, 0, CARTAO.w, CARTAO.h, o.liberado ? 0xffffff : 0xe4dcec, o.liberado ? COR.lavandaBorda : 0xb9aac9, 20));
    const img = cena.add.image(CARTAO.w / 2, 74, `mundo-obj-${this.terreno.arte(o.def.id, 0)}`);
    img.setScale(Math.min(116 / img.width, 92 / img.height, 0.9));
    if (!o.liberado) img.setTint(0x5a4a78).setAlpha(0.55);
    c.add([img, plainText(cena, CARTAO.w / 2, 22, o.def.nome, 19, o.liberado ? TXT.roxoEscuro : TXT.suave)]);
    // pegada em casas
    if (o.liberado) c.add(plainText(cena, CARTAO.w / 2, 134, `${o.def.largura} x ${o.def.fundo}`, 16, TXT.suave));
    if (!o.liberado) {
      const cad = cena.add.graphics();
      cad.lineStyle(6, 0x6a5e80, 1).beginPath().arc(CARTAO.w / 2, 70, 11, Math.PI, 0).strokePath();
      cad.fillStyle(0xffc83c, 1).fillRoundedRect(CARTAO.w / 2 - 17, 70, 34, 28, 7);
      c.add([cad, plainText(cena, CARTAO.w / 2, 146, o.falta, 16, TXT.texto, CARTAO.w - 14)]);
    } else if (o.quantos) {
      c.add(outlinedText(cena, CARTAO.w / 2, 162, `x${o.quantos}`, 25, '#ffffff', TXT.roxoEscuro));
    } else {
      const caro = this.g.state.coins < o.def.preco;
      c.add([
        cena.add.image(CARTAO.w / 2 - 30, 162, 'hud-moeda').setDisplaySize(32, 32),
        outlinedText(cena, CARTAO.w / 2 + 14, 162, String(o.def.preco), 24, caro ? '#d7263d' : '#7a4a12', '#ffffff'),
      ]);
    }
    return c;
  }

  private rolar(v: number) {
    const larg = 36 + this.cartoes.length * CARTAO.passo - (CARTAO.passo - CARTAO.w);
    this.rolagem = Phaser.Math.Clamp(v, Math.min(0, W - larg), 0);
    this.faixaCartoes.x = this.rolagem;
  }

  /** Botões do objeto na mão: desistir, girar, guardar, vender e confirmar. */
  private montarBarra() {
    this.barra.removeAll(true);
    const e = this.escolha;
    if (!e) return;
    const def = objeto(e.tipo)!;
    const ok = this.cabe();
    const botoes: { nome: string; cor: number; borda: number; acao: () => void }[] = [
      { nome: 'Voltar', cor: 0xff4d6d, borda: 0xb8233b, acao: () => this.largar() },
    ];
    if (def.giros.length > 1) botoes.push({ nome: 'Girar', cor: COR.ciano, borda: COR.cianoEscuro, acao: () => this.girar() });
    if (e.id !== null && !def.fixo) {
      botoes.push({ nome: 'Guardar', cor: COR.roxo, borda: COR.roxoBorda, acao: () => this.guardar() });
      const valor = this.g.construcao.valorDeVenda(e.tipo);
      if (valor) botoes.push({ nome: `Vender ${valor}`, cor: 0xffb020, borda: 0xb36b00, acao: () => this.vender() });
    }
    botoes.push({
      nome: e.origem === 'loja' ? `Comprar ${def.preco}` : 'Colocar',
      cor: ok ? COR.verde : 0xb9a9c9, borda: ok ? COR.verdeEscuro : 0x8e7ca3, acao: () => this.confirmar(),
    });
    const larg = botoes.map((b) => Math.max(104, b.nome.length * 14 + 28));
    let x = -(larg.reduce((a, b) => a + b, 0) + (botoes.length - 1) * 8) / 2;
    botoes.forEach((b, i) => {
      const bt = button(this.cena, x + larg[i] / 2, 0, larg[i], 66, b.nome, b.cor, b.borda, b.acao, 23);
      bt.setScrollFactor(0); // dentro de um container, o toque usa a rolagem do próprio botão
      this.barra.add(bt);
      x += larg[i] + 8;
    });
  }

  private atualizar() {
    mostrarMoedas(this.moedas, this.g.state.coins, 126);
    this.desfazer.setVisible(this.g.construcao.podeDesfazer() && !this.escolha);
    this.desenharPegada();
    this.montarBarra();
    this.dica.setY(this.escolha ? TOPO_LOJA - 120 : TOPO_LOJA - 36);
    this.dica.setText(!this.escolha ? 'Toque num objeto para mexer ou arraste um da loja' : this.cabe() ? 'Arraste para escolher o lugar' : 'Aqui não cabe: procure casas livres');
  }

  // =============================================================== ações

  private cabe(): boolean {
    const e = this.escolha!;
    return this.g.construcao.cabe(e.tipo, e.lugar, e.id ?? undefined);
  }

  private pegar(id: number) {
    const i = this.g.construcao.item(id)!;
    this.largar();
    const img = this.terreno.imagens.get(id)!.setDepth(PROF_PEGADA + 1);
    this.escolha = { tipo: i.tipo, id, origem: 'mapa', lugar: { x: i.x, y: i.y, giro: i.giro }, img };
    som('toque');
    this.atualizar();
  }

  /** Tira um objeto da loja ou dos guardados e põe na mão, perto do ponto da grade `perto`. */
  private tirarDaLoja(def: ObjetoDef, perto: { x: number; y: number }, procurar: boolean) {
    this.largar();
    const origem = this.aba === 'guardados' ? 'guardados' : 'loja';
    let lugar: Lugar = { ...encaixar(perto, def.largura, def.fundo), giro: def.giros[0] };
    if (procurar) lugar = this.g.construcao.lugarLivre(def.id, lugar) ?? lugar;
    const img = this.cena.add.image(0, 0, '__WHITE').setDepth(PROF_PEGADA + 1);
    this.escolha = { tipo: def.id, id: null, origem, lugar, img };
    som('toque');
    this.atualizar();
  }

  /** Desiste: o que era do terreno volta para onde estava; o que era da loja some. */
  private largar() {
    const e = this.escolha;
    if (!e) return;
    this.escolha = null;
    if (e.id === null) e.img.destroy();
    else {
      e.img.clearTint().setAlpha(1);
      this.terreno.atualizar();
    }
    this.atualizar();
  }

  private girar() {
    const e = this.escolha!;
    e.lugar = this.g.construcao.girado(e.tipo, e.lugar);
    this.atualizar();
  }

  private confirmar(): boolean {
    const e = this.escolha;
    if (!e) return true;
    const c = this.g.construcao;
    const def = objeto(e.tipo)!;
    if (!this.cabe()) {
      som('erro');
      this.cena.tweens.add({ targets: this.barra, x: W / 2 + 8, duration: 50, yoyo: true, repeat: 3, onComplete: () => this.barra.setX(W / 2) });
      return false;
    }
    if (e.origem === 'mapa') c.mover(e.id!, e.lugar);
    else if (e.origem === 'guardados') c.colocarGuardado(e.tipo, e.lugar);
    else {
      const r = c.comprar(e.tipo, e.lugar);
      if (!r.ok) {
        som('erro');
        this.avisar(r.motivo === 'moedas' ? `Faltam ${def.preco - this.g.state.coins} moedas. Atenda mais pacientes!` : 'Ainda não dá para comprar este.');
        return false;
      }
      const m = telaDaGrade(e.lugar.x, e.lugar.y);
      floatText(this.cena, m.x, m.y - 60, `-${def.preco}`, '#ffe14d', PROF_HUD - 1);
    }
    som(e.origem === 'loja' ? 'moeda' : 'toque');
    this.escolha = null;
    if (e.id === null) e.img.destroy();
    else e.img.clearTint().setAlpha(1);
    this.terreno.atualizar();
    this.salvar();
    this.montarLoja();
    // pisos, cercas e plantinhas: já deixa o próximo na mão, seguindo a mesma direção
    const tem = e.origem === 'loja' ? this.g.state.coins >= def.preco : (c.s.guardados[e.tipo] ?? 0) > 0;
    if (e.origem !== 'mapa' && def.repete && tem) {
      const alvo = { ...e.lugar, x: e.lugar.x + this.ultimoPasso.x, y: e.lugar.y + this.ultimoPasso.y };
      const lugar = dentro(pegada(def, alvo)) && c.cabe(e.tipo, alvo) ? alvo : c.lugarLivre(e.tipo, e.lugar);
      if (lugar) this.escolha = { ...e, lugar, img: this.cena.add.image(0, 0, '__WHITE').setDepth(PROF_PEGADA + 1) };
    }
    this.atualizar();
    return true;
  }

  private guardar() {
    const e = this.escolha!;
    this.escolha = null;
    this.g.construcao.guardar(e.id!);
    this.depoisDeTirar('Guardado! Está na aba Guardados.');
  }

  private vender() {
    const e = this.escolha!;
    this.escolha = null;
    const valor = this.g.construcao.vender(e.id!);
    som('moeda');
    this.depoisDeTirar(`Vendido por ${valor} moedas`);
  }

  private depoisDeTirar(msg: string) {
    this.terreno.atualizar();
    this.salvar();
    this.montarLoja();
    this.atualizar();
    this.avisar(msg);
  }

  private voltarPasso() {
    if (!this.g.construcao.desfazer()) return;
    this.terreno.atualizar();
    this.salvar();
    this.montarLoja();
    this.atualizar();
  }

  private salvar() {
    writeSave(this.g.state);
  }

  private sair() {
    if (this.saindo) return;
    // um objeto do terreno que cabe onde está fica lá; o resto volta
    if (this.escolha?.origem === 'mapa' && this.cabe()) this.confirmar();
    else this.largar();
    this.saindo = true;
    this.g.construcao.esquecerPassos();
    this.salvar();
    this.cena.sairDaEdicao();
  }

  private avisar(msg: string) {
    const t = outlinedText(this.cena, W / 2, 300, msg, 26, '#ffffff', TXT.contorno).setScrollFactor(0).setDepth(PROF_HUD + 50);
    this.cena.tweens.add({ targets: t, alpha: 0, y: 260, delay: 1500, duration: 400, onComplete: () => t.destroy() });
  }

  // =============================================================== toques

  /** Ponto da grade embaixo de um toque da tela. */
  private naGrade(t: { x: number; y: number }) {
    const cam = this.cena.cameras.main;
    return gradeDaTela(t.x + cam.scrollX, t.y + cam.scrollY);
  }

  private meioDaEscolha() {
    const p = pegada(objeto(this.escolha!.tipo)!, this.escolha!.lugar);
    return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
  }

  private levarPara(centro: { x: number; y: number }) {
    const e = this.escolha!;
    const p = pegada(objeto(e.tipo)!, e.lugar);
    const n = encaixar(centro, p.w, p.h);
    if (n.x === e.lugar.x && n.y === e.lugar.y) return;
    const dx = n.x - e.lugar.x;
    const dy = n.y - e.lugar.y;
    this.ultimoPasso = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    const cabia = this.cabe();
    e.lugar = { ...e.lugar, ...n };
    if (cabia !== this.cabe()) this.atualizar();
    else this.desenharPegada();
  }

  private tocouNaEscolha(t: { x: number; y: number }): boolean {
    const e = this.escolha;
    if (!e) return false;
    const g = this.naGrade(t);
    const p = pegada(objeto(e.tipo)!, e.lugar);
    if (g.x >= p.x - 0.8 && g.x <= p.x + p.w + 0.8 && g.y >= p.y - 0.8 && g.y <= p.y + p.h + 0.8) return true;
    // ou no corpo do objeto, que é mais alto que a pegada
    const cam = this.cena.cameras.main;
    const a = this.terreno.dadosDaArte(e.tipo, e.lugar.giro);
    const mx = t.x + cam.scrollX - e.img.x;
    const my = t.y + cam.scrollY - e.img.y;
    return Math.abs(mx) < a.w * 0.3 && my < 0 && my > -a.alto;
  }

  private ouvir() {
    const cena = this.cena;
    const baixo = (p: Phaser.Input.Pointer, em: Phaser.GameObjects.GameObject[]) => {
      if (this.saindo || em.length) return; // tocou num botão
      const t = toque(p);
      if (t.y >= TOPO_LOJA) {
        if (t.y < TOPO_LOJA + 82) return this.tocarAba(t.x);
        const cartao = this.cartoes.findIndex((c) => t.x - this.rolagem >= c.x && t.x - this.rolagem <= c.x + CARTAO.w);
        this.gesto = { tipo: 'loja', x: t.x, y: t.y, rolagem: this.rolagem, cartao, moveu: false };
        return;
      }
      if (this.tocouNaEscolha(t)) {
        const g = this.naGrade(t);
        const m = this.meioDaEscolha();
        this.gesto = { tipo: 'objeto', dx: m.x - g.x, dy: m.y - g.y, moveu: false, x: t.x, y: t.y };
        return;
      }
      const cam = cena.cameras.main;
      const gesto: Gesto = { tipo: 'mapa', x: t.x, y: t.y, sx: cam.scrollX, sy: cam.scrollY, moveu: false };
      // segurar o dedo num objeto já levanta ele, pronto para arrastar
      if (!this.escolha) {
        gesto.segurar = cena.time.delayedCall(320, () => {
          const id = this.terreno.objetoEm(t.x + cam.scrollX, t.y + cam.scrollY);
          if (this.gesto !== gesto || gesto.moveu || id === null) return;
          this.pegar(id);
          const g = this.naGrade(t);
          const m = this.meioDaEscolha();
          this.gesto = { tipo: 'objeto', dx: m.x - g.x, dy: m.y - g.y, moveu: true, x: t.x, y: t.y };
        });
      }
      this.gesto = gesto;
    };
    const move = (p: Phaser.Input.Pointer) => {
      const s = this.gesto;
      if (!s || !p.isDown) return;
      const t = toque(p);
      if (Math.hypot(t.x - s.x, t.y - s.y) > 12) s.moveu = true;
      if (!s.moveu) return;
      if (s.tipo === 'mapa') cena.rolar(s.sx - (t.x - s.x), s.sy - (t.y - s.y));
      else if (s.tipo === 'objeto') this.arrastarObjeto(t, s);
      else {
        const c = this.cartoes[s.cartao];
        // para cima = tirar da loja; para o lado = rolar a loja
        if (c && t.y < TOPO_LOJA + 60 && s.y - t.y > 30) {
          if (!c.liberado) return this.trancado(c.def, s);
          this.tirarDaLoja(c.def, this.naGrade(t), false);
          this.gesto = { tipo: 'objeto', dx: 0, dy: 0, moveu: true, x: t.x, y: t.y };
        } else this.rolar(s.rolagem + t.x - s.x);
      }
    };
    const cima = (p: Phaser.Input.Pointer) => {
      const s = this.gesto;
      this.gesto = null;
      if (!s) return;
      const t = toque(p);
      if (s.tipo === 'mapa') {
        s.segurar?.remove();
        if (s.moveu) return;
        const cam = cena.cameras.main;
        const id = this.terreno.objetoEm(t.x + cam.scrollX, t.y + cam.scrollY);
        const e = this.escolha;
        if (e && (e.origem !== 'mapa' || id === null)) return this.levarPara(this.naGrade(t)); // tocar no chão leva o objeto até lá
        if (e && id !== e.id && this.cabe()) this.confirmar();
        if (id !== null) this.pegar(id);
      } else if (s.tipo === 'loja' && !s.moveu) {
        const c = this.cartoes[s.cartao];
        if (!c) return;
        if (!c.liberado) return this.trancado(c.def, s);
        this.tirarDaLoja(c.def, this.naGrade({ x: W / 2, y: TOPO_LOJA * 0.55 }), true);
        this.mostrarEscolha();
      } else if (s.tipo === 'objeto' && s.moveu && t.y > TOPO_LOJA + 10 && this.escolha?.id === null) this.largar(); // devolveu para a loja
    };
    // perto da borda, o mapa anda junto com o objeto
    const borda = (_: number, dt: number) => {
      const s = this.gesto;
      if (s?.tipo !== 'objeto' || !s.moveu || !this.escolha) return;
      const t = toque(cena.input.activePointer);
      const forca = (v: number, ini: number, fim: number) => (v < ini + BORDA ? -1 : v > fim - BORDA ? 1 : 0);
      const fx = forca(t.x, 0, W);
      const fy = t.y > TOPO_LOJA ? 0 : forca(t.y, 90, TOPO_LOJA);
      if (!fx && !fy) return;
      const cam = cena.cameras.main;
      cena.rolar(cam.scrollX + fx * dt * 0.45, cam.scrollY + fy * dt * 0.45);
      this.arrastarObjeto(t, s);
    };
    cena.input.on('pointerdown', baixo);
    cena.input.on('pointermove', move);
    cena.input.on('pointerup', cima);
    cena.input.on('pointerupoutside', cima);
    cena.events.on('update', borda);
    cena.events.once('shutdown', () => cena.events.off('update', borda)); // o input é limpo pela própria cena
  }

  private arrastarObjeto(t: { x: number; y: number }, s: { dx: number; dy: number }) {
    if (!this.escolha) return;
    const g = this.naGrade(t);
    this.levarPara({ x: g.x + s.dx, y: g.y + s.dy });
  }

  private tocarAba(x: number) {
    // mesmas larguras de montarLoja
    const fins = [145, 253, 373, 491, W];
    const i = fins.findIndex((f) => x < f);
    const aba = [...CATEGORIAS.map((c) => c.id), 'guardados' as const][i];
    if (!aba || aba === this.aba) return;
    som('toque');
    this.abrirAba(aba);
  }

  private trancado(def: ObjetoDef, _s: Gesto) {
    this.gesto = null;
    som('erro');
    const o = this.g.construcao.loja(def.categoria!).find((l) => l.def === def);
    this.avisar(`${def.nome} ainda não chegou. ${o?.falta ?? ''}`);
  }

  /** Se o objeto na mão ficou fora da vista, leva a câmera até ele. */
  private mostrarEscolha() {
    const e = this.escolha!;
    const cam = this.cena.cameras.main;
    const x = e.img.x - cam.scrollX;
    const y = e.img.y - cam.scrollY;
    if (x < 80 || x > W - 80 || y < 260 || y > TOPO_LOJA - 140) this.cena.rolar(e.img.x - W / 2, e.img.y - TOPO_LOJA * 0.6);
  }
}
