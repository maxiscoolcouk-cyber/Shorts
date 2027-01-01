// On-screen labels and gauges, plus camera helpers. const h = hud(stage.g)
import {W, H, WIDE, clamp, v3} from './kit.js';
export const project = (v, cam) => { const p = v.clone().project(cam); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; };
export const mix3 = (a, b, t) => a.clone().lerp(b, t);
export const shake = (t, amp, f = 31) => v3(Math.sin(t * f) + .6 * Math.sin(t * f * 1.7 + 1), Math.sin(t * f * 1.3 + 2) + .5 * Math.sin(t * f * 2.1), 0).multiplyScalar(amp);
export function look(cam, p, q, o = {}) { const {roll = 0, fov = null, sh = null} = o; if (fov && cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.copy(p); if (sh) cam.position.add(sh); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(sh ? q.clone().add(sh.clone().multiplyScalar(.6)) : q); cam.updateMatrixWorld(); }
export function hud(g) {
  const F = n => `800 ${n}px "Inter Display"`, BG = 'rgba(6,8,12,.66)';
  // widescreen draws gauges a little smaller, near the top; pass x (centre) and y to move one
  const Z = WIDE ? .8 : 1, S = WIDE ? 34 : 40, near = (x, y) => { if (Z !== 1) { g.translate(x, y); g.scale(Z, Z); g.translate(-x, -y); } };
  const on = a => { g.save(); g.globalAlpha = a; g.wordSpacing = '5px'; g.letterSpacing = '1px'; g.textBaseline = 'middle'; g.textAlign = 'center'; };
  const plate = (x, y, w, h, r = 34, c = BG) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const chip = (txt, y, o = {}) => { const {a = 1, size = S, x = W / 2, color = '#fff', bg = BG} = o; if (a <= 0) return; on(a); g.font = F(size); const w = g.measureText(txt).width + size * 1.6, h = size * 2; plate(x - w / 2, y - h / 2, w, h, size * .6, bg); g.fillStyle = color; g.fillText(txt, x, y + 2); g.restore(); };
  // a label with a line to the thing it names
  const tag = (txt, from, to, o = {}) => { const {a = 1, color = '#fff', size = S} = o; if (a <= 0) return; on(a); g.strokeStyle = g.fillStyle = color; g.lineWidth = 5; g.font = F(size); { const dx = from[0] - to[0], dy = from[1] - to[1], hw = g.measureText(txt).width / 2 + size * .8, hh = size, k = Math.min(hw / Math.max(1e-6, Math.abs(dx)), hh / Math.max(1e-6, Math.abs(dy))); if (k < 1) { g.beginPath(); g.moveTo(...from); g.lineTo(to[0] + dx * k, to[1] + dy * k); g.stroke(); } } g.beginPath(); g.arc(...from, 11, 0, 7); g.fill(); g.restore(); chip(txt, to[1], {x: to[0], a, size, color}); };
  // a bar that fills from 0 to 1; mark draws a line at a limit
  const meter = (label, v, o = {}) => { const {a = 1, x: cx = W / 2, y = WIDE ? 118 : 262, right = '', mark = null, color = '#ff9a3c', rightColor = 'rgba(255,255,255,.75)'} = o; if (a <= 0) return; const x = cx - 350, w = 700; on(a); near(cx, y); plate(x - 40, y - 76, w + 80, 176); g.font = F(38); g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(label, x, y - 30); g.textAlign = 'right'; g.fillStyle = rightColor; g.fillText(right, x + w, y - 30); plate(x, y + 16, w, 40, 20, 'rgba(255,255,255,.18)'); if (v > .005) plate(x, y + 16, Math.max(40, w * clamp(v)), 40, 20, color); if (mark !== null) { g.fillStyle = '#fff'; g.fillRect(x + w * mark - 4, y + 4, 8, 64); } g.restore(); };
  // a big number with a small word under it
  const count = (num, unit, o = {}) => { const {a = 1, x = W / 2, y = WIDE ? 128 : 268, size = 104, color = '#fff'} = o; if (a <= 0) return; on(a); near(x, y); g.font = F(size); g.letterSpacing = '0px'; g.fontVariantCaps = 'normal'; const w = Math.max(g.measureText(num).width, 300) + 110; plate(x - w / 2, y - 92, w, 196); g.fillStyle = color; g.fillText(num, x, y - 18); g.font = F(36); g.letterSpacing = '3px'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(unit, x, y + 62); g.restore(); };
  // n lights, some on: "2 CABLES LEFT"
  const pips = (label, onN, total, o = {}) => { const {a = 1, x: cx = W / 2, y = WIDE ? 118 : 262, pulse = 0} = o; if (a <= 0) return; const st = 80, w = Math.max(584, total * st + 104); on(a); near(cx, y); plate(cx - w / 2, y - 72, w, 172); g.font = F(40); g.fillStyle = '#fff'; g.fillText(label, cx, y - 26); for (let i = 0; i < total; i++) { const lit = i < onN, k = !lit && i === onN ? 1 + pulse * .5 : 1, x = cx + (i - (total - 1) / 2) * st; plate(x - 26 * k, y + 28, 52 * k, 34 * k, 9, lit ? '#ff7a1f' : 'rgba(255,255,255,.2)'); } g.restore(); };
  return {chip, tag, meter, count, pips};
}
