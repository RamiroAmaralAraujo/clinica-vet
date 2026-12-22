import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { defineConfig, type Plugin } from 'vite';

/**
 * Imagens leves: na publicação, os PNG e JPG de public/assets viram WebP (3 a 4 vezes menores) e cada arquivo ganha
 * um carimbo do conteúdo. O jogo lê a lista em window.ARQUIVOS (src/ui/arquivos.ts) e o iPhone só baixa de novo o que mudou.
 * No repositório as imagens continuam em PNG e JPG.
 */
function imagensLeves(): Plugin {
  const publico = resolve(__dirname, 'public');
  const leves = new Map<string, Buffer>(); // caminho original -> WebP
  const lista: Record<string, string> = {};
  let saida = 'dist';
  return {
    name: 'imagens-leves',
    apply: 'build',
    configResolved: (c) => void (saida = resolve(c.root, c.build.outDir)),
    async buildStart() {
      const nomes = readdirSync(join(publico, 'assets'), { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name).slice(publico.length + 1).replaceAll('\\', '/'));
      await Promise.all(
        nomes.map(async (nome) => {
          let dados: Buffer = readFileSync(join(publico, nome));
          let final = nome;
          if (/\.(png|jpg)$/.test(nome)) {
            const leve = await sharp(dados).webp({ quality: 88, alphaQuality: 95, effort: 5 }).toBuffer();
            if (leve.length < dados.length) {
              dados = leve;
              leves.set(nome, leve);
              final = nome.replace(/\.(png|jpg)$/, '.webp');
            }
          }
          // as peças grandes da cidade vêm em 2x, mas o iPhone usa no máximo 1,75x: menores, gastam bem menos memória
          if (/^assets\/mundo\/(cidade-|chao-)/.test(nome)) {
            const img = sharp(dados);
            const { width } = await img.metadata();
            dados = await img.resize({ width: Math.round(width! * 0.86) }).webp({ quality: 88, alphaQuality: 95, effort: 5 }).toBuffer();
            leves.set(nome, dados);
          }
          lista[nome] = `${final}?v=${createHash('md5').update(dados).digest('hex').slice(0, 8)}`;
        }),
      );
    },
    // as imagens da capa são pedidas pela própria página: ganham o carimbo aqui
    transformIndexHtml: (html) => ({
      html: html.replace(/(src="[^"]*?)(assets\/marca\/[\w-]+\.\w+)"/g, (tudo, antes, nome) => (lista[nome] ? `${antes}${lista[nome]}"` : tudo)),
      tags: [{ tag: 'script', children: `window.ARQUIVOS=${JSON.stringify(lista)}`, injectTo: 'head-prepend' }],
    }),
    closeBundle() {
      for (const [nome, dados] of leves) {
        writeFileSync(join(saida, nome.replace(/\.(png|jpg)$/, '.webp')), dados);
        if (!nome.endsWith('.webp')) rmSync(join(saida, nome));
      }
      const galeria = join(saida, 'galeria/index.html');
      writeFileSync(galeria, readFileSync(galeria, 'utf8').replace(/\.\.\/(assets\/[^"]+)/g, (tudo, nome) => (lista[nome] ? `../${lista[nome]}` : tudo)));
    },
  };
}

/** A versão do jogo (package.json) aparece no fim do menu. */
const { version } = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string };
const versaoNoMenu: Plugin = { name: 'versao-no-menu', transformIndexHtml: (html) => html.replace('%VERSAO%', version) };

// "base" relativo para funcionar no GitHub Pages (https://usuario.github.io/repositorio/).
// Duas páginas: o jogo (index.html) e o protótipo visual 2.5D (prototipo/index.html).
export default defineConfig({
  base: './',
  plugins: [imagensLeves(), versaoNoMenu],
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        jogo: resolve(__dirname, 'index.html'),
        prototipo: resolve(__dirname, 'prototipo/index.html'),
      },
    },
  },
});
