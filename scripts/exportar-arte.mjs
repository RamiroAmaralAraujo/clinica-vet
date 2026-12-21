// Exporta cada entidade 3D do protótipo como PNG com fundo transparente em arte/entidades/.
// Uso: npm run dev (em outro terminal) e depois: node scripts/exportar-arte.mjs [url] [tamanho]
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5173/prototipo/';
const tam = process.argv[3] ?? '512';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(`${url}?aba=modelos&tam=${tam}`);
await page.waitForSelector('#abas', { timeout: 300000 });
const icones = await page.evaluate(() => window.__icones());
mkdirSync('arte/entidades', { recursive: true });
for (const [id, dataUrl] of Object.entries(icones)) {
  writeFileSync(`arte/entidades/${id}.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));
}
console.log(`${Object.keys(icones).length} imagens salvas em arte/entidades/ (${tam}x${tam})`);
await browser.close();
