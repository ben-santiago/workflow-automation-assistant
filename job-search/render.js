#!/usr/bin/env node
// Renders a standalone HTML page (spec pieces, one-offs) to a Letter PDF and
// warns if any .page has content running into its .foot. Also ties the last two
// words of every block (no orphans) and warns about any that remain.
//   node job-search/render.js job-search/engine/spec.html [out.pdf]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const textcheck = require('./textcheck');

const src = path.resolve(process.argv[2]);
const out = path.resolve(process.argv[3] || src.replace(/\.html$/, '.pdf'));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + src, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: textcheck.CSS });
  await page.evaluate(textcheck.tieInPage);
  await textcheck.check(page, path.basename(out));
  const bad = await page.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
    const foot = p.querySelector('.foot');
    const limit = (foot ? foot.getBoundingClientRect().top : p.getBoundingClientRect().bottom) - 4;
    const over = [...p.querySelectorAll('*')].some(el => el !== foot && !foot?.contains(el) && el.getBoundingClientRect().bottom > limit && el.getBoundingClientRect().height > 0);
    return over ? i + 1 : null;
  }).filter(Boolean));
  if (bad.length) console.warn('WARNING: content runs into the footer on page(s) ' + bad.join(', '));
  await page.pdf({ path: out, width: '8.5in', height: '11in', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log('wrote', path.relative(process.cwd(), out));
})();
