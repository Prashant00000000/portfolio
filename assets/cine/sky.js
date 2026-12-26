// What every sky needs, one copy for all scenes: the colour of glowing matter, the glow of the Milky Way, and the list of real stars.
import * as T from '../vendor/three.module.min.js';
import { blackbodyTable } from './gr.js';

const BASE = new URL('./', import.meta.url).href, half = T.HalfFloatType;
// 256 blackbody colours: rgb at brightness 1, a = ln(brightness), see gr.js
export function bbTexture() {
  const f = blackbodyTable(), h = new Uint16Array(1024); for (let i = 0; i < 1024; i++) h[i] = T.DataUtils.toHalfFloat(Math.max(-60, Math.min(60000, f[i])));
  const t = new T.DataTexture(h, 256, 1, T.RGBAFormat, half); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
// the Milky Way as a cube map: cheap to look up in any direction
export async function milkyCube(R) {
  const glow = await new Promise(r => new T.TextureLoader().load(BASE + 'milkyway.jpg', r, undefined, () => r(null))), cube = new T.WebGLCubeRenderTarget(512, { type: half, generateMipmaps: false });
  if (glow) { glow.colorSpace = T.SRGBColorSpace; glow.flipY = false; glow.wrapS = T.RepeatWrapping; glow.generateMipmaps = false; glow.minFilter = T.LinearFilter; glow.needsUpdate = true; cube.fromEquirectangularTexture(R, glow); glow.dispose(); } return cube;
}
// 14 000 real stars, brightest first: direction, and colour + brightness
export async function starList() {
  const buf = await fetch(BASE + 'stars.bin').then(r => r.arrayBuffer()), n = buf.byteLength / 8, d = new DataView(buf), order = Array.from({ length: n }, (_, i) => i).sort((a, b) => d.getUint8(b * 8 + 4) - d.getUint8(a * 8 + 4)), dir = new Float32Array(n * 3), col = new Float32Array(n * 4), { cos, sin, PI, pow } = Math;
  order.forEach((i, j) => { const l = (.5 - d.getUint16(i * 8, true) / 65535) * 2 * PI, b = (d.getUint16(i * 8 + 2, true) / 65535 - .5) * PI; dir.set([cos(b) * cos(l), sin(b), -cos(b) * sin(l)], j * 3); col.set([...[5, 6, 7].map(q => pow(d.getUint8(i * 8 + q) / 255, 1.6)), pow(122, d.getUint8(i * 8 + 4) / 255)], j * 4); });
  return { n, dir, col };
}
