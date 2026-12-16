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
  // Postcard faces at print resolution (3x the on-page size, ~2280x1520), saved to ads/ and
  // to images/ so the page's photo mockup can use them on the next build.
  if (await p.$('.pc-front')) {
    const pp = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 3 });
    for (const face of ['front', 'back']) {
      await pp.goto('file://' + page);
      await pp.evaluate(face => {
        const src = document.querySelector('.pc-' + face), r = src.getBoundingClientRect();
        const el = src.cloneNode(true);
        el.style.cssText = `position:relative;transform:none;width:${r.width}px;height:${r.height}px;border-radius:0;box-shadow:none`;
        document.body.innerHTML = ''; document.body.style.margin = '0'; document.body.appendChild(el);
      }, face);
      await pp.evaluate(() => document.fonts.ready);
      const f = path.join(out, `mail-${face}.png`);
      await (await pp.$('.pc-face')).screenshot({ path: f });
      // Mockup copy as JPG so the page build can shrink it; the PNG in ads/ is the print master.
      require('child_process').execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=90)', f, path.join(dir, 'images', `${slug}-mail-print-${face}.jpg`)]);
      console.log('wrote', path.relative(process.cwd(), f));
    }
    await pp.close();
  }
  const ids = await p.$$eval('.img.cr', els => els.map(e => e.dataset.id));
  for (const id of ids) {
    await p.goto('file://' + page);
    await p.evaluate(([id, size]) => {
      const el = document.querySelector(`.img.cr[data-id="${id}"]`).cloneNode(true);
      const r = document.querySelector(`.img.cr[data-id="${id}"]`).getBoundingClientRect();
      const h = r.width ? Math.round(size * r.height / r.width) : size;
      el.style.cssText += `;width:${size}px;height:${h}px;margin:0;border-radius:0;aspect-ratio:auto`;
      document.body.innerHTML = '';
      document.body.style.cssText = 'margin:0;background:#fff';
      document.body.appendChild(el);
    }, [id, size]);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => window.fitQuads && window.fitQuads());
    await p.waitForTimeout(150);
    // Design-grade rag check: no one-word line anywhere, last line at least 35% of the widest.
    const bad = await p.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('.cr-layer h5, .cr-layer p, .cr-layer b, .cr-layer small')) {
        const words = [];
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) {
          const re = /[^\s\u00A0]+/g; let m;
          while ((m = re.exec(n.textContent))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (b.width) words.push(b); }
        }
        if (words.length < 3) continue;
        const lines = [];
        for (const b of words) { const l = lines.find(l => Math.abs(l.top - b.top) < b.height * .5); l ? (l.n++, l.l = Math.min(l.l, b.left), l.r = Math.max(l.r, b.right)) : lines.push({ top: b.top, n: 1, l: b.left, r: b.right }); }
        if (lines.length < 2) continue;
        const max = Math.max(...lines.map(l => l.r - l.l)), last = lines[lines.length - 1];
        if (lines.some(l => l.n === 1) || (last.r - last.l) < max * .35) out.push(el.textContent.trim().slice(0, 60) + ' -> ' + lines.map(l => l.n).join('/') + ' words per line');
      }
      return out;
    });
    bad.forEach(b => console.warn(`RAG ${id}: ${b}`));
    const file = path.join(out, id + '.png');
    await (await p.$('.img.cr')).screenshot({ path: file });
    console.log('wrote', path.relative(process.cwd(), file));
  }
  await browser.close();
})();
