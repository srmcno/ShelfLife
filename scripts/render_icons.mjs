// Renders every app icon and splash screen from the bespoke master artwork
// in store/art/icon-master.png, keeping icons/src/monochrome.svg for Android
// Material You themed launcher icons.
//
//   node scripts/render_icons.mjs
//
// Android adaptive-icon layers use a 108dp canvas (432 units). Launchers show
// the middle 72dp (66.7%) through their own mask; the illustrated centerpiece
// is scaled inside the 66dp safe circle with a soft radial fade into #0B0812
// so both adaptive launcher masks and Android 12's circular splash look clean.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'icons', 'src');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const MASTER = path.join(ROOT, 'store', 'art', 'icon-master.png');
const BG_HEX = '#0B0812';
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const inner = svg => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const monoInner = inner(await readFile(path.join(SRC, 'monochrome.svg'), 'utf8'));
const masterDataUri = 'data:image/png;base64,' + (await readFile(MASTER)).toString('base64');

// Tightly framed square icon (slightly zoomed to fill launcher tiles generously).
const fullIconHtml = (pixels, { shape = 'square', scale = 1.18, offsetY = 0 } = {}) => {
  const radius = shape === 'circle' ? '50%' : shape === 'rounded' ? '22%' : '0';
  return `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">` +
    `<div style="position:relative;width:${pixels}px;height:${pixels}px;border-radius:${radius};overflow:hidden;background:${BG_HEX}">` +
    `<img src="${masterDataUri}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:translateY(${offsetY}%) scale(${scale});transform-origin:center">` +
    `</div></body></html>`;
};

// Adaptive background: deep midnight plum radial glow fading to #0B0812.
const adaptiveBgHtml = pixels =>
  `<!doctype html><html><body style="margin:0;background:${BG_HEX}">` +
  `<div style="width:${pixels}px;height:${pixels}px;background:radial-gradient(circle at 50% 48%, #261630 0%, #140d1d 48%, ${BG_HEX} 78%)"></div></body></html>`;

// Adaptive / splash foreground: artwork centered inside the 66dp safe zone
// with a circular closest-side alpha fade so zero square edges ever show on
// adaptive launcher masks or Android 12's circular launch splash screen.
const adaptiveFgHtml = pixels =>
  `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">` +
  `<div style="position:relative;width:${pixels}px;height:${pixels}px;display:flex;align-items:center;justify-content:center;overflow:hidden">` +
  `<img src="${masterDataUri}" style="width:84%;height:84%;object-fit:cover;transform:translateY(1%);-webkit-mask-image:radial-gradient(circle closest-side at 50% 50%, #000 64%, rgba(0,0,0,.8) 78%, transparent 100%);mask-image:radial-gradient(circle closest-side at 50% 50%, #000 64%, rgba(0,0,0,.8) 78%, transparent 100%)">` +
  `</div></body></html>`;

// iOS splash: centered artwork on solid #0B0812 with smooth closest-side blend.
const iosSplashHtml = pixels =>
  `<!doctype html><html><body style="margin:0;background:${BG_HEX};overflow:hidden">` +
  `<div style="position:relative;width:${pixels}px;height:${pixels}px;display:flex;align-items:center;justify-content:center;background:${BG_HEX}">` +
  `<img src="${masterDataUri}" style="width:44%;height:44%;object-fit:cover;-webkit-mask-image:radial-gradient(circle closest-side at 50% 50%, #000 62%, rgba(0,0,0,.78) 78%, transparent 100%);mask-image:radial-gradient(circle closest-side at 50% 50%, #000 62%, rgba(0,0,0,.78) 78%, transparent 100%)">` +
  `</div></body></html>`;

// Monochrome Material You layer from vector silhouette.
const monoHtml = pixels =>
  `<!doctype html><html><body style="margin:0;background:transparent">` +
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 432" width="${pixels}" height="${pixels}" style="display:block">${monoInner}</svg></body></html>`;

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
async function png(file, html, pixels, { opaque = false } = {}) {
  await page.setViewportSize({ width: pixels, height: pixels });
  await page.setContent(html);
  await page.waitForTimeout(40);
  await mkdir(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, omitBackground: !opaque, clip: { x: 0, y: 0, width: pixels, height: pixels } });
  console.log(path.relative(ROOT, file) + '  ' + pixels + 'px');
}

try {
  const assets = path.join(ROOT, 'ios/App/App/Assets.xcassets');
  if (existsSync(assets)) {
    // Apple icon must be fully opaque, no pre-rounded corners.
    await png(path.join(assets, 'AppIcon.appiconset/AppIcon-512@2x.png'), fullIconHtml(1024, { scale: 1.24, offsetY: 1 }), 1024, { opaque: true });
    for (const [index, pixels] of [910, 1820, 2730].entries()) {
      await png(path.join(assets, 'Splash.imageset/splash-' + (index + 1) + 'x.png'), iosSplashHtml(pixels), pixels, { opaque: true });
    }
  }
  if (process.argv.includes('--ios-only')) {
    await browser.close();
    process.exit(0);
  }

  // Compact JPEG data URI inside icons/icon.svg so browser SVG favicons match the new artwork.
  const favTmp = path.join(ROOT, 'store', 'art', '.favicon-tmp.jpg');
  execFileSync('magick', [MASTER, '-gravity', 'Center', '-crop', '82%x82%+0+0', '+repage', '-resize', '256x256', '-strip', '-quality', '84', favTmp]);
  const favDataUri = 'data:image/jpeg;base64,' + (await readFile(favTmp)).toString('base64');
  execFileSync('rm', ['-f', favTmp]);
  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">` +
    `<defs><clipPath id="r"><rect width="256" height="256" rx="56"/></clipPath></defs>` +
    `<image href="${favDataUri}" width="256" height="256" clip-path="url(#r)"/></svg>\n`;
  await writeFile(path.join(ROOT, 'icons', 'icon.svg'), iconSvg);
  console.log('icons/icon.svg  256px (embedded)');

  // Web "any" icons: rounded square with transparent corners.
  for (const pixels of [192, 512]) {
    await png(path.join(ROOT, 'icons', `icon-${pixels}.png`), fullIconHtml(pixels, { shape: 'rounded', scale: 1.24, offsetY: 1 }), pixels);
  }
  // PWA maskable: full bleed, subject kept inside the 80% safe circle.
  for (const pixels of [192, 512]) {
    await png(path.join(ROOT, 'icons', `icon-maskable-${pixels}.png`), fullIconHtml(pixels, { shape: 'square', scale: 1.04, offsetY: 1 }), pixels, { opaque: true });
  }
  // Apple touch icon: iOS rounds the corners itself.
  await png(path.join(ROOT, 'icons', 'icon-180.png'), fullIconHtml(180, { shape: 'square', scale: 1.24, offsetY: 1 }), 180, { opaque: true });
  // Google Play listing icon: 512 opaque square, Play applies its own mask.
  await png(path.join(ROOT, 'store', 'play-icon-512.png'), fullIconHtml(512, { shape: 'square', scale: 1.24, offsetY: 1 }), 512, { opaque: true });

  if (existsSync(RES)) {
    for (const [density, scale] of Object.entries(DENSITIES)) {
      const dir = path.join(RES, 'mipmap-' + density);
      const layer = Math.round(108 * scale);
      const legacy = Math.round(48 * scale);
      await png(path.join(dir, 'ic_launcher_background.png'), adaptiveBgHtml(layer), layer, { opaque: true });
      await png(path.join(dir, 'ic_launcher_foreground.png'), adaptiveFgHtml(layer), layer);
      await png(path.join(dir, 'ic_launcher_monochrome.png'), monoHtml(layer), layer);
      await png(path.join(dir, 'ic_launcher.png'), fullIconHtml(legacy, { shape: 'rounded', scale: 1.24, offsetY: 1 }), legacy);
      await png(path.join(dir, 'ic_launcher_round.png'), fullIconHtml(legacy, { shape: 'circle', scale: 1.24, offsetY: 1 }), legacy);
    }
    const adaptive = '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n' +
      '    <background android:drawable="@mipmap/ic_launcher_background"/>\n' +
      '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n' +
      '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n' +
      '</adaptive-icon>\n';
    await mkdir(path.join(RES, 'mipmap-anydpi-v26'), { recursive: true });
    for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
      await writeFile(path.join(RES, 'mipmap-anydpi-v26', name), adaptive);
      console.log(path.relative(ROOT, path.join(RES, 'mipmap-anydpi-v26', name)));
    }
  } else {
    console.log('No android/ project yet: skipped launcher resources.');
  }
} finally {
  await browser.close();
}
