// The ride's big moments, all procedural and drawn on the GPU:
// the Big Bang (the opening, and again at the very end) and a supernova whose shockwave hits the ship.
const NOISE = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
`;
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const mix = (a, b, k) => a + (b - a) * k;

function ringTex(T) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(.72, 'rgba(0,0,0,0)'); r.addColorStop(.86, 'rgba(255,255,255,.9)'); r.addColorStop(.9, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/* ============================== the Big Bang ============================== */
// tau (seconds): 0-2 a single point, 2 the bang, 2-6 the fireball (we are inside it), 6-8 the dark ages,
// 8-11 gravity pulls matter into a web and the first stars ignite, 11-14 galaxies form and we dive into ours.
export function makeBang(T, o) {
  const { LOW, addB, glowTex, rng } = o;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 1, 30000);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const C = V(0, 0, -300), HERO = V(260, -90, -1500), HN = V(.25, 1, .35).normalize();
  const N = LOW ? 70000 : 180000, r = rng(1337), g4 = s => { let x = 0; for (let i = 0; i < 4; i++) x += r(); return (x - 2) * s; };
  // the cosmic web the matter will fall into: nodes, filaments between neighbours, galaxies on the nodes
  const nodes = [];
  for (let i = 0; i < 64; i++) { const u = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u), rad = Math.pow(r(), .5) * 2600; nodes.push(V(C.x + Math.cos(a) * s * rad, C.y + u * rad * .7, C.z + Math.sin(a) * s * rad)); }
  nodes.push(HERO.clone());
  const segs = [];
  nodes.forEach((p, i) => { const d = nodes.map((q, j) => [p.distanceTo(q), j]).filter(x => x[1] !== i).sort((a, b) => a[0] - b[0]); segs.push([i, d[0][1]], [i, d[1][1]]); if (r() < .5) segs.push([i, d[2][1]]); });
  const gal = nodes.slice(0, 40).map(p => ({ p, n: V(r() - .5, r() - .5, r() - .5).normalize(), R: 60 + r() * 110 }));
  const dir = new Float32Array(N * 3), web = new Float32Array(N * 3), k = new Float32Array(N * 4);
  const tmp = V(0, 0, 0), b1 = V(0, 0, 0), b2 = V(0, 0, 0), j = V(0, 0, 0);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u), sp = Math.pow(r(), .55) * 3200 + 80;
    dir[i * 3] = Math.cos(a) * s * sp; dir[i * 3 + 1] = u * sp; dir[i * 3 + 2] = Math.sin(a) * s * sp;
    const x = r(); let kind = 0, rad = 0;
    if (x < .22) { // our future galaxy: a bulge and two arms
      kind = 1; b1.set(1, 0, 0).cross(HN).normalize(); b2.crossVectors(HN, b1);
      if (r() < .18) { tmp.copy(HERO).addScaledVector(b1, g4(30)).addScaledVector(b2, g4(30)).addScaledVector(HN, g4(18)); rad = 10; }
      else { const rr = Math.pow(r(), .62) * 330, arm = (r() < .5 ? 0 : Math.PI) + rr * .012 + g4(.35); tmp.copy(HERO).addScaledVector(b1, Math.cos(arm) * rr).addScaledVector(b2, Math.sin(arm) * rr).addScaledVector(HN, g4(8) * (1 - rr / 400)); rad = rr; }
    } else if (x < .5) { // other galaxies on the web
      kind = 2; const G = gal[(r() * gal.length) | 0], rr = Math.pow(r(), .7) * G.R, arm = (r() < .5 ? 0 : Math.PI) + rr * .03 + g4(.4);
      b1.set(0, 1, 0).cross(G.n); if (b1.lengthSq() < .01) b1.set(1, 0, 0); b1.normalize(); b2.crossVectors(G.n, b1);
      tmp.copy(G.p).addScaledVector(b1, Math.cos(arm) * rr).addScaledVector(b2, Math.sin(arm) * rr).addScaledVector(G.n, g4(4)); rad = rr;
    } else if (x < .88) { const sg = segs[(r() * segs.length) | 0]; tmp.lerpVectors(nodes[sg[0]], nodes[sg[1]], r()).add(j.set(g4(45), g4(45), g4(45))); }
    else { const u2 = r() * 2 - 1, a2 = r() * 6.2832, s2 = Math.sqrt(1 - u2 * u2), rd = Math.pow(r(), .4) * 3200; tmp.set(C.x + Math.cos(a2) * s2 * rd, C.y + u2 * rd, C.z + Math.sin(a2) * s2 * rd); }
    web[i * 3] = tmp.x; web[i * 3 + 1] = tmp.y; web[i * 3 + 2] = tmp.z;
    k[i * 4] = kind === 1 ? .8 + r() * 1.6 : .7 + Math.pow(r(), 3) * 3.2; k[i * 4 + 1] = r(); k[i * 4 + 2] = kind; k[i * 4 + 3] = rad;
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(web, 3)); geo.setAttribute('aDir', new T.BufferAttribute(dir, 3)); geo.setAttribute('aK', new T.BufferAttribute(k, 4));
  const pU = { uT: { value: 0 }, uScale: { value: 500 }, uC: { value: C }, uH: { value: HERO }, uHN: { value: HN } };
  const pts = new T.Points(geo, addB(new T.ShaderMaterial({
    uniforms: pU, depthTest: false,
    vertexShader: `uniform float uT,uScale; uniform vec3 uC,uH,uHN; attribute vec3 aDir; attribute vec4 aK; varying vec3 vCol; varying float vA;
      vec3 hot(float x){ vec3 a=mix(vec3(1.6,1.7,2.3),vec3(2.,1.45,.65),smoothstep(0.,.3,x)); vec3 b=mix(vec3(1.6,.5,.14),vec3(.3,.04,.02),smoothstep(.62,1.,x)); return mix(a,b,smoothstep(.3,.62,x)); }
      vec3 rot(vec3 v, vec3 a, float an){ float c=cos(an), s=sin(an); return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c); }
      void main(){
        float t=uT, e=max(t-2.,0.);
        vec3 pe=uC+aDir*(1.-exp(-e*1.15))*(1.+e*.04);
        vec3 pw=position; if(aK.z>.5&&aK.z<1.5) pw=uH+rot(position-uH,uHN,(t-7.)*.5*80./(aK.w+40.));
        float m=smoothstep(7.,11.,t); vec3 p=mix(pe,pw,m);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float ig=8.+aK.y*3.2;
        float hotA=step(2.,t)*exp(-e*.55);
        float ember=.12*smoothstep(2.,4.,t)*(1.-smoothstep(7.5,9.,t));
        float star=smoothstep(ig-.05,ig+.15,t)*(1.+2.5*exp(-max(t-ig,0.)*5.));
        vA=max(hotA*1.5+ember,star*(aK.z>.5?1.:.7))*smoothstep(4.,70.,-mv.z);
        vec3 sc=aK.z>.5&&aK.z<1.5?mix(vec3(1.3,1.,.65),vec3(.65,.82,1.35),smoothstep(30.,170.,aK.w)):mix(vec3(.72,.84,1.3),vec3(1.25,1.,.78),fract(aK.y*7.31));
        vCol=mix(hot(clamp(e/4.5,0.,1.)),sc,smoothstep(7.,9.5,t));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=t<2.?0.:clamp(aK.x*uScale/-mv.z*(1.+hotA*1.4),0.,30.);
      }`,
    fragmentShader: `varying vec3 vCol; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r2=dot(d,d)*4.; if(r2>1.) discard; float a=exp(-r2*4.)*(1.-r2); gl_FragColor=vec4(vCol*vA*a,1.); }`
  })));
  pts.frustumCulled = false; scene.add(pts);
  // the fireball: we end up inside it
  const fU = { uT: { value: 0 }, uA: { value: 0 } };
  const fire = new T.Mesh(new T.SphereGeometry(1, LOW ? 48 : 96, LOW ? 32 : 64), addB(new T.ShaderMaterial({
    uniforms: fU, side: T.DoubleSide, depthTest: false,
    vertexShader: `varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: NOISE + `uniform float uT,uA; varying vec3 vP,vN,vV; void main(){
      float f=fbm(vP*3.2+vec3(0.,0.,uT*.7)), f2=fbm(vP*8.-uT*.5); float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.4);
      float heat=clamp(f*1.15+f2*.55-.42,0.,1.); vec3 c=mix(vec3(1.3,.28,.05),vec3(2.4,1.6,.8),heat); c=mix(c,vec3(2.6,2.6,3.),smoothstep(.78,1.,heat));
      gl_FragColor=vec4(c*uA*(.3+fr*.9)*(.35+heat),1.); }`
  })));
  fire.position.copy(C); fire.frustumCulled = false; fire.renderOrder = -1; scene.add(fire);
  const ring = new T.Sprite(addB(new T.SpriteMaterial({ map: ringTex(T), color: new T.Color(1.4, 1.5, 2), depthTest: false }))); ring.position.copy(C); scene.add(ring);
  const seed = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(1, 1, 1), depthTest: false }))); seed.position.copy(C); scene.add(seed);
  const halo = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(1, 1, 1), depthTest: false }))); halo.position.copy(HERO); scene.add(halo);
  const P = V(0, 0, 0), L = V(0, 0, 0), Q = V(0, 0, 0), dive0 = V(0, 0, 0), dive1 = V(0, 0, 0);
  { b1.set(1, 0, 0).cross(HN).normalize(); dive0.copy(HERO).addScaledVector(HN, 380).addScaledVector(b1, 260); dive1.copy(HERO).addScaledVector(HN, 46).addScaledVector(b1, 30); }
  function update(tau, tt, dt, fin) {
    pU.uT.value = tau;
    // camera: inside the blast, then pulled back to watch the web form, then down into our galaxy
    P.set(0, 0, 0); L.copy(C);
    const back = ss((tau - 6) / 4.5); P.set(mix(0, -500, back), mix(0, 420, back), mix(0, 2200, back));
    if (fin) { const a = tt * .035; Q.copy(P).sub(C); Q.applyAxisAngle(b2.set(0, 1, 0), a); P.copy(C).add(Q); }
    if (!fin && tau > 10.4) { const a = ss((tau - 10.4) / 3.6); Q.lerpVectors(dive0, dive1, ss((tau - 12) / 2.1)); P.lerp(Q, a * a * (3 - 2 * a)); L.lerp(HERO, ss((tau - 10.4) / 1.6)); }
    const sh = tau > 2 ? 14 * Math.exp(-(tau - 2) * 1.4) : tau > 1.2 ? (tau - 1.2) * 2 : 0;
    if (sh > .01) P.add(Q.set(Math.sin(tt * 41) + Math.sin(tt * 23), Math.cos(tt * 37) + Math.sin(tt * 19), 0).multiplyScalar(sh));
    cam.position.copy(P); cam.lookAt(L); cam.updateMatrixWorld();
    // fireball, shock ring, the first point, our galaxy's glowing heart
    const fs = 20 + 1900 * Math.pow(ss((tau - 2) / 2.6), .7); fire.scale.setScalar(fs); fU.uT.value = tt; fU.uA.value = ss((tau - 2) / .2) * (1 - ss((tau - 3) / 3)) * 1.15; fire.visible = fU.uA.value > .002;
    const rk = (tau - 2) / 1.3; ring.visible = rk > 0 && rk < 1; ring.scale.setScalar(60 + rk * 5200); ring.material.opacity = (1 - rk) * (1 - rk);
    seed.visible = tau < 2.06; const pulse = 1 + .35 * Math.sin(tau * 26) * ss(tau / 2); seed.scale.setScalar((5 + 22 * ss(tau / 2)) * pulse); seed.material.color.setScalar(.4 + 2.6 * ss(tau / 1.95));
    halo.visible = tau > 9; halo.scale.setScalar(260); halo.material.color.setRGB(1.2, .95, .7).multiplyScalar(ss((tau - 9) / 3) * .55 * (fin ? 1 : 1 - ss((tau - 11.6) / 1.1))); halo.visible = false;
    const flash = Math.min(1, (tau > 1.9 && tau < 2 ? (tau - 1.9) / .1 : tau >= 2 ? Math.exp(-(tau - 2) * 2.2) : 0) + (fin ? 0 : ss((tau - 13.5) / .8)));
    return { flash, warp: tau > 2 ? 1.5 * Math.exp(-(tau - 2) * 1.1) : tau > 1.2 ? (tau - 1.2) * .4 : 0 };
  }
  function resize(W, H, scale) { cam.aspect = W / H; cam.fov = W / H < .8 ? 74 : 62; cam.updateProjectionMatrix(); pU.uScale.value = scale; }
  return { scene, cam, update, resize, END: 14.3 };
}

/* ============================== a supernova ============================== */
// l is the Milky Way scene's own clock: 23 a red giant swells, 27.3 its core collapses, 27.7 it explodes,
// the shockwave reaches the ship at hitT, the remnant glows and fades by 35.
export function makeNova(T, o) {
  const { LOW, addB, glowTex, rng, pos, dHit, hitT } = o;
  const grp = new T.Group(), V = (x, y, z) => new T.Vector3(x, y, z);
  const star = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(1, 1, 1) })));
  const flashS = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(1, 1, 1) })));
  const pulsar = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(.6, .8, 1.6) })));
  grp.add(star, flashS, pulsar);
  const sU = { uT: { value: 0 }, uA: { value: 0 }, uAge: { value: 0 } };
  const shell = new T.Mesh(new T.SphereGeometry(1, LOW ? 64 : 128, LOW ? 40 : 80), addB(new T.ShaderMaterial({
    uniforms: sU, side: T.DoubleSide, depthWrite: false,
    vertexShader: `varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: NOISE + `uniform float uT,uA,uAge; varying vec3 vP,vN,vV; void main(){
      float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
      float n=fbm(vP*4.+uT*.05); float rid=1.-abs(n*2.-1.); float fil=pow(rid,7.);
      float n2=fbm(vP*11.-uT*.08); float fil2=pow(1.-abs(n2*2.-1.),9.);
      vec3 hotc=vec3(.8,.95,2.2), warm=vec3(2.2,.75,.25), red=vec3(1.6,.22,.12);
      vec3 c=mix(hotc,mix(warm,red,smoothstep(.3,.8,n2)),smoothstep(.0,1.2,uAge));
      float a=(fr*.55+.08)*(.35+fil*2.6+fil2*1.4);
      gl_FragColor=vec4(c*a*uA,1.); }`
  })));
  shell.frustumCulled = false; grp.add(shell);
  // debris riding the shock
  const ND = LOW ? 3000 : 9000, r = rng(77), dd = new Float32Array(ND * 3), dk = new Float32Array(ND * 2);
  for (let i = 0; i < ND; i++) { const u = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u); dd[i * 3] = Math.cos(a) * s; dd[i * 3 + 1] = u; dd[i * 3 + 2] = Math.sin(a) * s; dk[i * 2] = .72 + r() * .38; dk[i * 2 + 1] = r(); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dd, 3)); dg.setAttribute('aK', new T.BufferAttribute(dk, 2));
  const dU = { uR: { value: 1 }, uA: { value: 0 }, uScale: { value: 500 } };
  const deb = new T.Points(dg, addB(new T.ShaderMaterial({
    uniforms: dU, depthWrite: false,
    vertexShader: `uniform float uR,uA,uScale; attribute vec2 aK; varying vec3 vC; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position*uR*aK.x,1.);
      vC=mix(vec3(2.,1.3,.6),vec3(.7,.85,2.),aK.y); vA=uA*smoothstep(2.,40.,-mv.z); gl_Position=projectionMatrix*mv; gl_PointSize=clamp((2.+aK.y*5.)*uScale/-mv.z,0.,22.); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r2=dot(d,d)*4.; if(r2>1.) discard; gl_FragColor=vec4(vC*vA*exp(-r2*3.),1.); }`
  })));
  deb.frustumCulled = false; grp.add(deb);
  const S0 = 230, D = [dHit[0], dHit[1]];
  function update(l, tt, port) {
    const on = l > 22.5 && l < 36; grp.visible = on; if (!on) return { flash: 0, shake: 0 };
    grp.position.copy(pos[port ? 1 : 0]); const dh = D[port ? 1 : 0];
    // the red giant swells and throbs, then the core collapses
    const pre = l < 27.3, col = l >= 27.3 && l < 27.7;
    star.visible = l < 27.75;
    if (pre) { const sw = ss((l - 23) / 4.2); star.scale.setScalar(S0 * (1 + .5 * sw) * (1 + .1 * Math.sin(tt * (6 + sw * 10)))); star.material.color.setRGB(1.35, .3 + .14 * (1 - sw), .1).multiplyScalar(ss((l - 22.5) / 1.2)); }
    else if (col) { const c = (l - 27.3) / .4; star.scale.setScalar(S0 * mix(1.5, .06, c * c)); star.material.color.setRGB(1.6, 1.8, 2.6); }
    const age = l - 27.7, boom = age > 0;
    flashS.visible = boom && age < 3; flashS.scale.setScalar(500 + age * 1300); flashS.material.color.setRGB(1.7, 1.6, 1.5).multiplyScalar(boom ? Math.exp(-age * 2.4) : 0);
    const R = boom ? dh * Math.pow(age / (hitT - 27.7), .75) : 0, env = ss(age / .3) * (1 - ss((l - 31) / 4));
    shell.visible = boom && env > .002; shell.scale.setScalar(Math.max(1, R)); sU.uT.value = tt; sU.uA.value = env * 1.1; sU.uAge.value = Math.max(0, age) / 3;
    deb.visible = shell.visible; dU.uR.value = Math.max(1, R); dU.uA.value = env;
    pulsar.visible = age > .8 && l < 35; const pf = .5 + .5 * Math.sin(tt * 32); pulsar.scale.setScalar(70 + pf * 40); pulsar.material.opacity = (1 - ss((l - 32.5) / 2.5)) * (.5 + pf * .5);
    const hit = l - hitT;
    const flash = (boom ? .7 * Math.exp(-age * 4.5) : 0) + (hit > 0 ? .6 * Math.exp(-hit * 4) : 0);
    const shake = (pre ? .35 * ss((l - 25) / 2) : 0) + (col ? .6 : 0) + (boom && age < 1.2 ? 1.2 * Math.exp(-age * 3) : 0) + (hit > 0 ? 3.2 * Math.exp(-hit * 1.5) : 0);
    return { flash, shake };
  }
  function resize(scale) { dU.uScale.value = scale; }
  return { grp, update, resize };
}
