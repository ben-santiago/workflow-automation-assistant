// No orphans or widows: shared by build.js (resumes, cover letters) and
// sample.js (sample-work pages).
//
// 1. tie(): glue the last two words of any 3+ word text with a no-break space,
//    so a line can never end with one word sitting alone (works in every browser).
// 2. CSS: text-wrap pretty/balance where the browser supports it.
// 3. findOrphans(): checks the rendered page and lists any block whose last line
//    is a single word, so a build can warn instead of shipping it.
//
// CLI: node job-search/textcheck.js <file.html> [width ...]   (default 1280 820 390)

const NBSP = ' ';

function tie(s) {
  s = String(s ?? '');
  const m = s.match(/^([\s\S]*\S)[ \t]+(\S+)\s*$/);
  if (!m || !/\s/.test(m[1].trim())) return s;         // fewer than 3 words
  const prev = m[1].split(/[ \t]+/).pop();
  if ((prev + m[2]).length > 22) return s;              // too long to glue safely
  return `${m[1]}${NBSP}${m[2]}`;
}

const CSS = `p,li,small,b,span,a,h1,h2,h3,h4,h5,.headline,.re{text-wrap:pretty}
h1,h2,h3,h4{text-wrap:balance}
p,li{orphans:2;widows:2}`;

// Runs inside the page. Returns [{cls, text}] for each block ending in a lone word.
function findOrphansInPage() {
  const isInline = el => getComputedStyle(el).display.startsWith('inline');
  const blocks = [...document.querySelectorAll('body *')].filter(el => {
    if (isInline(el) || !el.getClientRects().length) return false;
    if (!el.textContent.trim() || getComputedStyle(el).whiteSpace.includes('nowrap')) return false;
    if (el.querySelector('br')) return false;                 // deliberate line breaks
    // Only blocks whose text is all inline (no nested blocks with their own text).
    return ![...el.children].some(c => !isInline(c) && c.textContent.trim());
  });
  const out = [];
  for (const el of blocks) {
    const text = el.textContent.trim();
    if (!/\s/.test(text.replace(/ /g, ' '))) continue;  // one word
    const r = document.createRange(); r.selectNodeContents(el);
    const rects = [...r.getClientRects()].filter(x => x.width > 1 && x.height > 1);
    if (!rects.length) continue;
    const tops = [];
    for (const x of rects) if (!tops.some(t => Math.abs(t - x.top) < x.height * 0.5)) tops.push(x.top);
    if (tops.length < 2) continue;
    const lastTop = Math.max(...tops);
    const lastLine = rects.filter(x => Math.abs(x.top - lastTop) < x.height * 0.5);
    const lineW = Math.max(...lastLine.map(x => x.right)) - Math.min(...lastLine.map(x => x.left));
    // Width of the final word (split on any space, including a no-break space).
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node, last = null; while ((node = walker.nextNode())) if (node.textContent.trim()) last = node;
    if (!last) continue;
    const t = last.textContent.replace(/\s+$/, '');
    const start = Math.max(t.search(/\S+$/), 0);
    const wr = document.createRange(); wr.setStart(last, start); wr.setEnd(last, t.length);
    const wordW = wr.getBoundingClientRect().width;
    if (lineW <= wordW + 3) out.push({ cls: el.className || el.tagName.toLowerCase(), text: '…' + text.slice(-60) });
  }
  return out;
}

// Runs inside the page: the same no-break tie for hand-written HTML (spec pieces).
function tieInPage() {
  const isInline = el => getComputedStyle(el).display.startsWith('inline');
  for (const el of document.querySelectorAll('body *')) {
    if (isInline(el) || [...el.children].some(c => !isInline(c) && c.textContent.trim())) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node, last = null; while ((node = walker.nextNode())) if (node.textContent.trim()) last = node;
    if (!last || el.textContent.trim().split(/\s+/).length < 3) continue;
    last.textContent = last.textContent.replace(/(\S+)[ \t]+(\S+\s*)$/, (m, a, b) => (a + b).trim().length > 22 ? m : a + '\u00A0' + b);
  }
}

// Show every hidden variant (tabs, emails, 90-day steps) so all copy gets checked.
const REVEAL = `.ad,.mail,.vnote{display:block!important}.phase ul{display:block!important}.phase .more{display:none!important}`;

async function check(page, label) {
  const found = await page.evaluate(findOrphansInPage);
  for (const f of found) console.warn(`ORPHAN ${label}: [${f.cls}] ${f.text}`);
  return found.length;
}

module.exports = { tie, CSS, check, REVEAL, NBSP, tieInPage };

if (require.main === module) {
  const { chromium } = require('playwright');
  const path = require('path');
  const [file, ...ws] = process.argv.slice(2);
  const widths = ws.length ? ws.map(Number) : [1280, 820, 390];
  (async () => {
    const b = await chromium.launch();
    let total = 0;
    for (const w of widths) {
      const p = await b.newPage({ viewport: { width: w, height: 900 } });
      await p.goto('file://' + path.resolve(file));
      await p.evaluate(() => document.fonts.ready);
      await p.addStyleTag({ content: REVEAL });
      total += await check(p, `${path.basename(path.dirname(path.resolve(file)))} @${w}px`);
      await p.close();
    }
    await b.close();
    console.log(total ? `${total} orphan(s) found` : `no orphans (${widths.join(', ')}px)`);
    process.exitCode = total ? 1 : 0;
  })();
}
