// The worlds of scene 4, one for every project: what they share. The sky with real Rayleigh and Mie scattering, the fan of 140 000 points that carries the
// ground and follows the ship, and the noise that shapes the maps. Units: metres (the sky table: kilometres). The ship flies along -z; s = -z is the way it has flown.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass, noise3D } from './blackhole.js';
import { makeIsles } from './isles.js';
import { makeStorm } from './storm.js';
import { makeTowers } from './towers.js';
import { makeGlobes } from './globes.js';

const { PI, sin, cos, exp, sqrt, max, min, abs, acos } = Math, V = (x, y, z) => new T.Vector3(x, y, z), RE = 6371, RAD = PI / 180;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; }, v3 = a => `vec3(${a.map(f).join(',')})`;

/* ---------- the air: how strongly it scatters (per km), and the colour of the sun that comes through ---------- */
export const SKY = {
  sea: { R: [5.8e-3, 13.5e-3, 33.1e-3], M: 6.5e-3, O: [.65e-3, 1.88e-3, .085e-3], g: .78, sun: [-31, 5.2] },          // sun: degrees left of the way ahead, degrees above the horizon
  peak: { R: [6.6e-3, 12.6e-3, 24e-3], M: 6e-3, O: [.5e-3, 1.4e-3, .1e-3], g: .76, sun: [17, 8] }
};
export const sunDir = ([a, e]) => V(sin(a * RAD) * cos(e * RAD), sin(e * RAD), -cos(a * RAD) * cos(e * RAD));
export function sunAt(k, h, el, out = [0, 0, 0]) {
  const r = RE + h, m = sin(el), low = r * sqrt(1 - m * m) - RE, hid = m >= 0 ? 1 : min(1, max(0, (low + .5) / 7)); if (hid <= 0) return out.fill(0);
  const L = 1100, n = 60; let a = 0, b = 0, o = 0; for (let i = 0; i < n; i++) { const u = (i + .5) / n, t = u * u * L, w = 2 * u / n * L, y = max(sqrt(r * r + t * t + 2 * r * t * m) - RE, 0); a += exp(-y / 8) * w; b += exp(-y / 1.2) * w; o += max(0, 1 - abs(y - 25) / 15) * w; }
  for (let c = 0; c < 3; c++) out[c] = hid * exp(-(k.R[c] * a + k.M * b + k.O[c] * o)); return out;
}
const LUTMAP = `uniform float uH,uDip; uniform vec3 uSun;
  vec2 lutUV(vec3 d){ float el=asin(clamp(d.y,-1.,1.))+uDip, az=acos(clamp(dot(normalize(d.xz+1e-6),normalize(uSun.xz)),-1.,1.)); float v=el>=0.?.5+.5*sqrt(el/(1.5707963+uDip)):.5-.5*sqrt(-el/max(1.5707963-uDip,.01)); if(el>=0.) v=max(v,.5+.5/256.); else v=min(v,.5-.5/256.); return vec2(sqrt(az/3.14159265),v); }`;

/* ---------- noise for the maps: repeats without a seam, and is the same on every graphics chip ---------- */
const NOISE = `uvec2 pcg(uvec2 v){ v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v=v^(v>>16u); v.x+=v.y*1664525u; v.y+=v.x*1664525u; v=v^(v>>16u); return v; }
  vec2 h2(vec2 c){ uvec2 r=pcg(uvec2(ivec2(c)+1000)); return vec2(r)*(2./4294967295.)-1.; }
  // value and slope of gradient noise that repeats after per cells
  vec3 gn(vec2 p, vec2 per){ vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.); vec2 a=h2(mod(i,per)), b=h2(mod(i+vec2(1.,0.),per)), c=h2(mod(i+vec2(0.,1.),per)), d=h2(mod(i+1.,per)); float va=dot(a,f), vb=dot(b,f-vec2(1.,0.)), vc=dot(c,f-vec2(0.,1.)), vd=dot(d,f-1.); return vec3(va+u.x*(vb-va)+u.y*(vc-va)+u.x*u.y*(va-vb-vc+vd),a+u.x*(b-a)+u.y*(c-a)+u.x*u.y*(a-b-c+d)+du*(u.yx*(va-vb-vc+vd)+vec2(vb,vc)-va)); }
  // hills worn down by water: fine detail only where the slope so far is small
  float worn(vec2 p, vec2 per, int n, float k){ float a=0., b=1.; vec2 d=vec2(0.); for(int i=0;i<n;i++){ vec3 q=gn(p+float(i)*vec2(.37,.61),per); d+=q.yz; a+=b*q.x/(1.+dot(d,d)*k); b*=.5; p*=2.; per*=2.; } return a; }
  float ridge(vec2 p, vec2 per, int n){ float a=0., b=.5, w=1.; for(int i=0;i<n;i++){ float q=1.-abs(gn(p+float(i)*vec2(.53,.29),per).x)*2.; q*=q*w; w=clamp(q*1.6,0.,1.); a+=b*q; b*=.5; p*=2.; per*=2.; } return a; }
  float sq(float x){ return x*x; }`;

export async function makeWorlds(R, o) {
  const step = o.step || (async () => {}), rnd = rng(11), half = T.HalfFloatType, small = !!o.small;
  const RT = (w, h, mip, more) => new T.WebGLRenderTarget(w, h, { type: half, format: T.RGBAFormat, depthBuffer: false, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: !!mip, ...more }), REP = { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
  const lut = RT(128, 256), mir = RT(320, 180, true), PIC = { value: new T.Vector4(-1, -1, 1, 1) }, FULL = new T.Vector4(-1, -1, 1, 1), keep = new T.Vector4(), tN = { value: noise3D() };
  const bake = (frag, w, h, u = {}, aniso = 1) => { const t = RT(w, h, true, { ...REP, anisotropy: aniso }), m = fsMat({ tN, ...u }, `precision highp float; precision highp sampler3D; uniform sampler3D tN; varying vec2 vU; ${NOISE} ${frag}`); pass(R, m, t); R.setRenderTarget(null); m.dispose(); return t; };

  /* ---------- shared by every shader ---------- */
  const A0 = SKY.sea, U = {
    tN, tL: { value: lut.texture }, uT: { value: 0 }, uPix: { value: .001 }, uDark: { value: 1 }, uVP: { value: new T.Matrix4() }, uCam: { value: V(0, 100, 0) }, uYaw: { value: 0 }, uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() },
    uH: { value: 0 }, uDip: { value: 0 }, uSun: { value: sunDir(A0.sun) }, uBR: { value: V(...A0.R) }, uBO: { value: V(...A0.O) }, uBM: { value: A0.M }, uGm: { value: A0.g }, uGain: { value: 1 }, uSunC: { value: new T.Color(1, 1, 1) }, uAmb: { value: new T.Color(.2, .3, .5) }, uHaze: { value: 2.2e-4 }, uRes: { value: new T.Vector2(1, 1) }, uPic: PIC
  };
  const HEAD = `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform sampler2D tL; uniform mat4 uVP; uniform vec3 uCam,uSunC,uAmb; uniform float uT,uPix,uDark,uGain,uHaze; ${LUTMAP}
    // a place in the world -> the screen. Depth is logarithmic, behind the cockpit
    vec4 put(vec3 p){ vec4 q=uVP*vec4(p-uCam,1.); q.z=(.958+.0024*log2(max(q.w,0.)+1.))*q.w; return q; }
    // the air between the eye and a place at distance D in direction d
    vec3 air(vec3 c, vec3 d, float D){ float f=exp(-D*uHaze); float k=1.-f; vec3 h=textureLod(tL,lutUV(normalize(vec3(d.x,mix(.05,max(d.y,.0012),k*k),d.z))),0.).rgb*uGain; return c*mix(vec3(1.),vec3(1.,.96,.88),1.-f)*f+h*(1.-f); }
    float fres(float c){ float k=1.-clamp(c,0.,1.); return k*k*k*k*k; }`;
  const done = 'gl_FragColor=vec4(min(max(c,0.),vec3(60.))*uDark,1.);';

  /* the sky table: single scattering (Rayleigh, Mie, ozone) over view height and direction to the sun */
  const lutM = fsMat(U, `precision highp float; varying vec2 vU; uniform float uH,uDip,uBM,uGm; uniform vec3 uSun,uBR,uBO; const float RE=${RE}., PI=3.14159265;
    float chap(float h, float H, float m){ float X=RE/H, y=h/H, c=sqrt(X+y); if(m>=0.) return H*c/(c*m+1.)*exp(-y)*1.2533; float x0=sqrt(max(1.-m*m,0.))*(X+y), c0=sqrt(x0); return H*(2.5066*c0*exp(min(X-x0,20.))-1.2533*c/(1.-c*m)*exp(-y)); }
    vec3 sunT(float h, float m){ float r=RE+h, lo=r*sqrt(max(1.-m*m,0.))-RE; float vis=m>0.?1.:smoothstep(-2.,6.,lo); if(vis<=0.) return vec3(0.); return vis*exp(-(uBR*min(chap(h,8.,m),4000.)+uBM*min(chap(h,1.2,m),4000.)+uBO*(m>0.?15./max(m,.12):130.))); }
    void main(){ float v=(vU.y-.5)*2., el=v>=0.?v*v*(PI*.5+uDip)-uDip:-v*v*(PI*.5-uDip)-uDip, az=vU.x*vU.x*PI; vec2 su=normalize(uSun.xz); vec3 fw=vec3(su.x,0.,su.y), sd=vec3(-su.y,0.,su.x), d=(fw*cos(az)+sd*sin(az))*cos(el)+vec3(0.,sin(el),0.);
      float r0=RE+uH, b=r0*d.y, c=uH*(2.*RE+uH), dg=b*b-c, top=90., dt=b*b-(uH-top)*(2.*RE+uH+top); if(dt<0.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      float a=max(-b-sqrt(dt),0.), e=-b+sqrt(dt); if(v<0.&&dg>0.) e=min(e,-b-sqrt(dg)); if(uH<top) a=0.; if(e<=a){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      float mu=dot(d,uSun), pr=.0596831*(1.+mu*mu), g=uGm, pm=.1193662*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)); vec3 S=vec3(0.), od=vec3(0.);
      float tm=clamp(-b,a,e); const int N=32; float last=a; for(int i=0;i<N;i++){ float k=(float(i)+1.)/float(N), t; if(tm<=a+.01) t=mix(a,e,k*k); else if(tm>=e-.01) t=e-(e-a)*(1.-k)*(1.-k); else { float q=k*2.-1.; t=q<0.?tm-(tm-a)*q*q:tm+(e-tm)*q*q; }
        float m=(last+t)*.5, st=t-last; last=t; float r=sqrt(max(r0*r0+m*m+2.*m*b,1.)), h=max((c+m*m+2.*m*b)/(r+RE),0.), dr=exp(-h/8.), dm=exp(-h/1.2), oz=max(0.,1.-abs(h-25.)/15.); vec3 ex=(uBR*dr+uBM*dm+uBO*oz)*st, T=exp(-(od+ex*.5)); od+=ex; float ms=dot(uSun,d)*m+r0*uSun.y; S+=T*sunT(h,ms/r)*(uBR*dr*pr+uBM*.9*dm*pm)*st; }
      // light that has been scattered more than once keeps the shadows of the sky blue
      S+=vec3(.12,.21,.42)*(1.-exp(-od*2.))*.020*exp(-uH*.02)*smoothstep(-.1,.15,uSun.y);
      gl_FragColor=vec4(S*20.,dot(exp(-od),vec3(.33))); }`); lutM.name = 'sky table';

  /* ---------- the fan of points that carries the ground: 1.5 % of the distance apart, so it is equally fine everywhere on the screen ---------- */
  const NA = small ? 192 : 288, NR = small ? 340 : 500, R0 = 9, R1 = 62000, FAN = 136 * RAD, gg = new T.BufferGeometry(); { const p = new Float32Array(NA * NR * 3), ix = new Uint32Array((NA - 1) * (NR - 1) * 6); let k = 0; for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) p.set([i / (NA - 1), j / (NR - 1), 0], (j * NA + i) * 3); for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NA - 1; i++) { const a = j * NA + i; ix.set([a, a + 1, a + NA, a + NA, a + 1, a + NA + 1], k); k += 6; } gg.setAttribute('position', new T.BufferAttribute(p, 3)); gg.setIndex(new T.BufferAttribute(ix, 1)); }
  const GROUND = `uniform float uYaw; uniform sampler2D tH; uniform vec2 uSize; varying vec3 vW; vec2 mapUV(vec2 x){ return vec2(x.x/uSize.x+.5,-x.y/uSize.y); }
    vec2 fan(out float r){ float a=(position.x-.5)*${f(+FAN.toFixed(5))}+uYaw; r=${f(R0)}*pow(${f(R1 / R0)},position.y); return uCam.xz+r*vec2(sin(a),-cos(a)); }`;
  /* ---------- the sky above ---------- */
  const skyU = { ...U, uCl: { value: 1 } };
  const SKYV = { vertexShader: `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`, depthTest: true }, skyM = fsMat(skyU, `${HEAD} uniform mat4 uInvP,uCamW; uniform float uCl; varying vec2 vU;
    void main(){ vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)); vec4 L=textureLod(tL,lutUV(d),0.); vec3 c=L.rgb*uGain; float s=acos(clamp(dot(d,uSun),-1.,1.));
      if(d.y>-uDip){ c+=uSunC*(smoothstep(.0125,.0095,s)*34.+.42*exp(-s*24.)+.06*exp(-s*6.));
        if(uCl>0.&&d.y>.004){ // two layers of thin evening clouds, lit from below
          vec2 p=d.xz/(d.y+.055); vec4 a=textureLod(tN,vec3(p*vec2(.030,.052)+uT*.0008,.21),0.), b=textureLod(tN,vec3(p.x*.12+a.g*.10,p.y*.21+a.r*.12,.63),0.); float den=smoothstep(.47,.74,a.r*.72+b.r*.32+(b.b-.5)*.10)*smoothstep(.004,.075,d.y)*(1.-.55*smoothstep(.35,.9,d.y)); float ed=clamp(1.-den*1.2,0.,1.);
          vec3 lit=uSunC*(.20+1.25*pow(max(dot(d,uSun)*.5+.5,0.),9.))*(.5+.9*ed)+uAmb*.35; c=mix(c,lit,den*.80*uCl); } }
      ${done.replace('1.);', '0.);')} }`, SKYV); skyM.name = 'sky';
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), skyM); quad.frustumCulled = false; quad.renderOrder = 0;

  const inst = (geo, n, attr) => { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attr) g.setAttribute(k, new T.InstancedBufferAttribute(attr[k], attr[k].length / n)); g.instanceCount = n; return g; };
  const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  const C = { R, U, HEAD, GROUND, SKYV, done, bake, RT, inst, rng, rnd, small, step, f, v3, gg, ADD, fsMat, SKY, sunDir, RE };
  const globes = await makeGlobes(C), isles = await makeIsles(C); await step(.4); const storm = makeStorm(C, o.nexa || {}); await step(.5); const towers = makeTowers(C), list = [globes, isles, storm, towers], VP0 = globes.U.uVP0.value; let fresh = true;
  /* what breaks the frame: pins, speech bubbles and profiles are drawn a second time over the film bars, where they reach beyond the picture. uFilm = left, right, bottom, top of the picture (px) */
  const FILM = { value: new T.Vector4(0, 9e4, 0, 9e4) }; for (const l of list) for (const m of l.out || []) { const a = m.material, k = new T.ShaderMaterial({ uniforms: { ...a.uniforms, uFilm: FILM }, vertexShader: a.vertexShader, fragmentShader: a.fragmentShader.replace('precision highp float;', 'precision highp float; uniform vec4 uFilm;').replace('void main(){', 'void main(){ if(gl_FragCoord.y<uFilm.z||(gl_FragCoord.x>uFilm.x&&gl_FragCoord.x<uFilm.y&&gl_FragCoord.y<uFilm.w)) discard; '), side: a.side }); for (const p of ['transparent', 'depthWrite', 'blending', 'blendEquation', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha']) k[p] = a[p]; if (!a.transparent) { k.transparent = true; k.blending = T.NoBlending; } k.name = a.name + ' over the bars'; const q = new T.Mesh(m.geometry, k); q.frustumCulled = false; q.renderOrder = 42.5; l.meshes.push(q); if (l.flat) l.flat.push(q); }

  await step(.6);
  const m4 = new T.Matrix4(), meshes = [quad, ...list.flatMap(w => w.meshes), globes.veil]; let which = 0;
  const api = { U, skyU, globes, isles, storm, towers, meshes, mir, tN, pic: PIC.value, lut, materials: [lutM, skyM, storm.sky, globes.sky],
    resize(W, H) { U.uRes.value.set(W, H); }, film(x, y) { const r = U.uRes.value; FILM.value.set((.5 - x / 2) * r.x, (.5 + x / 2) * r.x, (.5 - y / 2) * r.y, (.5 + y / 2) * r.y); }, reset() { fresh = true; }, get which() { return which; },
    // which world is drawn: 0 = from outside, 1..3
    set(k) { if (k === which && quad.material !== null && api.ok) return; api.ok = true; which = k; list.forEach((w, i) => { for (const m of w.meshes) m.visible = i === k; }); quad.material = list[k].sky || skyM; },
    // the air of a world and the light in it. h = height above the sea (km)
    air(k, h, el = k.sun[1]) { U.uBR.value.set(...k.R); U.uBO.value.set(...k.O); U.uBM.value = k.M; U.uGm.value = k.g; U.uSun.value.copy(sunDir([k.sun[0], el])); U.uH.value = h; U.uDip.value = acos(RE / (RE + h)); },
    update(cam, pic, pix) { U.uPix.value = pix; U.uCam.value.setFromMatrixPosition(cam.matrixWorld); U.uInvP.value.copy(cam.projectionMatrixInverse); U.uCamW.value.copy(cam.matrixWorld); m4.extractRotation(cam.matrixWorldInverse); VP0.copy(U.uVP.value); U.uVP.value.multiplyMatrices(cam.projectionMatrix, m4); if (fresh) { VP0.copy(U.uVP.value); fresh = false; } const e = cam.matrixWorld.elements; U.uYaw.value = Math.atan2(-e[8], e[10]); },
    render() { if (which & 1) pass(R, lutM, lut); keep.copy(PIC.value); PIC.value.copy(FULL); pass(R, quad.material, mir); PIC.value.copy(keep); R.setRenderTarget(null); }
  };
  api.set(1); return api;
}
