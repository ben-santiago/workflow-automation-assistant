// Export finished ads (image + creative layer) as PNGs at real platform size.
// Usage: node job-search/ads.js <slug> [size=1080]
// Reads <slug>/page/index.html (run sample.js first) and writes <slug>/ads/<image-id>.png.
// Each ad uses the same markup as the page, so what you see on the page is what ships.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

(async () => {
  const slug = process.argv[2];
  const size = +(process.argv[3] || 1080);
  if (!slug) { console.error('usage: node job-search/ads.js <slug> [size]'); process.exit(1); }
  const dir = path.join(__dirname, slug), page = path.join(dir, 'page', 'index.html');
  if (!fs.existsSync(page)) { console.error('build the page first: node job-search/sample.js ' + slug); process.exit(1); }
  const out = path.join(dir, 'ads'); fs.mkdirSync(out, { recursive: true });

  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: size + 200, height: size + 200 }, deviceScaleFactor: 1 });
  await p.goto('file://' + page);
  const ids = await p.$$eval('.img.cr', els => els.map(e => e.dataset.id));
  for (const id of ids) {
    await p.goto('file://' + page);
    await p.evaluate(([id, size]) => {
      const el = document.querySelector(`.img.cr[data-id="${id}"]`).cloneNode(true);
      el.style.cssText = `width:${size}px;height:${size}px;margin:0;border-radius:0;aspect-ratio:auto`;
      document.body.innerHTML = '';
      document.body.style.cssText = 'margin:0;background:#fff';
      document.body.appendChild(el);
    }, [id, size]);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    const file = path.join(out, id + '.png');
    await (await p.$('.img.cr')).screenshot({ path: file });
    console.log('wrote', path.relative(process.cwd(), file));
  }
  await browser.close();
})();
