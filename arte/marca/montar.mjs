// Monta as imagens da capa e da tela de carregamento em public/assets/marca, a partir das artes aprovadas.
// Uso: node arte/marca/montar.mjs   (as telas em si ficam em index.html, src/style.css e src/ui/carregamento.ts)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { logo, pata } from './logo.mjs';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
const E = `${RAIZ}/arte/ia/escolhidas`;
const F = `${RAIZ}/arte/marca/fontes`;
const SAIDA = `${RAIZ}/public/assets/marca`;
const im = (c) => `data:image/${c.endsWith('webp') ? 'webp' : 'png'};base64,${readFileSync(c).toString('base64')}`;
const bicho = (c, x, y, h) => `<img src="${im(c)}" style="position:absolute;left:${x}px;top:${y}px;height:${h}px;transform:translate(-50%,-100%);filter:drop-shadow(0 3px 5px #2b1e3855) saturate(1.05)">`;
const sombra = (x, y, w, h = 34) => `<div style="position:absolute;left:${x - w / 2}px;top:${y - h * 0.7}px;width:${w}px;height:${h}px;border-radius:50%;background:radial-gradient(#2b1040aa,#2b104000 70%)"></div>`;
const R = (n) => `${E}/racas/${n}.webp`;
const P = (n) => `${E}/${n}-recorte.png`;

// posições na tela de 720 de largura e 1558 de altura; a imagem tem 40 de folga de cada lado
const TURMAS = {
  'capa-turma': { de: 540, ate: 1400, html: `
<img src="${im(P('fabrine'))}" style="position:absolute;left:360px;top:552px;height:690px;transform:translateX(-50%);-webkit-mask:linear-gradient(#000 88%,transparent 99%);filter:drop-shadow(0 4px 12px #2b1e3866)">
<div style="position:absolute;left:0;width:720px;top:1130px;height:170px;background:radial-gradient(closest-side,#2b1040aa,#2b104000)"></div>
${sombra(620, 1262, 230)}${bicho(P('coelho'), 622, 1266, 350)}${sombra(90, 1236, 220)}${bicho(P('gato'), 92, 1240, 326)}
${sombra(212, 1282, 230)}${bicho(P('salsicha'), 222, 1290, 296)}
${sombra(430, 1366, 330, 46)}${bicho(`${F}/mascote-bola.png`, 446, 1376, 408)}
${sombra(118, 1352, 170)}${bicho(P('hamster'), 116, 1358, 200)}${sombra(640, 1356, 170)}${bicho(P('yorkshire'), 640, 1364, 226)}` },
  'espera-turma': { de: 590, ate: 1250, html: `
${sombra(150, 1010, 250)}${bicho(R('husky'), 158, 1022, 400)}${sombra(566, 1010, 260)}${bicho(R('golden'), 564, 1022, 420)}
${sombra(360, 1060, 230)}${bicho(R('dalmata'), 362, 1060, 372)}
${sombra(116, 1180, 220)}${bicho(R('corgi'), 122, 1196, 310)}${sombra(606, 1180, 210)}${bicho(R('shihtzu'), 600, 1196, 290)}
${sombra(280, 1216, 190)}${bicho(R('pug'), 284, 1232, 270)}${sombra(446, 1216, 180)}${bicho(R('spitz'), 448, 1232, 256)}` },
};

const b = await chromium.launch({ channel: 'msedge' });
for (const [nome, t] of Object.entries(TURMAS)) {
  const p = await b.newPage({ viewport: { width: 800, height: t.ate - t.de }, deviceScaleFactor: 1.6 });
  await p.setContent(`<body style="margin:0;overflow:hidden"><div style="position:absolute;left:40px;top:${-t.de}px;width:720px;height:1558px">${t.html}</div></body>`);
  await p.waitForTimeout(300);
  await sharp(await p.screenshot({ omitBackground: true })).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(`${SAIDA}/${nome}.webp`);
}
await b.close();
for (const n of ['capa-fundo', 'espera-fundo']) await sharp(`${F}/${n}.png`).webp({ quality: 84, effort: 6 }).toFile(`${SAIDA}/${n}.webp`);
writeFileSync(`${SAIDA}/letreiro.svg`, logo({ linhas: 2 }));
writeFileSync(`${SAIDA}/letreiro-linha.svg`, logo({ linhas: 1 }));
writeFileSync(`${SAIDA}/patas.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 46"><g transform="translate(36 23) rotate(90) scale(.62)" fill="#fff">${pata}</g></svg>`);
for (const n of [180, 192, 512]) await sharp(`${F}/icone.png`).resize(n, n).png({ compressionLevel: 9 }).toFile(`${RAIZ}/public/icons/icon-${n}.png`);
