// Render a link preview (1200x630 PNG <= 250 KB) using the bespoke artwork
// and bundled Gloock / Caveat fonts.
import { chromium } from 'playwright';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readFileSync, renameSync, statSync } from 'node:fs';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const bgUri = 'data:image/png;base64,' + readFileSync(path.join(root, 'store/art/feature-bg.png')).toString('base64');
const gloockUri = 'data:font/woff2;base64,' + readFileSync(path.join(root, 'assets/fonts/gloock-400-normal.woff2')).toString('base64');
const caveatUri = 'data:font/woff2;base64,' + readFileSync(path.join(root, 'assets/fonts/caveat-500-normal.woff2')).toString('base64');
const output = path.join(root, 'icons/og-card.png');

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><style>
@font-face{font-family:gloock;src:url('${gloockUri}') format('woff2');font-weight:400}
@font-face{font-family:caveat;src:url('${caveatUri}') format('woff2');font-weight:500}
*{box-sizing:border-box}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0B0812}
.card{position:relative;width:1200px;height:630px;overflow:hidden}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right center}
.scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,8,18,.95) 0%,rgba(11,8,18,.82) 36%,rgba(11,8,18,.28) 54%,rgba(11,8,18,0) 70%)}
section{position:absolute;left:72px;top:128px;width:500px;color:#F2E9DC}
.eyebrow{font:700 15px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#F2C083}
h1{font:400 112px/0.94 gloock,Georgia,serif;margin:18px 0 22px;letter-spacing:-.03em;text-shadow:0 6px 24px rgba(0,0,0,.85)}
h1 em{color:#F2C083;font-style:normal;text-shadow:0 0 28px rgba(242,192,131,.42),0 6px 20px rgba(0,0,0,.8)}
p{font:400 32px/1.25 gloock,Georgia,serif;margin:0;color:#F2E9DC;text-shadow:0 4px 16px rgba(0,0,0,.85)}
small{display:block;margin-top:16px;font:500 30px/1.2 caveat,cursive;color:#FA908A;text-shadow:0 3px 12px rgba(0,0,0,.9)}
</style><div class="card"><img class="bg" src="${bgUri}" alt=""><div class="scrim"></div><section><div class="eyebrow">A darkly comic creature game</div><h1>Shelf <em>Life</em></h1><p>Small creatures. Long memories.</p><small>Immortal. Unwashed. In arrears.</small></section></div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
  await page.screenshot({ path: output });
} finally {
  await browser.close();
}

if (statSync(output).size > 250_000) {
  const compact = path.join(root, 'icons/og-card-compact.png');
  execFileSync('magick', [output, '-colors', '192', '-define', 'png:compression-level=9', 'PNG8:' + compact]);
  renameSync(compact, output);
}
if (statSync(output).size > 250_000) throw new Error('The link preview exceeds 250 KB: ' + statSync(output).size);
console.log('icons/og-card.png  1200x630  ' + Math.round(statSync(output).size / 1024) + ' KB');
