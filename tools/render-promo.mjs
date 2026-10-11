import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve('docs/promo/wandao-poster.html')).href);
  await page.locator('.poster').screenshot({ path: resolve('docs/promo/wandao-poster-long.png') });
} finally {
  await browser.close();
}
