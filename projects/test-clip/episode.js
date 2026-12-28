// Five seconds that exercise the renderer: host, shadows, glow, smoke-free sparks, both fonts.
import {THREE, W, H, clamp, smooth, v3, makeDummy, pose, box, bloomOn, Sparks, Stage} from './kit.js';
import {hud, look} from './hud.js';
const S = new Stage(), T = window.TL, h = hud(S.g), s = S.scene(0x0a0f17, [8, 22], .5), cam = new THREE.PerspectiveCamera(36, W / H, .05, 60);
const key = new THREE.DirectionalLight(0xfff0dc, 3); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); s.add(key, new THREE.HemisphereLight(0x9fc4ff, 0x1a120a, .5));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({color: 0x26303c, roughness: .7})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
const d = makeDummy(); s.add(d); const ring = bloomOn(new THREE.Mesh(new THREE.TorusGeometry(1.15, .025, 16, 120), new THREE.MeshBasicMaterial({color: 0xff7a1f}))); ring.position.set(0, 1, -.6); s.add(ring);
const sp = new Sparks(s, 160, 4);
window.shot = (t, q = .92) => {
  pose(d, 'stand', 'thumb', smooth(clamp((t - 1.4) / .5))); d.rotation.y = Math.sin(t * 1.3) * .35; ring.scale.setScalar(1 + .06 * Math.sin(t * 6));
  sp.draw(t, T.spark, v3(0, 2.15, -.6), {speed: 3, life: 1});
  const a = -.5 + t * .2; look(cam, v3(Math.sin(a) * 4.6, 1.35, Math.cos(a) * 4.6), v3(0, .95, 0)); S.draw(s, cam);
  h.meter('RENDER TEST', t / T.end, {right: `${Math.round(t / T.end * 100)}%`}); S.captions(t, T.chunks); return S.out.toDataURL('image/jpeg', q);
};
window.ready = true;
