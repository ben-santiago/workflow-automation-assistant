// Build a company's interactive sample-work page.
//   node job-search/sample.js job-search/<slug>
// Reads <slug>/sample.json (+ <slug>/images/*, <slug>/brand/logo files) and
// writes <slug>/page/ (index.html, fonts/, img/), ready to preview or upload.
// Sample kinds: adset, postcard, landing, brandsheet, emails, deck, docs, storyboard, widget, model3d.
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
if (!dir) { console.error('usage: node job-search/sample.js job-search/<slug>'); process.exit(1); }
const d = JSON.parse(fs.readFileSync(path.join(dir, 'sample.json'), 'utf8'));
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '_template/base.json'), 'utf8'));
const out = path.join(dir, 'page');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
fs.mkdirSync(path.join(out, 'img'), { recursive: true });

const B = d.brand, C = B.colors;
const textcheck = require('./textcheck');
const esc = s => textcheck.tie(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// *words* become the brand's highlight (swoosh or brush underline, or italic accent).
const hi = s => esc(s).replace(/\*(.+?)\*/g, '<span class="hl">$1</span>');

// Fonts: copy only the files this brand uses.
const faces = [];
for (const role of ['head', 'body', 'mono']) {
  if (!B.fonts[role]) continue;
  for (const f of B.fonts[role].files) {
    fs.copyFileSync(path.join(__dirname, 'sample/fonts', f.file), path.join(out, 'fonts', f.file));
    faces.push(`@font-face{font-family:"${B.fonts[role].family}";src:url(fonts/${f.file}) format("woff2");font-weight:${f.weight};font-style:${f.style || 'normal'};font-display:swap}`);
  }
}
// Extra families a widget needs (e.g. sub-brands): fonts.extras = [{family, files}].
for (const x of (B.fonts.extras || [])) {
  for (const f of x.files) {
    fs.copyFileSync(path.join(__dirname, 'sample/fonts', f.file), path.join(out, 'fonts', f.file));
    faces.push(`@font-face{font-family:"${x.family}";src:url(fonts/${f.file}) format("woff2");font-weight:${f.weight};font-style:${f.style || 'normal'};font-display:swap}`);
  }
}
// Images and logos.
const copyImg = rel => {
  if (!rel) return null;
  const src = path.join(dir, rel);
  if (!fs.existsSync(src)) return null;
  const name = path.basename(rel);
  const dest = path.join(out, 'img', name);
  fs.copyFileSync(src, dest);
  // Web copies: big generated JPGs are shrunk to 1400px (the originals stay in images/ for ads.js).
  if (/\.jpe?g$/i.test(name) && fs.statSync(dest).size > 400e3) {
    try { require('child_process').execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;f=sys.argv[1];im=Image.open(f);im.thumbnail((1400,1400));im.convert("RGB").save(f,quality=84,optimize=True,progressive=True)', dest]); }
    catch (e) { console.warn('could not shrink', name); }
  }
  return 'img/' + name;
};
const logo = copyImg(B.logo), logoWhite = copyImg(B.logoWhite);
const prompts = d.imagePrompts || {};
let promptNo = 0;
const promptIds = Object.keys(prompts);
// An image slot: the real image if Ben has made it, else a labeled placeholder.
const img = (id, cls = '', cr = null) => {
  const file = prompts[id] && copyImg(`images/${id}.jpg`) || copyImg(`images/${id}.png`) || copyImg(`images/${id}.webp`);
  if (file) return `<div class="img ${cls}${cr ? ' cr' : ''}${cr && cr.bg ? ' framed' : ''}" data-id="${esc(id)}"${cr && cr.bg ? ` style="background:${cr.bg}"` : ''}><img src="${file}" alt=""${cr && cr.imgPos ? ` style="object-position:${cr.imgPos}"` : ''}>${creative(cr, file)}</div>`;
  const n = promptIds.indexOf(id) + 1;
  return `<div class="img ${cls} ph"><span>Image ${n || ++promptNo}<br><small>${esc(id)}</small></span></div>`;
};
// Creative layer: brand type, labels and glass UI cards set over an image as live HTML,
// so the image model never draws text. Sized in container units (cqw), so the same markup
// renders in the page and as a 1080px export (ads.js).
const qrSvg = url => {
  const m = require('qrcode').create(url, { errorCorrectionLevel: 'M' }).modules;
  let p = '';
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.data[y * m.size + x]) p += `M${x} ${y}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${m.size + 2} ${m.size + 2}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${m.size + 2}" height="${m.size + 2}" fill="#fff"/><path d="${p}" fill="currentColor"/></svg>`;
};
// Photo mockup: printed faces (exported by ads.js as images/<id>.png) mapped onto blank
// cards in a generated scene, multiplied so the scene's light and shadow show through.
const mockup = m => {
  if (!m) return '';
  const scene = fileFor(m.scene);
  if (!scene) return '';
  const faces = (m.faces || []).map(f => { const src = fileFor(f.img); return src ? `<span class="cr-quad mock-face" data-quad="${f.quad.flat().join(',')}"><img src="${src}" alt=""></span>` : ''; }).join('');
  return `<figure class="mock"><div class="img cr mockimg" data-id="${esc(m.id || 'mockup')}" style="aspect-ratio:${m.ratio || '3/2'}"><img src="${scene}" alt="">${faces}</div>${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`;
};
const fileFor = id => id && (copyImg(`images/${id}.jpg`) || copyImg(`images/${id}.png`) || copyImg(`images/${id}.webp`));
const creative = (c, file) => {
  if (!c) return '';
  const field = c.field ? `<div class="cr-field"><span>${esc(c.field.placeholder)}</span><b>${esc(c.field.cta)}</b></div>` : '';
  const cta = c.cta ? `<span class="cr-cta">${esc(c.cta)}</span>` : '';
  const copy = c.title ? `<div class="cr-copy cr-${c.pos || 'tl'}" style="${c.width ? `max-width:${c.width}%` : ''}">${c.kicker ? `<small>${esc(c.kicker)}</small>` : ''}<h5>${c.title.split('\n').map(hi).join('<br>')}</h5>${c.sub ? `<p>${esc(c.sub)}</p>` : ''}${field}${cta}</div>` : '';
  const labels = (c.labels || []).map(l => l.quad
    ? `<span class="cr-quad" data-quad="${l.quad.flat().join(',')}"><span style="top:${(l.v ?? .5) * 100}%">${esc(l.t)}</span></span>`
    : `<span class="cr-label" style="left:${l.x}%;top:${l.y}%">${esc(l.t)}</span>`).join('');
  const hub = c.hub || [50, 60];
  const ico = { email: '<path d="M2 4h12v8H2z M2 4l6 5 6-5"/>', sms: '<path d="M2 3h12v8H7l-3 3v-3H2z"/>', push: '<path d="M4 11V7a4 4 0 0 1 8 0v4l1 1H3z M6.5 13.5a1.6 1.6 0 0 0 3 0"/>', inapp: '<path d="M4 1.5h8v13H4z M4 4h8 M4 12h8"/>' };
  const icon = k => ico[k] ? `<svg viewBox="0 0 16 16" width="60%" height="60%" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">${ico[k]}</svg>` : '';
  const tiles = c.tiles ? `<svg class="cr-links" viewBox="0 0 100 100" preserveAspectRatio="none">${c.tiles.map(t => { const dx = t.x - hub[0], dy = t.y - hub[1], L = Math.hypot(dx, dy) || 1, r = c.hubR ?? 3.2;
    return `<line x1="${(hub[0] + dx / L * r).toFixed(2)}" y1="${(hub[1] + dy / L * r).toFixed(2)}" x2="${t.x}" y2="${t.y}"/>`; }).join('')}</svg>` + c.tiles.map(t =>
    `<div class="cr-tile" style="left:${t.x}%;top:${t.y}%;width:${t.w || 30}%"><div class="th"><i>${icon(t.icon)}</i>${esc(t.ch)}${t.time ? `<em>${esc(t.time)}</em>` : ''}</div>${t.bubble ? `<span class="bub">${esc(t.bubble)}</span>` : ''}${t.title ? `<b>${esc(t.title)}</b>` : ''}${t.text ? `<p>${esc(t.text)}</p>` : ''}${t.button ? `<span class="btn2">${esc(t.button)}</span>` : ''}</div>`).join('') : '';
  const k = c.card;
  const card = k ? `<div class="cr-card${k.theme === 'light' ? ' cr-card-light' : ''}" style="left:${k.x}%;top:${k.y}%;width:${k.w || 40}%">${k.eyebrow ? `<small>${esc(k.eyebrow)}</small>` : ''}${k.title ? `<b>${esc(k.title)}</b>` : ''}${k.text ? `<p>${esc(k.text)}</p>` : ''}${k.actions ? `<div class="cr-acts">${k.actions.map((a, i) => `<span class="${i ? 'ghost' : 'go'}">${esc(a)}</span>`).join('')}</div>` : ''}</div>` : '';
  // House-shaped photo windows (Point-style layouts); 'self' = this slot's own image.
  const wins = (c.windows || []).map(w => { const f = w.img && w.img !== 'self' ? fileFor(w.img) : file;
    return f ? `<div class="cr-win" style="left:${w.x}%;top:${w.y}%;width:${w.w}%;${w.fade ? 'opacity:.35;' : ''}"><img src="${f}" alt="" style="object-position:${w.pos || 'center'}"></div>` : ''; }).join('');
  const panel = c.panel ? `<div class="cr-panel" style="height:${c.panel}%"></div>` : '';
  const lm = c.logoColor === 'dark' ? logo : logoWhite;
  const mark = c.logo && lm ? `<img class="cr-logo cr-logo-${c.logo}" src="${lm}" alt="${esc(B.name)}">` : '';
  return `<div class="cr-layer${c.theme === 'light' ? ' cr-light' : ''}">${panel}${wins}${copy}${tiles}${labels}${card}${mark}</div>`;
};
const brandMark = (white) => (white ? logoWhite : logo)
  ? `<img class="logo" src="${white ? logoWhite : logo}" alt="${esc(B.name)} logo">`
  : `<b class="wordmark">${esc(B.name)}</b>`;

// The exported ad (ads/<id>.png, made by ads.js) as a web JPG. Phones show this flat image instead of
// the live text layer, so mobile browsers can't re-flow the type (iOS Safari did). Run ads.js, then sample.js.
const flatAd = id => {
  const src = path.join(dir, 'ads', `${id}.png`);
  if (!fs.existsSync(src)) return '';
  const name = `ad-${id}.jpg`, dest = path.join(out, 'img', name);
  try { require('child_process').execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");im.thumbnail((1080,1080));im.save(sys.argv[2],quality=86,optimize=True,progressive=True)', src, dest]); }
  catch (e) { console.warn('could not convert', src); return ''; }
  return `<img class="ad-flat" src="img/${name}" alt="">`;
};
// ---------- sample renderers ----------
const render = {
  adset(s) {
    const tabs = s.variants.map((v, i) => `<button class="tab${i ? '' : ' on'}" data-i="${i}">${esc(v.label)}</button>`).join('');
    const cards = s.variants.map((v, i) => `
      <div class="ad${i ? '' : ' on'}" data-i="${i}">
        <div class="ad-top">${brandMark(false)}<div><b>${esc(B.name)}</b><small>Sponsored</small></div></div>
        <p class="ad-hook">${esc(v.hook)}</p>
        ${(() => { const f = v.creative ? flatAd(v.image) : ''; return `<div class="ad-media${f ? ' has-flat' : ''}">${img(v.image, v.creative ? 'adsq' : 'shape', v.creative)}${f}</div>`; })()}
        <div class="ad-foot"><div><small>${esc(s.domain || '')}</small><b>${esc(v.headline)}</b></div><span class="btn">${esc(v.cta)}</span></div>
        ${v.note ? `<p class="fine">${esc(v.note)}</p>` : ''}
      </div>`).join('');
    const notes = s.variants.map((v, i) => `<div class="vnote${i ? '' : ' on'}" data-i="${i}"><b>${esc(v.label)}</b><p>${esc(v.why)}</p></div>`).join('');
    return `<div class="adset"><div class="tabs">${tabs}</div><div class="ad-wrap"><div class="phone">${cards}</div><div class="vnotes">${notes}<p class="fine">${esc(s.platform || '')}</p></div></div></div>`;
  },
  postcard(s) {
    return `<div class="postcard-wrap"><div class="postcard"><div class="pc-inner">
      <div class="pc-face pc-front">
        <div class="pc-copy">${brandMark(false)}<h4>${hi(s.front.headline)}</h4><p>${esc(s.front.sub)}</p><span class="btn">${esc(s.front.cta)}</span></div>
        ${img(s.front.image, 'shape')}
      </div>
      <div class="pc-face pc-back">
        <div class="pc-left"><div><h4>${hi(s.back.headline)}</h4><ol>${s.back.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
          <div class="qr">${s.back.qrUrl ? `<div class="qr-real">${qrSvg(s.back.qrUrl)}</div>` : '<div class="qr-box"></div>'}<small>${esc(s.back.qr)}</small></div>
          <div class="disclose">${esc(s.back.disclosure)}</div></div>
        <div class="pc-right"><div class="stamp">${esc(s.back.stamp || 'PRSRT STD')}</div><div class="addr"><i></i><i></i><i></i></div><small class="code">${esc(s.back.code)}</small></div>
      </div></div></div>
      <button class="flip">Flip the postcard ↻</button>${mockup(s.mockup)}</div>`;
  },
  landing(s) {
    return `<div class="browser"><div class="bar"><i></i><i></i><i></i><span>${esc(s.url)}</span></div>
      <div class="lp"><div class="lp-nav">${brandMark(false)}<span>${esc(s.nav || '')}</span></div>
        <div class="lp-hero"><div class="lp-imgs">${(s.images || []).map(i => img(i, 'shape')).join('')}</div>
          <h4>${hi(s.headline)}</h4><p>${esc(s.sub)}</p>
          <div class="lp-form"><div class="field">${esc(s.field)}</div><span class="btn wide">${esc(s.cta)}</span><small>${esc(s.proof)}</small></div>
        </div></div></div>
      ${s.match ? `<p class="match">↳ ${esc(s.match)}</p>` : ''}`;
  },
  brandsheet(s) {
    return `<div class="sheet">
      <div class="sw-row">${s.colors.map(c => `<div class="sw"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><small>${esc(c.hex)} · ${esc(c.use)}</small></div>`).join('')}</div>
      <div class="type-row">${s.type.map(t => `<div class="ty"><small>${esc(t.role)}</small><div class="${t.cls}">${hi(t.sample)}</div><small>${esc(t.note)}</small></div>`).join('')}</div>
      <div class="rules"><div><h5>Keep</h5><ul>${s.keep.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h5>Avoid</h5><ul>${s.avoid.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div></div>`;
  },
  emails(s) {
    const tabs = s.items.map((v, i) => `<button class="tab${i ? '' : ' on'}" data-i="${i}">${esc(v.label)}</button>`).join('');
    const mails = s.items.map((v, i) => `<div class="mail${i ? '' : ' on'}" data-i="${i}">
        <div class="mail-head"><b>${esc(v.subject)}</b><small>${esc(v.preheader)}</small></div>
        <div class="mail-body">${brandMark(false)}${v.image ? img(v.image) : ''}<h4>${hi(v.headline)}</h4><p>${esc(v.body)}</p><span class="btn">${esc(v.cta)}</span></div></div>`).join('');
    const notes = s.items.map((v, i) => `<div class="vnote${i ? '' : ' on'}" data-i="${i}"><b>${esc(v.label)}</b><p>${esc(v.why)}</p></div>`).join('');
    return `<div class="adset"><div class="tabs">${tabs}</div><div class="ad-wrap"><div class="inbox">${mails}</div><div class="vnotes">${notes}</div></div></div>`;
  },
  // Tabbed working documents (message map, talk track, kits). Blocks: h, p, ul, ol, table{head,rows}, note, quote.
  docs(s) {
    const blk = b => b.h ? `<h5>${esc(b.h)}</h5>` : b.p ? `<p>${esc(b.p)}</p>` : b.note ? `<p class="dnote">${esc(b.note)}</p>`
      : b.quote ? `<blockquote>${esc(b.quote)}</blockquote>`
      : b.ul ? `<ul>${b.ul.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : b.ol ? `<ol>${b.ol.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`
      : b.table ? `<div class="dtable"><table>${b.table.head ? `<thead><tr>${b.table.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.table.rows.map(r => `<tr>${r.map((x, j) => j ? `<td${b.table.head ? ` data-l="${esc(b.table.head[j])}"` : ''}>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const tabs = s.tabs.map((t, i) => `<button class="tab${i ? '' : ' on'}" data-i="${i}">${esc(t.label)}</button>`).join('');
    const panes = s.tabs.map((t, i) => `<div class="dpane${i ? '' : ' on'}" data-i="${i}"><div class="dpaper"><div class="dtop">${brandMark(false)}<small>${esc(t.tag || s.tag || 'Draft · for compliance review')}</small></div>${t.title ? `<h4>${hi(t.title)}</h4>` : ''}${t.blocks.map(blk).join('')}</div></div>`).join('');
    return `<div class="adset docset"><div class="tabs">${tabs}</div>${panes}</div>${s.note ? `<p class="fine">${esc(s.note)}</p>` : ''}`;
  },
  // Video or webinar storyboard: frames (image, time, title, vo, screen), then optional docs tabs (run of show, slides).
  storyboard(s) {
    const frames = s.frames.map((f, i) => `<figure class="frame">${f.image ? img(f.image, 'wide') : ''}<figcaption><small>${esc(f.time || '')} · ${String(i + 1).padStart(2, '0')}</small><b>${esc(f.title)}</b>${f.vo ? `<p><i>VO</i> ${esc(f.vo)}</p>` : ''}${f.screen ? `<p><i>ON SCREEN</i> ${esc(f.screen)}</p>` : ''}</figcaption></figure>`).join('');
    return `<div class="board">${frames}</div>${s.docs ? `<div class="board-docs">${render.docs(Object.assign({ tag: s.tag }, s.docs))}</div>` : ''}${s.note && !s.docs ? `<p class="fine">${esc(s.note)}</p>` : ''}`;
  },
  deck(s) {
    return `<div class="deck">${s.slides.map(sl => `<div class="slide"><small>${esc(sl.kicker)}</small><h4>${hi(sl.title)}</h4><p>${esc(sl.text)}</p></div>`).join('')}</div>`;
  },
  // Interactive 3D product (Three.js, bundled locally). s.script is the company's module, e.g. model3d/chaise.js;
  // it mounts on .m3d[data-auto] and reads the controls below (data-k = state key, data-v = value).
  widget(s) {
    useWidget(s.script);
    const cfg = Object.assign({}, s.config || {});
    if (cfg.photos) cfg.photos = cfg.photos.map(p => Object.assign({}, p, { src: copyImg('images/' + p.id + '.jpg') }));
    if (cfg.logo === 'white') cfg.logo = logoWhite; else if (cfg.logo === 'dark') cfg.logo = logo;
  if (cfg.assets) cfg.assets = Object.fromEntries(Object.entries(cfg.assets).map(([k, rel]) => [k, copyImg(rel)]));
    s = Object.assign({}, s, { config: cfg });
    return `<div class="wdg" data-auto data-config="${JSON.stringify(s.config || {}).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"></div>${s.note ? `<p class="fine">${esc(s.note)}</p>` : ''}`;
  },
  model3d(s) {
    useModel3d(s.script);
    const btns = (k, opts) => opts.map(([v, label, hex]) => `<button type="button" class="${hex ? 'sw' : 'chip'}" data-k="${k}" data-v="${esc(v)}"${hex ? ` style="--c:${hex}" title="${esc(label)}" aria-label="${esc(label)}"` : ''}>${hex ? '' : esc(label)}</button>`).join('');
    const g = s.controls.map(c => c.type === 'range'
      ? `<div class="m3d-g"><p>${esc(c.label)} <b class="m3d-depth"></b></p><input type="range" min="${c.min}" max="${c.max}" step="1" aria-label="${esc(c.label)}"><small>${esc(c.note || '')}</small></div>`
      : `<div class="m3d-g"><p>${esc(c.label)}${c.nameClass ? ` <b class="${c.nameClass}"></b>` : ''}</p><div class="m3d-opts">${btns(c.key, c.options)}</div></div>`).join('');
    return `<div class="m3d" data-auto><div class="m3d-view"><p class="m3d-hint">Drag to turn · scroll or pinch to zoom</p><p class="m3d-nogl">This 3D view needs WebGL. Try a current browser.</p></div>
      <div class="m3d-side"><p class="m3d-spec"></p><div class="m3d-ui">${g}</div><p class="m3d-fit"></p>${s.note ? `<p class="fine">${esc(s.note)}</p>` : ''}</div></div>`;
  }
};
let model3dScript = null;
// Interactive widget: a plain (non-module) company script draws its own UI into .wdg[data-auto].
// s.script is e.g. widget/builder.js; s.config is passed to it as JSON.
let widgetScripts = [];
function useWidget(rel) {
  const jsDir = path.join(out, 'js'); fs.mkdirSync(jsDir, { recursive: true });
  fs.copyFileSync(path.join(dir, rel), path.join(jsDir, path.basename(rel)));
  if (!widgetScripts.includes(path.basename(rel))) widgetScripts.push(path.basename(rel));
}
function useModel3d(rel) {
  const jsDir = path.join(out, 'js'); fs.mkdirSync(jsDir, { recursive: true });
  const nm = path.join(__dirname, 'node_modules/three');
  fs.copyFileSync(path.join(nm, 'build/three.module.min.js'), path.join(jsDir, 'three.module.min.js'));
  fs.copyFileSync(path.join(nm, 'examples/jsm/controls/OrbitControls.js'), path.join(jsDir, 'OrbitControls.js'));
  fs.copyFileSync(path.join(nm, 'examples/jsm/environments/RoomEnvironment.js'), path.join(jsDir, 'RoomEnvironment.js'));
  fs.copyFileSync(path.join(dir, rel), path.join(jsDir, path.basename(rel)));
  model3dScript = path.basename(rel);
}

// ---------- page ----------
const proofRows = (d.proof.rows || []).map(i => base.systemsPage.beforeNow[i]);
const testBlock = () => {
  const t = d.test; if (!t) return '';
  const ad = a => '<div class="t-ad' + (a.tag === 'Winner' ? ' win' : '') + '"><span class="t-tag">' + esc(a.tag) + '</span>'
    + '<div class="t-frame"><img src="' + copyImg('images/' + a.img + '.jpg') + '" alt="' + esc(a.name) + ' ad" loading="lazy"></div>'
    + '<h4>' + esc(a.name) + '</h4><p class="t-angle">' + esc(a.angle) + '</p>'
    + '<div class="t-stats">' + a.stats.map(x => '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>').join('') + '</div></div>';
  return '<div class="test"><h3>' + hi(t.title) + '</h3><p class="t-meta">' + esc(t.meta) + '</p>'
    + '<div class="t-ads">' + t.ads.map(ad).join('') + '</div>'
    + '<p class="fine">' + esc(t.spendNote) + '</p>'
    + '<h5>' + esc(t.accountTitle) + '</h5><div class="t-acct">' + t.account.map(r => '<div><small>' + esc(r[0]) + '</small><p>' + (r[1] ? '<span class="was">' + esc(r[1]) + '</span> → ' : '') + '<b>' + esc(r[2]) + '</b></p>' + (r[3] ? '<em>' + esc(r[3]) + '</em>' : '') + '</div>').join('') + '</div>'
    + '<p class="note">' + esc(t.next) + '</p><p class="fine">' + esc(t.role) + '</p></div>';
};
const section = (id, kicker, title, body, cls = '') => `<section id="${id}" class="${cls}"><div class="wrap"><p class="kicker">${esc(kicker)}</p><h2>${hi(title)}</h2>${body}</div></section>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.pageTitle)}</title><meta name="robots" content="noindex">
<style>
${faces.join('\n')}
${textcheck.CSS}
:root{--ink:${C.ink};--primary:${C.primary};--accent:${C.accent};--accent-ink:${C.accentInk || C.ink};--bg:${C.bg};--soft:${C.soft};--line:${C.line};--muted:${C.muted};--dark:${C.dark || C.ink};--on-dark:${C.onDark || '#fff'};--ben:#F7941D;
--head:"${B.fonts.head.family}",${B.fonts.head.fallback};--body:"${B.fonts.body.family}",${B.fonts.body.fallback};--hw:${B.fonts.head.weight || 400};--r:${B.radius || '12px'}}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{font-family:var(--body);color:var(--ink);background:var(--bg);font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
.wrap{max-width:1080px;margin:0 auto;padding:0 28px}
h1,h2,h4{font-family:var(--head);font-weight:var(--hw);line-height:1.1;letter-spacing:-.01em}
h2{font-size:clamp(30px,4.2vw,46px);margin-bottom:18px}
section{padding:88px 0;border-top:1px solid var(--line)}
.kicker{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--primary);font-weight:700;margin-bottom:10px}
.lede{font-size:19px;max-width:720px;color:var(--ink)}
.muted{color:var(--muted)}
.fine{font-size:12.5px;color:var(--muted);line-height:1.45;margin-top:10px}
${B.highlight === 'brush'
  ? `.hl{background:url("data:image/svg+xml,${encodeURIComponent(fs.readFileSync(path.join(__dirname, 'sample/brush-underline.svg'), 'utf8').replace('COLOR', C.accent))}") no-repeat 0 92%/100% .3em;padding-bottom:.12em;-webkit-box-decoration-break:clone;box-decoration-break:clone}`
  : B.highlight === 'swoosh'
  ? `.hl{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 12' preserveAspectRatio='none'%3E%3Cpath d='M2 9 C 50 3, 120 2, 198 6' stroke='${encodeURIComponent(C.accent)}' stroke-width='4' fill='none' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat bottom/100% .28em;padding-bottom:.08em}`
  : `.hl{${B.highlight === 'color' ? '' : 'font-style:italic;'}color:var(--hl-color,${C.highlight || C.accent})}`}
.btn{display:inline-block;background:var(--accent);color:var(--accent-ink);font-weight:700;border-radius:${B.buttonRadius || '6px'};padding:10px 18px;font-size:15px;white-space:nowrap}
.btn.wide{display:block;text-align:center}
.logo{height:22px;width:auto;display:block}
/* image slots */
.img{position:relative;overflow:hidden;background:var(--soft);aspect-ratio:${B.imageRatio || '4/5'}}
.img>img{width:100%;height:100%;object-fit:cover;display:block}
.img.ph{display:flex;align-items:center;justify-content:center;text-align:center;color:var(--muted);font-size:13px;font-weight:700;letter-spacing:.04em;background:linear-gradient(160deg,var(--soft),color-mix(in srgb,var(--accent) 22%,var(--soft)))}
.img.ph small{font-weight:400;letter-spacing:0}
${B.imageShape === 'house'
  ? `.img.shape{clip-path:polygon(50% 0,100% 17%,100% 100%,0 100%,0 17%);border-radius:0 0 var(--r) var(--r)}`
  : `.img.shape{border-radius:var(--r)}`}
/* top bar + hero */
.sig{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.sig .wrap{display:flex;justify-content:space-between;align-items:center;height:56px;font-size:14px}
.sig b{font-weight:700}.sig nav a{color:var(--ink);text-decoration:none;margin-left:20px;opacity:.75}.sig nav a:hover{opacity:1}
.sig .talk{white-space:nowrap;background:var(--ben);color:#fff;padding:7px 14px;border-radius:6px;opacity:1;font-weight:700}
.hero{padding:96px 0 72px;border:0}
.hero h1{font-size:clamp(40px,6.4vw,76px);max-width:900px;margin:8px 0 24px}
.hero .meta{display:flex;gap:28px;flex-wrap:wrap;margin-top:36px;font-size:14px;color:var(--muted)}
.hero .meta b{display:block;color:var(--ink);font-size:15px}
${B.heroGradient ? `.hero{background:${B.heroGradient};color:var(--on-dark)}.hero .kicker,.hero .meta b,.hero .lede{color:var(--on-dark)}.hero .meta{color:color-mix(in srgb,var(--on-dark) 70%,transparent)}.hero .hl{color:${C.onDarkAccent || C.accent}}` : ''}
${['swoosh','brush'].includes(B.highlight) ? '' : `.close .hl,.slide .hl{color:${C.onDarkAccent || C.accent}}`}
/* asks table */
.asks{margin-top:28px;border-top:1px solid var(--line)}
.ask{display:grid;grid-template-columns:1fr 1.25fr;gap:32px;padding:20px 0;border-bottom:1px solid var(--line)}
.ask p:first-child{font-weight:700}
.ask p:last-child{color:var(--ink)}
.ask .arrow{color:var(--primary);font-weight:700;margin-right:6px}
/* samples */
.sample{margin-top:64px}
.sample-head{display:grid;grid-template-columns:1fr 1.4fr;gap:32px;align-items:end;margin-bottom:24px}
.sample-head h3{font-family:var(--head);font-weight:var(--hw);font-size:28px;line-height:1.15}
.sample-head .num{font-size:13px;color:var(--primary);font-weight:700;letter-spacing:.1em}
.stage{background:var(--soft);border-radius:var(--r);padding:40px}
.m3d{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);gap:28px;align-items:start}
.m3d-view{position:sticky;top:72px;z-index:2;aspect-ratio:4/3;border-radius:calc(var(--r) - 4px);overflow:hidden;background:#DCEFF3;touch-action:none}
.m3d-view canvas{display:block;width:100%!important;height:100%!important;cursor:grab}.m3d-view canvas:active{cursor:grabbing}
.m3d-hint{position:absolute;left:12px;bottom:10px;margin:0;font-size:12px;background:rgba(255,255,255,.85);color:var(--ink);padding:4px 10px;border-radius:99px;pointer-events:none}
.m3d-nogl{display:none;position:absolute;inset:0;margin:0;place-items:center;text-align:center;padding:20px}.m3d.no-webgl .m3d-nogl{display:grid}
.m3d-spec{margin:0 0 14px;font-size:14px;line-height:1.45}
.m3d-g{margin-bottom:16px}.m3d-g>p{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}.m3d-g>p b{text-transform:none;letter-spacing:0;color:var(--ink);font-weight:600;margin-left:4px}
.m3d-opts{display:flex;flex-wrap:wrap;gap:8px}
.m3d .chip{font:inherit;font-size:13px;font-weight:600;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:var(--btn-r,99px);padding:7px 12px;cursor:pointer}
.m3d .chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.m3d .sw{width:30px;height:30px;border-radius:50%;background:var(--c);border:2px solid rgba(0,0,0,.12);cursor:pointer;padding:0;box-shadow:inset 0 0 0 2px #fff}
.m3d .sw[data-v="None"]{background:linear-gradient(135deg,#fff 45%,#C33 46%,#C33 54%,#fff 55%)}
.m3d .sw.on{outline:2px solid var(--ink);outline-offset:2px}
.m3d input[type=range]{width:100%;accent-color:var(--primary)}.m3d input[type=range]:disabled{opacity:.4}
.m3d-g small{display:block;font-size:12px;color:var(--muted);margin-top:4px}
.m3d-fit{font-size:14px;line-height:1.45;margin:0 0 10px;padding:10px 12px;border-radius:10px;background:var(--bg)}
.m3d-fit.ok{border-left:4px solid #2E8B57}.m3d-fit.warn{border-left:4px solid #C2410C}
.m3d-fit button{font:inherit;font-size:13px;font-weight:700;margin-top:6px;display:block;border:0;background:var(--primary);color:#fff;border-radius:var(--btn-r,99px);padding:6px 12px;cursor:pointer}
@media (max-width:820px){.m3d{grid-template-columns:1fr}}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:24px}
.tab{font:inherit;font-size:14px;font-weight:700;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:99px;padding:8px 16px;cursor:pointer}
.tab.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.ad-wrap{display:grid;grid-template-columns:360px 1fr;gap:40px;align-items:start}
.phone{background:#fff;border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.12);padding:16px 0 14px;overflow:hidden}
.ad,.mail,.vnote{display:none}.ad.on,.mail.on,.vnote.on{display:block}
.ad-top{display:flex;align-items:center;gap:10px;padding:0 16px 10px;font-size:13px;line-height:1.2}
.ad-top .logo{height:16px}.ad-top small{display:block;color:#888;font-size:11.5px}
.ad-hook{padding:0 16px 12px;font-size:15px;line-height:1.4}
.ad .img{aspect-ratio:1/1;margin:0 16px}
/* creative layer */
.img.cr{container-type:inline-size}
.cr-layer{position:absolute;inset:0;color:#fff;font-family:var(--body)}
.cr-copy{position:absolute;max-width:62%}
.cr-tl{left:7cqw;top:7cqw}.cr-tc{left:7cqw;right:7cqw;top:8cqw;max-width:none;text-align:center}.cr-bl{left:7cqw;bottom:8cqw}
.cr-copy small{display:block;font-size:3cqw;font-weight:600;letter-spacing:.12em;text-transform:uppercase;opacity:.85;margin-bottom:2.6cqw}
.cr-copy h5{font-family:var(--head);font-weight:var(--hw,400);font-size:8.6cqw;line-height:1.04;letter-spacing:-.01em;text-wrap:balance}
.cr-copy h5 .hl{color:${['swoosh','brush'].includes(B.highlight) ? 'inherit' : (C.onDarkAccent || C.accent)}}
.img.adsq{border-radius:var(--r)}
.ad-flat{display:none;width:calc(100% - 32px);margin:0 16px;height:auto;border-radius:var(--r)}
@media(max-width:760px){.ad-media.has-flat .img.cr{display:none}.ad-media .ad-flat{display:block}}
.img.framed>img{visibility:hidden}
.cr-light{color:var(--ink)}.cr-light .cr-copy h5 .hl{color:var(--hl-color,${C.highlight || C.accent})}.cr-light .cr-copy small{color:var(--primary);opacity:1}
.cr-win{position:absolute;aspect-ratio:166/180;clip-path:polygon(50% 0,100% 17%,100% 100%,0 100%,0 17%);border-radius:0 0 1.6cqw 1.6cqw;overflow:hidden}
.cr-win img{width:100%;height:100%;object-fit:cover;display:block}
.cr-panel{position:absolute;left:0;right:0;bottom:0;background:var(--bg);clip-path:polygon(0 16%,50% 0,100% 16%,100% 100%,0 100%)}
.cr-cta{display:inline-block;margin-top:4cqw;background:var(--accent);color:var(--accent-ink);font-weight:700;font-size:3.4cqw;padding:2.2cqw 3.8cqw;border-radius:1cqw;white-space:nowrap}
.cr-field{display:flex;align-items:stretch;gap:1.6cqw;margin-top:4.4cqw;background:#fff;padding:2.2cqw;border-radius:1.6cqw;box-shadow:0 1.4cqw 4cqw rgba(30,40,60,.10)}
.cr-field span{flex:1;border:1px solid var(--line);border-radius:.8cqw;padding:2.4cqw 2.6cqw;font-size:3.2cqw;color:var(--muted);white-space:nowrap}
.cr-field b{background:var(--accent);color:var(--accent-ink);border-radius:.8cqw;padding:2.4cqw 3.4cqw;font-size:3.2cqw;white-space:nowrap;display:flex;align-items:center}
.cr-copy p{font-size:3.6cqw;line-height:1.35;margin-top:2.6cqw;opacity:.92;text-wrap:balance}
.cr-label{position:absolute;transform:translate(-50%,-50%);font-size:3.2cqw;font-weight:600;letter-spacing:.02em;white-space:nowrap;text-shadow:0 1px 8px rgba(0,0,0,.25)}
.cr-quad{position:absolute;left:0;top:0;transform-origin:0 0;display:flex;align-items:center;justify-content:center;font-weight:600;letter-spacing:.02em;white-space:nowrap;color:rgba(255,255,255,.96);text-shadow:0 1px 6px rgba(0,30,40,.28)}
.cr-quad>span{position:absolute;left:0;right:0;text-align:center;transform:translateY(-50%)}
.cr-card{position:absolute;padding:3.2cqw 3.4cqw;border-radius:2.6cqw;background:rgba(255,250,246,.16);border:1px solid rgba(255,255,255,.38);backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2);box-shadow:0 2cqw 6cqw rgba(10,20,30,.18)}
.cr-card small{display:block;font-size:2.2cqw;font-weight:700;letter-spacing:.12em;color:#D5FF9F;margin-bottom:1.4cqw}
.cr-card b{display:block;font-family:var(--head);font-weight:400;font-size:4.4cqw;line-height:1.12;margin-bottom:1.4cqw;text-wrap:balance}
.cr-card p{font-size:2.8cqw;line-height:1.35;opacity:.95}
.cr-acts{display:flex;gap:1.4cqw;margin-top:2.4cqw}
.cr-acts span{flex:1 1 0;min-width:0;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:6cqw;padding:0 1.2cqw;font-size:2.2cqw;line-height:1;font-weight:700;border-radius:1cqw;white-space:nowrap;border:1px solid transparent}
.cr-acts .go{background:#D5FF9F;border-color:#D5FF9F;color:#160F29}.cr-acts .ghost{border-color:rgba(255,255,255,.6)}
/* channel tiles: message mockups in code around a hub, joined by lines */
.cr-links{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.cr-links line{stroke:rgba(213,255,159,.55);stroke-width:.25;stroke-dasharray:.8 .9}
.cr-tile{position:absolute;transform:translate(-50%,-50%);padding:2.2cqw 2.4cqw;border-radius:2.2cqw;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.34);backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);box-shadow:0 1.6cqw 5cqw rgba(8,12,30,.28);color:#fff}
.cr-tile .th{display:flex;align-items:center;gap:1.2cqw;font-size:1.9cqw;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#D5FF9F;margin-bottom:1.2cqw}
.cr-tile .th i{display:inline-flex;align-items:center;justify-content:center;width:3.4cqw;height:3.4cqw;border-radius:.9cqw;background:rgba(213,255,159,.18);font-style:normal;font-size:2cqw}
.cr-tile .th em{margin-left:auto;font-style:normal;font-weight:500;letter-spacing:0;text-transform:none;color:rgba(255,255,255,.7)}
.cr-tile b{display:block;font-size:2.7cqw;font-weight:600;line-height:1.25}
.cr-tile p{font-size:2.3cqw;line-height:1.35;opacity:.85;margin-top:.6cqw}
.cr-tile .bub{display:block;background:#D5FF9F;color:#160F29;font-size:2.4cqw;line-height:1.3;padding:1.2cqw 1.8cqw;border-radius:2cqw 2cqw 2cqw .5cqw}
.cr-tile .btn2{display:inline-flex;align-items:center;height:4.6cqw;margin-top:1.4cqw;padding:0 2cqw;border-radius:.9cqw;background:#fff;color:#160F29;font-size:2.1cqw;font-weight:700}
.cr-card-light{background:rgba(255,255,255,.94);border-color:rgba(255,255,255,.9);color:${C.ink};box-shadow:0 2cqw 7cqw rgba(0,0,0,.22)}
.cr-card-light small{color:${C.accent}}.cr-card-light b{font-size:3.9cqw}.cr-card-light p{opacity:.8}
.cr-card-light .cr-acts span{border-radius:${B.buttonRadius || '1cqw'}}
.cr-card-light .cr-acts .go{background:${C.ink};border-color:${C.ink};color:#fff}.cr-card-light .cr-acts .ghost{border-color:${C.line || '#ddd'};color:${C.ink}}
.cr-logo{position:absolute;height:4.4cqw;width:auto}
.cr-logo-bl{left:7cqw;bottom:7cqw}.cr-logo-br{right:7cqw;bottom:7cqw}.cr-logo-tl{left:7cqw;top:7cqw}
.ad-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#f4f4f4;margin:12px 16px 0;padding:12px;border-radius:10px;font-size:14px;line-height:1.3}
.ad-foot small{display:block;color:#888;font-size:11.5px;text-transform:uppercase}
.ad-foot>div{min-width:0;flex:1}.ad-foot b{display:block;text-wrap:balance}
.ad-foot .btn{font-size:13px;padding:8px 12px;flex-shrink:0}
@media (max-width:520px){.ad-foot{flex-direction:column;align-items:stretch;gap:10px}.ad-foot .btn{display:block;text-align:center;padding:10px 12px;font-size:14px}}
.ad .fine{padding:0 16px}
.vnotes b{font-family:var(--head);font-weight:var(--hw);font-size:24px;display:block;margin-bottom:8px}
.vnotes p{font-size:17px}
/* postcard */
.postcard-wrap{text-align:center}
.postcard{perspective:1600px;max-width:760px;margin:0 auto}
.pc-inner{position:relative;aspect-ratio:9/6;transition:transform .8s cubic-bezier(.2,.7,.2,1);transform-style:preserve-3d}
.postcard.flipped .pc-inner{transform:rotateY(180deg)}
.pc-face{position:absolute;inset:0;backface-visibility:hidden;background:#fff;border-radius:6px;box-shadow:0 18px 50px rgba(0,0,0,.14);display:grid;text-align:left;overflow:hidden}
.pc-front{grid-template-columns:1.15fr 1fr;align-items:center;gap:20px;padding:34px}
.pc-front .logo{margin-bottom:22px}
.pc-front h4{font-size:clamp(22px,3.2vw,36px);margin-bottom:12px}
.pc-front p{font-size:14.5px;margin-bottom:18px}
.pc-front .img{aspect-ratio:4/5}
.pc-back{transform:rotateY(180deg);grid-template-columns:1.2fr 1fr;gap:24px;padding:28px 30px;font-size:13.5px}
.pc-left{display:flex;flex-direction:column;justify-content:space-between}
.pc-back h4{font-size:26px;margin-bottom:12px}
.pc-back ol{font-size:15px}
.pc-back ol{padding-left:18px;margin-bottom:14px}.pc-back li{margin:3px 0}
.qr{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.mock{margin:34px auto 0;max-width:900px;text-align:left}.mock .img{border-radius:var(--r)}
.mock figcaption{font-size:14px;color:var(--muted);margin-top:10px;text-align:center}
.mock-face{mix-blend-mode:multiply;display:block;overflow:hidden}.mock-face img{position:absolute;inset:0;width:100%;height:100%;display:block;max-width:none}
.qr-real{width:64px;height:64px;color:var(--ink);flex:none}.qr-real svg{width:100%;height:100%;display:block}
.qr-box{width:58px;height:58px;background:repeating-conic-gradient(var(--ink) 0 25%,#fff 0 50%) 0 0/14.5px 14.5px;border:4px solid #fff;outline:2px solid var(--ink)}
.qr small{font-size:11.5px;line-height:1.35}
.disclose{border:1.5px dashed var(--muted);color:var(--muted);font-size:10.5px;line-height:1.35;padding:7px 9px;border-radius:4px}
.pc-right{border-left:1px solid var(--line);padding-left:22px;display:flex;flex-direction:column;justify-content:space-between}
.stamp{align-self:flex-end;border:1.5px solid var(--ink);font-size:10px;padding:8px 10px;text-align:center;line-height:1.2}
.addr i{display:block;height:9px;background:var(--line);border-radius:3px;margin:9px 0;width:85%}.addr i:first-child{width:60%}
.code{font-size:11px;color:var(--muted)}
.flip{font:inherit;font-weight:700;margin-top:22px;background:none;border:1.5px solid var(--ink);color:var(--ink);border-radius:99px;padding:9px 20px;cursor:pointer}
/* landing */
.browser{background:#fff;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.12);overflow:hidden}
.bar{display:flex;align-items:center;gap:6px;background:#eceff2;padding:10px 14px}
.bar i{width:10px;height:10px;border-radius:50%;background:#cfd3d8}
.bar span{margin-left:14px;background:#fff;border-radius:6px;padding:3px 12px;font-size:12px;color:#777;flex:1;max-width:360px}
.lp{background:${C.pageSoft || C.soft};padding:0 0 44px}
.lp-nav{display:flex;justify-content:space-between;align-items:center;padding:18px 28px;font-size:14px}
.lp-hero{text-align:center;max-width:620px;margin:0 auto;padding:12px 24px 0}
.lp-imgs{display:flex;gap:10px;justify-content:center;margin-bottom:22px}
.lp-imgs .img{width:130px}
.lp-imgs .img:nth-child(2){transform:translateY(-12px)}
.lp-hero h4{font-size:clamp(30px,4.4vw,48px);margin-bottom:14px}
.lp-hero p{font-size:16px;margin-bottom:22px}
.lp-form{background:#fff;border-radius:14px;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,.08);text-align:center}
.field{border:1px solid #dcdfe3;border-radius:6px;padding:12px;color:#999;margin-bottom:10px;font-size:15px}
.lp-form small{display:block;margin-top:12px;font-size:12px;color:var(--muted)}
.match{margin-top:14px;font-weight:700;color:var(--primary);font-size:15px}
/* brand sheet */
.sheet{display:grid;grid-template-columns:minmax(0,1fr);gap:34px}
.sw-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(120px,100%),1fr));gap:16px}.sw{min-width:0}.sw small{overflow-wrap:anywhere}
.sw i{display:block;height:88px;border-radius:var(--r);border:1px solid var(--line);margin-bottom:10px}
.sw b{display:block;font-size:15px}.sw small{font-size:12.5px;color:var(--muted)}
.type-row{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.ty{background:#fff;border-radius:var(--r);padding:22px;min-width:0}
.ty small{display:block;color:var(--muted);font-size:12.5px}
.ty .t-head{font-family:var(--head);font-weight:var(--hw);font-size:40px;line-height:1.1;margin:8px 0}
.ty .t-body{font-size:18px;margin:8px 0 10px}
.rules{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.rules h5{font-size:13px;letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px}
.rules ul{padding-left:18px;font-size:15.5px}.rules li{margin:5px 0}
/* email + deck */
.inbox{background:#fff;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.12);overflow:hidden}
.mail-head{padding:14px 18px;border-bottom:1px solid #eee;font-size:14px;line-height:1.35}.mail-head small{display:block;color:#888}
.mail-body{padding:24px}.mail-body .logo{margin-bottom:18px}.mail-body .img{aspect-ratio:16/9;border-radius:8px;margin-bottom:18px}
.mail-body h4{font-size:26px;margin-bottom:10px}.mail-body p{font-size:15px;margin-bottom:18px}
.dpane{display:none}.dpane.on{display:block}
.dpaper{background:#fff;color:#222;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.10);padding:32px 36px;max-width:860px;margin:0 auto}
.dtop{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:20px}.dtop .logo{height:22px;width:auto}.dtop small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);text-align:right}
.dpaper h4{font-size:28px;margin-bottom:14px}.dpaper h5{font-family:var(--body);font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--primary);margin:22px 0 8px}
.dpaper p,.dpaper li{font-size:15.5px;line-height:1.55}.dpaper p{margin-bottom:10px}.dpaper ul,.dpaper ol{padding-left:20px;margin-bottom:10px}.dpaper li{margin-bottom:6px}
.dnote{background:var(--soft);border-left:3px solid var(--accent);padding:10px 14px;border-radius:6px;font-size:14px!important}
.dpaper blockquote{border-left:3px solid var(--primary);padding:4px 0 4px 16px;margin:10px 0 14px;font-size:16px;font-style:italic}
.dtable{overflow-x:auto;margin:8px 0 14px}.dtable table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.45}
.dtable th,.dtable td{text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid var(--line)}.dtable thead th{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.dtable tbody th{font-weight:700;min-width:120px}
.board{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.frame{background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.08);margin:0}
.frame .img{aspect-ratio:16/9;border-radius:0}.frame figcaption{padding:14px 16px 16px;font-size:14px;line-height:1.45;color:#222}
.frame small{display:block;font-size:11px;letter-spacing:.08em;color:var(--muted);margin-bottom:4px}.frame b{display:block;font-size:16px;margin-bottom:6px}
.frame p{margin-bottom:6px}.frame i{font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.08em;color:var(--primary);margin-right:4px}
.board-docs{margin-top:32px}
@media (max-width:820px){.dtable thead{display:none}.dtable tr{display:block;border-bottom:1px solid var(--line);padding:10px 0}.dtable th,.dtable td{display:block;border:0;padding:3px 0}.dtable td[data-l]::before{content:attr(data-l);display:block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-top:6px}.board{grid-template-columns:1fr}.dpaper{padding:22px 18px}.dpaper h4{font-size:23px}}
.story-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:28px 0}
.story-step{background:var(--soft);border-radius:var(--radius,14px);padding:20px 22px}.story-step small{display:block;font-size:12px;font-weight:700;letter-spacing:.1em;color:var(--primary);margin-bottom:6px}
.story-step b{display:block;font-size:17px;margin-bottom:6px}.story-step p{font-size:15px;line-height:1.5}
.story-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:22px}.story-stats div{border-top:2px solid var(--accent);padding-top:12px}
.story-stats b{display:block;font-family:var(--head);font-weight:var(--hw);font-size:40px;line-height:1.1;margin-bottom:4px}.story-stats span{font-size:15px;color:var(--muted)}
.story-link{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:16px 20px;font-size:16px;line-height:1.5}
@media (max-width:820px){.story-steps,.story-stats{grid-template-columns:1fr}}
.deck{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.slide{aspect-ratio:16/9;background:var(--dark);color:var(--on-dark);border-radius:10px;padding:22px;display:flex;flex-direction:column;justify-content:flex-end}
.slide small{opacity:.7;font-size:11px;letter-spacing:.1em;text-transform:uppercase}.slide h4{font-size:22px;margin:6px 0}.slide p{font-size:13px;opacity:.85}
/* measure */
.loop{display:grid;grid-template-columns:repeat(${(d.measure.loop || []).length || 6},1fr);gap:10px;margin:30px 0 40px;counter-reset:s}
.loop div{background:var(--soft);border-radius:var(--r);padding:16px;font-size:14.5px;line-height:1.4;position:relative}
.loop div::before{counter-increment:s;content:counter(s);display:block;font-family:var(--head);font-size:30px;color:var(--primary);margin-bottom:6px}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:0 48px}
.metric{display:grid;grid-template-columns:190px 1fr;gap:16px;padding:14px 0;border-bottom:1px solid var(--line);font-size:15.5px}
.metric b{font-weight:700}
.gaps{margin-top:28px;border-top:1px solid var(--line)}
.gap{display:grid;grid-template-columns:1fr 1.2fr 1.2fr;gap:28px;padding:20px 0;border-bottom:1px solid var(--line)}
.gap-h{padding:12px 0;font-size:12.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.gap p:last-child{color:var(--ink)}
@media(max-width:760px){.gap{grid-template-columns:1fr;gap:8px}.gap-h{display:none}.gap p:nth-child(2)::before{content:"Today: ";font-weight:700}.gap p:nth-child(3)::before{content:"Plan: ";font-weight:700}}
.note{margin-top:26px;background:var(--soft);border-left:4px solid var(--accent);padding:16px 20px;border-radius:0 var(--r) var(--r) 0;font-size:15.5px}
/* plan */
.plan{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px}
.phase{background:var(--soft);border-radius:var(--r);padding:26px;cursor:pointer;transition:transform .2s}
.phase:hover{transform:translateY(-3px)}
.phase .days{font-family:var(--head);font-size:54px;line-height:1;color:var(--primary)}
.phase h4{font-size:22px;margin:10px 0 6px}
.phase ul{padding-left:18px;font-size:15px;margin-top:12px;display:none}.phase.open ul{display:block}.phase li{margin:6px 0}
.phase .more{font-size:13px;font-weight:700;color:var(--primary);margin-top:10px}
.phase.open .more{display:none}
/* AI + proof */
.two{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:26px}
.card{background:var(--soft);border-radius:var(--r);padding:26px}
.card h4{font-size:22px;margin-bottom:10px}.card ul{padding-left:18px;font-size:15.5px}.card li{margin:6px 0}
.toggle{display:inline-flex;border:1.5px solid var(--ink);border-radius:99px;overflow:hidden;margin:20px 0}
.toggle button{font:inherit;font-weight:700;font-size:14px;border:0;background:none;color:var(--ink);padding:8px 18px;cursor:pointer}
.toggle button.on{background:var(--ink);color:var(--bg)}
.proof-row{display:grid;grid-template-columns:1.1fr 1.4fr .8fr;gap:20px;padding:16px 0;border-bottom:1px solid var(--line);align-items:baseline}
.proof-row .v{font-size:17px}.proof-row .v .now{display:none}.show-now .proof-row .v .now{display:inline}.show-now .proof-row .v .before{display:none}
.proof-row .big{font-family:var(--head);font-size:30px;color:var(--primary);line-height:1}.proof-row .big small{display:block;font-family:var(--body);font-size:12.5px;color:var(--muted)}
/* test case */
.test{margin:34px 0 54px}
.test h3{font-family:var(--head);font-weight:var(--hw);font-size:clamp(26px,3vw,34px);margin-bottom:6px}
.t-meta{color:var(--muted);font-size:14.5px;margin-bottom:24px}
.t-ads{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.t-ad{position:relative;background:var(--soft);border-radius:var(--r);padding:18px;border:2px solid transparent}
.t-ad.win{border-color:var(--accent);background:#fff;box-shadow:0 14px 40px rgba(0,0,0,.07)}
.t-tag{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:5px 12px;border-radius:99px;background:var(--line);color:var(--ink);margin-bottom:12px}
.t-ad.win .t-tag{background:var(--accent);color:var(--accentInk,var(--ink))}
.t-frame{aspect-ratio:1/1;background:var(--dark);border-radius:10px;overflow:hidden;display:flex;justify-content:center}
.t-frame img{height:100%;width:auto;max-width:100%;object-fit:contain;display:block}
.t-ad h4{font-size:21px;margin:16px 0 2px}.t-angle{font-size:14px;color:var(--muted);margin-bottom:14px}
.t-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.t-stats div{background:#fff;border-radius:8px;padding:10px 12px;border:1px solid var(--line)}
.t-ad.win .t-stats div{background:var(--soft);border-color:transparent}
.t-stats small{display:block;font-size:12px;color:var(--muted)}
.t-stats b{font-family:var(--head);font-size:clamp(22px,2.4vw,30px);line-height:1.15;color:var(--ink)}
.t-ad.win .t-stats b{color:var(--primary)}
.test h5{font-size:13px;letter-spacing:.12em;text-transform:uppercase;margin:34px 0 12px}
.t-acct{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.t-acct div{border-top:3px solid var(--primary);padding-top:12px}
.t-acct small{display:block;font-size:13px;color:var(--muted)}
.t-acct p{font-size:17px;margin:4px 0}.t-acct .was{color:var(--muted)}.t-acct b{font-family:var(--head);font-size:30px;color:var(--primary)}
.t-acct em{font-style:normal;font-size:13px;color:var(--muted)}
.t-sub{font-family:var(--head);font-weight:var(--hw);font-size:clamp(24px,2.6vw,30px);margin-top:10px}
@media (max-width:760px){.t-ads,.t-acct{grid-template-columns:1fr}.t-stats{gap:6px}.t-stats div{padding:9px 8px}.t-stats small{font-size:11px;white-space:nowrap}}
/* close */
.close{background:var(--dark);color:var(--on-dark);border:0}
.close .kicker{color:${C.onDarkAccent || C.accent}}
.close .lede{color:var(--on-dark);opacity:.9}
.close .ctas{display:flex;gap:14px;flex-wrap:wrap;margin-top:30px}
.close a{font-weight:700;text-decoration:none;border-radius:6px;padding:14px 22px}
.close .go{background:var(--ben);color:#fff}.close .alt{border:1.5px solid color-mix(in srgb,var(--on-dark) 50%,transparent);color:var(--on-dark)}
.who{display:flex;gap:16px;align-items:center;margin-top:40px}
.who img{width:64px;height:64px;border-radius:50%;object-fit:cover}
.who small{display:block;opacity:.75}
footer{background:var(--dark);color:var(--on-dark);opacity:.96;font-size:12.5px;padding:0 0 40px}
footer p{opacity:.6;max-width:820px;border-top:1px solid color-mix(in srgb,var(--on-dark) 20%,transparent);padding-top:20px}
@media (max-width:820px){
  .sig .sigtxt{display:none}.hero{padding:56px 0 40px}
  .metrics{grid-template-columns:1fr}
  section{padding:64px 0}.stage{padding:20px}
  .ask,.sample-head,.ad-wrap,.two,.rules,.type-row,.plan{grid-template-columns:1fr}
  .ty .t-head{font-size:30px}
  .loop{grid-template-columns:1fr 1fr}.metric{grid-template-columns:1fr;gap:2px}
  .pc-front{grid-template-columns:1fr;padding:18px}.pc-front .img{display:none}
  .pc-back{grid-template-columns:1fr;padding:16px;font-size:12px}.pc-right{display:none}
  .postcard .pc-inner{aspect-ratio:4/5}
  .proof-row{grid-template-columns:1fr}.sig nav a:not(.talk){display:none}
  .lp-imgs .img{width:90px}
}
${B.css || ''}
</style></head><body>
<header class="sig"><div class="wrap"><span><b>Ben Santiago</b><span class="sigtxt"> · ${esc(d.signature)}</span></span>
<nav><a href="#samples">Samples</a><a href="#measure">Measurement</a><a href="#plan">90 days</a><a class="talk" href="#talk">Let's talk</a></nav></div></header>

<section class="hero"><div class="wrap">
  <p class="kicker">${esc(d.hero.eyebrow)}</p>
  <h1>${hi(d.hero.title)}</h1>
  <p class="lede">${esc(d.hero.intro)}</p>
  <div class="meta">${d.hero.meta.map(m => `<div><b>${esc(m[0])}</b>${esc(m[1])}</div>`).join('')}</div>
</div></section>

${section('asks', d.asks.kicker, d.asks.title, `<p class="lede">${esc(d.asks.intro)}</p><div class="asks">${d.asks.rows.map(r => `<div class="ask"><p>${esc(r[0])}</p><p><span class="arrow">→</span>${esc(r[1])}</p></div>`).join('')}</div>`)}

${section('samples', d.samplesIntro.kicker, d.samplesIntro.title, `<p class="lede">${esc(d.samplesIntro.intro)}</p>` + d.samples.map((s, i) => `
  <div class="sample" data-kind="${s.kind}">
    <div class="sample-head"><div><p class="num">SAMPLE ${String(i + 1).padStart(2, '0')}</p><h3>${esc(s.title)}</h3></div><p class="muted">${esc(s.why)}</p></div>
    <div class="stage">${render[s.kind](s)}</div>
  </div>`).join(''))}

${section('measure', d.measure.kicker, d.measure.title, `<p class="lede">${esc(d.measure.intro)}</p>
  <div class="loop">${d.measure.loop.map(x => `<div>${esc(x)}</div>`).join('')}</div>
  <div class="metrics">${d.measure.metrics.map(m => `<div class="metric"><b>${esc(m[0])}</b><span>${esc(m[1])}</span></div>`).join('')}</div>
  <p class="note">${esc(d.measure.note)}</p>`)}

${d.gaps ? section('gaps', d.gaps.kicker, d.gaps.title, `<p class="lede">${esc(d.gaps.intro)}</p>
  <div class="gaps"><div class="gap gap-h"><span>${esc(d.gaps.cols?.[0] || 'They ask for')}</span><span>${esc(d.gaps.cols?.[1] || 'Where I am today')}</span><span>${esc(d.gaps.cols?.[2] || 'How I close it')}</span></div>${d.gaps.rows.map(r => `<div class="gap"><p><b>${esc(r[0])}</b></p><p>${esc(r[1])}</p><p>${esc(r[2])}</p></div>`).join('')}</div>`) : ''}

${section('plan', d.plan.kicker, d.plan.title, `<p class="lede">${esc(d.plan.intro)}</p>
  <div class="plan">${d.plan.phases.map(p => `<div class="phase"><div class="days">${esc(p.days)}</div><h4>${esc(p.title)}</h4><p>${esc(p.goal)}</p><ul>${p.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="more">See the steps +</p></div>`).join('')}</div>`)}

${section('ai', d.ai.kicker, d.ai.title, `<p class="lede">${esc(d.ai.intro)}</p>
  <div class="two"><div class="card"><h4>${esc(d.ai.helpsTitle || 'Where AI helps')}</h4><ul>${d.ai.helps.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="card"><h4>${esc(d.ai.craftTitle || 'Where craft and review win')}</h4><ul>${d.ai.craft.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`)}

${d.story ? section('story', d.story.kicker, d.story.title, `<p class="lede">${esc(d.story.intro)}</p>
  <div class="story-steps">${d.story.steps.map((x, i) => `<div class="story-step"><small>${String(i + 1).padStart(2, '0')}</small><b>${esc(x[0])}</b><p>${esc(x[1])}</p></div>`).join('')}</div>
  <div class="story-stats">${d.story.stats.map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>
  ${d.story.link ? `<p class="story-link"><b>${esc(d.story.link[0])}</b> ${esc(d.story.link[1])}</p>` : ''}${d.story.note ? `<p class="fine">${esc(d.story.note)}</p>` : ''}`) : ''}

${section('proof', d.proof.kicker, d.proof.title, `<p class="lede">${esc(d.proof.intro)}</p>
  ${testBlock()}
  ${d.test ? '<h3 class="t-sub">Production speed</h3>' : ''}<div class="toggle"><button class="on" data-v="before">Before</button><button data-v="now">Now</button></div>
  <div class="proof">${proofRows.map(r => `<div class="proof-row"><b>${esc(r[0])}</b><span class="v"><span class="before">${esc(r[1])}</span><span class="now">${esc(r[2])}</span></span><span class="big">${esc(r[3])}<small>${esc(r[4])}</small></span></div>`).join('')}</div>
  <p class="fine">${esc(base.impactNote)}. Real numbers from my current role at Point of Rental Software.</p>`)}

<section id="talk" class="close"><div class="wrap">
  <p class="kicker">${esc(d.cta.kicker)}</p>
  <h2>${hi(d.cta.title)}</h2>
  <p class="lede">${esc(d.cta.text)}</p>
  <div class="ctas"><a class="go" href="mailto:${esc(d.cta.email)}?subject=${encodeURIComponent(d.cta.subject)}">Email me</a><a class="alt" href="https://${esc(d.cta.linkedin)}" target="_blank" rel="noopener">Connect on LinkedIn</a>${d.cta.resume ? `<a class="alt" href="${esc(d.cta.resume)}">Resume (PDF)</a>` : ''}</div>
  <div class="who">${copyImg('../_template/assets/headshot.jpg') ? '<img src="img/headshot.jpg" alt="Ben Santiago">' : ''}<div><b>Ben Santiago</b><small>${esc(d.cta.who)}</small></div></div>
</div></section>
<footer><div class="wrap"><p>${esc(d.disclaimer)}</p></div></footer>

<script>
// Map each quad label onto its tile face (corner points in % of the image: TL,TR,BR,BL).
window.fitQuads=function(){document.querySelectorAll('.cr-quad').forEach(el=>{
  const R=el.closest('.img').getBoundingClientRect(), W=R.width, H=R.height; if(!W) return;
  const q=el.dataset.quad.split(',').map((n,i)=>n/100*(i%2?H:W)), [x0,y0,x1,y1,x2,y2,x3,y3]=q;
  const w=(Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x3,y2-y3))/2, h=(Math.hypot(x3-x0,y3-y0)+Math.hypot(x2-x1,y2-y1))/2;
  const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,det=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/det, k=(dx1*dy3-dx3*dy1)/det;
  const a=x1-x0+g*x1,b=x3-x0+k*x3,d=y1-y0+g*y1,e=y3-y0+k*y3;
  el.style.width=w+'px';el.style.height=h+'px';el.style.fontSize=(0.032*W)+'px';
  el.style.transform='matrix3d('+[a/w,d/w,0,g/w,b/h,e/h,0,k/h,0,0,1,0,x0,y0,0,1].join(',')+')';
});};
document.querySelectorAll('.adset').forEach(set=>{
  set.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    const i=t.dataset.i;
    set.querySelectorAll('[data-i]').forEach(el=>el.classList.toggle('on',el.dataset.i===i));
    fitQuads();
  });
});
fitQuads();addEventListener('resize',fitQuads);document.fonts&&document.fonts.ready.then(fitQuads);
document.querySelectorAll('.flip').forEach(b=>b.onclick=()=>b.previousElementSibling.classList.toggle('flipped'));
document.querySelectorAll('.phase').forEach(p=>p.onclick=()=>p.classList.toggle('open'));
document.querySelectorAll('.toggle button').forEach(b=>b.onclick=()=>{
  b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelector('#proof').classList.toggle('show-now',b.dataset.v==='now');
});
</script>
${widgetScripts.map(w => `<script src="js/${w}"></script>`).join('')}
${model3dScript ? `<script type="importmap">{"imports":{"three":"./js/three.module.min.js"}}</script><script type="module" src="js/${model3dScript}"></script>` : ''}
</body></html>`;
fs.writeFileSync(path.join(out, 'index.html'), html);

// Image prompts for Ben to generate, with the file name each one should be saved as.
if (promptIds.length) {
  const md = [`# Image prompts: ${B.name}`, '', `Generate in Magnific or Nano Banana, then save each one as \`job-search/${path.basename(dir)}/images/<id>.jpg\` and rebuild.`, '',
    ...promptIds.map((id, i) => `## Image ${i + 1}: \`${id}\`\n\n${prompts[id]}\n`)].join('\n');
  fs.writeFileSync(path.join(dir, 'image-prompts.md'), md);
}
console.log(`wrote ${out}/index.html`);

// Single-file preview: fonts and images inlined, so it opens anywhere.
let solo = html.replace(/(url\(|src=")((?:fonts|img)\/[^)"]+)/g, (m, pre, rel) => {
  const f = path.join(out, rel);
  if (!fs.existsSync(f)) return m;
  const ext = path.extname(f).slice(1).toLowerCase();
  const mime = { woff2: 'font/woff2', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext];
  return pre + `data:${mime};base64,` + fs.readFileSync(f).toString('base64');
});
if (model3dScript) {
  const js = f => fs.readFileSync(path.join(out, 'js', f), 'utf8');
  const durl = src => 'data:text/javascript;base64,' + Buffer.from(src).toString('base64');
  const mapped = { three: durl(js('three.module.min.js')) };
  const rewrite = src => src.replace(/from '\.\/(OrbitControls|RoomEnvironment)\.js'/g, (m, n) => `from '${durl(js(n + '.js'))}'`);
  solo = solo.replace(/<script type="importmap">[^<]*<\/script><script type="module" src="js\/[^"]+"><\/script>/,
    () => `<script type="importmap">${JSON.stringify({ imports: mapped })}</script><script type="module">${rewrite(js(model3dScript))}</script>`);
}
for (const w of widgetScripts) solo = solo.replace(`<script src="js/${w}"></script>`, () => `<script>${fs.readFileSync(path.join(out, 'js', w), 'utf8')}</script>`);
fs.writeFileSync(path.join(dir, `Ben_Santiago_${path.basename(dir)}_preview.html`), solo);

// Orphan check at desktop, tablet and phone widths (warns, never blocks).
try {
  process.stdout.write(require('child_process').execFileSync('node', [path.join(__dirname, 'textcheck.js'), path.join(out, 'index.html')], { encoding: 'utf8' }));
} catch (e) { process.stdout.write(String(e.stdout || '') + String(e.stderr || '')); }
