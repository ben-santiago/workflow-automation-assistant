// Ledge Signature Chaise, built to the published spec sheets (inches; 1 unit = 1 in).
// Signature Chaise: 70 L x 23 W x 22 H, seat 2.5 in up, leg arch 12.5 in up, for 0-9 in of water.
// Signature Chaise Deep: 74 L x 23 W x 31 H, seat 10 in up, arch 26.5 in up, on a pedestal, for 10-15 in.
// Used two ways: the interactive configurator on the page, and (data-render) a still for the ad comps.
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';
import { RoomEnvironment } from './RoomEnvironment.js';

const MODELS = {
  standard: {
    name: 'Signature Chaise', L: 70, H: 22, water: [0, 9], t: 2.3,
    top: [[0, 22], [3, 20.8], [7, 17.6], [11, 13.4], [15, 9.2], [19, 5.6], [23, 3.2], [26.5, 2.5], [30, 3.1], [34, 5.2], [38, 8.2], [42, 10.9], [46, 12.3], [50, 12.5], [54, 11.7], [58, 9.6], [62, 6.9], [66, 4.2], [70, 2.3]],
  },
  deep: {
    name: 'Signature Chaise Deep', L: 74, H: 31, water: [10, 15], t: 2.5,
    top: [[0, 31], [3, 29.8], [7, 26.4], [11, 21.6], [15, 16.6], [19, 12.8], [23, 10.6], [27, 10], [31, 10.8], [36, 14], [41, 18.6], [46, 22.8], [51, 25.6], [55, 26.5], [59, 25.8], [63, 23.2], [67, 18.6], [70.5, 12.4], [72.6, 6.6], [74, 2.5]],
    pedestal: { x0: 15, x1: 37, top0: 21, top1: 33 },
  },
};
// Resin colors: the seven Ledge offers, matched by eye to the product photos on ledgeloungers.com.
const RESIN = [
  ['White', '#F3F4F2'], ['Cloud', '#E6DCD2'], ['Sandstone', '#B9AFA4'], ['Granite Gray', '#8E918F'],
  ['Dark Blue', '#3D3F86'], ['Light Blue', '#5C9DC0'], ['Frost', '#A9C6CC'],
];
// Headrest pillow fabrics: a subset of the Signature Headrest Pillow's options, colors approximate.
const FABRIC = [
  ['None', null], ['Captain Navy', '#1F2B47'], ['Aruba', '#1FA3B4'], ['Linen', '#D9CDB5'], ['White', '#F2F1EC'],
  ['Terracotta', '#B65A3C'], ['Sunflower', '#EFB43A'], ['Charcoal', '#45474B'],
];

function smooth(pts, n = 160) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return c.getSpacedPoints(n).map(v => new THREE.Vector2(v.x, v.y));
}
function profile(m) {
  const top = smooth(m.top);
  const bot = top.map((p, i) => {
    const a = top[Math.max(0, i - 1)], b = top[Math.min(top.length - 1, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
    return new THREE.Vector2(p.x + (ty / l) * m.t, p.y - (tx / l) * m.t); // normal pointing down/out
  });
  // Keep the foot flush to the ground and the underside never below it.
  bot.forEach(p => { p.y = Math.max(0, p.y); });
  return { top, bot };
}
function chaiseGeometry(m) {
  const { top, bot } = profile(m);
  const s = new THREE.Shape();
  s.moveTo(top[0].x, top[0].y);
  top.slice(1).forEach(p => s.lineTo(p.x, p.y));
  [...bot].reverse().forEach(p => s.lineTo(p.x, p.y));
  s.closePath();
  const W = 23, bev = 0.7;
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 4, curveSegments: 1, steps: 1 });
  g.translate(-m.L / 2, 0, -(W - 2 * bev) / 2);
  g.computeVertexNormals();
  return { g, top };
}
function pedestalGeometry(m) {
  const p = m.pedestal, { top } = profile(m);
  const yAt = x => { let best = top[0]; top.forEach(q => { if (Math.abs(q.x - x) < Math.abs(best.x - x)) best = q; }); return best.y - m.t + 0.4; };
  const s = new THREE.Shape();
  s.moveTo(p.x0, 0); s.lineTo(p.x1, 0);
  for (let x = p.top1; x >= p.top0; x -= 1) s.lineTo(x, yAt(x));
  s.closePath();
  const D = 19, bev = 0.6;
  const g = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3 });
  g.translate(-m.L / 2, 0, -D / 2);
  return g;
}
function pillowGeometry() {
  // Signature Headrest Pillow: a soft pad that sits on the backrest.
  const w = 16, l = 13, r = 2.4;
  const s = new THREE.Shape();
  s.moveTo(-l / 2 + r, -w / 2); s.lineTo(l / 2 - r, -w / 2); s.quadraticCurveTo(l / 2, -w / 2, l / 2, -w / 2 + r);
  s.lineTo(l / 2, w / 2 - r); s.quadraticCurveTo(l / 2, w / 2, l / 2 - r, w / 2); s.lineTo(-l / 2 + r, w / 2);
  s.quadraticCurveTo(-l / 2, w / 2, -l / 2, w / 2 - r); s.lineTo(-l / 2, -w / 2 + r); s.quadraticCurveTo(-l / 2, -w / 2, -l / 2 + r, -w / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 1.2, bevelSegments: 6, curveSegments: 10 });
  g.rotateX(Math.PI / 2); // lay flat: shape in XZ, thickness along Y
  g.translate(0, 1.0, 0);
  g.computeVertexNormals();
  return g;
}

function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#9FD3DC'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function stoneTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#D6C3A6'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${150 + Math.random() * 60},${130 + Math.random() * 50},${100 + Math.random() * 40},.08)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 1 + Math.random() * 3); }
  x.strokeStyle = 'rgba(160,140,110,.35)'; x.lineWidth = 2;
  for (let i = 0; i <= 256; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function mount(root, opts = {}) {
  const still = !!opts.still;
  const state = Object.assign({ model: 'standard', resin: 'White', fabric: 'None', depth: 4, count: 1, scene: 'pool', spin: !still }, opts.state || {});

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: still, preserveDrawingBuffer: still });
  renderer.setPixelRatio(still ? 1 : Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const view = root.querySelector('.m3d-view') || root;
  view.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D model of the Ledge Signature Chaise. Drag to turn it, scroll or pinch to zoom.');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  if (!still) scene.background = new THREE.Color('#EAF5F7');

  const camera = new THREE.PerspectiveCamera(32, 1, 1, 2000);
  camera.position.set(95, 70, 120);
  const controls = still ? null : new OrbitControls(camera, renderer.domElement);
  if (controls) {
    controls.enableDamping = true; controls.target.set(0, 10, 0);
    controls.minDistance = 60; controls.maxDistance = 320; controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = state.spin; controls.autoRotateSpeed = 0.6;
    controls.addEventListener('start', () => { if (state.spin) setSpin(false); });
  }

  scene.add(new THREE.HemisphereLight('#ffffff', '#b8a68a', 0.35));
  const sun = new THREE.DirectionalLight('#fff3e0', 2.6);
  sun.position.set(-70, 150, 90); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 450 });
  scene.add(sun);

  // Environment: a sun shelf (tile floor, water, pool beyond, deck behind) or a dry stone deck.
  const env = new THREE.Group(); scene.add(env);
  const tile = tileTexture(), stone = stoneTexture();
  const shelf = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.6 }));
  shelf.rotation.x = -Math.PI / 2; shelf.position.set(30, 0, 0); shelf.receiveShadow = true;
  const poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#1C7F9C', roughness: 0.8 }));
  poolFloor.rotation.x = -Math.PI / 2; poolFloor.position.set(360, -42, 0);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 200), new THREE.MeshPhysicalMaterial({ color: '#1FA6C2', transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.position.set(250, 0, 0); water.renderOrder = 2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(220, 8, 420), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.85 }));
  deck.receiveShadow = true; deck.castShadow = true;
  const backDeck = new THREE.Mesh(new THREE.BoxGeometry(900, 8, 220), deck.material);
  backDeck.receiveShadow = true;
  const dry = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: stone.clone(), roughness: 0.85 }));
  dry.material.map.repeat.set(30, 30); dry.rotation.x = -Math.PI / 2; dry.receiveShadow = true;
  const shadowOnly = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.28 }));
  shadowOnly.rotation.x = -Math.PI / 2; shadowOnly.receiveShadow = true;

  const pieces = new THREE.Group(); scene.add(pieces);
  const resinMat = new THREE.MeshPhysicalMaterial({ color: '#F3F4F2', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.2 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: '#1F2B47', roughness: 0.95 });
  const geo = {};
  for (const k of Object.keys(MODELS)) {
    const { g, top } = chaiseGeometry(MODELS[k]);
    geo[k] = { body: g, top, ped: MODELS[k].pedestal ? pedestalGeometry(MODELS[k]) : null };
  }
  const pillowGeo = pillowGeometry();

  function build() {
    pieces.clear();
    const m = MODELS[state.model], G = geo[state.model];
    const gap = 32;
    for (let i = 0; i < state.count; i++) {
      const one = new THREE.Group();
      // state.colors (stills only): one resin per chaise, for colorway lineups.
      const mat = state.colors ? resinMat.clone() : resinMat;
      if (state.colors) mat.color.set(RESIN.find(r => r[0] === state.colors[i % state.colors.length])[1]);
      const body = new THREE.Mesh(G.body, mat); body.castShadow = body.receiveShadow = true; one.add(body);
      if (G.ped) { const p = new THREE.Mesh(G.ped, mat); p.castShadow = p.receiveShadow = true; one.add(p); }
      const fab = FABRIC.find(f => f[0] === state.fabric);
      if (fab && fab[1]) {
        // Sit the pillow on the backrest, a third of the way down from the top edge.
        const pts = G.top, i0 = Math.round(pts.length * (state.model === 'deep' ? 0.075 : 0.07));
        const a = pts[i0 - 4], b = pts[i0 + 4], c = pts[i0];
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const pil = new THREE.Mesh(pillowGeo, fabricMat);
        pil.position.set(c.x - m.L / 2, c.y, 0); pil.rotation.z = ang; pil.castShadow = true;
        one.add(pil);
      }
      one.position.z = (i - (state.count - 1) / 2) * (state.gap || gap);
      if (state.stagger) one.position.x = (i - (state.count - 1) / 2) * state.stagger;
      pieces.add(one);
    }
    resinMat.color.set(RESIN.find(r => r[0] === state.resin)[1]);
    const fab = FABRIC.find(f => f[0] === state.fabric); if (fab && fab[1]) fabricMat.color.set(fab[1]);

    env.clear();
    if (still) { env.add(shadowOnly); }
    else if (state.scene === 'pool') {
      // The chaise stands on the shelf floor (y = 0); water rises to the chosen depth.
      const d = state.depth;
      water.position.y = d; water.visible = d > 0;
      shelf.position.y = 0;
      deck.position.set(-35 - m.L / 2 - 110 + 20, d + 6 - 4, 0);
      backDeck.position.set(150, d + 6 - 4, -100 - 110);
      env.add(shelf, poolFloor, water, deck, backDeck);
      scene.background = new THREE.Color('#DCEFF3');
    } else {
      env.add(dry);
      scene.background = new THREE.Color('#EFE7DA');
    }
    updateFit();
  }

  // ---------- UI ----------
  const ui = root.querySelector('.m3d-ui');
  const fitEl = root.querySelector('.m3d-fit');
  const specEl = root.querySelector('.m3d-spec');
  function updateFit() {
    const m = MODELS[state.model];
    if (specEl) specEl.innerHTML = `<b>${m.name}</b> · ${m.L} × 23 × ${m.H} in · for ${m.water[0]}–${m.water[1]} in of water`;
    if (!fitEl) return;
    if (state.scene !== 'pool') { fitEl.className = 'm3d-fit ok'; fitEl.textContent = 'On the deck: both models work out of the water, too.'; return; }
    const d = state.depth, [lo, hi] = m.water;
    if (d >= lo && d <= hi) { fitEl.className = 'm3d-fit ok'; fitEl.textContent = `Right fit: ${d} in of water is within the ${m.name}'s ${lo}–${hi} in range.`; }
    else {
      const other = state.model === 'standard' ? 'deep' : 'standard';
      fitEl.className = 'm3d-fit warn';
      fitEl.innerHTML = `${d} in is outside the ${m.name}'s ${lo}–${hi} in range. <button type="button" data-switch="${other}">Switch to the ${MODELS[other].name}</button>`;
      fitEl.querySelector('button').onclick = () => { state.model = other; sync(); build(); };
    }
  }
  function sync() {
    if (!ui) return;
    ui.querySelectorAll('[data-k]').forEach(b => {
      const on = String(state[b.dataset.k]) === b.dataset.v;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
    const r = ui.querySelector('input[type=range]'); if (r) { r.value = state.depth; ui.querySelector('.m3d-depth').textContent = state.depth + ' in'; r.disabled = state.scene !== 'pool'; }
    const rn = ui.querySelector('.m3d-resin-name'); if (rn) rn.textContent = state.resin;
    const fn = ui.querySelector('.m3d-fabric-name'); if (fn) fn.textContent = state.fabric === 'None' ? 'No pillow' : state.fabric;
  }
  function setSpin(v) { state.spin = v; if (controls) controls.autoRotate = v; sync(); }
  if (ui) {
    ui.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k, v = b.dataset.v;
      if (k === 'view') return setView(v);
      if (k === 'spin') return setSpin(v === 'true');
      state[k] = k === 'count' ? +v : v;
      if (k === 'model') state.depth = MODELS[v].water[0] + (v === 'deep' ? 2 : 4);
      sync(); build();
    });
    const r = ui.querySelector('input[type=range]');
    if (r) r.addEventListener('input', () => { state.depth = +r.value; sync(); build(); });
  }
  function setView(v) {
    const t = new THREE.Vector3(0, MODELS[state.model].H * 0.4, 0);
    const p = { three: [95, 70, 120], side: [0, 18, 190], top: [0, 230, 1] }[v];
    if (controls) { controls.target.copy(t); }
    camera.position.set(...p); camera.lookAt(t);
    setSpin(false);
  }

  function resize() {
    const w = view.clientWidth || 800, h = view.clientHeight || 500;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  build(); sync(); resize();
  if (still) {
    const c = opts.camera || {};
    camera.fov = c.fov || 32; camera.position.set(...(c.pos || [95, 70, 120]));
    camera.lookAt(...(c.target || [0, 10, 0])); camera.updateProjectionMatrix();
    if (c.sun) sun.position.set(...c.sun);
    if (opts.rotY) pieces.rotation.y = opts.rotY;
    if (opts.offset) pieces.position.set(...opts.offset);
    if (opts.clipY != null) { renderer.localClippingEnabled = true; renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -opts.clipY)]; shadowOnly.visible = false; }
    if (opts.shadowOnly) { resinMat.colorWrite = false; fabricMat.colorWrite = false; resinMat.depthWrite = false; }
    shadowOnly.material.opacity = opts.shadowOpacity ?? 0.28;
    renderer.render(scene, camera);
    return { renderer, scene, camera };
  }
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(view);
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(view);
  renderer.setAnimationLoop(() => { if (!visible) return; controls.update(); renderer.render(scene, camera); });
  root.classList.add('ready');
  return { state, build };
}

export const OPTIONS = { MODELS, RESIN, FABRIC };

// Auto-mount every configurator on the page.
document.querySelectorAll('.m3d[data-auto]').forEach(el => {
  try { mount(el); }
  catch (e) { el.classList.add('no-webgl'); console.warn(e); }
});
