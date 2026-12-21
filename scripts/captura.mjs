// Tira capturas do protótipo num "iPhone" emulado (usa o Edge instalado no PC).
// Uso: node scripts/captura.mjs <url> <saida.png> [aba] [acoes]
import { chromium } from 'playwright-core';

const [url, saida, aba = 'tabuleiro', acoes = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`${url}?aba=${aba}`);
await page.waitForSelector('#abas', { timeout: 120000 });
await page.waitForTimeout(1500);
for (const a of acoes.split(';').filter(Boolean)) {
  const [tipo, arg] = a.split(':');
  if (tipo === 'click') await page.click(arg);
  if (tipo === 'wait') await page.waitForTimeout(Number(arg));
  if (tipo === 'eval') await page.evaluate(arg);
}
await page.screenshot({ path: saida });
await browser.close();
