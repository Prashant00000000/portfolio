// Low Earth orbit for the ride: the International Space Station at real scale (metres), two astronauts on a spacewalk,
// Hubble, meteors burning up in the atmosphere below, and a comet with dust and ion tails.
// The station is drawn in its own pass with its own near/far planes, so metre-sized detail stays sharp next to a 6,371 km Earth.
export function makeOrbit(T, o) {
  const { LOW, ANI, rng, sN, uN, RE, addB, glowTex } = o;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const UPM = RE / 6371000, RO = RE + 408000 * UPM, deg = Math.PI / 180;
  const TH_SUN = Math.asin(RE / RO) / deg; // where the orbit leaves Earth's shadow
  const sst = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const thAt = g => TH_SUN + (g + 7) * .15 + 40 * sst((g + 1) / 8); // orbital sunrise at ride time -7, then we race into daylight
  const S0 = V(0, 0, 0), SX = V(0, 0, 0), SY = V(0, 0, 0), SZ = V(0, 0, 0), BAS = new T.Matrix4(), QS = new T.Quaternion(), QSi = new T.Quaternion();
  function frameAt(g) {
    const th = thAt(g) * deg;
    S0.copy(sN).multiplyScalar(-Math.cos(th) * RO).addScaledVector(uN, Math.sin(th) * RO);
    SY.copy(S0).normalize(); SZ.copy(sN).multiplyScalar(Math.sin(th)).addScaledVector(uN, Math.cos(th)).normalize(); SX.crossVectors(SY, SZ).normalize();
    BAS.makeBasis(SX, SY, SZ); QS.setFromRotationMatrix(BAS); QSi.copy(QS).invert();
  }
  const toWorld = (l, out) => out.copy(l).applyQuaternion(QS).multiplyScalar(UPM).add(S0);
  const sunLocal = V(0, 0, 0);
  function sunlit() { const th = Math.acos(Math.max(-1, Math.min(1, S0.clone().normalize().dot(sN)))); const d = S0.dot(sN) > 0 ? 1e9 : S0.length() * Math.sin(th); return d; }

  /* ---------- canvas textures ---------- */
  function ctex(w, h, draw, srgb, rx, ry) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
    const t = new T.CanvasTexture(c); if (srgb !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANI; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return t;
  }
  const r0 = rng(77);
  // solar array blanket: copper-brown cells, silver interconnects, white frame
  const solarDraw = (g, w, h) => {
    const nP = 21, ph = h / nP;
    for (let p = 0; p < nP; p++) {
      const v = r0() * 18 - 9, y0 = Math.round(p * ph);
      g.fillStyle = `rgb(${118 + v | 0},${70 + v * .7 | 0},${42 + v * .4 | 0})`; g.fillRect(0, y0, w, Math.ceil(ph));
      for (let cx = 0; cx < 8; cx++) for (let cyy = 0; cyy < 2; cyy++) { const k = r0() * 14 - 7; g.fillStyle = `rgba(${40 + k | 0},${22 + k | 0},${60 + k | 0},.22)`; g.fillRect(8 + cx * (w - 16) / 8 + 1, y0 + 3 + cyy * (ph - 6) / 2 + 1, (w - 16) / 8 - 2, (ph - 6) / 2 - 2); }
      g.fillStyle = 'rgba(20,10,6,.55)'; for (let cx = 1; cx < 8; cx++) g.fillRect(8 + cx * (w - 16) / 8 - .5, y0, 1, ph); g.fillRect(0, y0 + ph / 2 - .5, w, 1);
      g.fillStyle = 'rgba(225,225,230,.85)'; g.fillRect(0, y0, w, 2);
    }
    g.fillStyle = '#e8e8ea'; g.fillRect(0, 0, 7, h); g.fillRect(w - 7, 0, 7, h);
  };
  const solarTex = ctex(256, 1024, solarDraw, true, 1, 4);
  const solarBack = ctex(128, 512, (g, w, h) => { g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,112,100,.5)'; for (let y = 0; y < h; y += h / 21) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 4; x < w; x += (w - 8) / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, true, 1, 4);
  const rusSolar = ctex(256, 256, (g, w, h) => { g.fillStyle = '#1c2340'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const k = r0() * 20; g.fillStyle = `rgb(${34 + k | 0},${44 + k | 0},${92 + k | 0})`; g.fillRect(x + 1, y + 1, 14, 14); } }, true, 2, 6);
  // beta-cloth micrometeoroid blankets on the modules: off-white, quilted, a little weathered
  const mmodDraw = (bump) => (g, w, h) => {
    g.fillStyle = bump ? '#808080' : '#dedbd3'; g.fillRect(0, 0, w, h);
    if (!bump) for (let i = 0; i < 60; i++) { const x = r0() * w, y = r0() * h, r = 10 + r0() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${150 + r0() * 40 | 0},${130 + r0() * 30 | 0},${100 + r0() * 20 | 0},${.05 + r0() * .07})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    const s = 64; for (let x = 0; x <= w; x += s) { g.fillStyle = bump ? '#3a3a3a' : 'rgba(150,145,135,.6)'; g.fillRect(x - 1, 0, 2, h); g.fillStyle = bump ? '#b0b0b0' : 'rgba(255,255,255,.35)'; g.fillRect(x + 1, 0, 2, h); }
    for (let y = 0; y <= h; y += s * 2) { g.fillStyle = bump ? '#3a3a3a' : 'rgba(150,145,135,.6)'; g.fillRect(0, y - 1, w, 2); }
    if (bump) for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r0() > .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(r0() * w, r0() * h, 2 + r0() * 10, 1 + r0() * 3); }
  };
  const mmod = ctex(512, 512, mmodDraw(false), true, 2, 2), mmodB = ctex(512, 512, mmodDraw(true), false, 2, 2);
  const crinkle = ctex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const x = r0() * w, y = r0() * h, s = 4 + r0() * 26; g.fillStyle = `rgba(${r0() > .5 ? 255 : 0},${r0() > .5 ? 255 : 0},${r0() > .5 ? 255 : 0},${.08 + r0() * .12})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * (r0() - .5) * 2, y + s * (r0() - .2)); g.lineTo(x + s * (r0() - .5) * 2, y - s * (r0() - .2)); g.fill(); } }, false, 3, 3);
  const radTex = ctex(128, 512, (g, w, h) => { g.fillStyle = '#efefec'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,150,145,.5)'; for (let x = 6; x < w; x += 10) g.fillRect(x, 0, 1, h); g.fillStyle = 'rgba(120,118,110,.6)'; for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 3); }, true, 1, 1);
  const wrinkle = ctex(64, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6 + r0() * 10) { const a = .1 + r0() * .25; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, y, w, 2 + r0() * 2); g.fillStyle = `rgba(255,255,255,${a * .8})`; g.fillRect(0, y + 3, w, 2); } }, false, 1, 1);

  const M = (p) => new T.MeshStandardMaterial(p);
  const mW = M({ map: mmod, bumpMap: mmodB, bumpScale: 2.2, roughness: .86, metalness: 0 });
  const mRus = M({ map: mmod, bumpMap: mmodB, bumpScale: 2.2, roughness: .8, metalness: 0, color: 0xe0e2d6 });
  const mGold = M({ color: 0xd6a24a, metalness: 1, roughness: .34, bumpMap: crinkle, bumpScale: 3 });
  const mSilver = M({ color: 0xd2d5da, metalness: 1, roughness: .28, bumpMap: crinkle, bumpScale: 3 });
  const mTruss = M({ color: 0xc7c9cc, metalness: .5, roughness: .42 });
  const mGrey = M({ color: 0x8d9096, metalness: .6, roughness: .4 });
  const mDark = M({ color: 0x2b2e33, metalness: .55, roughness: .5 });
  const mSol = M({ map: solarTex, metalness: .55, roughness: .3 });
  const mSolB = M({ map: solarBack, metalness: .1, roughness: .7 });
  const mRusSol = M({ map: rusSolar, metalness: .5, roughness: .32 });
  const mRad = M({ map: radTex, roughness: .55, metalness: .05 });
  const mRail = M({ color: 0xd8a631, roughness: .5, metalness: .2 });
  const mWin = M({ color: 0x07090c, roughness: .04, metalness: .95, emissive: new T.Color(1, .72, .42), emissiveIntensity: 0 });
  const mDrag = M({ color: 0xf1f0ec, roughness: .42, metalness: .05 });
  const mBlack = M({ color: 0x111214, roughness: .6, metalness: .2 });
  const mFab = M({ color: 0xe9e7e1, roughness: .93, metalness: 0, bumpMap: wrinkle, bumpScale: 2.4 });
  const mFab2 = M({ color: 0xe3e1db, roughness: .9, metalness: 0 });
  const mRed = M({ color: 0xb3201c, roughness: .8 });
  const mVisor = M({ color: 0xffc35a, metalness: 1, roughness: .07 });
  const mGlove = M({ color: 0x9c9890, roughness: .85 });
  const mLamp = M({ color: 0x222222, emissive: new T.Color(1, .95, .85), emissiveIntensity: 0, roughness: .2 });

  const scene = new T.Scene();
  const iss = new T.Group(); scene.add(iss);
  const all = [];
  const add = (m, p) => { m.castShadow = m.receiveShadow = true; (p || iss).add(m); all.push(m); return m; };
  const box = (w, h, d, m, x, y, z, p) => { const o = add(new T.Mesh(new T.BoxGeometry(w, h, d), m), p); o.position.set(x, y, z); return o; };
  const ax = (o, a) => { if (a === 'x') o.rotation.z = Math.PI / 2; else if (a === 'z') o.rotation.x = Math.PI / 2; return o; };
  const cyl = (r1, r2, l, m, x, y, z, a, p, seg) => { const o = add(new T.Mesh(new T.CylinderGeometry(r1, r2, l, seg || 48, 1), m), p); o.position.set(x, y, z); return ax(o, a); };

  // instanced struts: one draw call for every lattice member
  const strutList = [];
  const strut = (a, b, r) => strutList.push([a.clone(), b.clone(), r]);
  function lattice(x0, x1, y, z, hy, hz, bay, r) {
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * hy / 2, b * hz / 2]);
    for (const [cy, cz] of C) strut(V(x0, y + cy, z + cz), V(x1, y + cy, z + cz), r * 1.3);
    const n = Math.max(1, Math.round((x1 - x0) / bay));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      for (let k = 0; k < 4; k++) { const A = C[k], B = C[(k + 1) % 4]; strut(V(x, y + A[0], z + A[1]), V(x, y + B[0], z + B[1]), r); }
      if (i < n) { const xn = x0 + (x1 - x0) * (i + 1) / n; for (let k = 0; k < 4; k++) { const A = C[k], B = C[(k + 1) % 4]; const f = (i + k) % 2; strut(V(f ? x : xn, y + A[0], z + A[1]), V(f ? xn : x, y + B[0], z + B[1]), r * .8); } }
    }
  }
  function strutsMesh(list, mat, parent) {
    const geo = new T.CylinderGeometry(1, 1, 1, 6, 1), im = new T.InstancedMesh(geo, mat, list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), d = V(0, 0, 0), mid = V(0, 0, 0), up = V(0, 1, 0);
    list.forEach(([a, b, r], i) => { d.subVectors(b, a); const L = d.length(); mid.addVectors(a, b).multiplyScalar(.5); q.setFromUnitVectors(up, d.normalize()); m4.compose(mid, q, V(r, L, r)); im.setMatrixAt(i, m4); });
    im.castShadow = im.receiveShadow = true; (parent || iss).add(im); return im;
  }

  /* ---------- the truss: centre (S0, S1, P1), rotary joints, outboard sections with four solar array pairs ---------- */
  const TY = 4.1, TH = 3.4, TD = 4.4;
  lattice(-26, 26, TY, 0, TH, TD, 2.6, .07); strutsMesh(strutList.splice(0), mTruss);
  // equipment boxes on the centre truss, wrapped in gold and white blankets
  { const r = rng(9); for (let i = 0; i < 46; i++) { const x = -24 + r() * 48, face = r() < .5 ? 1 : -1, top = r() < .35; const w = .8 + r() * 1.6, h = .5 + r() * 1.1, d = .4 + r() * .7; const m = r() < .3 ? mGold : r() < .6 ? mW : r() < .8 ? mGrey : mSilver;
    if (top) box(w, d, h, m, x, TY + TH / 2 + d / 2, (r() - .5) * 3, iss); else box(w, h, d, m, x, TY + (r() - .5) * 2, face * (TD / 2 + d / 2)); } }
  box(52, .12, .2, mGrey, 0, TY - TH / 2 + .3, TD / 2 + .25); box(52, .12, .2, mGrey, 0, TY + TH / 2 - .3, TD / 2 + .25); // mobile transporter rails
  // the big white heat radiators hanging from S1 and P1
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const piv = new T.Group(); piv.position.set(s * (13 + k * 3.7), TY - TH / 2, -1.2); piv.rotation.x = .55; iss.add(piv);
    box(3.2, 22, .12, mRad, 0, -11.4, 0, piv); box(.3, .3, .3, mGrey, 0, -.2, 0, piv);
  }
  // rotary joints and outboard sections that turn the arrays to the Sun
  const outer = [];
  for (const s of [-1, 1]) {
    cyl(2.5, 2.5, 3, mGrey, s * 28.2, TY, 0, 'x'); cyl(2.65, 2.65, .3, mDark, s * 27, TY, 0, 'x'); cyl(2.65, 2.65, .3, mDark, s * 29.4, TY, 0, 'x');
    const og = new T.Group(); og.position.set(0, TY, 0); iss.add(og); outer.push(og);
    lattice(s > 0 ? 29.7 : -57.5, s > 0 ? 57.5 : -29.7, 0, 0, TH * .9, TD * .9, 2.4, .065); strutsMesh(strutList.splice(0), mTruss, og);
    for (const xc of [38.5, 52.5]) {
      const x = s * xc;
      box(4.6, 4.6, 4.8, mGold, x, 0, 0, og); box(4.7, 1, 4.9, mW, x, 2.2, 0, og);
      // photovoltaic radiator
      const pvr = new T.Group(); pvr.position.set(x, 0, 2.6); og.add(pvr); box(3.3, .1, 12.6, mRad, 0, 0, 6.6, pvr);
      for (const w of [-1, 1]) {
        const wing = new T.Group(); wing.position.set(x, w * 2.6, 0); wing.rotation.x = w > 0 ? 0 : Math.PI; og.add(wing);
        cyl(.55, .55, 1.2, mGrey, 0, .4, 0, null, wing, 24);
        const ML = 34;
        // the lattice mast between the two blankets
        const m3 = [V(-.32, 0, -.2), V(.32, 0, -.2), V(0, 0, .35)];
        for (const c of m3) strut(c.clone().setY(1.2), c.clone().setY(ML), .035);
        for (let yy = 1.2; yy < ML; yy += .7) for (let k = 0; k < 3; k++) { const a = m3[k].clone().setY(yy), b = m3[(k + 1) % 3].clone().setY(yy); strut(a, b, .022); strut(a, b.clone().setY(yy + .7), .016); }
        for (const bx of [-1, 1]) {
          const f = add(new T.Mesh(new T.PlaneGeometry(4.57, ML - 2), mSol), wing); f.position.set(bx * 2.95, ML / 2 + .6, .04);
          const b = add(new T.Mesh(new T.PlaneGeometry(4.57, ML - 2), mSolB), wing); b.position.set(bx * 2.95, ML / 2 + .6, -.04); b.rotation.y = Math.PI;
          box(4.7, .5, .55, mGold, bx * 2.95, 1.25, 0, wing); box(4.7, .28, .3, mSilver, bx * 2.95, ML - .3, 0, wing);
        }
        strutsMesh(strutList.splice(0), mGrey, wing);
      }
    }
  }

  /* ---------- the pressurised modules, nose to tail along the direction of flight ---------- */
  const railsL = [];
  function module(L, r, x, y, z, a, mat, opt) {
    opt = opt || {};
    const g = cyl(r, r, L, mat || mW, x, y, z, a, null, 64); g.material = mat || mW;
    const dir = a === 'x' ? V(1, 0, 0) : a === 'z' ? V(0, 0, 1) : V(0, 1, 0);
    for (const e of [-1, 1]) { const c = V(x, y, z).addScaledVector(dir, e * (L / 2 + .25)); cyl(r * .98, r * .62, .5, mGrey, c.x, c.y, c.z, a); if (e > 0 && a === 'z') cyl(r * .62, r * .62, .2, mDark, c.x, c.y, c.z + .3 * e, a); }
    for (const e of [-1, 1]) { const c = V(x, y, z).addScaledVector(dir, e * L / 2); cyl(r + .06, r + .06, .22, mGrey, c.x, c.y, c.z, a); }
    // handrails in four rows
    const n = Math.floor(L / 1.6);
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + .4; for (let i = 0; i < n; i++) { const u = -L / 2 + .8 + i * 1.6; railsL.push({ x, y, z, a, r: r + .09, ang, u }); } }
    if (opt.patches) { const rr = rng(opt.patches); for (let i = 0; i < 7; i++) { const ang = rr() * 6.28, u = (rr() - .5) * L * .8, pp = V(0, 0, 0); const rad = r + .12; if (a === 'z') pp.set(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, z + u); else if (a === 'x') pp.set(x + u, y + Math.cos(ang) * rad, z + Math.sin(ang) * rad); else pp.set(x + Math.cos(ang) * rad, y + u, z + Math.sin(ang) * rad); const b = box(.5 + rr(), .25, .5 + rr() * .8, rr() < .5 ? mGold : mGrey, pp.x, pp.y, pp.z); b.lookAt(V(x, y, z)); } }
    return g;
  }
  module(8.5, 2.15, 0, 0, -.2, 'z', mW, { patches: 3 });            // Destiny
  module(7.2, 2.2, 0, 0, 7.75, 'z', mW, { patches: 4 });            // Harmony
  module(6.8, 2.2, 5.6, 0, 8.6, 'x', mW, { patches: 5 });           // Columbus
  module(11.2, 2.2, -7.8, 0, 8.6, 'x', mW, { patches: 6 });         // Kibo
  module(4.2, 2.1, -8.6, 4.4, 8.6, 'y', mW);                         // Kibo logistics module
  { const ef = new T.Group(); ef.position.set(-17, -.6, 8.6); iss.add(ef); box(5.6, .9, 5, mGrey, 0, 0, 0, ef); const r = rng(14); for (let i = 0; i < 6; i++) box(1 + r(), .8 + r() * .8, 1 + r(), r() < .5 ? mGold : mW, -2 + (i % 3) * 2, .9, -1.4 + Math.floor(i / 3) * 2.6, ef); }
  cyl(1.35, .95, 2.3, mGrey, 0, 0, 12.5, 'z');                       // PMA-2 + docking adapter
  module(5.5, 2.2, 0, 0, -7.4, 'z', mW, { patches: 7 });             // Unity
  module(7, 2.2, -5.7, 0, -7.4, 'x', mW, { patches: 8 });            // Tranquility
  box(2.4, 2.3, 2.4, mGrey, 0, 3.3, -7.4);                           // Z1 truss stub
  module(4, 2, 4.4, 0, -7.4, 'x', mW);                               // Quest airlock (equipment lock)
  module(2.2, 1.05, 7.3, 0, -7.4, 'x', mW);                          // Quest crew lock: the spacewalkers came out of here
  for (const k of [0, 1, 2, 3]) { const s = add(new T.Mesh(new T.SphereGeometry(.55, 24, 16), mW)); s.position.set(3.6 + (k % 2) * 1.3, 2.3, -6.2 - Math.floor(k / 2) * 2.4); }
  // the Cupola: seven windows looking down at Earth, lit from inside at night
  { const cg = new T.Group(); cg.position.set(-6.4, -2.25, -7.4); iss.add(cg);
    const fr = add(new T.Mesh(new T.CylinderGeometry(1.05, 1.48, .75, 6, 1), mGrey), cg); fr.rotation.x = Math.PI; fr.position.y = -.37;
    const top = add(new T.Mesh(new T.CircleGeometry(.62, 32), mWin), cg); top.rotation.x = Math.PI / 2; top.position.y = -.76;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, w = add(new T.Mesh(new T.PlaneGeometry(.95, .55), mWin), cg); w.position.set(Math.sin(a) * 1.28, -.38, Math.cos(a) * 1.28); w.lookAt(cg.localToWorld(V(Math.sin(a) * 3, -1.6, Math.cos(a) * 3)).sub(iss.position)); } }
  cyl(1.4, .95, 2.2, mGrey, 0, 0, -11.2, 'z');                       // PMA-1
  module(12.6, 2.05, 0, 0, -18.6, 'z', mRus, { patches: 10 });       // Zarya
  module(6, 1.15, 0, -5.4, -17, 'y', mRus);                          // Rassvet
  module(2.8, 1.6, 0, 0, -26.4, 'z', mRus);                          // Zvezda transfer
  module(3.2, 1.5, 0, 0, -29.4, 'z', mRus);                          // Zvezda small section
  module(7.4, 2.08, 0, 0, -34.6, 'z', mRus, { patches: 11 });        // Zvezda main
  module(1.6, 1.15, 0, 0, -39.1, 'z', mRus);                         // aft transfer
  module(4, 1.25, 0, 3.6, -26.4, 'y', mRus);                         // Poisk
  module(13, 2.08, 0, -8.6, -26.4, 'y', mRus, { patches: 12 });      // Nauka
  { const s = add(new T.Mesh(new T.SphereGeometry(1.55, 32, 20), mRus)); s.position.set(0, -16.3, -26.4); } // Prichal
  // Zvezda's own solar arrays
  for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * 2.1, 0, -34); iss.add(g); box(.15, .15, .15, mGrey, 0, 0, 0, g); box(12.5, .06, 3.1, mRusSol, s * 7.4, 0, 0, g); box(12.5, .04, 3.1, mSolB, s * 7.4, -.06, 0, g); strut(V(0, 0, 0), V(s * 13.6, 0, 0), .05); }
  strutsMesh(strutList.splice(0), mGrey);
  // the handrails
  { const geo = new T.BoxGeometry(.035, .035, .55), im = new T.InstancedMesh(geo, mRail, railsL.length), m4 = new T.Matrix4(), q = new T.Quaternion(), p = V(0, 0, 0), e = new T.Euler();
    railsL.forEach((h, i) => { const c = Math.cos(h.ang) * h.r, s = Math.sin(h.ang) * h.r;
      if (h.a === 'z') { p.set(h.x + c, h.y + s, h.z + h.u); e.set(0, 0, 0); } else if (h.a === 'x') { p.set(h.x + h.u, h.y + c, h.z + s); e.set(0, Math.PI / 2, 0); } else { p.set(h.x + c, h.y + h.u, h.z + s); e.set(Math.PI / 2, 0, 0); }
      q.setFromEuler(e); m4.compose(p, q, V(1, 1, 1)); im.setMatrixAt(i, m4); });
    im.castShadow = true; iss.add(im); }

  // visiting vehicles: a Crew Dragon at the front, a Soyuz and a Progress at the back
  { const d = new T.Group(); d.position.set(0, 0, 13.6); d.rotation.x = -Math.PI / 2; iss.add(d);
    cyl(.9, 1.95, 2.9, mDrag, 0, -1.6, 0, null, d, 64); cyl(1.95, 1.95, .2, mBlack, 0, -3.15, 0, null, d, 64);
    cyl(.62, .62, .35, mGrey, 0, -.05, 0, null, d, 32);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4, w = add(new T.Mesh(new T.CircleGeometry(.17, 20), mWin), d); w.position.set(Math.sin(a) * 1.33, -1.25, Math.cos(a) * 1.33); w.lookAt(d.localToWorld(V(Math.sin(a) * 4, -.2, Math.cos(a) * 4))); w.rotation.set(w.rotation.x, w.rotation.y, w.rotation.z); }
    const tr = new T.Group(); tr.position.y = -4.7; d.add(tr);
    add(new T.Mesh(new T.CylinderGeometry(1.85, 1.85, 2.8, 48, 1, true, 0, Math.PI), mRusSol), tr); add(new T.Mesh(new T.CylinderGeometry(1.85, 1.85, 2.8, 48, 1, true, Math.PI, Math.PI), mDrag), tr);
    for (let k = 0; k < 4; k++) { const f = box(.08, 1.2, .9, mDrag, 0, -1, 0, tr); const a = k * Math.PI / 2 + .78; f.position.set(Math.sin(a) * 1.95, -.9, Math.cos(a) * 1.95); f.rotation.y = a; } }
  function soyuz(px, py, pz, rx, rz, progress) {
    const g = new T.Group(); g.position.set(px, py, pz); g.rotation.set(rx, 0, rz); iss.add(g);
    const om = add(new T.Mesh(new T.SphereGeometry(1.1, 32, 20), progress ? mRus : M({ color: 0x8c9a7c, roughness: .85 })), g); om.position.y = -1.1; om.scale.y = progress ? 1.1 : 1.25;
    if (!progress) cyl(1.1, .85, 2.1, M({ color: 0x8a9478, roughness: .85 }), 0, -3.2, 0, null, g, 40);
    cyl(1.36, 1.36, 2.3, M({ color: 0xcfd2cb, roughness: .7 }), 0, progress ? -3.3 : -5.4, 0, null, g, 40);
    for (const s of [-1, 1]) box(4.2, .04, 1.4, mRusSol, s * 3.5, progress ? -3.6 : -5.6, 0, g);
  }
  soyuz(0, -8.4, -17, 0, 0, false); soyuz(0, 0, -39.9, Math.PI / 2, 0, true);

  /* ---------- Canadarm2 and the two spacewalkers ---------- */
  const SH = V(9.5, TY - 1.2, TD / 2 + .9), EL = V(14.6, 10.2, 9), WR = V(19.6, 8.4, 13.6);
  cyl(.5, .5, 1, mGrey, SH.x, SH.y, SH.z, 'z'); box(2.4, 1.2, 1.6, mGrey, SH.x, SH.y - .2, SH.z - 1.1);
  for (const [a, b] of [[SH, EL], [EL, WR]]) { const d = V(0, 0, 0).subVectors(b, a), L = d.length(), m = add(new T.Mesh(new T.CylinderGeometry(.2, .2, L - 1, 32), mDrag)); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    for (const f of [.18, .82]) { const band = add(new T.Mesh(new T.CylinderGeometry(.21, .21, .25, 32), mDark)); band.position.copy(a).addScaledVector(d, L * f); band.quaternion.copy(m.quaternion); } }
  for (const j of [SH, EL, WR]) { const s = add(new T.Mesh(new T.SphereGeometry(.42, 24, 16), mGrey)); s.position.copy(j); }
  const APFR = WR.clone().add(V(.6, -.9, .5));
  { const pl = box(.7, .08, .55, mGrey, APFR.x, APFR.y, APFR.z); strut(WR, APFR, .07); strutsMesh(strutList.splice(0), mGrey); }

  function astronaut(stripe) {
    const g = new T.Group(); const A = (m, p) => add(m, p || g);
    const sph = (sx, sy, sz, m, x, y, z, p) => { const o = A(new T.Mesh(new T.SphereGeometry(1, 32, 20), m), p); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
    const cap = (r, l, m, x, y, z, p) => { const o = A(new T.Mesh(new T.CapsuleGeometry(r, l, 6, 20), m), p); o.position.set(x, y, z); return o; };
    const ring = (r, t, m, x, y, z, rx, p) => { const o = A(new T.Mesh(new T.TorusGeometry(r, t, 10, 32), m), p); o.position.set(x, y, z); o.rotation.x = rx; return o; };
    sph(.21, .17, .17, mFab, 0, 0, 0); ring(.19, .028, mGrey, 0, .14, 0, Math.PI / 2);
    sph(.28, .3, .21, mFab2, 0, .44, 0);
    const dcm = box(.3, .15, .12, mFab2, 0, .38, .21, g); dcm.rotation.x = -.25; for (let k = 0; k < 3; k++) cyl(.022, .022, .04, mDark, -.08 + k * .08, .44, .27, 'z', g, 12);
    box(.58, .72, .26, mFab2, 0, .48, -.32, g); box(.5, .12, .22, mGrey, 0, .07, -.35, g); box(.06, .3, .06, mGrey, .24, .9, -.38, g);
    ring(.145, .03, mGrey, 0, .71, 0, Math.PI / 2);
    const hd = new T.Group(); hd.position.set(0, .88, .02); g.add(hd);
    sph(.2, .2, .2, mFab2, 0, 0, 0, hd);
    const vis = A(new T.Mesh(new T.SphereGeometry(.208, 48, 28, Math.PI / 2 - 1.15, 2.3, .32, 1.5), mVisor), hd);
    for (const s of [-1, 1]) { box(.07, .07, .13, mFab2, s * .2, .09, .03, hd); const l = A(new T.Mesh(new T.CircleGeometry(.028, 16), mLamp), hd); l.position.set(s * .2, .09, .1); }
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const sh = new T.Group(); sh.position.set(s * .31, .57, 0); g.add(sh); ring(.1, .025, mGrey, 0, 0, 0, 0, sh).rotation.y = Math.PI / 2;
      cap(.078, .2, mFab, 0, -.16, 0, sh);
      const el = new T.Group(); el.position.y = -.33; sh.add(el); sph(.075, .075, .075, mFab, 0, 0, 0, el);
      cap(.07, .18, mFab, 0, -.14, 0, el); ring(.066, .018, mGrey, 0, -.27, 0, Math.PI / 2, el);
      const hand = new T.Group(); hand.position.y = -.33; el.add(hand); box(.09, .13, .05, mGlove, 0, 0, 0, hand); cap(.022, .05, mGlove, s * -.05, .02, .02, hand).rotation.z = s * .6;
      arms.push({ sh, el, hand });
      const hp = new T.Group(); hp.position.set(s * .11, -.1, 0); g.add(hp);
      cap(.1, .24, mFab, 0, -.2, 0, hp); if (stripe) { cyl(.104, .104, .07, mRed, 0, -.14, 0, null, hp, 24); cyl(.104, .104, .07, mRed, 0, -.28, 0, null, hp, 24); }
      const kn = new T.Group(); kn.position.y = -.43; hp.add(kn); sph(.095, .095, .095, mFab, 0, 0, 0, kn);
      cap(.088, .26, mFab, 0, -.2, 0, kn); if (stripe) { cyl(.092, .092, .07, mRed, 0, -.12, 0, null, kn, 24); cyl(.092, .092, .07, mRed, 0, -.27, 0, null, kn, 24); }
      box(.13, .12, .27, mFab2, 0, -.43, .05, kn); box(.135, .03, .28, mDark, 0, -.49, .05, kn);
      legs.push({ hp, kn });
    }
    return { g, arms, legs, hd };
  }
  const EV1 = astronaut(true), EV2 = astronaut(false);
  // EV1 rides the end of the robotic arm, feet in the foot restraint; EV2 works on the truss, tethered to a handrail
  EV1.g.position.copy(APFR).add(V(0, 1.02, 0)); EV1.g.rotation.set(0, .9, 0); iss.add(EV1.g);
  EV2.g.position.set(15.6, TY + .3, TD / 2 + 1.05); EV2.g.rotation.set(.25, .35, 0); iss.add(EV2.g);
  const teth = new T.Line(new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]), new T.LineBasicMaterial({ color: 0xbfc3c8 })); iss.add(teth);

  /* ---------- Hubble, drifting by ---------- */
  const hub = new T.Group(); scene.add(hub);
  { const hb = (m, ...a) => { const o = cyl(...a.slice(0, 3), m, ...a.slice(3)); hub.add(o); return o; };
    const t1 = add(new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 9.5, 64), mSilver), hub); t1.position.y = 1.2;
    const t2 = add(new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 3.6, 64), mSilver), hub); t2.position.y = -5.3;
    const ap = add(new T.Mesh(new T.CylinderGeometry(1.75, 1.75, .3, 48), mBlack), hub); ap.position.y = 6;
    const dr = new T.Group(); dr.position.set(0, 6.05, 1.9); hub.add(dr); const door = add(new T.Mesh(new T.CylinderGeometry(1.9, 1.9, .12, 48), mSilver), dr); door.position.z = -1.9; dr.rotation.x = -1.15;
    for (let k = 0; k < 6; k++) { const w = add(new T.Mesh(new T.PlaneGeometry(1.1, 2.4), mW), hub); const a = k * 1.05; w.position.set(Math.sin(a) * 2.13, -.5 + (k % 2) * 3, Math.cos(a) * 2.13); w.rotation.y = a; }
    for (const s of [-1, 1]) { const m = add(new T.Mesh(new T.CylinderGeometry(.06, .06, 3.2, 8), mGrey), hub); m.rotation.z = Math.PI / 2; m.position.set(s * 3.6, 0, 0);
      const pa = add(new T.Mesh(new T.BoxGeometry(2.45, 7.1, .05), mRusSol), hub); pa.position.set(s * 6.4, .3, 0); }
    for (const s of [-1, 1]) { const m = add(new T.Mesh(new T.CylinderGeometry(.05, .05, 4.6, 8), mGrey), hub); m.position.set(0, 0, s * 4.3); m.rotation.x = Math.PI / 2;
      const dish = add(new T.Mesh(new T.SphereGeometry(.65, 24, 10, 0, 6.29, 0, .9), mDrag), hub); dish.position.set(0, 0, s * 6.6); dish.rotation.x = s * Math.PI / 2; } }

  /* ---------- lights ---------- */
  const sunD = new T.DirectionalLight(0xfff4e8, 4); sunD.castShadow = true; scene.add(sunD, sunD.target);
  const SM = LOW ? 1024 : 4096; sunD.shadow.mapSize.set(SM, SM); const sc = sunD.shadow.camera; sc.left = -66; sc.right = 66; sc.top = 66; sc.bottom = -66; sc.near = 1; sc.far = 260;
  sunD.shadow.bias = -.0004; sunD.shadow.normalBias = .04;
  const earthD = new T.DirectionalLight(0x9ab8ff, 0); scene.add(earthD, earthD.target);
  const amb = new T.AmbientLight(0x6070a0, .02); scene.add(amb);
  // navigation strobes and the Cupola glow
  const flares = [];
  const flare = (p, c, s) => { const sp = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: c }))); sp.position.copy(p); sp.scale.setScalar(s); scene.add(sp); flares.push(sp); return sp; };
  const navR = flare(V(-57.6, TY, 0), new T.Color(3, .2, .15), 1.1), navG = flare(V(57.6, TY, 0), new T.Color(.2, 3, .6), 1.1), strobe = flare(V(0, 0, -47), new T.Color(3, 3, 3), 1.1), cupG = flare(V(-6.4, -3.1, -7.4), new T.Color(1.5, .9, .45), 2.6);

  /* ---------- environment: Earth and Sun as seen from the station, for reflections ---------- */
  const cubeRT = new T.WebGLCubeRenderTarget(LOW ? 128 : 256, { type: T.HalfFloatType }), cubeCam = new T.CubeCamera(.002, 40000, cubeRT);
  let pmrem = null, envRT = null, envAge = 1e9;

  /* ---------- camera path around the station (metres, station frame) ---------- */
  // t: ride time. pos, look
  const KI = [
    [-16, V(-34, 26, -205), V(2, -6, 0)],
    [-7, V(-26, 20, -170), V(3, -7, 2)],
    [-3.5, V(-18, 14, -132), V(4, -5, 4)],
    [0, V(-8, 10, -96), V(6, -3, 6)],
    [3, V(26, 12, -40), V(14, 4, 2)],
    [6, V(35, 12, 4), V(15, 6.5, 6)],
    [8.8, V(26.5, 10.4, 19.5), V(18.5, 8.6, 12)],
    [11.4, V(34, 22, 36), V(10, 6, -6)],
    [15, V(30, 62, 96), V(2, 0, -24)]
  ];
  function herm(K, t, j, out) {
    const n = K.length; if (t <= K[0][0]) return out.copy(K[0][j]); if (t >= K[n - 1][0]) return out.copy(K[n - 1][j]);
    let i = 0; while (i < n - 2 && t >= K[i + 1][0]) i++;
    const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
    const tan = (k, o2) => (k <= 0 || k >= n - 1) ? o2.set(0, 0, 0) : o2.subVectors(K[k + 1][j], K[k - 1][j]).multiplyScalar(1 / (K[k + 1][0] - K[k - 1][0]));
    const m0 = tan(i, _a), m1 = tan(i + 1, _b);
    return out.copy(K[i][j]).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(m0, (s3 - 2 * s2 + s) * h).addScaledVector(K[i + 1][j], -2 * s3 + 3 * s2).addScaledVector(m1, (s3 - s2) * h);
  }
  const _a = V(0, 0, 0), _b = V(0, 0, 0), lp = V(0, 0, 0), ll = V(0, 0, 0);
  const T_END = 15;
  // world-space camera for the ride's clock (only for t < T_END)
  function cam(t, P, L) { frameAt(t); herm(KI, t, 1, lp); herm(KI, t, 2, ll); toWorld(lp, P); toWorld(ll, L); }
  // where to hand over to the rest of the ride: same position, a far look point in the same direction
  function handover(P, L) { cam(T_END, P, L); const d = L.clone().sub(P).normalize(); L.copy(P).addScaledVector(d, 25); }

  const issCam = new T.PerspectiveCamera(50, 1, .3, 4000);
  const tmpV = V(0, 0, 0), tmpQ = new T.Quaternion();
  const hubPos = (t, out) => out.set(4 + (t - 9) * 1.1, 30 + (t - 9) * .9, 40 + (t - 9) * .5);
  const wHub = V(0, 0, 0), wIss = V(0, 0, 0), wEv = V(0, 0, 0);

  function update(t, tt, cw, R, mainScene, hide) {
    frameAt(t);
    // station-frame camera from the main camera (same pose, metres)
    issCam.position.copy(cw.position).sub(S0).applyQuaternion(QSi).multiplyScalar(1 / UPM);
    issCam.quaternion.copy(QSi).multiply(cw.quaternion);
    issCam.projectionMatrix.copy(cw.projectionMatrix); const e = issCam.projectionMatrix.elements, n = .25, f = 3000; e[10] = -(f + n) / (f - n); e[14] = -2 * f * n / (f - n);
    issCam.projectionMatrixInverse.copy(issCam.projectionMatrix).invert(); issCam.matrixWorldAutoUpdate = true; issCam.updateMatrixWorld();
    // light: the Sun (blocked by Earth until sunrise, reddened through the atmosphere), Earth's own glow from below
    sunLocal.copy(sN).applyQuaternion(QSi);
    const d = sunlit(), lit = Math.max(0, Math.min(1, (d - RE * .9985) / (RE * .0045)));
    const red = Math.max(0, 1 - (d - RE) / (RE * .01));
    sunD.intensity = 4.2 * lit; sunD.color.setRGB(1, 1 - .45 * red * lit, 1 - .75 * red * lit);
    sunD.position.copy(sunLocal).multiplyScalar(120); sunD.target.position.set(0, 0, 0);
    const dayBelow = Math.max(0, Math.min(1, -Math.cos(thAt(t) * deg) * -1 + .1)); // 0 deep night, grows after sunrise
    const sub = Math.max(0, Math.min(1, (thAt(t) - 88) / -18 * -1));
    earthD.intensity = .05 + 1.1 * Math.max(0, Math.min(1, (thAt(t) - 69) / 14)); earthD.position.set(0, -100, 0);
    amb.intensity = .02 + .04 * lit;
    // arrays turn to face the Sun
    const a = Math.atan2(-sunLocal.y, sunLocal.z); outer.forEach(og => og.rotation.x = a);
    // night lights
    const night = 1 - lit;
    mWin.emissiveIntensity = .9 * night + .12; mLamp.emissiveIntensity = 3;
    navR.material.opacity = navG.material.opacity = (Math.sin(tt * 3) > .6 ? 1 : .15) * (.35 + .65 * night);
    strobe.material.opacity = (Math.sin(tt * 5.3) > .93 ? 1 : 0) * (.4 + .6 * night); cupG.material.opacity = .65 * night;
    // the spacewalkers wave
    const wv = Math.sin(tt * 6.5), wAmp = Math.max(0, Math.min(1, (t - 3.5) / 1.2));
    const r1 = EV1.arms[0], l1 = EV1.arms[1];
    r1.sh.rotation.set(0, 0, -2.35 * wAmp - .15); r1.el.rotation.set(0, 0, (-.55 + wv * .5) * wAmp);
    l1.sh.rotation.set(-.35 - .5 * wAmp, 0, .25); l1.el.rotation.set(-.6, 0, 0);
    EV1.legs.forEach((l, i) => { l.hp.rotation.x = .05; l.kn.rotation.x = .1; });
    EV1.g.rotation.y = .9 + Math.sin(tt * .5) * .04;
    const w2 = Math.max(0, Math.min(1, (t - 5) / 1.2)), wv2 = Math.sin(tt * 6.1 + 1.3);
    const r2 = EV2.arms[0], l2 = EV2.arms[1];
    r2.sh.rotation.set(-.2 * (1 - w2), 0, (-2.2 * w2 - .2)); r2.el.rotation.set(-.7 * (1 - w2), 0, (-.5 + wv2 * .5) * w2);
    l2.sh.rotation.set(-1.25, 0, .3); l2.el.rotation.set(-.4, 0, 0);
    EV2.legs.forEach((l, i) => { l.hp.rotation.x = -.45 + i * .25 + Math.sin(tt * .7 + i) * .05; l.kn.rotation.x = .5; });
    EV2.g.position.y = TY + .3 + Math.sin(tt * .6) * .04;
    // tether from EV2 to the rail
    const tp = teth.geometry.attributes.position; EV2.g.updateMatrixWorld(); tmpV.set(.12, -.05, -.1); EV2.g.localToWorld(tmpV);
    tp.setXYZ(0, tmpV.x, tmpV.y, tmpV.z); tp.setXYZ(1, tmpV.x - .6, tmpV.y - .5, tmpV.z - .1); tp.setXYZ(2, 14.4, TY + TH / 2 - .3, TD / 2 + .35); tp.needsUpdate = true;
    hubPos(t, hub.position); hub.visible = t > 10.3; hub.rotation.set(.5, tt * .02 + .4, .9);
    // reflections: re-capture Earth and Sun now and then
    if (R && (envAge++ > 50)) {
      envAge = 0; toWorld(issCam.position.clone().set(0, 0, 0), cubeCam.position);
      hide(true); cubeCam.update(R, mainScene); hide(false);
      if (!pmrem) pmrem = new T.PMREMGenerator(R);
      envRT = pmrem.fromCubemap(cubeRT.texture, envRT); scene.environment = envRT.texture; scene.environmentIntensity = 1;
    }
  }
  function render(R) { R.clearDepth(); R.render(scene, issCam); }
  const worldOf = (l, out) => toWorld(l, out);

  /* ---------- meteors burning up 80-120 km below us (world units) ---------- */
  const NMT = 46, mA = [], rm = rng(31);
  const mtGeo = new T.BufferGeometry(), mP = new Float32Array(NMT * 4 * 3), mB = new Float32Array(NMT * 4 * 3), mT = new Float32Array(NMT * 4 * 4), mC = new Float32Array(NMT * 4 * 2), idx = [];
  for (let i = 0; i < NMT; i++) {
    const t0 = i < 30 ? -15.5 + rm() * 10 : -5 + rm() * 17, dur = .7 + rm() * .9;
    frameAt(t0 + .5);
    const fwd = 1.1 + rm() * 2.2, side = (rm() - .5) * 2.6;
    const dir = V(0, 0, 0).copy(SY).multiplyScalar(-.05).add(V(0, 0, 0).copy(S0).normalize().multiplyScalar(0)), surf = V(0, 0, 0).copy(S0).normalize().multiplyScalar(RE).addScaledVector(SZ, fwd).addScaledVector(SX, side);
    surf.normalize().multiplyScalar(RE + .018 + rm() * .006);
    const up = surf.clone().normalize(), tg = V(rm() - .5, rm() - .5, rm() - .5).cross(up).normalize();
    const L = .1 + rm() * .14, a = surf, b = surf.clone().addScaledVector(tg, L).addScaledVector(up, -L * .5);
    const br = i < 30 ? .8 + rm() * 1.6 : .4 + rm() * .6, sd = rm();
    for (let k = 0; k < 4; k++) { const j = i * 4 + k; mP.set([a.x, a.y, a.z], j * 3); mB.set([b.x, b.y, b.z], j * 3); mT.set([t0, dur, br, sd], j * 4); mC.set([k < 2 ? 0 : 1, k % 2 ? 1 : -1], j * 2); }
    const q = i * 4; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
  }
  mtGeo.setAttribute('position', new T.BufferAttribute(mP, 3)); mtGeo.setAttribute('aB', new T.BufferAttribute(mB, 3)); mtGeo.setAttribute('aT', new T.BufferAttribute(mT, 4)); mtGeo.setAttribute('aC', new T.BufferAttribute(mC, 2)); mtGeo.setIndex(idx);
  const mtU = { uG: { value: -99 }, uRes: { value: new T.Vector2(1, 1) } };
  const meteors = new T.Mesh(mtGeo, addB(new T.ShaderMaterial({ uniforms: mtU, depthWrite: false,
    vertexShader: `attribute vec3 aB; attribute vec4 aT; attribute vec2 aC; uniform float uG; uniform vec2 uRes; varying vec2 vC; varying float vA;
      void main(){ float p=(uG-aT.x)/aT.y; vA=aT.z*smoothstep(0.,.12,p)*(1.-smoothstep(.75,1.,p))*step(0.,p)*step(p,1.); vC=aC;
        float ph=clamp(p,0.,1.); vec3 H=mix(position,aB,ph), Tl=mix(position,aB,max(0.,ph-.55));
        vec4 h=projectionMatrix*viewMatrix*vec4(H,1.), tl=projectionMatrix*viewMatrix*vec4(Tl,1.);
        vec2 hs=h.xy/h.w, ts=tl.xy/tl.w; vec2 dd=(hs-ts)*uRes; float L=max(length(dd),1.); vec2 n=vec2(-dd.y,dd.x)/L;
        vec4 c=mix(tl,h,aC.x); float w=mix(1.2,4.2,aC.x); vec2 ext=(dd/L)*aC.x*3.; c.xy+=(n*aC.y*w+ext)/uRes*2.*c.w; gl_Position=vA>0.?c:vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec2 vC; varying float vA; void main(){ float s=exp(-vC.y*vC.y*3.); float a=pow(vC.x,2.2);
      vec3 col=mix(vec3(1.,.35,.12),vec3(.75,1.,.82),smoothstep(.55,1.,vC.x))+vec3(1.)*pow(vC.x,12.)*2.; gl_FragColor=vec4(col*a*s*vA*1.6,0.); }` })));
  meteors.frustumCulled = false;

  /* ---------- a comet: nucleus, coma, curved dust tail, straight blue ion tail (world units) ---------- */
  const NC = LOW ? 22000 : 64000, cg = new T.BufferGeometry(), cS = new Float32Array(NC), cBv = new Float32Array(NC * 3), cK = new Float32Array(NC * 2), cPos = new Float32Array(NC * 3), rc = rng(57);
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rc(); v = rc(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
  for (let i = 0; i < NC; i++) { const ty = i < NC * .55 ? 0 : i < NC * .85 ? 1 : 2; cS[i] = rc(); cBv.set([gauss(), gauss(), gauss()], i * 3); cK.set([ty, rc()], i * 2); }
  cg.setAttribute('position', new T.BufferAttribute(cPos, 3)); cg.setAttribute('aS', new T.BufferAttribute(cS, 1)); cg.setAttribute('aB', new T.BufferAttribute(cBv, 3)); cg.setAttribute('aK', new T.BufferAttribute(cK, 2));
  const coU = { uH: { value: V(0, 0, 0) }, uA: { value: V(0, 0, 0) }, uM: { value: V(0, 0, 0) }, uT: { value: 0 }, uScale: { value: 500 }, uG: { value: 0 }, uLd: { value: 150 }, uLi: { value: 240 } };
  const comet = new T.Points(cg, addB(new T.ShaderMaterial({ uniforms: coU, depthWrite: false,
    vertexShader: `attribute float aS; attribute vec3 aB; attribute vec2 aK; uniform vec3 uH,uA,uM; uniform float uT,uScale,uG,uLd,uLi; varying vec3 vC; varying float vI;
      void main(){ vec3 P1=normalize(cross(uA,uM)), P2=normalize(cross(uA,P1)); vec3 p; float b; float sz;
        if(aK.x<.5){ float s=fract(aS+uT*.012); s=s*s; p=uH+uA*s*uLd-uM*s*s*uLd*.42+(P1*aB.x*1.6+P2*aB.y*.55)*(.006+s*.13)*uLd; b=pow(1.-s,1.7)*smoothstep(0.,.02,s)*1.25; vC=mix(vec3(1.,.93,.8),vec3(1.,.8,.55),s); sz=.55+s*2.2; }
        else if(aK.x<1.5){ float s=fract(aS+uT*.05); p=uH+uA*s*uLi+(P1*aB.x+P2*aB.y)*(.0025+s*.02)*uLi+P1*sin(s*11.+aK.y*30.+uT*.4)*s*s*.025*uLi; b=pow(1.-s,1.15)*smoothstep(0.,.015,s)*.9; vC=vec3(.38,.62,1.); sz=.4+s*1.2; }
        else { p=uH+aB*1.1*(.35+aK.y); b=exp(-dot(aB,aB)*.35)*1.3; vC=vec3(.82,1.,.9); sz=.6; }
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float px=sz*uScale/max(-mv.z,.01); float ps=clamp(px,1.5,30.); gl_PointSize=ps; vI=b*uG*min(1.,px*px/(ps*ps)+.15)*(aK.x<.5?.075:aK.x<1.5?.11:.16); }`,
    fragmentShader: `varying vec3 vC; varying float vI; void main(){ vec2 d=gl_PointCoord-.5; float a=exp(-dot(d,d)*14.); gl_FragColor=vec4(vC*a*vI,0.); }` })));
  comet.frustumCulled = false;
  const nucleus = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(2.6, 2.9, 2.6) }))); nucleus.scale.setScalar(3.2);
  const comaG = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(.12, .2, .17) }))); comaG.scale.setScalar(16);
  const cometG = new T.Group(); cometG.add(comet, nucleus, comaG);
  const CH0 = V(30, 25, -380), CMV = V(.45, -.75, .35).normalize(), CA = sN.clone().negate();
  const cometHead = (t, out) => out.copy(CH0).addScaledVector(CMV, (t - 42) * 2.2);
  function cometUpdate(t, tt, on) {
    cometG.visible = on; if (!on) return;
    cometHead(t, coU.uH.value); coU.uA.value.copy(CA); coU.uM.value.copy(CMV); coU.uT.value = t; coU.uG.value = Math.min(1, (t - 31) / 4) * Math.min(1, (53 - t) / 3);
    nucleus.position.copy(coU.uH.value); comaG.position.copy(coU.uH.value); nucleus.material.opacity = comaG.material.opacity = coU.uG.value;
  }

  return { scene, iss, issCam, update, render, cam, handover, T_END, UPM, frameAt, worldOf, meteors, mtU, cometG, coU, cometUpdate, cometHead,
    issW: out => worldOf(V(0, 0, 0), out), evW: out => worldOf(V(17.5, 8.2, 9.5), out), hubW: (t, out) => worldOf(hubPos(t, V(0, 0, 0)), out), stationS0: S0, up: SY };
}
