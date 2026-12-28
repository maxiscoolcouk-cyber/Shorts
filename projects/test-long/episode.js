// Exercises the widescreen kit: chapters, title card, side panel, comparison table, gauges, labels and captions.
import {THREE, W, H, WIDE, clamp, lerp, seg, smooth, v3, makeDummy, pose, box, mats as M, bloomOn, Sparks, Stage} from './kit.js';
import {hud, look, project} from './hud.js';
import {chapters, aside, during, cards} from './long.js';
const S = new Stage(), T = window.TL, h = hud(S.g), c = cards(S.g);
function studio(glow) {
  const s = S.scene(0x0a0f17, [9, 24], .5), cam = new THREE.PerspectiveCamera(30, W / H, .05, 60), key = new THREE.DirectionalLight(0xfff0dc, 3);
  key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); s.add(key, new THREE.HemisphereLight(0x9fc4ff, 0x1a120a, .5));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({color: 0x26303c, roughness: .7})); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
  const ring = bloomOn(new THREE.Mesh(new THREE.TorusGeometry(1.15, .025, 16, 120), new THREE.MeshBasicMaterial({color: glow}))); ring.position.set(0, 1.15, -.7); s.add(ring);
  const d = makeDummy(); s.add(d); return {s, cam, d, ring};
}
const draw = chapters(S, [
  {at: 0, make: () => { const {s, cam, d} = studio(0xff7a1f), sp = new Sparks(s, 160, 4); return t => {
    const a = -.5 + t * .08; pose(d, 'stand', 'thumb', smooth(seg(t, 2, 2.6))); aside(cam, .2); sp.draw(t, .1, v3(0, 2.3, -.7), {speed: 3, life: 1.2});
    look(cam, v3(Math.sin(a) * 5.2, 1.3, Math.cos(a) * 5.2), v3(0, 1.05, 0)); S.draw(s, cam); c.title('CHAPTER 1', 'Going widescreen', seg(t, .15, .8), {a: 1 - seg(t, T.c2 - .5, T.c2 - .2)}); }; }},
  {at: T.c2, make: () => { const {s, cam, d} = studio(0x3ca0ff); return (t, u) => {
    aside(cam, .2 * smooth(seg(t, T.slide, T.slide + .8))); d.rotation.y = -.25; pose(d, 'stand', 'shrug', during(t, T.slide, T.one));
    look(cam, v3(0, 1.3, 5.6 - u * .08), v3(0, 1.05, 0)); S.draw(s, cam);
    h.tag('SPARE', project(v3(.1, 1.72, .1), cam), [W * .87, H * .2], {a: during(t, T.one, T.c3 - .2)});
    c.panel('ON SCREEN', ['The subject moves aside', 'Lines arrive with the voice', 'Long lines wrap by themselves so nothing runs off the panel'], seg(t, T.room, T.room + .3) + seg(t, T.one, T.one + .3) + seg(t, T.voice, T.voice + .3), {a: seg(t, T.slide + .3, T.slide + .7)}); }; }},
  {at: T.c3, make: () => { const {s, cam, d, ring} = studio(0xff7a1f); d.visible = false; ring.visible = false; return (t, u) => {
    look(cam, v3(1 + u * .1, 1.6, 7.5), v3(0, 1.4, 0)); S.draw(s, cam);
    c.compare(['', 'Upright', 'Widescreen'], [['Size', '1080 x 1920', '1920 x 1080'], ['Used for', 'Shorts', 'Long videos'], ['Captions', 'Large, a few words', 'Smaller, near the bottom edge']], (t - T.two) * 2.2 + .3, {a: seg(t, T.c3 + .2, T.c3 + .5), hot: t > T.light ? 2 : -1}); }; }},
], T.end);
window.shot = (time, q = .92) => { const t = time % T.loop; draw(t); S.captions(t, T.chunks); return S.out.toDataURL('image/jpeg', q); };
window.ready = true;
