// Capture a company's public brand from its website.
//   node job-search/brand-capture.js <url> job-search/<slug>
// Writes <slug>/brand/: desktop.png, mobile.png, brand.json (colors ranked by
// how much of the page uses them, fonts by element type, CSS variables, logo).
// The host must be on the environment's allowed list.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [url, dir] = process.argv.slice(2);
if (!url || !dir) { console.error('usage: node brand-capture.js <url> <job-search/slug>'); process.exit(1); }
const out = path.join(dir, 'brand');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(2500);
  // Close common cookie banners so they don't skew colors.
  for (const t of ['Accept', 'Accept all', 'Got it', 'I agree', 'OK']) {
    await page.getByRole('button', { name: t, exact: true }).first().click({ timeout: 800 }).catch(() => {});
  }
  await page.screenshot({ path: path.join(out, 'desktop.png'), fullPage: true });

  const brand = await page.evaluate(() => {
    const area = {}, text = {}, fonts = {}, roles = {};
    const add = (m, k, n) => { if (k) m[k] = (m[k] || 0) + n; };
    const hex = c => {
      const m = c && c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
      if (!m || (m[4] !== undefined && +m[4] < 0.5)) return null;
      return '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase();
    };
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.display === 'none') continue;
      add(area, hex(s.backgroundColor), r.width * r.height);
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (own) {
        add(text, hex(s.color), 1);
        const fam = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        add(fonts, fam, 1);
        const tag = el.closest('h1,h2,h3,button,a,p,li') ;
        const k = tag ? (tag.tagName === 'A' && /btn|button/i.test(tag.className) ? 'button' : tag.tagName.toLowerCase()) : 'other';
        if (!roles[k]) roles[k] = { font: fam, weight: s.fontWeight, size: s.fontSize, color: hex(s.color), bg: hex(s.backgroundColor) };
      }
    }
    const rank = m => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => ({ value: k, weight: Math.round(v) }));
    const vars = {};
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (rule.selectorText === ':root' || rule.selectorText === 'html') {
          for (const p of rule.style) if (p.startsWith('--') && /#|rgb|hsl|font/i.test(rule.style.getPropertyValue(p) + p)) vars[p] = rule.style.getPropertyValue(p).trim();
        }
      }
    }
    const faces = [...document.fonts].map(f => `${f.family.replace(/["']/g, '')} ${f.weight} ${f.status}`);
    const logo = [...document.querySelectorAll('header img, header svg, a[href="/"] img, a[href="/"] svg, [class*=logo] img, [class*=logo] svg')]
      .map(e => e.tagName === 'IMG' ? e.src : 'inline svg').slice(0, 3);
    return {
      title: document.title,
      backgroundsByArea: rank(area), textColors: rank(text), fontsByUse: rank(fonts),
      typeRoles: roles, cssVariables: Object.fromEntries(Object.entries(vars).slice(0, 60)),
      loadedFontFaces: [...new Set(faces)].slice(0, 30), logo
    };
  });
  brand.url = url; brand.capturedAt = new Date().toISOString();
  fs.writeFileSync(path.join(out, 'brand.json'), JSON.stringify(brand, null, 2));

  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await m.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await m.waitForTimeout(2000);
  await m.screenshot({ path: path.join(out, 'mobile.png') });
  await browser.close();
  console.log(`wrote ${out}/ (desktop.png, mobile.png, brand.json)`);
})();
