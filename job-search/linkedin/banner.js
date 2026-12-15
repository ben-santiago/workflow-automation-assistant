// LinkedIn banner: Magnific background + type set in code (the model never draws text).
// node job-search/linkedin/banner.js  ->  banner-light.png, banner-dark.png (1584x396 @2x)
const { chromium } = require('playwright');
const path = require('path');
const dir = __dirname, fonts = path.join(dir, '../_template/assets/fonts');
const copy = {
  kicker: 'AI creative systems',
  title: 'I build the systems\ncreative runs on.',
  sub: 'Brand systems people and AI both build from.\nA person reviews every output.',
};
const html = theme => `<!doctype html><html><head><style>
@font-face{font-family:Poppins;font-weight:600;src:url('file://${fonts}/poppins-latin-600-normal.woff2')}
@font-face{font-family:Inter;font-weight:400;src:url('file://${fonts}/inter-latin-400-normal.woff2')}
html,body{margin:0}
.b{position:relative;width:1584px;height:396px;overflow:hidden;background:url('file://${dir}/bg-${theme}-fit.jpg') center/cover}
.t{position:absolute;left:500px;top:50%;transform:translateY(-50%);width:420px}
small{display:block;font:600 15px/1 Poppins;letter-spacing:.16em;text-transform:uppercase;color:#F7941D;margin-bottom:14px}
h1{margin:0;font:600 36px/1.12 Poppins;letter-spacing:-.01em;color:${theme === 'dark' ? '#FFFFFF' : '#1F1F1F'}}
p{margin:14px 0 0;font:400 16px/1.45 Inter;color:${theme === 'dark' ? 'rgba(255,255,255,.72)' : '#5A5852'}}
</style></head><body><div class="b"><div class="t"><small>${copy.kicker}</small>
<h1>${copy.title.replace('\n', '<br>')}</h1><p>${copy.sub.replace('\n', '<br>')}</p></div></div></body></html>`;
(async () => {
  const b = await chromium.launch();
  for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1584, height: 396 }, deviceScaleFactor: 2 });
    const f = path.join(dir, `.banner-${theme}.html`); require('fs').writeFileSync(f, html(theme));
    await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(dir, `banner-${theme}.png`) });
    console.log('wrote', `banner-${theme}.png`);
  }
  await b.close();
})();
