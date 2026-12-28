// For longer widescreen films: chapters that are built only when needed, title cards, side panels and comparison tables.
import {W, H, WIDE, clamp, smooth, easeOut, seg} from './kit.js';
// chapters(stage, [{at: 0, make: () => (t, since) => {...draw...}}, ...])  -> draw(t)
// make() runs once, the first time a machine reaches that chapter, so 20 chapters don't slow down every machine.
// Each change dips through black for `fade` seconds either side; fade: 0 on a chapter cuts straight to it.
export function chapters(stage, list, end, fade = .22) {
  const made = new Map();
  return t => {
    let i = 0; while (i + 1 < list.length && t >= list[i + 1].at - 1e-6) i++;
    const c = list[i], n = list[i + 1]; if (!made.has(i)) made.set(i, c.make()); made.get(i)(t, t - c.at);
    const fin = i ? c.fade ?? fade : 0, fout = n ? n.fade ?? fade : 0;
    const k = Math.max(fin ? 1 - seg(t, c.at, c.at + fin) : 0, fout ? seg(t, n.at - fout, n.at) : 0);
    if (k > 0) { const g = stage.g; g.save(); g.fillStyle = `rgba(4,6,10,${k})`; g.fillRect(0, 0, W, H); g.restore(); }
  };
}
// Slides the picture sideways so the subject leaves room for a panel. x = .22 moves it right by 22% of the width, -.22 left.
export const aside = (cam, x) => { if (Math.abs(x) < 1e-4) { if (cam.view) cam.clearViewOffset(); } else cam.setViewOffset(W, H, -x * W, 0, W, H); cam.updateProjectionMatrix(); };
// 0 -> 1 -> 0 between a and b, for fading words in and out
export const during = (t, a, b, d = .3) => smooth(Math.min(seg(t, a, a + d), 1 - seg(t, b - d, b)));

export function cards(g) {
  const F = (n, w = 800) => `${w} ${n}px "Inter Display"`, A = n => `400 ${n}px "Archivo Black"`, OR = '#ff7a1f';
  const fit = (txt, font, size, max) => { g.font = font(size); const w = g.measureText(txt).width; if (w > max) g.font = font(size * max / w); };
  const wrap = (txt, max) => { const out = ['']; for (const w of txt.split(' ')) { const s = out[out.length - 1], n = s ? s + ' ' + w : w; if (s && g.measureText(n).width > max) out.push(w); else out[out.length - 1] = n; } return out; };
  const start = a => { g.save(); g.globalAlpha = a; g.textBaseline = 'middle'; g.textAlign = 'left'; };
  const plate = (x, y, w, h, r = 30, c = 'rgba(6,8,12,.74)') => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  // chapter title, bottom left, over the opening shot. k runs 0 to 1 as it arrives.
  const title = (small, big, k, o = {}) => { const {a = 1, x = W * .06, y = H * (WIDE ? .72 : .5)} = o; if (a <= 0 || k <= 0) return; const e = easeOut(clamp(k)); start(a * clamp(k * 2)); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; g.fillStyle = OR; g.fillRect(x, y - 64, 120 * e, 8); g.font = F(34); g.letterSpacing = '3px'; g.fillText(small, x, y - 22); g.letterSpacing = '0px'; fit(big, A, 96, W * .88); g.fillStyle = '#fff'; g.fillText(big, x + (1 - e) * -40, y + 52); g.restore(); };
  // a list beside the picture. shown can be a fraction: 2.5 = two lines in, the third half way.
  const panel = (head, items, shown, o = {}) => {
    const {a = 1, w = W * (WIDE ? .36 : .84), x = W * .05, y = H * .16, size = 40} = o; if (a <= 0) return; start(a); g.font = F(size, 700);
    const L = items.map(t => wrap(t, w - 130)), lh = size * 1.3, gap = size * .7, h = 150 + L.reduce((s, l) => s + l.length * lh + gap, 0);
    plate(x, y, w, h); fit(head, A, 48, w - 80); g.fillStyle = OR; g.fillText(head, x + 40, y + 66); g.font = F(size, 700); let q = y + 128 + lh / 2;
    L.forEach((l, i) => { const k = smooth(clamp(shown - i)); g.globalAlpha = a * k; g.fillStyle = OR; g.beginPath(); g.arc(x + 54, q, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; l.forEach((s, j) => g.fillText(s, x + 86 - (1 - k) * 24, q + j * lh)); q += l.length * lh + gap; }); g.restore();
  };
  // a table: cols = ['', 'A', 'B'], rows = [['Size', 'big', 'small'], ...]. shown reveals rows; hot = column to light up.
  const compare = (cols, rows, shown, o = {}) => {
    const {a = 1, x = W * .08, w = W * .84, y = H * .14, size = 38, hot = -1} = o; if (a <= 0) return; start(a); const n = cols.length, first = w * (n > 3 ? .2 : .26), cw = (w - first) / (n - 1), cx = i => i ? x + first + cw * (i - .5) : x + 40;
    g.font = F(size, 700); const cells = rows.map(r => r.map((t, i) => wrap(t, (i ? cw : first) - 50))), lh = size * 1.25, hs = cells.map(r => Math.max(...r.map(c => c.length)) * lh + size * .9), hh = 110;
    plate(x, y, w, hh + hs.reduce((p, q) => p + q, 0) + 16); if (hot > 0) plate(x + first + cw * (hot - 1) + 8, y + 10, cw - 16, hh + hs.reduce((p, q) => p + q, 0) - 4, 22, 'rgba(255,122,31,.24)');
    cols.forEach((c, i) => { g.textAlign = i ? 'center' : 'left'; fit(c, A, 46, (i ? cw : first) - 40); g.fillStyle = OR; g.fillText(c, cx(i), y + hh / 2 + 4); }); let q = y + hh;
    cells.forEach((r, k) => { const s = smooth(clamp(shown - k)); g.globalAlpha = a * s; g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 30, q, w - 60, 2); r.forEach((c, i) => { g.font = F(size, i ? 700 : 800); g.textAlign = i ? 'center' : 'left'; g.fillStyle = i ? '#fff' : 'rgba(255,255,255,.72)'; c.forEach((l, j) => g.fillText(l, cx(i), q + hs[k] / 2 + (j - (c.length - 1) / 2) * lh)); }); q += hs[k]; }); g.restore();
  };
  return {title, panel, compare};
}
