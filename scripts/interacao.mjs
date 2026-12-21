// Teste de interação do protótipo: juntar, item novo, atender pedido, gerador.
import { chromium } from 'playwright-core';
const [url, pasta] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const erros = [];
page.on('pageerror', (e) => erros.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) erros.push(m.text()); });
await page.goto(`${url}?aba=tabuleiro`);
await page.waitForSelector('.grade .cel', { timeout: 120000 });
const centro = async (i) => {
  const r = await page.locator(`.cel[data-i="${i}"]`).boundingBox();
  return [r.x + r.width / 2, r.y + r.height / 2];
};
const arrastar = async (a, b) => {
  const [x0, y0] = await centro(a);
  const [x1, y1] = await centro(b);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let k = 1; k <= 12; k++) await page.mouse.move(x0 + ((x1 - x0) * k) / 12, y0 + ((y1 - y0) * k) / 12);
  await page.mouse.up();
};
await arrastar(29, 25);
await page.waitForTimeout(140);
await page.screenshot({ path: `${pasta}/i1-merge.png` });
await page.waitForTimeout(700);
await page.screenshot({ path: `${pasta}/i2-popup.png` });
await page.click('.popup button');
await page.waitForTimeout(300);
await page.click('.pedido.pronto .atender', { force: true });
await page.waitForTimeout(450);
await page.screenshot({ path: `${pasta}/i3-atender.png` });
await page.waitForTimeout(2200);
for (let k = 0; k < 4; k++) { const [x, y] = await centro(50); await page.mouse.click(x, y); await page.waitForTimeout(120); }
await page.waitForTimeout(600);
await page.screenshot({ path: `${pasta}/i4-gerador.png` });
console.log('erros:', JSON.stringify(erros));
await browser.close();
