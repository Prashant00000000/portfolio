// distance field from a canvas: sharp letters at any size, and room for a clean glow. S = how far (px) the field reaches.
import * as T from '../vendor/three.module.min.js';
export function sdfTexture(x, W, H, S, cellH = H) {
  const px = x.getImageData(0, 0, W, H).data, INF = 1e9, L = Math.max(W, H), f = new Float32Array(L), v = new Int32Array(L), z = new Float32Array(L + 1);
  const edt = (g, o, st, n) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 0; q < n; q++) f[q] = g[o + q * st]; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = q - v[k]; g[o + q * st] = r * r + f[v[k]]; } };
  const go = new Float32Array(W * H), gi = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const a = px[i * 4 + 3] / 255; go[i] = a === 1 ? 0 : a === 0 ? INF : Math.max(0, .5 - a) ** 2; gi[i] = a === 1 ? INF : a === 0 ? 0 : Math.max(0, a - .5) ** 2; }
  for (const g of [go, gi]) { for (let r = 0; r < H / cellH; r++) for (let q = 0; q < W; q++) edt(g, r * cellH * W + q, W, cellH); for (let q = 0; q < H; q++) edt(g, q * W, 1, W); }
  const d = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) d[i] = Math.max(0, Math.min(255, Math.round(127.5 - (Math.sqrt(go[i]) - Math.sqrt(gi[i])) / S * 127.5)));
  const t = new T.DataTexture(d, W, H, T.RedFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
