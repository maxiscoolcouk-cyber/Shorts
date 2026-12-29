// Render kit: reusable pieces for code-drawn 3D video: upright 1080x1920, or 1920x1080 when tl.json has "format": "wide"
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {THREE, RoundedBoxGeometry};
export const WIDE = window.TL?.format === 'wide', W = WIDE ? 1920 : 1080, H = WIDE ? 1080 : 1920;
const BW = W / 4, BH = H / 4; // the glow is drawn at a quarter of the size
export const ORANGE = 0xff6a13, INK = '#0a0d12';

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = t => t * t * (3 - 2 * t);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeIn = t => t * t * t;
export const backOut = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- textures (all drawn in code, nothing downloaded) ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export function concreteTex(base = [104, 110, 118], seed = 3, rx = 1, ry = 1, lines = true) {
  const [c, g] = cv(1024, 1024), r = rng(seed); g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { const x = r() * 1024, y = r() * 1024, R = 40 + r() * 190, a = .05 * r(); const gr = g.createRadialGradient(x, y, 0, x, y, R); const k = r() < .5 ? '0,0,0' : '255,255,255'; gr.addColorStop(0, `rgba(${k},${a})`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .6 ? '0,0,0' : '255,255,255'},${r() * .12})`; const s = 1 + r() * 2.2; g.fillRect(r() * 1024, r() * 1024, s, s); }
  if (lines) { for (let k = 0; k < 4; k++) { const y = k * 256; g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, y, 1024, 4); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, y + 4, 1024, 3); for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(128 + j * 256, y + 128, 9, 0, 7); g.fillStyle = 'rgba(0,0,0,.42)'; g.fill(); } } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, 4, 1024); }
  for (let i = 0; i < 14; i++) { const x = r() * 1024, w = 6 + r() * 26, h = 200 + r() * 700; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(20,16,10,.16)'); gr.addColorStop(1, 'rgba(20,16,10,0)'); g.fillStyle = gr; g.fillRect(x, r() * 300, w, h); }
  return tex(c, rx, ry);
}
export function brushedTex(seed = 5, vertical = true, rx = 1, ry = 1) {
  const [c, g] = cv(512, 512), r = rng(seed); g.fillStyle = '#8d8d8d'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const v = 90 + r() * 120 | 0; g.fillStyle = `rgba(${v},${v},${v},.22)`; if (vertical) g.fillRect(r() * 512, 0, 1, 512); else g.fillRect(0, r() * 512, 512, 1); }
  return tex(c, rx, ry, false);
}
export function ropeTex(repeatY) {
  const [c, g] = cv(64, 64); g.fillStyle = '#bfc5cc'; g.fillRect(0, 0, 64, 64);
  for (let k = -2; k < 4; k++) { const x = k * 32; const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, 'rgba(10,12,16,.95)'); gr.addColorStop(.3, 'rgba(120,126,134,0)'); gr.addColorStop(.7, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(10,12,16,.95)'); g.save(); g.transform(1, 0, -.5, 1, 0, 0); g.fillStyle = gr; g.fillRect(x, 0, 32, 64); g.restore(); g.save(); g.transform(1, 0, -.5, 1, 64, 0); g.restore(); }
  return tex(c, 2, repeatY);
}
export function ropeTubeTex(repeatLen) { const t = ropeTex(1), s = t.image, [c, g] = cv(64, 64); g.transform(0, 1, 1, 0, 0, 0); g.drawImage(s, 0, 0); return tex(c, repeatLen, 2); }
export function textTex(txt, o = {}) {
  const w = o.w || 512, h = o.h || 512, [c, g] = cv(w, h); if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = o.color || '#fff'; g.font = o.font || `900 ${o.size || 300}px "Archivo Black"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + (o.dy || 0));
  if (o.wear) { const r = rng(o.wear); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * .7})`; const s = r() * 7; g.fillRect(r() * w, r() * h, s, s); } }
  return tex(c);
}
export function hazardTex(rx = 1, ry = 1, a = '#ff8a1c', b = '#16181c') { const [c, g] = cv(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 128, 256); g.lineTo(i * 128 + 64, 256); g.lineTo(i * 128 + 320, 0); g.lineTo(i * 128 + 256, 0); g.fill(); } return tex(c, rx, ry); }
export function checkerPlateTex(rx, ry) { const [c, g] = cv(256, 256); g.fillStyle = '#6a6f76'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#a9afb7'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate(x * 64 + 32, y * 64 + 32); g.rotate(((x + y) % 2 ? 1 : -1) * Math.PI / 4); g.beginPath(); g.ellipse(0, 0, 22, 6, 0, 0, 7); g.fill(); g.restore(); } return tex(c, rx, ry); }
export function targetTex() { const [c, g] = cv(256, 256); g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#14161a'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 108, 0, Math.PI / 2); g.fill(); g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 108, Math.PI, Math.PI * 1.5); g.fill(); g.lineWidth = 12; g.strokeStyle = '#14161a'; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); return tex(c); }

// ---------- materials ----------
export const mats = {};
export function initMats() {
  const S = (o) => new THREE.MeshStandardMaterial(o), b1 = brushedTex(5), b2 = brushedTex(8, false);
  Object.assign(mats, {
    steel: S({color: 0xb9c0c8, metalness: 1, roughness: .34, roughnessMap: b1, bumpMap: b1, bumpScale: .25}),
    darkSteel: S({color: 0x4a515b, metalness: .9, roughness: .5, roughnessMap: b2}),
    black: S({color: 0x15181d, metalness: .35, roughness: .55}),
    panel: S({color: 0xc9b292, metalness: .85, roughness: .42, roughnessMap: b1, bumpMap: b1, bumpScale: .2}),
    orange: S({color: 0xff5a08, metalness: .25, roughness: .38}),
    orangeMetal: S({color: 0xff6410, metalness: .75, roughness: .36, roughnessMap: b2}),
    yellow: S({color: 0xffb21a, metalness: .15, roughness: .45}),
    brass: S({color: 0xd6a350, metalness: 1, roughness: .28}),
    white: S({color: 0xf2efe8, metalness: 0, roughness: .6}),
    dummy: S({color: 0xff7d0a, metalness: 0, roughness: .46}),
    dummyDark: S({color: 0x23272e, metalness: .1, roughness: .55}),
    glow: new THREE.MeshBasicMaterial({color: 0xfff0d6}), glowCool: new THREE.MeshBasicMaterial({color: 0xbfe3ff}), glowRed: new THREE.MeshBasicMaterial({color: 0xff3a1a}),
  });
}
export const mesh = (geo, mat, x = 0, y = 0, z = 0, par = null, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; if (par) par.add(m); return m; };
export const box = (w, h, d, mat, x, y, z, par, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, par);
export const cyl = (r1, r2, h, mat, x, y, z, par, n = 28) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, par);
// layer 1 glows; layer 2 is for see-through things (smoke, cloud, glass) that must not block the glow
export const soft = m => { m.layers.set(2); m.castShadow = m.receiveShadow = false; return m; };
export const bloomOn = m => { m.layers.enable(1); m.userData.bloom = true; m.castShadow = false; return m; };

// ---------- the crash-test dummy ("Spare"): original character, posed by joint angles ----------
export function makeDummy() {
  const g = new THREE.Group(), M = mats, J = {}; const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), m);
  const add = (p, m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  const T = new THREE.MeshStandardMaterial({map: targetTex(), roughness: .5, transparent: true, polygonOffset: true, polygonOffsetFactor: -2});
  const disc = (p, r, x, y, z, ry = 0, rx = 0) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 32), T); d.position.set(x, y, z); d.rotation.set(rx, ry, 0); p.add(d); return d; };
  J.hips = grp(g, 0, .8, 0); add(J.hips, new THREE.Mesh(new RoundedBoxGeometry(.3, .17, .2, 5, .07), M.dummyDark), 0, 0, 0);
  J.spine = grp(J.hips, 0, .07, 0);
  add(J.spine, new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .12, 24), M.dummyDark), 0, .06, 0);
  add(J.spine, new THREE.Mesh(new RoundedBoxGeometry(.38, .4, .24, 6, .1), M.dummy), 0, .3, 0); disc(J.spine, .085, 0, .32, .1235);
  J.neck = grp(J.spine, 0, .5, 0); add(J.neck, new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .1, 20), M.dummyDark), 0, .04, 0);
  J.head = grp(J.neck, 0, .09, 0); const hd = add(J.head, new THREE.Mesh(new THREE.SphereGeometry(.15, 40, 32), M.dummy), 0, .13, 0); hd.scale.set(.92, 1.12, 1);
  add(J.head, new THREE.Mesh(new THREE.TorusGeometry(.139, .012, 10, 48), M.dummyDark), 0, .2, 0).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const e = add(J.head, new THREE.Mesh(new THREE.SphereGeometry(.021, 16, 12), new THREE.MeshStandardMaterial({color: 0x08090b, roughness: .15})), s * .055, .135, .141); e.scale.set(1, 1.35, .5); J['eye' + (s < 0 ? 'L' : 'R')] = e; disc(J.head, .055, s * .1395, .13, 0, s * Math.PI / 2); }
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const sh = J['sh' + n] = grp(J.spine, s * .235, .43, 0); add(sh, new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 18), M.dummyDark), 0, 0, 0); add(sh, cap(.05, .17, M.dummy), 0, -.15, 0);
    const el = J['el' + n] = grp(sh, 0, -.29, 0); add(el, new THREE.Mesh(new THREE.SphereGeometry(.052, 20, 16), M.dummyDark), 0, 0, 0); add(el, cap(.043, .16, M.dummy), 0, -.13, 0);
    const ha = J['ha' + n] = grp(el, 0, -.27, 0); add(ha, new THREE.Mesh(new RoundedBoxGeometry(.075, .1, .06, 4, .025), M.dummyDark), 0, -.03, 0); const th = J['th' + n] = grp(ha, -s * .03, -.01, .02); add(th, cap(.017, .045, M.dummyDark), 0, -.03, .01);
    const hp = J['hp' + n] = grp(J.hips, s * .09, -.05, 0); add(hp, new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 18), M.dummyDark), 0, 0, 0); add(hp, cap(.065, .2, M.dummy), 0, -.19, 0);
    const kn = J['kn' + n] = grp(hp, 0, -.36, 0); add(kn, new THREE.Mesh(new THREE.SphereGeometry(.06, 20, 16), M.dummyDark), 0, 0, 0); disc(kn, .034, 0, 0, .061); add(kn, cap(.05, .2, M.dummy), 0, -.17, 0);
    const an = J['an' + n] = grp(kn, 0, -.33, 0); add(an, new THREE.Mesh(new RoundedBoxGeometry(.1, .075, .22, 4, .03), M.dummyDark), 0, -.022, .045);
  }
  g.userData.J = J; return g;
}
export const POSES = {
  stand: {hipsY: .8, spine: [0, 0, 0], neck: [0, 0, 0], shL: [0, 0, -.12], shR: [0, 0, .12], elL: [-.15, 0, 0], elR: [-.15, 0, 0], hpL: [0, 0, 0], hpR: [0, 0, 0], knL: [0, 0, 0], knR: [0, 0, 0], anL: [0, 0, 0], anR: [0, 0, 0], thR: [0, 0, 0]},
  lookUp: {spine: [-.1, 0, 0], neck: [-.75, 0, 0], shL: [.1, 0, -.2], shR: [.1, 0, .2], elL: [-.3, 0, 0], elR: [-.3, 0, 0]},
  shrug: {spine: [0, 0, 0], neck: [0, 0, .16], shL: [-.35, 0, -.5], shR: [-.35, 0, .5], elL: [-1.35, 0, -.7], elR: [-1.35, 0, .7]},
  brace: {hipsY: .74, spine: [.05, 0, 0], neck: [-.6, 0, 0], shL: [.05, 0, -1.15], shR: [.05, 0, 1.15], elL: [-.2, 0, -.25], elR: [-.2, 0, .25], hpL: [-.35, 0, -.25], hpR: [-.35, 0, .25], knL: [.65, 0, 0], knR: [.65, 0, 0], anL: [-.3, 0, 0], anR: [-.3, 0, 0]},
  floaty: {spine: [-.18, 0, .06], neck: [.2, .1, 0], shL: [-.7, 0, -1.55], shR: [-.35, 0, 1.75], elL: [-.7, 0, 0], elR: [-.5, 0, 0], hpL: [-.75, 0, -.22], hpR: [-.15, 0, .3], knL: [1.05, 0, 0], knR: [.7, 0, 0], anL: [.35, 0, 0], anR: [.45, 0, 0]},
  crouch: {hipsY: .5, spine: [.5, 0, 0], neck: [-.1, 0, 0], shL: [-.6, 0, -.6], shR: [-.6, 0, .6], elL: [-.5, 0, 0], elR: [-.5, 0, 0], hpL: [-1.15, 0, -.2], hpR: [-1.15, 0, .2], knL: [1.75, 0, 0], knR: [1.75, 0, 0], anL: [-.6, 0, 0], anR: [-.6, 0, 0]},
  thumb: {spine: [0, -.12, 0], neck: [.04, .1, .06], shL: [0, 0, -.12], shR: [-1.15, 0, .28], elL: [-.15, 0, 0], elR: [-1.0, 0, 0], thR: [2.7, 0, 0]},
};
for (const k in POSES) POSES[k] = {...POSES.stand, ...POSES[k]};
export function pose(d, a, b, t) { const A = POSES[a], B = POSES[b], J = d.userData.J; for (const k in A) { if (k === 'hipsY') J.hips.position.y = lerp(A[k], B[k], t); else J[k].rotation.set(lerp(A[k][0], B[k][0], t), lerp(A[k][1], B[k][1], t), lerp(A[k][2], B[k][2], t)); } }

// ---------- sparks: closed-form particles so any frame can be drawn on its own ----------
export class Sparks {
  constructor(scene, n = 260, seed = 1, size = .012) { this.n = n; const r = rng(seed); this.p = Array.from({length: n}, () => [r(), r(), r(), r(), r()]); this.m = bloomOn(new THREE.InstancedMesh(new THREE.BoxGeometry(size, 1, size), new THREE.MeshBasicMaterial({color: 0xffc56b}), n)); this.m.frustumCulled = false; this.m.receiveShadow = false; for (let i = 0; i < n; i++) this.m.setColorAt(i, new THREE.Color().setHSL(.055 + .07 * this.p[i][4], 1, .55 + .35 * this.p[i][3])); scene.add(this.m); this.o = new THREE.Object3D(); }
  hide() { this.m.visible = false; }
  // burst at time t0; or a stream when dur > 0
  draw(t, t0, origin, o = {}) { const {speed = 4, g = 9.8, life = .6, until = null, dir = null, spread = 1, len = .05, floor = -1e9} = o; let any = false; for (let i = 0; i < this.n; i++) { const [a, b, c, d, e] = this.p[i]; const lf = life * (.45 + .75 * e); let age = t - t0; if (until !== null) { const per = life * 1.5, s = t - t0 - d * per; if (s < 0) age = -1; else { age = s % per; if (t - age > until) age = -1; } } const O = this.o; if (age < 0 || age > lf) { O.scale.set(0, 0, 0); O.position.set(0, -999, 0); } else { any = true; const th = a * 6.283, z = b * 2 - 1, s = Math.sqrt(1 - z * z); let vx = s * Math.cos(th), vy = z, vz = s * Math.sin(th); if (dir) { vx = dir.x + vx * spread; vy = dir.y + vy * spread; vz = dir.z + vz * spread; } const sp = speed * (.35 + .9 * c); vx *= sp; vy *= sp; vz *= sp; const X = origin.x + vx * age, Y = Math.max(floor, origin.y + vy * age - .5 * g * age * age), Z = origin.z + vz * age; const V = v3(vx, vy - g * age, vz); const L = V.length(); O.position.set(X, Y, Z); O.quaternion.setFromUnitVectors(v3(0, 1, 0), V.normalize()); const k = 1 - age / lf; O.scale.set(k, len * (.3 + L * .16) * (.4 + .6 * k), k); } O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); } this.m.instanceMatrix.needsUpdate = true; this.m.visible = any; }
}

// ---------- stage: renderer, bloom, vignette, captions ----------
export class Stage {
  constructor() {
    this.gl = document.createElement('canvas'); 
    this.r = new THREE.WebGLRenderer({canvas: this.gl, antialias: true, preserveDrawingBuffer: true}); this.r.setPixelRatio(1); const LOW = location.search.includes('low'); this.r.setSize(LOW ? W / 3 : W, LOW ? H / 3 : H, false);
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12; this.r.autoClear = false;
    const pm = new THREE.PMREMGenerator(this.r); this.env = pm.fromScene(new RoomEnvironment(), .03).texture;
    this.rt = new THREE.WebGLRenderTarget(BW, BH); this.buf = new Uint8Array(BW * BH * 4); [this.bc, this.bg] = cv(BW, BH); this.black = new THREE.MeshBasicMaterial({color: 0x000000, side: THREE.DoubleSide});
    this.out = document.getElementById('out'); if (this.out.width !== W) this.out.width = W; if (this.out.height !== H) this.out.height = H; this.g = this.out.getContext('2d'); initMats();
  }
  scene(bg = 0x070a10, fog = [8, 22], env = .42) { const s = new THREE.Scene(); s.background = new THREE.Color(bg); if (fog) s.fog = new THREE.Fog(bg, fog[0], fog[1]); s.environment = this.env; s.environmentIntensity = env; return s; }
  draw(scene, cam, o = {}) {
    const r = this.r, g = this.g; cam.layers.set(0); cam.layers.enable(1); cam.layers.enable(2); r.setRenderTarget(null); r.clear(); r.render(scene, cam);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none'; g.drawImage(this.gl, 0, 0, W, H);
    let lit = false; if ((o.bloom ?? 1) > 0) (function look(x) { if (lit || !x.visible) return; if (x.userData.bloom || (x.layers.mask & 3) === 2) { lit = true; return; } for (const c of x.children) look(c); })(scene);
    if (lit) {
    const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping;
    const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; scene.overrideMaterial = this.black; cam.layers.set(0); r.render(scene, cam); scene.overrideMaterial = null; cam.layers.set(1); r.render(scene, cam);
    r.readRenderTargetPixels(this.rt, 0, 0, BW, BH, this.buf); r.setRenderTarget(null); r.toneMapping = tm; r.shadowMap.autoUpdate = sm; scene.background = bg; scene.fog = fog;
    const im = this.bg.createImageData(BW, BH), d = im.data, b = this.buf; for (let y = 0, R = BW * 4; y < BH; y++) { const s = (BH - 1 - y) * R, q = y * R; for (let x = 0; x < R; x++) d[q + x] = b[s + x]; } this.bg.putImageData(im, 0, 0);
    if (!this.tc) [this.tc, this.tg] = cv(BW, BH); const tg = this.tg, k = o.bloom ?? 1; tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.filter = 'none'; tg.fillStyle = '#000'; tg.fillRect(0, 0, BW, BH); tg.globalCompositeOperation = 'lighter'; for (const [bl, a] of [[1.75, .75], [6.5, .55], [20, .35]]) { tg.filter = `blur(${bl}px)`; tg.globalAlpha = a * k; tg.drawImage(this.bc, 0, 0); }
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium'; g.globalAlpha = 1; g.drawImage(this.tc, 0, 0, W, H);
    }
    g.globalCompositeOperation = 'source-over'; if (!this.vig) { const m = Math.max(W, H), v = g.createRadialGradient(W / 2, H * .46, m * .28, W / 2, H * .5, m * .66); v.addColorStop(0, 'rgba(4,6,10,0)'); v.addColorStop(1, 'rgba(4,6,10,.62)'); this.vig = v; } g.fillStyle = this.vig; g.fillRect(0, 0, W, H);
    if (o.flash) { g.fillStyle = `rgba(255,244,226,${o.flash})`; g.fillRect(0, 0, W, H); }
  }
  // word-chunk captions: chunks = [{t0,t1,text,hot:[words]}]
  captions(t, chunks, y = WIDE ? 984 : 1352) { const z = WIDE ? .6 : 1, max = WIDE ? 2300 : 930; const c = chunks.find(c => t >= c.t0 && t < c.t1); if (!c) return; const g = this.g; const p = c.t0 === 0 ? 1 : clamp((t - c.t0) / .1), s = lerp(.82, 1, backOut(p)); g.save(); g.translate(W / 2, y); g.scale(s * z, s * z); g.font = '400 92px "Archivo Black"'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const words = c.text.split(' '), sp = 26; let ws = words.map(w => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1); if (tot > max) { const k = max / tot; g.scale(k, k); } let x = -tot / 2; g.textAlign = 'left'; for (let i = 0; i < words.length; i++) { g.lineWidth = 22; g.strokeStyle = 'rgba(6,8,12,.92)'; g.strokeText(words[i], x, 0); x += ws[i] + sp; } x = -tot / 2; for (let i = 0; i < words.length; i++) { const hot = (c.hot || []).includes(words[i].replace(/[^\w']/g, '').toLowerCase()); g.fillStyle = hot ? '#ff7a1f' : '#ffffff'; g.fillText(words[i], x, 0); x += ws[i] + sp; } g.restore(); }
}
