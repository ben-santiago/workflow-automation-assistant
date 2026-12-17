// Clara brand studio: a template a non-designer fills in, with the brand checks built in.
// Plain script (no modules). Mounts on every .wdg[data-auto]; config comes from data-config.
(function () {
  const MARKETS = {
    MX: { name: 'Mexico', lang: 'es', cur: 'MXN', amt: '4,800', city: 'Ciudad de México' },
    BR: { name: 'Brazil', lang: 'pt', cur: 'BRL', amt: '1.450', city: 'São Paulo' },
    CO: { name: 'Colombia', lang: 'es', cur: 'COP', amt: '1.200.000', city: 'Bogotá' },
    AR: { name: 'Argentina', lang: 'es', cur: 'ARS', amt: '310.000', city: 'Buenos Aires' }
  };
  const FORMATS = {
    sq: { name: 'LinkedIn 1:1', ratio: '1/1', max: 50 },
    story: { name: 'Story 9:16', ratio: '9/16', max: 40 },
    screen: { name: 'Event screen 16:9', ratio: '16/9', max: 56 }
  };
  // Approved message library. EN is the source; ES and PT are drafts a native speaker on each market team approves.
  const MESSAGES = {
    cards: {
      name: 'Corporate cards',
      en: { h: 'Every card, every limit, *one place*.', s: 'Corporate cards with spend controls your finance team sets.', cta: 'Meet Clara', card: ['CARD · DEMO', 'Travel', 'Approved'],
        alt: ['Your team spends. *You stay in control.*', 'Cards for every team, *rules for every card*.', 'Spend with *limits that fit*.'] },
      es: { h: 'Cada tarjeta, cada límite, *en un solo lugar*.', s: 'Tarjetas corporativas con los controles que define tu equipo de finanzas.', cta: 'Conoce Clara', card: ['TARJETA · DEMO', 'Viáticos', 'Aprobado'],
        alt: ['Tu equipo gasta. *Tú mantienes el control.*', 'Tarjetas para cada equipo, *reglas para cada tarjeta*.', 'Gasta con *límites a tu medida*.'] },
      pt: { h: 'Cada cartão, cada limite, *em um só lugar*.', s: 'Cartões corporativos com os controles que o seu time financeiro define.', cta: 'Conheça a Clara', card: ['CARTÃO · DEMO', 'Viagens', 'Aprovado'],
        alt: ['Seu time gasta. *Você mantém o controle.*', 'Cartões para cada time, *regras para cada cartão*.', 'Gaste com *limites sob medida*.'] }
    },
    bills: {
      name: 'Bill pay',
      en: { h: 'Pay suppliers on time, *without the chase*.', s: 'Approve, schedule and pay bills from one place.', cta: 'See bill pay', card: ['BILL · DEMO', 'Supplier invoice', 'Scheduled'],
        alt: ['Bills approved. *Suppliers paid.*', 'From invoice to paid, *in one flow*.', 'Close the month *without the scramble*.'] },
      es: { h: 'Paga a tus proveedores a tiempo, *sin perseguir a nadie*.', s: 'Aprueba, programa y paga facturas desde un solo lugar.', cta: 'Ver pagos', card: ['FACTURA · DEMO', 'Proveedor', 'Programada'],
        alt: ['Facturas aprobadas. *Proveedores pagados.*', 'De la factura al pago, *en un solo flujo*.', 'Cierra el mes *sin carreras*.'] },
      pt: { h: 'Pague fornecedores em dia, *sem correria*.', s: 'Aprove, agende e pague boletos em um só lugar.', cta: 'Ver pagamentos', card: ['BOLETO · DEMO', 'Fornecedor', 'Agendado'],
        alt: ['Contas aprovadas. *Fornecedores pagos.*', 'Da nota ao pagamento, *em um só fluxo*.', 'Feche o mês *sem correria*.'] }
    },
    careers: {
      name: 'Careers',
      en: { h: 'Build what moves *the region*.', s: 'We are hiring across Mexico, Brazil, Colombia and Argentina.', cta: 'See open roles', card: ['ROLE · DEMO', 'Brand designer', 'Open'],
        alt: ['Own it, *end to end*.', 'Low ego. *High ownership.*', 'Help companies *move faster*.'] },
      es: { h: 'Construye lo que mueve *a la región*.', s: 'Estamos contratando en México, Brasil, Colombia y Argentina.', cta: 'Ver vacantes', card: ['VACANTE · DEMO', 'Diseño de marca', 'Abierta'],
        alt: ['Hazlo tuyo, *de punta a punta*.', 'Poco ego. *Mucha responsabilidad.*', 'Ayuda a las empresas *a avanzar más rápido*.'] },
      pt: { h: 'Construa o que move *a região*.', s: 'Estamos contratando no México, Brasil, Colômbia e Argentina.', cta: 'Ver vagas', card: ['VAGA · DEMO', 'Design de marca', 'Aberta'],
        alt: ['Seja dono, *de ponta a ponta*.', 'Pouco ego. *Muita responsabilidade.*', 'Ajude empresas *a irem mais rápido*.'] }
    }
  };
  const BANNED = {
    en: ['guaranteed', 'best', '#1', 'free', 'instant', 'unlimited'],
    es: ['garantizado', 'garantizada', 'mejor', '#1', 'gratis', 'instantáneo', 'ilimitado'],
    pt: ['garantido', 'garantida', 'melhor', '#1', 'grátis', 'gratuito', 'instantâneo', 'ilimitado']
  };
  const LANG = { en: 'English', es: 'Spanish', pt: 'Portuguese' };
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const hl = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const plain = t => t.replace(/\*/g, '');

  function css() {
    if (document.getElementById('wdg-css')) return;
    const st = document.createElement('style'); st.id = 'wdg-css';
    st.textContent = `
.wdg{display:grid;grid-template-columns:minmax(250px,.9fr) minmax(0,1.3fr);gap:28px;align-items:start}
.wdg-ui{display:flex;flex-direction:column;gap:16px}
.wdg-g>p{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.wdg-opts{display:flex;flex-wrap:wrap;gap:8px}
.wdg .chip{font:inherit;font-size:13px;font-weight:600;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:var(--btn-r,99px);padding:7px 12px;cursor:pointer}
.wdg .chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.wdg-thumbs{display:flex;gap:8px}.wdg-thumbs button{width:64px;aspect-ratio:1;border-radius:10px;border:2px solid transparent;padding:0;overflow:hidden;cursor:pointer;background:var(--line)}
.wdg-thumbs button.on{border-color:var(--ink)}.wdg-thumbs img{width:100%;height:100%;object-fit:cover;display:block}
.wdg textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;line-height:1.35;border:1.5px solid var(--line);border-radius:10px;padding:10px 12px;resize:vertical;min-height:64px;background:var(--bg);color:var(--ink)}
.wdg-count{font-size:12px;color:var(--muted);margin-top:4px;display:flex;justify-content:space-between;gap:8px}
.wdg-ai{display:flex;flex-direction:column;gap:6px;margin-top:8px}.wdg-ai button.sugg{text-align:left;font:inherit;font-size:14px;border:1px dashed var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:8px 10px;cursor:pointer}
.wdg-ai button.sugg em{font-style:normal;color:var(--primary);font-weight:600}
.wdg .act{font:inherit;font-size:13px;font-weight:700;border:0;background:var(--primary);color:#fff;border-radius:var(--btn-r,99px);padding:8px 14px;cursor:pointer}
.wdg .act.ghost{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
.wdg-view{position:sticky;top:72px;display:flex;flex-direction:column;gap:14px}
.wdg-stage{display:grid;place-items:center;background:var(--soft);border-radius:var(--r,14px);padding:20px;min-height:360px}
.wdg-ad{container-type:inline-size;position:relative;overflow:hidden;background:var(--ad-bg,#031E4D);color:var(--ad-ink,#fff);border-radius:10px;box-shadow:0 12px 40px rgba(3,30,77,.18);font-family:var(--head)}
.wdg-ad.f-sq{width:min(100%,420px);aspect-ratio:1/1}.wdg-ad.f-story{width:min(100%,250px);aspect-ratio:9/16}.wdg-ad.f-screen{width:100%;aspect-ratio:16/9}
.wdg-ad .ph{position:absolute;overflow:hidden}.wdg-ad .ph img{width:100%;height:100%;object-fit:cover;display:block}
.wdg-ad .tx{position:absolute;display:flex;flex-direction:column;gap:2.2cqw}
.wdg-ad h6{margin:0;font-family:var(--head);font-weight:var(--head-w,600);line-height:1.05;letter-spacing:-.02em;text-wrap:balance}
.wdg-ad h6 em{font-style:normal;color:var(--ad-hl,#AAC2FE)}
.wdg-ad .sub{margin:0;font-family:var(--body);line-height:1.3;opacity:.9}
.wdg-ad .cta{align-self:flex-start;font-family:var(--body);font-weight:700;background:var(--ad-cta,#fff);color:var(--ad-cta-ink,#031E4D);border-radius:99px}
.wdg-ad .lg{position:absolute;height:auto}
.wdg-ad .kc{position:absolute;background:rgba(255,255,255,.96);color:#031E4D;border-radius:2.4cqw;box-shadow:0 2cqw 6cqw rgba(0,0,0,.22);font-family:var(--body)}
.wdg-ad .kc small{display:block;font-weight:700;letter-spacing:.1em;color:var(--primary)}.wdg-ad .kc b{display:block;font-weight:700}.wdg-ad .kc span{display:block;opacity:.75}
/* 1:1 */
.f-sq .ph{right:0;top:0;width:52%;height:100%}.f-sq .tx{left:6cqw;top:7cqw;width:44%;bottom:7cqw;justify-content:space-between}
.f-sq h6{font-size:6.6cqw}.f-sq .sub{font-size:3cqw}.f-sq .cta{font-size:2.8cqw;padding:2cqw 4cqw}.f-sq .lg{left:6cqw;bottom:6cqw;width:18cqw}
.f-sq .kc{right:4cqw;bottom:5cqw;width:34cqw;padding:3cqw}.f-sq .kc small{font-size:1.9cqw}.f-sq .kc b{font-size:3.3cqw;margin:1cqw 0}.f-sq .kc span{font-size:2.4cqw}
.f-sq .tx .grp{display:flex;flex-direction:column;gap:3cqw}.f-sq .tx .cta{margin-bottom:9cqw}
/* 9:16 */
.f-story .ph{left:0;right:0;bottom:0;height:52%}.f-story .tx{left:8cqw;right:8cqw;top:12cqw;gap:4cqw}
.f-story h6{font-size:10.5cqw}.f-story .sub{font-size:4.8cqw}.f-story .cta{font-size:4.4cqw;padding:3cqw 6cqw}.f-story .lg{left:8cqw;top:5cqw;width:24cqw}
.f-story .kc{left:8cqw;right:8cqw;bottom:8cqw;padding:4.5cqw}.f-story .kc small{font-size:3cqw}.f-story .kc b{font-size:5.2cqw;margin:1.4cqw 0}.f-story .kc span{font-size:3.8cqw}
.f-story .tx .grp{display:contents}
/* 16:9 */
.f-screen .ph{right:0;top:0;width:46%;height:100%}.f-screen .tx{left:5cqw;top:7cqw;width:46%;bottom:7cqw;justify-content:center;gap:2.4cqw}
.f-screen h6{font-size:5.4cqw}.f-screen .sub{font-size:2cqw}.f-screen .cta{font-size:1.8cqw;padding:1.3cqw 2.6cqw}.f-screen .lg{left:5cqw;bottom:4.5cqw;width:11cqw}
.f-screen .kc{right:3cqw;bottom:4cqw;width:20cqw;padding:2cqw}.f-screen .kc small{font-size:1.2cqw}.f-screen .kc b{font-size:2.1cqw;margin:.7cqw 0}.f-screen .kc span{font-size:1.5cqw}
.f-screen .tx .grp{display:flex;flex-direction:column;gap:2.4cqw}
.wdg-checks{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:14px}
.wdg-checks li{display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line)}
.wdg-checks li i{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;color:#fff;background:#2E8B57;margin-top:1px}
.wdg-checks li.warn i{background:#C2410C}.wdg-checks li.info i{background:var(--muted)}
.wdg-checks li b{font-weight:700}.wdg-checks li span{color:var(--muted)}
.wdg-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.wdg-status{font-size:14px;color:var(--muted)}
.wdg-status.ok{color:#2E8B57;font-weight:700}.wdg-status.warn{color:#C2410C;font-weight:700}
@media (max-width:820px){.wdg{grid-template-columns:1fr}.wdg-view{position:static;order:-1}}`;
    document.head.appendChild(st);
  }

  function mount(el) {
    const cfg = JSON.parse(el.dataset.config || '{}');
    const photos = cfg.photos || [];
    const st = { mk: 'MX', fmt: 'sq', msg: 'cards', ph: 0, h: null, sent: false, ai: false };
    const copy = () => MESSAGES[st.msg][MARKETS[st.mk].lang];
    const chips = (k, o) => Object.entries(o).map(([v, x]) => `<button type="button" class="chip" data-k="${k}" data-v="${v}">${esc(x.name || x)}</button>`).join('');
    el.innerHTML = `
      <div class="wdg-ui">
        <div class="wdg-g"><p>1 · Market</p><div class="wdg-opts">${chips('mk', MARKETS)}</div></div>
        <div class="wdg-g"><p>2 · Format</p><div class="wdg-opts">${chips('fmt', FORMATS)}</div></div>
        <div class="wdg-g"><p>3 · Approved message</p><div class="wdg-opts">${chips('msg', MESSAGES)}</div></div>
        <div class="wdg-g"><p>4 · Photo, from the approved library</p><div class="wdg-thumbs">${photos.map((p, i) => `<button type="button" data-k="ph" data-v="${i}" aria-label="${esc(p.alt || 'Photo ' + (i + 1))}"><img src="${p.src}" alt=""></button>`).join('')}</div></div>
        <div class="wdg-g"><p>5 · Headline</p><textarea rows="2" aria-label="Headline"></textarea>
          <div class="wdg-count"><span class="wdg-n"></span><span>Wrap a phrase in *stars* to highlight it.</span></div>
          <div class="wdg-ai"><button type="button" class="act ghost wdg-draft">Suggest 3 alternatives</button><div class="wdg-sugg"></div></div></div>
      </div>
      <div class="wdg-view">
        <div class="wdg-stage"><div class="wdg-ad"></div></div>
        <ul class="wdg-checks"></ul>
        <div class="wdg-foot"><button type="button" class="act wdg-send">Send to brand review</button><span class="wdg-status"></span></div>
      </div>`;
    const ta = el.querySelector('textarea'), ad = el.querySelector('.wdg-ad');

    function checks(h) {
      const m = MARKETS[st.mk], f = FORMATS[st.fmt], lang = m.lang, out = [];
      const len = plain(h).length;
      out.push(len <= f.max ? ['ok', 'Headline fits', `${len} of ${f.max} characters for ${f.name}.`]
        : ['warn', 'Headline too long', `${len} of ${f.max} characters. Shorten it or pick a suggestion.`]);
      const approved = [copy().h, ...copy().alt].includes(h);
      if (/\d|%/.test(plain(h))) out.push(['warn', 'Number in the headline', 'Figures need an approved claim with a source. Use the claims library or remove it.']);
      const bad = BANNED[lang].filter(w => new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'iu').test(plain(h)));
      if (bad.length) out.push(['warn', 'Word to avoid', `“${bad.join('”, “')}” promises more than we can stand behind.`]);
      const other = Object.keys(BANNED).filter(l => l !== lang).find(l => Object.values(MESSAGES).some(x => plain(x[l].h) === plain(h) || x[l].alt.map(plain).includes(plain(h))));
      if (other) out.push(['warn', 'Wrong language', `This line is ${LANG[other]}; ${m.name} runs in ${LANG[lang]}.`]);
      out.push(approved ? ['ok', 'Approved wording', lang === 'en' ? 'From the message library.' : `From the message library. ${LANG[lang]} drafts are approved by a native speaker on the ${m.name} team.`]
        : ['info', 'New wording', `Edited by you, so it goes to a person for review before it ships.`]);
      out.push(['ok', 'Locked by the template', 'Logo, colors, type and contrast are set by the system and can\u2019t be changed here.']);
      out.push(['ok', 'Demo data only', `Card amounts in ${m.cur} are sample values, labeled DEMO.`]);
      return out;
    }

    function draw() {
      const c = copy(), m = MARKETS[st.mk], h = st.h ?? c.h, ph = photos[st.ph] || {};
      el.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', String(st[b.dataset.k]) === b.dataset.v));
      if (document.activeElement !== ta) ta.value = h;
      el.querySelector('.wdg-n').textContent = `${plain(h).length}\u00a0/\u00a0${FORMATS[st.fmt].max}\u00a0characters`;
      ad.className = 'wdg-ad f-' + st.fmt;
      ad.setAttribute('lang', m.lang);
      ad.innerHTML = `<div class="ph"><img src="${ph.src || ''}" alt=""></div>
        <div class="tx"><div class="grp"><h6>${hl(h)}</h6><p class="sub">${esc(c.s)}</p></div><span class="cta">${esc(c.cta)}</span></div>
        <div class="kc"><small>${esc(c.card[0])}</small><b>${m.cur}\u00a0${m.amt}</b><span>${esc(c.card[1])}\u00a0· ${esc(c.card[2])}</span></div>
        ${cfg.logo ? `<img class="lg" src="${cfg.logo}" alt="Clara">` : ''}`;
      const list = checks(h);
      el.querySelector('.wdg-checks').innerHTML = list.map(([k, t, d]) => `<li class="${k}"><i>${k === 'ok' ? '✓' : k === 'warn' ? '!' : 'i'}</i><div><b>${esc(t)}.</b> <span>${esc(d)}</span></div></li>`).join('');
      const warns = list.filter(x => x[0] === 'warn').length, s = el.querySelector('.wdg-status'), btn = el.querySelector('.wdg-send');
      btn.disabled = warns > 0; btn.style.opacity = warns ? .45 : 1;
      s.className = 'wdg-status' + (st.sent ? ' ok' : warns ? ' warn' : '');
      s.textContent = st.sent ? 'Sent. A brand designer reviews it before it ships.' : warns ? `Fix ${warns} item${warns > 1 ? 's' : ''} to send.` : 'Ready for review.';
      el.querySelector('.wdg-sugg').innerHTML = st.ai ? c.alt.map(a => `<button type="button" class="sugg" data-a="${esc(a)}">${hl(a)}</button>`).join('') : '';
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k],[data-a],.wdg-draft,.wdg-send'); if (!b) return;
      if (b.dataset.k) {
        st[b.dataset.k] = b.dataset.k === 'ph' ? +b.dataset.v : b.dataset.v;
        if (b.dataset.k === 'mk' || b.dataset.k === 'msg') { st.h = null; st.ai = false; }
        st.sent = false;
      } else if (b.dataset.a) { st.h = b.dataset.a; st.sent = false; ta.value = st.h; }
      else if (b.classList.contains('wdg-draft')) st.ai = !st.ai;
      else if (b.classList.contains('wdg-send') && !b.disabled) st.sent = true;
      draw();
    });
    ta.addEventListener('input', () => { st.h = ta.value.replace(/\n/g, ' '); st.sent = false; draw(); });
    ta.addEventListener('blur', draw);
    draw();
  }
  function init() { css(); document.querySelectorAll('.wdg[data-auto]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
