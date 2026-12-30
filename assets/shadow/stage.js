// A dark room, one lamp, one wall. The bricks carry the names of skills; only their real shadow makes a picture.
// Each brick hangs somewhere on the line between the lamp and its place on the wall, so the picture is right from the lamp's place only.
import * as T from '../vendor/three.module.min.js';
import { SHAPES, bricks } from './shapes.js';

const { sin, cos, min, max, PI, abs, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * t * (t * (6 * t - 15) + 10);
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function makeStage(canvas, stops) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping;
  const S = new T.Scene(); S.background = new T.Color('#060507'); const cam = new T.PerspectiveCamera(35, 1, .5, 60);

  /* wall: plaster, drawn once */
  const wallTex = (() => {
    const n = 512, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), rnd = seeded(5); g.fillStyle = '#8f8a86'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 1500; i++) { const x = rnd() * n, y = rnd() * n, r = 4 + rnd() * 46, v = rnd() > .5 ? '255,250,240' : '20,12,8'; for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, `rgba(${v},.02)`); q.addColorStop(1, `rgba(${v},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } }
    const id = g.getImageData(0, 0, n, n); for (let i = 0; i < n * n; i++) { const v = (rnd() - .5) * 20 + (rnd() > .997 ? -34 : 0); for (let j = 0; j < 3; j++) id.data[i * 4 + j] += v; } g.putImageData(id, 0, 0);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(7, 4); t.anisotropy = 4; return t;
  })();
  const wall = new T.Mesh(new T.PlaneGeometry(56, 32), new T.MeshStandardMaterial({ map: wallTex, bumpMap: wallTex, bumpScale: .9, roughness: .95 })); wall.receiveShadow = true; S.add(wall);

  /* names of the skills, one per line of a picture */
  const words = [...new Set(stops.flatMap(s => s.skills))], LH = 64, atlas = Object.assign(document.createElement('canvas'), { width: 1024, height: 2048 }), ag = atlas.getContext('2d'), len = [];
  const font = '700 46px "JetBrains Mono", monospace'; ag.font = font; ag.textBaseline = 'middle'; ag.fillStyle = '#fff'; words.slice(0, 32).forEach((w, i) => { ag.fillText(w, 6, i * LH + LH / 2 + 2); len.push((ag.measureText(w).width + 12) / LH); });
  const at = new T.CanvasTexture(atlas); at.anisotropy = 8; at.colorSpace = T.NoColorSpace;

  const small = innerWidth < 760, rand = seeded(11), plans = stops.map(s => bricks(SHAPES[s.shape], rand, small)), N = max(...plans.map(p => p.length));
  const geo = new T.BoxGeometry(1, 1, 1), aSize = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2), aWord = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3), aHot = new T.InstancedBufferAttribute(new Float32Array(N), 1);
  geo.setAttribute('aSize', aSize); geo.setAttribute('aWord', aWord); geo.setAttribute('aHot', aHot);
  const tint = { value: new T.Color('#ff9a5c') }, mat = new T.MeshStandardMaterial({ color: '#0a080b', roughness: .7, metalness: .1 });
  mat.onBeforeCompile = s => {
    s.uniforms.uAtlas = { value: at }; s.uniforms.uTint = tint;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSize;attribute vec3 aWord;attribute float aHot;varying vec2 vP,vS;varying vec3 vW;varying float vF,vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xy;vS=aSize;vW=aWord;vF=abs(normal.z);vH=aHot;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas;uniform vec3 uTint;varying vec2 vP,vS;varying vec3 vW;varying float vF,vH;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 p=vP*vS/vS.y;float ink=0.;
      if(vF>.5&&vW.x>-.5){p/=vW.z;vec2 q=vec2(p.x+vW.y*.5,p.y+.5);if(q.x>0.&&q.x<vW.y&&q.y>0.&&q.y<1.)ink=texture2D(uAtlas,vec2(q.x*64./1024.,1.-(vW.x+1.-q.y)*64./2048.)).a;}
      vec2 e=(vec2(.5)-abs(vP))*vS;float edge=vF>.5?1.-smoothstep(.004,.012,min(e.x,e.y)):.0;
      totalEmissiveRadiance+=mix(vec3(.95,.86,.76),uTint*1.3,.35+.65*vH)*ink*(.62+vH*.9)+uTint*edge*(.16+vH*.8);`);
  };
  const M = new T.InstancedMesh(geo, mat, N); M.castShadow = true; M.receiveShadow = true; M.frustumCulled = false; M.instanceMatrix.setUsage(T.DynamicDrawUsage); S.add(M);

  /* the lamp. Only its light throws the shadow; the rest is a weak glow, so that shadows have a colour and are not black */
  const lamp = new T.SpotLight('#ffd9b0', 1, 0, .5, 1, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); lamp.shadow.camera.near = 2; lamp.shadow.camera.far = 40; lamp.shadow.radius = 3.2; lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .01; S.add(lamp, lamp.target);
  const glow = new T.PointLight('#ff9a5c', 1, 0, 0); S.add(glow); const amb = new T.AmbientLight('#8a7cff', .05); S.add(amb);
  const bulb = new T.Sprite(new T.SpriteMaterial({ map: (() => { const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.16, 'rgba(255,235,205,.85)'); q.addColorStop(.4, 'rgba(255,190,120,.16)'); q.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })(), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));

  /* dust in the beam */
  const DN = small ? 160 : 420, dp = new Float32Array(DN * 3), dr = seeded(3), D0 = Array.from({ length: DN }, () => [dr(), dr(), dr(), dr()]), dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dp, 3)), new T.PointsMaterial({ color: '#ffdcb4', size: .035, map: bulb.material.map, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending })); dust.frustumCulled = false; S.add(dust);

  /* who goes where: the bricks of the next picture are given out from left to right, so that neighbours stay near each other */
  let turn = 0; const pick = (stop, w, h, r) => { const all = stop.skills.map(x => words.indexOf(x)).filter(i => i >= 0 && i < 32), big = h > .22, fit = all.filter(i => len[i] * h * (big ? .5 : 1) < w * 1.02), i = !fit.length ? -1 : big ? fit[turn++ % fit.length] : fit[r() * fit.length | 0]; return [i, i < 0 ? 1 : min(1, .95 * w / (len[i] * h))]; };
  const seat = plans.map((p, k) => { const r = seeded(100 + k * 7), order = p.map((b, i) => i).sort((a, b) => p[a][0] - p[b][0]), L = Array(N); order.forEach((i, j) => { const b = p[i]; L[Math.floor(j * N / p.length)] = { b, s: mix(.27, .47, r()), ...(([w, f]) => ({ w, f }))(pick(stops[k], b[2], b[3], r)) }; }); return L; });
  const own = Array.from({ length: N }, () => ({ a: rand() * 2 * PI, e: rand() * 2 - 1, d: rand(), q: rand(), v: .5 + rand() }));

  const st = { p: 0, view: null, off: new T.Vector3(), aim: new T.Vector3(), drag: false, hot: -1, t: 0, born: 0, shift: 0 }, V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), X = new T.Matrix4(), Z = new T.Vector3(), L0 = new T.Vector3(), LP = new T.Vector3(), C = new T.Vector2(), col = new T.Color(), col2 = new T.Color();
  let W = 1, H = 1, tall = false, dpr = min(devicePixelRatio || 1, 1.5), scale = 1, slow = 0, seen = 0;
  const size = () => { const b = canvas.parentElement.getBoundingClientRect(); W = max(1, b.width); H = max(1, b.height); tall = W < 760 || W / H < .95; R.setPixelRatio(dpr * scale); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  size();

  const place = (k, i, o) => {   // brick i in picture k: where it hangs and how big it is
    const m = seat[k][i], u = own[i]; if (!m) { const a = u.a + st.t * .02 * u.v, r = 5.2 + u.d * 3; o.x = C.x + cos(a) * r * 1.25; o.y = C.y + sin(a) * r * .8 - 1; o.z = 1.2 + u.q * 2.5; o.w = o.h = .001; return o; }
    const f = tall ? min(1, 3.9 / max(3.9, (SHAPES[stops[k].shape].w || 100) / (SHAPES[stops[k].shape].h || 100) * (SHAPES[stops[k].shape].size || 4.3))) * .92 : 1, px = C.x + m.b[0] * f, py = C.y + m.b[1] * f, s = m.s;
    o.x = mix(px, L0.x, s); o.y = mix(py, L0.y, s); o.z = L0.z * s; o.w = m.b[2] * f * (1 - s) * 1.015; o.h = m.b[3] * f * (1 - s) * 1.03; return o;
  };
  const A = {}, B = {};
  function draw(dt) {
    st.t += dt; st.born = min(1, st.born + dt / 2.2); const n = stops.length - 1, p = clamp(st.p, 0, n), k = min(n, Math.floor(p)), f = p - k, HOLD = .2, tr = k < n ? ease(clamp((f - HOLD) / (1 - 2 * HOLD + .16))) : 0, k2 = min(n, k + 1), t = st.t;
    const near = tr > .5 ? k2 : k, look = stops[near].look || [0, 0];
    // the picture stands right of the text (below it on a phone); the lamp keeps wandering, the bricks follow it, the shadow stays
    const vh = 2 * Math.tan(35 * PI / 360) * 13.2, vw = vh * W / H; const at = (i, a, b, c) => { const s = stops[i], q = tall ? s.tall || [0, .24, .02, -.62] : s.at || [.135, .02, .56, -.2]; return [q[0] * vw, q[1] * vh, q[2] * vw, q[3] * vh]; }, a0 = at(k), a1 = at(k2);
    C.set(mix(a0[0], a1[0], tr), mix(a0[1], a1[1], tr)); L0.set(mix(a0[2], a1[2], tr) + sin(p * 1.1 + t * .11) * .9, mix(a0[3], a1[3], tr) + sin(p * 2.3 + t * .13) * 1.1, 12.4);
    st.off.lerp(st.aim, 1 - Math.exp(-dt * (st.drag ? 14 : 5))); LP.copy(L0).add(st.off); lamp.position.copy(LP); lamp.target.position.set(C.x, C.y, 0); bulb.position.copy(LP);
    lamp.angle = tall ? .36 : .42; col.set(stops[k].light); col2.set(stops[k2].light); col.lerp(col2, tr); lamp.color.copy(col); lamp.intensity = 9 * ease(clamp(st.born * 1.6)); col.set(stops[k].tint); col2.set(stops[k2].tint); tint.value.copy(col.lerp(col2, tr)); glow.color.copy(col); glow.intensity = .3; glow.position.set(C.x - 6, C.y + 5, 7); dust.material.color.copy(lamp.color);
    const wide = sin(PI * tr), mess = 1 - ease(st.born);
    for (let i = 0; i < N; i++) {
      const u = own[i]; place(k, i, A); let x = A.x, y = A.y, z = A.z, w = A.w, h = A.h, spin = 0, word = seat[k][i] ? seat[k][i].w : -1, ws = seat[k][i] ? seat[k][i].f : 1, wi = 0, q = 0;
      if (tr > 0) { q = ease(clamp(tr * 1.5 - u.d * .5)); place(k2, i, B); x = mix(x, B.x, q); y = mix(y, B.y, q); z = mix(z, B.z, q); w = mix(w, B.w, q); h = mix(h, B.h, q); wi = sin(PI * q); x += cos(u.a) * wi * .9; y += sin(u.a) * wi * .9; z += u.e * wi * 1.1; if (q > .5) { word = seat[k2][i] ? seat[k2][i].w : -1; ws = seat[k2][i] ? seat[k2][i].f : 1; } }
      if (mess > 0) { x += cos(u.a) * mess * 5; y += sin(u.a) * mess * 4; z += u.e * mess * 3; }
      E.set(q * 2 * PI * (u.e > 0 ? 1 : -1) + mess * u.e * 4, mess * u.a, wi * u.e * .5); Q.setFromEuler(E); V.set(x, y, z); Z.set(w, h, min(.05, h * .4)); X.compose(V, Q, Z); X.toArray(M.instanceMatrix.array, i * 16);
      aSize.array[i * 2] = w; aSize.array[i * 2 + 1] = h; aWord.array[i * 3] = word; aWord.array[i * 3 + 1] = word < 0 ? 0 : len[word]; aWord.array[i * 3 + 2] = ws; aHot.array[i] += ((st.hot >= 0 && word === st.hot ? 1 : 0) - aHot.array[i]) * min(1, dt * 9);
    }
    M.instanceMatrix.needsUpdate = aSize.needsUpdate = aWord.needsUpdate = aHot.needsUpdate = true;
    for (let i = 0; i < DN; i++) { const [a, b, c, d] = D0[i], s = (c + t * .008 * (1 + d)) % 1, r = 3.4 * (1 - s) * Math.sqrt(b); dp[i * 3] = mix(C.x, LP.x, s) + cos(a * 6.3 + t * .05) * r; dp[i * 3 + 1] = mix(C.y, LP.y, s) + sin(a * 6.3 + t * .05) * r; dp[i * 3 + 2] = mix(0, LP.z, s); } dust.geometry.attributes.position.needsUpdate = true;
    cam.position.set(look[0] + sin(p * .9) * .5 - st.off.x * .05, sin(p * .6) * .22 + .1, 13.2); cam.lookAt(sin(p * .9) * .15, .1, 0); R.render(S, cam);
  }
  return {
    st, words, size, draw, stops, N, get renderer() { return R; },
    // The lamp in the reader's hand: x, y from -1 to 1
    lamp(x, y, drag) { st.drag = !!drag; const g = drag ? 1 : .07; st.aim.set(x * 7 * g, -y * 5 * g, 0); },
    hot(w) { st.hot = w ? words.indexOf(w) : -1; },
    frame(ms) { const dt = min(.05, ms / 1000); if (seen++ > 20) { slow = mix(slow, ms, .05); if (slow > 24 && scale > .6) { scale -= .15; slow = 14; seen = 0; size(); } } draw(dt); },
  };
}
