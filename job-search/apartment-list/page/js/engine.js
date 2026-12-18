// Apartment List creative engine: one approved brief becomes test-ready variants for three
// brands and three channels, with the brand checks built in.
// Plain script (no modules). Mounts on every .wdg[data-auto]; config comes from data-config.
(function () {
  const FORMATS = {
    feed: { name: 'Meta feed 4:5', short: '4:5', max: 48 },
    vert: { name: 'Reels / TikTok 9:16', short: '9:16', max: 40 },
    wide: { name: 'YouTube 16:9', short: '16:9', max: 44 }
  };
  // Every line below is taken from the brand's own site or Apartment List's product updates,
  // and the source is shown in the checks. Edited lines become "new wording".
  const BRANDS = {
    al: {
      name: 'Apartment List', role: 'The renter\u2019s advocate',
      sub: 'We\u2019ll only show you places you\u2019ll love\u2014not 1000s of no\u2019s.',
      cta: 'Start matching',
      hooks: [
        { h: 'Stop doom scrolling *apartments*.', src: 'apartmentlist.com homepage' },
        { h: 'Bye, *search fatigue*.', src: 'apartmentlist.com homepage' },
        { h: 'Take the quiz. *Get matched.*', src: 'apartmentlist.com, \u201cStep 1, Step 2\u201d' }
      ],
      banned: ['cheap', 'best', 'guaranteed', '#1', 'perfect'],
      voice: 'Playful and on the renter\u2019s side. Short, confident, a little cheeky.'
    },
    sunny: {
      name: 'Sunny', role: 'Cash back on your move',
      sub: 'Buildings pay Sunny when you move in through us. We share it with you as Cash Back.',
      cta: 'Start searching',
      hooks: [
        { h: 'The apartment search that *pays you back*.', src: 'sunny.com homepage' },
        { h: 'Move in. *Get Cash Back.*', src: 'sunny.com: \u201cWe share it with you as Cash Back\u201d' },
        { h: 'Find it. Move in. *Get paid back.*', src: 'sunny.com: how Cash Back works' }
      ],
      banned: ['free money', 'guaranteed', 'always', 'instant'],
      voice: 'Bold and plain about the money. Never promise a fixed amount: it varies by listing.'
    },
    kaleno: {
      name: 'Kaleno', role: 'An agent that runs the search',
      sub: 'Tell Kaleno what you want. It finds places, compares them and reaches out to the ones you pick.',
      cta: 'Let\u2019s find a home',
      hooks: [
        { h: 'Your apartment search, *handled*.', src: 'kaleno.com page title' },
        { h: 'Tell me what you want. *I\u2019ll do the legwork.*', src: 'kaleno.com chat opener' },
        { h: 'Tours booked. *You just decide.*', src: 'Apartment List Q2 2026 product update: Kaleno schedules tours and brings renters back in for decisions' }
      ],
      banned: ['magic', 'guaranteed', 'instantly', 'robot'],
      voice: 'Calm and helpful, first person, like a good agent. Never hype the AI.'
    }
  };
  const NAMES = { al: ['apartment list'], sunny: ['sunny', 'cash back'], kaleno: ['kaleno'] };

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = s => String(s).replace(/\*/g, '');
  const hl = s => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');

  function css() {
    if (document.getElementById('eng-css')) return;
    const st = document.createElement('style'); st.id = 'eng-css';
    st.textContent = `
.wdg{display:flex;flex-direction:column;gap:20px;font-family:var(--body);color:var(--ink)}
.eng-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.eng-g>p{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.eng-opts{display:flex;flex-wrap:wrap;gap:8px}
.wdg .chip{font:inherit;font-size:13px;font-weight:600;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:var(--btn-r,99px);padding:7px 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.wdg .chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.wdg .chip i{font-style:normal;font-size:11px;font-weight:800;opacity:.7}
.eng-thumbs{display:flex;gap:8px}.eng-thumbs button{width:58px;aspect-ratio:1;border-radius:10px;border:2px solid transparent;padding:0;overflow:hidden;cursor:pointer;background:var(--line)}
.eng-thumbs button.on{border-color:var(--ink)}.eng-thumbs img{width:100%;height:100%;object-fit:cover;display:block}
.eng-flow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px}
.eng-flow span{padding:6px 10px;border-radius:99px;background:var(--bg);border:1px solid var(--line);color:var(--muted);font-weight:600}
.eng-flow span.done{background:var(--soft);color:var(--ink);border-color:var(--ink)}
.eng-flow span.now{background:var(--primary);border-color:var(--primary);color:#fff}
.eng-flow b{color:var(--muted);font-weight:400}
.eng-stage{display:grid;grid-template-columns:1.05fr .62fr 1.6fr;gap:18px;align-items:end;background:var(--soft);border-radius:var(--r,14px);padding:22px}
.eng-cell{display:flex;flex-direction:column;gap:8px;min-width:0}
.eng-cell>small{font-size:12px;font-weight:700;color:var(--muted);letter-spacing:.04em}
.eng-cell>small b{color:var(--ink)}
.eng-ad{container-type:inline-size;position:relative;overflow:hidden;border-radius:10px;box-shadow:0 12px 36px rgba(33,13,54,.16);width:100%}
.eng-ad.f-feed{aspect-ratio:4/5}.eng-ad.f-vert{aspect-ratio:9/16}.eng-ad.f-wide{aspect-ratio:16/9}
.eng-ad .ph{position:absolute;overflow:hidden}.eng-ad .ph img{width:100%;height:100%;object-fit:cover;display:block}
.eng-ad .tx{position:absolute;display:flex;flex-direction:column}
.eng-ad h6{margin:0;text-wrap:balance}
.eng-ad .sub{margin:0;line-height:1.3}
.eng-ad .cta{align-self:flex-start;white-space:nowrap}
.eng-ad .lg{position:absolute;height:auto}
.eng-ad .tag{position:absolute;font-weight:700;letter-spacing:.06em}
/* Apartment List: photo full-bleed, condensed uppercase headline, purple CTA */
.b-al{background:#210D36;color:#fff}
.b-al .ph{inset:0}.b-al .ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(33,13,54,.72) 0%,rgba(33,13,54,.25) 45%,rgba(33,13,54,0) 62%,rgba(33,13,54,.55) 100%)}
.b-al h6{font-family:"Anton",Impact,sans-serif;font-weight:400;text-transform:uppercase;line-height:.98;letter-spacing:.005em}
.b-al h6 em{font-style:normal;color:#E6D4FF}
.b-al .sub{font-family:var(--body);font-weight:500}
.b-al .cta{font-family:var(--body);font-weight:700;background:#6105C4;color:#fff;border-radius:99px}
/* Sunny: near-black, Poppins bold, lime highlight, white pill */
.b-sunny{background:#0B0C10;color:#F4F5F7;background-image:radial-gradient(circle,rgba(222,238,255,.18) 1.1px,transparent 1.3px);background-size:4.2cqw 4.2cqw}
.b-sunny h6{font-family:"Poppins",sans-serif;font-weight:700;line-height:1.02;letter-spacing:-.035em}
.b-sunny h6 em{font-style:normal;color:#EFFE53}
.b-sunny .sub{font-family:"Poppins",sans-serif;color:#A3A9B6}
.b-sunny .cta{font-family:"Poppins",sans-serif;font-weight:600;background:#fff;color:#0B0C10;border-radius:99px}
.b-sunny .ph{border-radius:3cqw}
/* Kaleno: warm cream, deep green, a chat bubble, orange dot */
.b-kaleno{background:#FCFAF6;color:#1F4234}
.b-kaleno h6{font-family:"Poppins",sans-serif;font-weight:600;line-height:1.08;letter-spacing:-.025em}
.b-kaleno h6 em{font-style:normal;color:#3C6052;box-shadow:inset 0 -.32em 0 rgba(255,98,46,.22)}
.b-kaleno .sub{font-family:"Poppins",sans-serif;color:#110E06;background:#fff;border:1px solid #E5E3DF;border-radius:2.6cqw 2.6cqw 2.6cqw .6cqw;box-shadow:0 1cqw 3cqw rgba(17,14,6,.06)}
.b-kaleno .cta{font-family:"Poppins",sans-serif;font-weight:500;background:#3C6052;color:#fff;border-radius:99px}
.b-kaleno .ph{border-radius:3cqw}
/* 4:5 */
.f-feed.b-al .tx{left:7cqw;right:7cqw;top:9cqw;gap:3.5cqw}.f-feed.b-al h6{font-size:13cqw}.f-feed.b-al .sub{font-size:3.6cqw;max-width:80%}
.f-feed.b-al .cta{position:absolute;left:7cqw;bottom:7cqw;font-size:3.6cqw;padding:2.6cqw 5cqw}.f-feed.b-al .lg{right:7cqw;bottom:8.4cqw;width:30cqw}
.f-feed.b-sunny .lg{left:7cqw;top:6cqw;width:24cqw}.f-feed.b-sunny .tx{left:7cqw;right:7cqw;top:17cqw;gap:3cqw}.f-feed.b-sunny h6{font-size:9.6cqw}.f-feed.b-sunny .sub{font-size:3.3cqw}
.f-feed.b-sunny .ph{left:7cqw;right:7cqw;bottom:7cqw;height:44%}.f-feed.b-sunny .cta{position:absolute;right:10cqw;bottom:10cqw;font-size:3.4cqw;padding:2.4cqw 4.6cqw;z-index:2}
.f-feed.b-kaleno .lg{left:7cqw;top:6cqw;width:26cqw}.f-feed.b-kaleno .tx{left:7cqw;right:7cqw;top:17cqw;gap:3.4cqw}.f-feed.b-kaleno h6{font-size:9cqw}.f-feed.b-kaleno .sub{font-size:3.3cqw;padding:3cqw 3.6cqw;max-width:78%}
.f-feed.b-kaleno .ph{left:7cqw;right:7cqw;bottom:7cqw;height:40%}.f-feed.b-kaleno .cta{position:absolute;left:10cqw;bottom:10cqw;font-size:3.4cqw;padding:2.4cqw 4.6cqw;z-index:2}
/* 9:16 */
.f-vert.b-al .tx{left:8cqw;right:8cqw;top:16cqw;gap:5cqw}.f-vert.b-al h6{font-size:17cqw}.f-vert.b-al .sub{font-size:5.4cqw}
.f-vert.b-al .cta{position:absolute;left:8cqw;bottom:16cqw;font-size:5.6cqw;padding:3.6cqw 7cqw}.f-vert.b-al .lg{left:8cqw;bottom:6cqw;width:44cqw}
.f-vert.b-sunny .lg{left:8cqw;top:9cqw;width:34cqw}.f-vert.b-sunny .tx{left:8cqw;right:8cqw;top:22cqw;gap:4.4cqw}.f-vert.b-sunny h6{font-size:13cqw}.f-vert.b-sunny .sub{font-size:4.6cqw}
.f-vert.b-sunny .ph{left:8cqw;right:8cqw;bottom:22cqw;height:38%}.f-vert.b-sunny .cta{position:absolute;left:8cqw;right:8cqw;text-align:center;bottom:7cqw;font-size:5cqw;padding:3.6cqw 0}
.f-vert.b-kaleno .lg{left:8cqw;top:9cqw;width:38cqw}.f-vert.b-kaleno .tx{left:8cqw;right:8cqw;top:22cqw;gap:5cqw}.f-vert.b-kaleno h6{font-size:11cqw}.f-vert.b-kaleno .sub{font-size:4.6cqw;padding:4cqw 4.6cqw}
.f-vert.b-kaleno .ph{left:8cqw;right:8cqw;bottom:22cqw;height:29%}.f-vert.b-kaleno .cta{position:absolute;left:8cqw;right:8cqw;text-align:center;bottom:7cqw;font-size:5cqw;padding:3.6cqw 0}
/* 16:9 */
.f-wide.b-al .ph::after{background:linear-gradient(90deg,rgba(33,13,54,.8) 0%,rgba(33,13,54,.45) 42%,rgba(33,13,54,0) 66%)}
.f-wide.b-al .tx{left:5cqw;top:7cqw;width:50%;gap:2.2cqw}.f-wide.b-al h6{font-size:7.6cqw}.f-wide.b-al .sub{font-size:1.9cqw;max-width:80%}
.f-wide.b-al .cta{position:absolute;left:5cqw;bottom:6cqw;font-size:1.9cqw;padding:1.4cqw 2.8cqw}.f-wide.b-al .lg{right:4cqw;bottom:5cqw;width:17cqw}
.f-wide.b-sunny .lg{left:5cqw;top:5cqw;width:13cqw}.f-wide.b-sunny .tx{left:5cqw;top:15cqw;width:46%;gap:2cqw}.f-wide.b-sunny h6{font-size:5.6cqw}.f-wide.b-sunny .sub{font-size:1.8cqw}
.f-wide.b-sunny .ph{right:4cqw;top:5cqw;bottom:5cqw;width:40%}.f-wide.b-sunny .cta{position:absolute;left:5cqw;bottom:6cqw;font-size:1.9cqw;padding:1.4cqw 2.8cqw}
.f-wide.b-kaleno .lg{left:5cqw;top:5cqw;width:14cqw}.f-wide.b-kaleno .tx{left:5cqw;top:15cqw;width:47%;gap:2.2cqw}.f-wide.b-kaleno h6{font-size:5.2cqw}.f-wide.b-kaleno .sub{font-size:1.8cqw;padding:1.8cqw 2.2cqw;max-width:88%}
.f-wide.b-kaleno .ph{right:4cqw;top:5cqw;bottom:5cqw;width:40%}.f-wide.b-kaleno .cta{position:absolute;left:5cqw;bottom:6cqw;font-size:1.9cqw;padding:1.4cqw 2.8cqw}
.eng-ad .tag{right:3cqw;top:3cqw;font-family:var(--body);font-size:2.4cqw;background:rgba(255,255,255,.9);color:#210D36;border-radius:99px;padding:.8cqw 2cqw}
.f-wide .tag{font-size:1.3cqw;padding:.5cqw 1.2cqw}.f-vert .tag{font-size:3.4cqw}
.eng-bottom{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:20px;align-items:start}
.wdg textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;line-height:1.35;border:1.5px solid var(--line);border-radius:10px;padding:10px 12px;resize:vertical;min-height:64px;background:var(--bg);color:var(--ink)}
.eng-count{font-size:12px;color:var(--muted);margin-top:4px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.eng-voice{font-size:13px;color:var(--muted);margin:10px 0 0;padding:10px 12px;border-left:3px solid var(--primary);background:var(--bg);border-radius:0 8px 8px 0}
.eng-voice b{color:var(--ink)}
.eng-checks{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:14px}
.eng-checks li{display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line)}
.eng-checks li i{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;color:#fff;background:#15803D;margin-top:1px}
.eng-checks li.warn i{background:#C2410C}.eng-checks li.info i{background:var(--muted)}
.eng-checks li b{font-weight:700}.eng-checks li span{color:var(--muted)}
.eng-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px}.eng-status{font-size:14px;color:var(--muted)}
.eng-status.ok{color:#15803D;font-weight:700}.eng-status.warn{color:#C2410C;font-weight:700}
.wdg .act{font:inherit;font-size:14px;font-weight:700;border:0;background:var(--primary);color:#fff;border-radius:var(--btn-r,99px);padding:10px 16px;cursor:pointer}
@media (max-width:900px){.eng-top{grid-template-columns:1fr}.eng-stage{grid-template-columns:1fr 1fr;align-items:start}.eng-stage .c-wide{grid-column:1/-1}.eng-bottom{grid-template-columns:1fr}}`;
    document.head.appendChild(st);
  }

  function mount(el) {
    const cfg = JSON.parse(el.dataset.config || '{}');
    const photos = cfg.photos || [], A = cfg.assets || {};
    const st = { b: 'al', hk: 0, ph: 0, h: null, sent: false };
    const brand = () => BRANDS[st.b];
    const logo = (b, white) => A[b + (white ? 'White' : '')] || '';
    el.innerHTML = `
      <div class="eng-top">
        <div class="eng-g"><p>1 · Brand</p><div class="eng-opts">${Object.entries(BRANDS).map(([k, b]) => `<button type="button" class="chip" data-k="b" data-v="${k}">${esc(b.name)}</button>`).join('')}</div></div>
        <div class="eng-g"><p>2 · Test cell, from the approved brief</p><div class="eng-opts">${['A', 'B', 'C'].map((c, i) => `<button type="button" class="chip" data-k="hk" data-v="${i}"><i>CELL</i> ${c}</button>`).join('')}</div></div>
        <div class="eng-g"><p>3 · Photo, from the approved library</p><div class="eng-thumbs">${photos.map((p, i) => `<button type="button" data-k="ph" data-v="${i}" aria-label="${esc(p.alt || 'Photo ' + (i + 1))}"><img src="${p.src}" alt=""></button>`).join('')}</div></div>
      </div>
      <div class="eng-flow" aria-label="Brief to live"></div>
      <div class="eng-stage">${Object.entries(FORMATS).map(([k, f]) => `<div class="eng-cell c-${k}"><small><b>${esc(f.name)}</b></small><div class="eng-ad f-${k}" data-f="${k}"></div></div>`).join('')}</div>
      <div class="eng-bottom">
        <div><div class="eng-g"><p>4 · Headline for this cell</p><textarea rows="2" aria-label="Headline"></textarea>
          <div class="eng-count"><span class="eng-n"></span><span>Wrap a phrase in *stars* to highlight it.</span></div></div>
          <p class="eng-voice"></p></div>
        <div><ul class="eng-checks"></ul>
          <div class="eng-foot"><button type="button" class="act eng-send">Send 9 variants to review</button><span class="eng-status"></span></div></div>
      </div>`;
    const ta = el.querySelector('textarea');

    function checks(h) {
      const b = brand(), out = [], p = plain(h), lo = p.toLowerCase();
      const over = Object.entries(FORMATS).filter(([, f]) => p.length > f.max).map(([, f]) => f.short);
      out.push(over.length ? ['warn', 'Too long for ' + over.join(' and '), `${p.length} characters. The tightest format allows ${FORMATS.vert.max}.`]
        : ['ok', 'Fits all three formats', `${p.length} characters; the tightest, 9:16, allows ${FORMATS.vert.max}.`]);
      const hook = b.hooks[st.hk], approved = plain(hook.h) === p;
      out.push(approved ? ['ok', 'Approved line', 'Source: ' + hook.src + '.'] : ['info', 'New wording', 'Edited here, so a person reviews it before it can be tested.']);
      if (/\d|%|\$/.test(p)) out.push(['warn', 'Figure in the headline', st.b === 'sunny' ? 'Cash Back varies by listing. Amounts come only from the approved claims sheet.' : 'Numbers need an approved, sourced claim.']);
      const bad = b.banned.filter(w => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\#]/g, m => m === '#' ? '#' : '\\' + m) + '($|[^a-z])', 'i').test(lo));
      if (bad.length) out.push(['warn', 'Off-voice word', `\u201c${bad.join('\u201d, \u201c')}\u201d isn\u2019t how ${b.name} talks or promises more than it can.`]);
      const other = Object.keys(BRANDS).filter(k => k !== st.b).find(k => NAMES[k].some(n => lo.includes(n)) || BRANDS[k].hooks.some(x => plain(x.h).toLowerCase() === lo));
      if (other) out.push(['warn', 'Another brand\u2019s line', `That belongs to ${BRANDS[other].name}. Each brand keeps its own voice.`]);
      out.push(['ok', 'Locked by the template', `${b.name}\u2019s logo, colors, type and contrast are fixed in all three formats.`]);
      return out;
    }

    function adHtml(f, h) {
      const b = brand(), ph = photos[st.ph] || {}, white = st.b !== 'kaleno';
      return `<div class="ph"><img src="${ph.src || ''}" alt=""></div>
        <div class="tx"><h6>${hl(h)}</h6><p class="sub">${esc(b.sub)}</p></div>
        <span class="cta">${esc(b.cta)}</span>
        ${logo(st.b, white) ? `<img class="lg" src="${logo(st.b, white)}" alt="${esc(b.name)}">` : ''}
        <span class="tag">CELL ${'ABC'[st.hk]}</span>`;
    }

    function draw() {
      const b = brand(), h = st.h ?? b.hooks[st.hk].h;
      el.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', String(st[x.dataset.k]) === x.dataset.v));
      if (document.activeElement !== ta) ta.value = h;
      el.querySelector('.eng-n').textContent = `${plain(h).length}\u00a0characters`;
      el.querySelector('.eng-voice').innerHTML = `<b>${esc(b.name)} voice.</b> ${esc(b.voice)}`;
      el.querySelectorAll('.eng-ad').forEach(ad => { ad.className = `eng-ad f-${ad.dataset.f} b-${st.b}`; ad.innerHTML = adHtml(ad.dataset.f, h); });
      const list = checks(h);
      el.querySelector('.eng-checks').innerHTML = list.map(([k, t, d]) => `<li class="${k}"><i>${k === 'ok' ? '\u2713' : k === 'warn' ? '!' : 'i'}</i><div><b>${esc(t)}.</b> <span>${esc(d)}</span></div></li>`).join('');
      const warns = list.filter(x => x[0] === 'warn').length, s = el.querySelector('.eng-status'), btn = el.querySelector('.eng-send');
      btn.disabled = warns > 0; btn.style.opacity = warns ? .45 : 1;
      s.className = 'eng-status' + (st.sent ? ' ok' : warns ? ' warn' : '');
      s.textContent = st.sent ? `Sent: 3 cells \u00d7 3 formats for ${b.name}. A brand designer approves, then Paid launches the test.`
        : warns ? `Fix ${warns} item${warns > 1 ? 's' : ''} to send.` : '3 cells \u00d7 3 formats = 9 variants, ready.';
      const steps = ['Approved brief', 'Cells drafted', 'All formats', 'Brand checks', 'Designer review', 'Live test'];
      const at = st.sent ? 4 : warns ? 3 : 3;
      el.querySelector('.eng-flow').innerHTML = steps.map((t, i) => `<span class="${i < at ? 'done' : i === at ? 'now' : ''}">${esc(t)}</span>`).join('<b>\u2192</b>');
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k],.eng-send'); if (!b) return;
      if (b.dataset.k) { st[b.dataset.k] = b.dataset.k === 'b' ? b.dataset.v : +b.dataset.v; if (b.dataset.k !== 'ph') st.h = null; st.sent = false; }
      else if (!b.disabled) st.sent = true;
      draw();
    });
    ta.addEventListener('input', () => { st.h = ta.value.replace(/\n/g, ' '); st.sent = false; draw(); });
    ta.addEventListener('blur', draw);
    draw();
  }
  function init() { css(); document.querySelectorAll('.wdg[data-auto]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
