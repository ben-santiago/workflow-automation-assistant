#!/usr/bin/env node
// Builds a tailored resume (PDF + HTML), plain-text ATS resume and cover letter
// for one application folder.
//
//   node job-search/build.js job-search/<company-slug>
//   node job-search/build.js job-search/_template      (the untailored master)
//
// The folder's content.json overrides job-search/_template/base.json field by
// field. Extras it understands:
//   "impactPick": ["email","decks",...]   choose sidebar stats from impactBank
//   "jobBullets": { "0": [...] }           replace one job's bullets (0 = newest)
//   "coverLetter": { to, greeting, paragraphs, signoff }
//   "portfolio": { url, display, label }   QR code to the role's sample-work page.
//     url: the published Claude artifact link (shared: anyone with the link).
//     display: short link shown as text and encoded in the QR. If missing, the
//     build creates ben-santiago.s.gy/<slug> via shortlink.js and saves it here.
//     "short": false skips that.
//     Required when the folder has a sample.json. "portfolio": false turns it off.
// Rule: tailoring reorders and re-emphasizes; it never adds facts that are not
// in base.json. Gaps go in content.json "gaps" for Ben, not on the page.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const textcheck = require('./textcheck');

const ROOT = __dirname;
const TEMPLATE = path.join(ROOT, '_template');
const dir = path.resolve(process.argv[2] || TEMPLATE);

const base = JSON.parse(fs.readFileSync(path.join(TEMPLATE, 'base.json'), 'utf8'));
const own = path.join(dir, 'content.json');
const over = dir !== TEMPLATE && fs.existsSync(own) ? JSON.parse(fs.readFileSync(own, 'utf8')) : {};

const d = { ...base, ...over };
d.systemsPage = { ...base.systemsPage, ...(over.systemsPage || {}) };
d.experience = base.experience.map((j, i) => ({ ...j, bullets: (over.jobBullets || {})[i] || j.bullets }));
if (over.impactPick) {
  d.impact = over.impactPick.map(id => {
    const hit = base.impactBank.find(s => s.id === id);
    if (!hit) throw new Error(`impactPick: unknown stat "${id}"`);
    return hit;
  });
}

// Portfolio QR: points at the curated sample-work page for this role.
const slugName = path.basename(dir);
let portfolio = over.portfolio;
if (portfolio === undefined && fs.existsSync(path.join(dir, 'sample.json'))) portfolio = {};
if (portfolio) {
  if (!portfolio.url) { console.error(`ERROR ${slugName}: set "portfolio": {"url": "<artifact link>"} in content.json (publish the sample page first)`); process.exit(1); }
  portfolio = { label: 'See the curated portfolio for this role', ...portfolio };
  // Short link for the printed text and the QR (both go through it). Created once
  // via Short.io, then saved in content.json so later builds reuse it.
  if (!portfolio.display && portfolio.short !== false) {
    try {
      const short = require('./shortlink').ensure(portfolio.url, slugName, `${over.company || slugName} · ${over.role || 'portfolio'}`);
      portfolio.display = short;
      const saved = JSON.parse(fs.readFileSync(own, 'utf8'));
      saved.portfolio = { ...saved.portfolio, display: short };
      fs.writeFileSync(own, JSON.stringify(saved, null, 2) + '\n');
      console.log('short link ->', short);
    } catch (e) { console.warn('WARNING: no short link, printing the full URL (' + e.message + ')'); }
  }
}
const qrSvg = url => {
  const m = require('qrcode').create(url, { errorCorrectionLevel: 'M' }).modules;
  let p = '';
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.data[y * m.size + x]) p += `M${x} ${y}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${m.size + 2} ${m.size + 2}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${m.size + 2}" height="${m.size + 2}" fill="#fff"/><path d="${p}" fill="#1d1d1b"/></svg>`;
};
const qrUrl = portfolio && (portfolio.display || portfolio.url);
if (portfolio) console.log('QR code ->', qrUrl, '(share the artifact: anyone with the link)');
const qrBlock = cls => portfolio ? `<div class="${cls}"><div class="qr">${qrSvg(qrUrl)}</div><div><b>${esc(portfolio.label)}</b><span>${esc((portfolio.display || portfolio.url).replace(/^https?:\/\//, '')).replace(/\//g, '/<wbr>')}</span></div></div>` : '';

const esc = s => textcheck.tie(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const assets = path.join(TEMPLATE, 'assets');
const font = (fam, w, file) =>
  `@font-face{font-family:'${fam}';font-weight:${w};src:url('file://${assets}/fonts/${file}') format('woff2')}`;

const CSS = `
${[400, 500, 600, 700].map(w => font('Poppins', w, `poppins-latin-${w}-normal.woff2`)).join('\n')}
${[400, 500, 600, 700].map(w => font('Inter', w, `inter-latin-${w}-normal.woff2`)).join('\n')}
:root{--orange:#F7941D;--side:#F4F2EE;--ink:#1d1d1b;--body:#2b2b2a;--muted:#6b6a67;--rule:#d9d6d0}
@page{size:8.5in 11in;margin:0}
${textcheck.CSS}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,sans-serif;color:var(--body);font-size:9.3pt;line-height:1.38;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:8.5in;height:11in;position:relative;overflow:hidden;page-break-after:always;display:flex}
.page:last-child{page-break-after:auto}
.side{width:2.8in;background:var(--side);padding:.55in .35in .5in .49in;flex:none;position:relative;display:flex;flex-direction:column}
.qrside{margin-top:auto;padding-bottom:0;display:flex;gap:9pt;align-items:center;border-top:1.6pt solid var(--orange);padding-top:10pt;margin-bottom:-.05in}
.qrside .qr,.qrletter .qr{width:.78in;height:.78in;flex:none}.qr svg{width:100%;height:100%;display:block}
.qrside b,.qrletter b{display:block;font-family:Poppins;font-weight:600;font-size:9pt;line-height:1.25;color:var(--ink)}
.qrside span,.qrletter span{display:block;font-size:7.8pt;color:var(--muted);margin-top:3pt;overflow-wrap:anywhere}
.qrletter{display:flex;gap:10pt;align-items:center;margin-top:20pt;padding-top:12pt;border-top:1pt solid var(--rule);max-width:3.6in}
.main{flex:1;padding:.52in .55in .9in .39in;position:relative}
.h,.job h3,.big,.lbl,h1,h2,.sys h4{font-family:Poppins,sans-serif}
h1{font-size:28pt;font-weight:600;color:var(--ink);line-height:1.1;letter-spacing:-.01em}
.headline{font-family:Poppins;font-weight:600;font-size:10.5pt;color:var(--ink);margin-top:4pt;padding-bottom:9pt;border-bottom:2.2pt solid var(--orange)}
.lbl{font-size:8.8pt;font-weight:600;color:var(--orange);letter-spacing:.16em;text-transform:uppercase;margin:18pt 0 7pt}
.lbl .cont{letter-spacing:0;text-transform:none;color:var(--muted);font-weight:400;font-size:10pt}
.lbl.ruled{padding-bottom:9pt;border-bottom:1.6pt solid var(--orange);margin-top:0}
.photo{width:1.96in;height:1.96in;object-fit:cover;display:block}
.side .lbl:first-of-type{margin-top:26pt}
.side p,.side li{font-size:9.3pt;line-height:1.5}
.note{color:var(--muted);line-height:1.5!important}
.stat{margin-top:13pt}
.big{font-size:23pt;font-weight:600;color:var(--orange);line-height:1.15}
.stat p{line-height:1.5!important}
.job{margin-top:12pt}
.job h3{font-size:12pt;font-weight:600;color:var(--ink)}
.meta{display:flex;justify-content:space-between;gap:14pt;margin:1pt 0 6pt}
.meta .dates{white-space:nowrap}
ul{padding-left:12pt}
li{margin-bottom:4pt}
.foot{position:absolute;left:.39in;right:.55in;bottom:.5in;border-top:.6pt solid var(--rule);padding-top:7pt;font-size:8.6pt;color:var(--muted)}
.skill b,.route b{font-weight:600;color:var(--ink)}
.skill{margin-bottom:8pt}
.route p{margin-bottom:2pt;line-height:1.4!important}
.add{margin-top:12pt}
.add .row{display:flex;justify-content:space-between;align-items:baseline}
.add h3{font-family:Poppins;font-size:11.5pt;font-weight:600;color:var(--ink);line-height:1.3}
/* systems page */
.full .lbl{margin:13pt 0 6pt}
.full .guard .lbl{margin:0 0 5pt}
.full{display:block;padding:.5in .55in .9in}
.full .grid{row-gap:6pt}
.full .sub{padding-bottom:9pt}
.full .foot{left:.55in}
h2{font-size:21pt;font-weight:600;color:var(--ink)}
.sub{font-family:Poppins;font-weight:600;font-size:10.5pt;color:var(--ink);margin:3pt 0 0;padding-bottom:12pt;border-bottom:1.6pt solid var(--orange)}
.intro{margin:10pt 0 0;font-size:10pt;max-width:6.6in}
.grid{display:grid;grid-template-columns:1fr 1fr;column-gap:.28in;row-gap:9pt}
.sys{border-top:.8pt solid var(--ink);padding-top:6pt}
.sys h4{font-size:10pt;font-weight:600;color:var(--ink);margin-bottom:3pt}
.sys p{font-size:9pt;line-height:1.35}
.guard{background:var(--side);padding:9pt 12pt;grid-row:span 1}
.guard .lbl{margin:0 0 5pt}
.guard li{font-size:9pt;margin-bottom:2pt}
table{width:100%;border-collapse:collapse;font-size:8.8pt;line-height:1.3}col.a{width:20%}col.b{width:28%}col.c{width:26%}
th{text-align:left;font-weight:600;color:var(--ink);padding:3pt 6pt 3pt 0;border-bottom:1.2pt solid var(--ink)}
td{padding:2.5pt 6pt 2.5pt 0;border-bottom:.6pt solid var(--rule);vertical-align:middle}
td:first-child{font-weight:600;color:var(--ink)}
td .chg{font-family:Poppins;font-weight:600;color:var(--orange);font-size:11pt}
td .chg small{font-size:8.6pt}
.working{display:grid;grid-template-columns:1.55in 1fr;gap:.2in;margin-top:10pt;align-items:start}
.working .lbl{margin:0;line-height:1.6}
/* cover letter */
.letter{display:block;padding:.6in .9in .9in}
.letter .foot{left:.9in;right:.9in}
.letter h1{font-size:24pt}
.letter .contact{font-size:9pt;color:var(--muted);margin-top:6pt}
.letter .body{margin-top:24pt;font-size:10.2pt;line-height:1.55}
.letter .body p{margin-bottom:10pt}
.letter .re{font-family:Poppins;font-weight:600;color:var(--orange);font-size:9pt;letter-spacing:.16em;text-transform:uppercase;margin-bottom:12pt}
`;

const foot = `<div class="foot">${esc(d.footer)}</div>`;
const job = j => `<div class="job"><h3>${esc(j.title)}</h3>
  <div class="meta"><span>${esc(j.org)}</span><span class="dates">${esc(j.dates)}</span></div>
  <ul>${j.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>`;

const page1 = `<section class="page">
  <aside class="side">
    <img class="photo" src="file://${assets}/headshot.jpg">
    <div class="lbl">Contact</div>${d.contact.map(c => `<p>${esc(c).replace('@', '<wbr>@')}</p>`).join('')}
    <div class="lbl">Selected Impact</div><p class="note">${esc(d.impactNote)}</p>
    ${d.impact.map(s => `<div class="stat"><div class="big">${esc(s.big)}</div><p>${esc(s.text)}</p></div>`).join('')}
    ${qrBlock('qrside')}
  </aside>
  <main class="main">
    <h1>${esc(d.name)}</h1><div class="headline">${esc(d.headline)}</div>
    <div class="lbl">Summary</div><p>${esc(d.summary)}</p>
    <div class="lbl">Experience</div>
    ${d.experience.slice(0, d.page1Jobs).map(job).join('')}
    ${foot}
  </main></section>`;

const page2 = `<section class="page">
  <aside class="side">
    <div class="lbl ruled">Skills &amp; Tools</div>
    ${d.skills.map(s => `<div class="skill"><p><b>${esc(s.label)}</b><br>${esc(s.text)}</p></div>`).join('')}
    <div class="lbl">Education</div>${d.education.degrees.map(x => `<p>${esc(x)}</p>`).join('')}<p><b style="font-weight:600;color:var(--ink)">${esc(d.education.school)}</b></p>
    <div class="lbl">Tool Routing</div><div class="route"><p style="margin-bottom:7pt">${esc(d.toolRouting.intro)}</p>
    ${d.toolRouting.items.map(t => `<p><b>${esc(t.tool)}:</b> ${esc(t.use)}</p>`).join('')}</div>
  </aside>
  <main class="main">
    <div class="lbl ruled">Experience <span class="cont">(continued)</span></div>
    ${d.experience.slice(d.page1Jobs).map(job).join('').replace('<div class="job">', '<div class="job" style="margin-top:6pt">')}
    <div class="lbl">Additional Experience</div>
    ${d.additional.map(a => `<div class="add"><div class="row"><h3>${esc(a.title)}<br>${esc(a.org)}</h3><span>${esc(a.dates)}</span></div><p style="margin-top:3pt">${esc(a.text)}</p></div>`).join('')}
    <div class="lbl">${esc(d.closingTitle)}</div><p>${esc(d.closing)}</p>
    ${foot}
  </main></section>`;

const sp = d.systemsPage;
const page3 = `<section class="page full">
  <h2>${esc(sp.title)}</h2><div class="sub">${esc(sp.subtitle)}</div>
  <p class="intro">${esc(sp.intro)}</p>
  <div class="lbl">Systems I've Built</div>
  <div class="grid">
    ${sp.systems.map(s => `<div class="sys"><h4>${esc(s.h)}</h4><p>${esc(s.p)}</p></div>`).join('')}
    <div class="guard"><div class="lbl">AI Guardrails</div><ul>${sp.guardrails.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
  </div>
  <div class="lbl">Before <span style="font-family:Inter">→</span> Now <span class="cont">(conservative estimates)</span></div>
  <table><colgroup><col class=a><col class=b><col class=c><col></colgroup><tr><th>Deliverable</th><th>Before</th><th>Now</th><th>Change</th></tr>
  ${sp.beforeNow.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td><span class="chg">${esc(r[3])} <small>${esc(r[4])}</small></span></td></tr>`).join('')}</table>
  <div class="working"><div class="lbl">What I'm<br>Working<br>Toward</div><p>${esc(sp.working)}</p></div>
  <div class="foot">${esc(d.footer)}</div></section>`;

const html = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
const resumeHtml = html(page1 + page2 + (d.includeSystemsPage ? page3 : ''));

let letterHtml = null;
if (d.coverLetter) {
  const c = d.coverLetter;
  letterHtml = html(`<section class="page letter">
    <h1>${esc(d.name)}</h1><div class="headline">${esc(d.headline)}</div>
    <p class="contact">${esc(d.contact.join('  ·  '))}</p>
    <div class="body">
      ${c.re ? `<div class="re">${esc(c.re)}</div>` : ''}
      <p>${esc(c.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))}</p>
      <p>${esc(c.greeting || 'Dear Hiring Team,')}</p>
      ${c.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
      <p>${esc(c.signoff || 'Thank you,')}<br><b style="font-family:Poppins;font-weight:600;color:var(--ink)">${esc(d.name)}</b></p>
      ${qrBlock('qrletter')}
    </div>
    <div class="foot">${esc(d.footer)}</div></section>`);
}

// Plain-text ATS version: same facts, no layout.
const ats = [
  d.name.toUpperCase(), d.headline.replace(/ · /g, ' | '), d.contact.join(' | '),
  ...(portfolio ? [`Portfolio for this role: ${portfolio.url}`] : []), '',
  'SUMMARY', d.summary, '',
  'SELECTED IMPACT (conservative estimates)', ...d.impact.map(s => `- ${s.big} ${s.text}`), '',
  'EXPERIENCE', '',
  ...d.experience.flatMap(j => [j.title, `${j.org} | ${j.dates}`, ...j.bullets.map(b => `- ${b}`), '']),
  ...d.additional.flatMap(a => [`${a.title.replace(/,$/, '')}`, `${a.org} | ${a.dates}`, `- ${a.text}`, '']),
  'SKILLS & TOOLS', ...d.skills.map(s => `${s.label}: ${s.text}`), '',
  'EDUCATION', ...d.education.degrees.map(x => `${x} | ${d.education.school}`), '',
  ...(d.includeSystemsPage ? ['AI CREATIVE SYSTEMS: SELECTED RESULTS (conservative estimates)',
    ...sp.beforeNow.map(r => `- ${r[0]}: ${r[1]} to ${r[2]} (${r[3]} ${r[4]})`), ''] : []),
].join('\n');

(async () => {
  const out = dir;
  const slug = path.basename(dir) === '_template' ? 'master' : path.basename(dir);
  fs.writeFileSync(path.join(out, 'resume.html'), resumeHtml);
  fs.writeFileSync(path.join(out, 'resume-ats.txt'), ats);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async (h, file) => {
    const tmp = path.join(out, `.render-${file}.html`);
    fs.writeFileSync(tmp, h);
    await page.goto('file://' + tmp, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => [...document.querySelectorAll('.side,.main,.full,.letter')]
      .filter(el => {
        const foot = el.querySelector('.foot');
        const kids = [...el.children].filter(c => c !== foot);
        const last = kids[kids.length - 1];
        if (!last) return false;
        const limit = (foot ? foot.getBoundingClientRect().top : el.getBoundingClientRect().bottom) - 4;
        return last.getBoundingClientRect().bottom > limit;
      }).map(el => el.className));
    await textcheck.check(page, file);
    if (overflow.length) console.warn(`WARNING ${file}: content runs into the footer in: ${overflow.join(', ')}`);
    await page.pdf({ path: path.join(out, file), width: '8.5in', height: '11in', printBackground: true, preferCSSPageSize: true });
    fs.unlinkSync(tmp);
    console.log('wrote', path.relative(process.cwd(), path.join(out, file)));
  };
  await render(resumeHtml, `Ben_Santiago_Resume_${slug}.pdf`);
  if (letterHtml) await render(letterHtml, `Ben_Santiago_Cover_Letter_${slug}.pdf`);
  await browser.close();
})();
