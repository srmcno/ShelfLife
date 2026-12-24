// Renders the Google Play feature graphic (1024x500, JPEG, no alpha) by
// compositing the bespoke illustration in store/art/feature-bg.png with the
// game's bundled Gloock and Caveat fonts.
//
//   node scripts/render_store_art.mjs
//
// Set CHROMIUM_PATH to use a specific browser.
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'store', 'feature-graphic.jpg');
const BG = path.join(ROOT, 'store', 'art', 'feature-bg.png');
const GLOOCK = path.join(ROOT, 'assets', 'fonts', 'gloock-400-normal.woff2');
const CAVEAT = path.join(ROOT, 'assets', 'fonts', 'caveat-500-normal.woff2');

const bgUri = 'data:image/png;base64,' + (await readFile(BG)).toString('base64');
const gloockUri = 'data:font/woff2;base64,' + (await readFile(GLOOCK)).toString('base64');
const caveatUri = 'data:font/woff2;base64,' + (await readFile(CAVEAT)).toString('base64');

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<style>
  @font-face{font-family:Gloock;src:url('${gloockUri}') format('woff2');font-weight:400}
  @font-face{font-family:Caveat;src:url('${caveatUri}') format('woff2');font-weight:500}
  html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#0B0812}
  .art{position:relative;width:1024px;height:500px;overflow:hidden;background:#0B0812}
  .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right center}
  .scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,8,18,.94) 0%,rgba(11,8,18,.82) 34%,rgba(11,8,18,.32) 52%,rgba(11,8,18,0) 68%),linear-gradient(180deg,rgba(11,8,18,.2) 0%,transparent 22%,transparent 82%,rgba(11,8,18,.35) 100%)}
  .copy{position:absolute;left:56px;top:92px;width:430px;color:#F2E9DC}
  .copy h1{margin:0;font:400 98px/0.94 Gloock,serif;letter-spacing:-.03em;text-shadow:0 6px 26px rgba(0,0,0,.85)}
  .copy h1 em{font-style:normal;color:#F2C083;text-shadow:0 0 28px rgba(242,192,131,.45),0 6px 22px rgba(0,0,0,.8)}
  .copy p{margin:20px 0 0;font:400 33px/1.16 Gloock,serif;letter-spacing:-.015em;color:#F2E9DC;text-shadow:0 4px 18px rgba(0,0,0,.85)}
  .copy small{display:block;margin-top:14px;font:500 29px/1.15 Caveat,cursive;color:#FA908A;text-shadow:0 3px 14px rgba(0,0,0,.9)}
</style></head><body>
<div class="art">
  <img class="bg" src="${bgUri}" alt="">
  <div class="scrim"></div>
  <div class="copy"><h1>Shelf <em>Life</em></h1><p>Small creatures.<br>Long memories.</p><small>Immortal. Unwashed. In arrears.</small></div>
</div>
</body></html>`;

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await page.setContent(PAGE);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await mkdir(path.dirname(OUT), { recursive: true });
  await page.screenshot({ path: OUT, type: 'jpeg', quality: 92 });
  console.log(path.relative(ROOT, OUT) + '  1024x500');
} finally {
  await browser.close();
}
