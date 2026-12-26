// Scene 5: the universe as something a program draws, and what is left of it when the program breaks. The three planets are cut into pieces like broken plates;
// a piece that comes loose flies off, turns in the sunlight and leaves only the wireframe behind. Cells of the sky are missing. The wave of light puts it all back.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass, noise3D } from './blackhole.js';
import { milkyCube, starList } from './sky.js';
import { ESCORT } from './voyage.js';
import { GROUND3 } from './globes.js';

const { PI, sin, cos, sqrt, max, min, pow } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* how the globes turn: speed, angle at the start, tilt (the numbers of globes.js), and the way from the map of a planet to the world */
const TURN = [[.9, 4.2, .36], [1.3, .7, -.25], [.7, 1.9, .18]];
export const toWorld = (i, n, spin, out) => { const [k, a0, t] = TURN[i], a = spin * k + a0, c = cos(a), s = sin(a), x = n.x * c - n.z * s, y = n.y, z = n.x * s + n.z * c, ct = cos(t), st = sin(t); return out.set(x * ct + y * st, -x * st + y * ct, z); };
export const toMap = (i, n, spin, out) => { const [k, a0, t] = TURN[i], ct = cos(t), st = sin(t), x = n.x * ct - n.y * st, y = n.x * st + n.y * ct, z = n.z, a = spin * k + a0, c = cos(a), s = sin(a); return out.set(x * c + z * s, y, -x * s + z * c); };
/* the wave: its angle from the middle after a time, and the time it needs for an angle */
export const WAVE = { k: 1.25, p: 1.55, at: s => s <= 0 ? 0 : 1.25 * pow(s, 1.55), when: a => pow(a / 1.25, 1 / 1.55) };

/* ---------- a globe in pieces: an icosahedron cut finer and finer; some parts stay together as large plates ---------- */
function shell(depth, keep, rnd, when) {
  const g = (1 + sqrt(5)) / 2, P = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(p => V(...p).normalize()), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const L = [], mid = (a, b) => a.clone().add(b).normalize(), four = (a, b, c, [x, y, z]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r, [0, y, z]], [p, b, q, [x, 0, z]], [r, q, c, [x, y, 0]], [p, q, r, [0, 0, 0]]]; };      // the three numbers: is this side an edge of the plate?
  const fill = (a, b, c, e, l, p) => { if (l === depth) L.push([a, b, c, e, p]); else for (const k of four(a, b, c, e)) fill(...k, l + 1, p); };
  const cut = (a, b, c, l) => { if (l === depth || rnd() < (keep[l] || 0)) { const m = V(0, 0, 0).add(a).add(b).add(c).normalize(), s = m.angleTo(a), r = [rnd(), rnd(), rnd(), rnd()]; fill(a, b, c, [1, 1, 1], l, { m, s, r, t: when(m, s, r), h: .025 + .045 * rnd() }); } else for (const k of four(a, b, c, [0, 0, 0])) cut(k[0], k[1], k[2], l + 1); }; for (const [a, b, c] of F) cut(P[a], P[b], P[c], 0);
  const n = L.length, A = { aP: [4, new Float32Array(n * 24)], aC: [4, new Float32Array(n * 24)], aR: [4, new Float32Array(n * 24)], aB: [4, new Float32Array(n * 24)], aE: [3, new Float32Array(n * 18)] }, solid = [], wire = [];
  L.forEach(([a, b, c, e, p], i) => { [a, b, c, a, b, c].forEach((q, j) => { const k = (i * 6 + j) * 4, r = j < 3 ? 1 : 1 - p.h; A.aP[1].set([q.x, q.y, q.z, r], k); A.aC[1].set([p.m.x, p.m.y, p.m.z, p.s], k); A.aR[1].set(p.r, k); A.aB[1].set([j % 3 === 0 ? 1 : 0, j % 3 === 1 ? 1 : 0, j % 3 === 2 ? 1 : 0, p.t], k); A.aE[1].set(e, (i * 6 + j) * 3); });
    const o = i * 6; wire.push(o, o + 1, o + 2); solid.push(o, o + 1, o + 2, o + 5, o + 4, o + 3); [[1, 2], [2, 0], [0, 1]].forEach(([x, y], s) => { if (e[s]) solid.push(o + y, o + x, o + x + 3, o + y, o + x + 3, o + y + 3); }); });
  const mk = ix => { const G = new T.BufferGeometry(); for (const k in A) G.setAttribute(k, A[k][2] || (A[k][2] = new T.BufferAttribute(A[k][1], A[k][0]))); G.setAttribute('position', G.getAttribute('aE')); G.setIndex(new T.BufferAttribute(n * 6 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return G; };
  return { solid: mk(solid), wire: mk(wire), n };
}

export async function makeGlitch(R, o) {
  const [cube, list] = await Promise.all([milkyCube(R), starList()]), rnd = rng(41), small = !!o.small, step = o.step || (async () => {}), PIC = { value: new T.Vector4(-1, -1, 1, 1) }, FULL = new T.Vector4(-1, -1, 1, 1), keep = new T.Vector4();
  const mir = new T.WebGLRenderTarget(320, 180, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true });
  const U = {
    tN: { value: noise3D() }, tMw: { value: cube.texture }, uSky: { value: new T.Matrix3() }, uSkyI: { value: new T.Matrix3() }, uT: { value: 0 }, uV: { value: 0 }, uPix: { value: .001 }, uDark: { value: 1 }, uRes: { value: new T.Vector2(1, 1) }, uPic: PIC, uVP: { value: new T.Matrix4() }, uVP0: { value: new T.Matrix4() }, uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() },
    uGb: { value: [0, 1, 2].map(i => new T.Vector4(i * 3 - 3, 0, -9, 1)) }, uSunW: { value: V(.60, .46, .62).normalize() }, uSpin: { value: 0 }, uAir: { value: [1, 1, 1] }, uStar: { value: 1 }, uMw: { value: .42 }, uGain: { value: 1 }, uEsc: { value: new T.Vector4(0, 0, 0, 0) }, uEscV: { value: new T.Vector2(0, 0) }, uEscL: { value: 0 },
    uGone: { value: 0 }, uBurst: { value: 0 }, uSpike: { value: 0 }, uStep: { value: 0 }, uWc: { value: V(0, 0, -1) }, uTw: { value: -1 }, uWr: { value: 0 }, uWA: { value: 1 }, uMir: { value: 0 }
  };
  { const q = new T.Quaternion().setFromEuler(new T.Euler(.35, 2.2, .9)), m = new T.Matrix4().makeRotationFromQuaternion(q); U.uSky.value.setFromMatrix4(m); U.uSkyI.value.copy(U.uSky.value).transpose(); }
  const HEAD = `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform float uT,uV,uPix,uDark,uTw,uWr,uGone,uStep; uniform vec3 uWc,uSunW; uniform vec4 uGb[3];
    const vec3 GRN=vec3(.16,1.,.42), ERR=vec3(1.,.10,.055);
    float ang(vec3 d){ return acos(clamp(dot(d,uWc),-1.,1.)); }
    // seconds since the wave went through this direction; below 0: not yet
    float past(vec3 d){ return uTw<=0.?-1.:uTw-pow(ang(d)/${WAVE.k},${(1 / WAVE.p).toFixed(5)}); }`;
  const CELL = `vec3 h3(vec3 p){ p=fract((p+.5)*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
    // the sky is a box made of square tiles, some large, some small. xy = place in the tile, z = tiles per side, w = when this one goes missing (0..1)
    vec4 tile(vec3 d, out vec3 id){ vec3 a=abs(d); vec2 u; float f; if(a.z>=a.x&&a.z>=a.y){ u=d.xy/a.z; f=d.z>0.?0.:1.; } else if(a.x>=a.y){ u=d.zy/a.x; f=d.x>0.?2.:3.; } else { u=d.xz/a.y; f=d.y>0.?4.:5.; }
      u=atan(u)*.6366198+.5; float N=4.; vec2 i=floor(u*N); vec3 h=h3(vec3(i,f)); if(h.x>.25){ N=8.; i=floor(u*N); h=h3(vec3(i,f+8.)); if(h.x>.45){ N=16.; i=floor(u*N); h=h3(vec3(i,f+16.)); } } id=vec3(i,f+N); return vec4(u*N-i,N,h.y); }`;
  const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, WIN = { vertexShader: `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`, depthTest: true }, q4 = new T.PlaneGeometry(2, 2);

  /* ---------- the sky: Milky Way, the air round the planets, the small ship, and the tiles that are missing ---------- */
  const skyM = fsMat(U, `${HEAD} ${CELL} uniform mat4 uInvP,uCamW; uniform samplerCube tMw; uniform mat3 uSky; uniform float uMw,uEscL,uMir,uAir[3],uGain; uniform vec4 uEsc; uniform vec2 uEscV; varying vec2 vU; ${ESCORT}
    void main(){ vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)), m=textureLod(tMw,uSky*d,0.).rgb, c=mix(vec3(dot(m,vec3(.3,.55,.15))),m,.8)*uMw; float pa=past(d);
      if(uGone>.001&&uMir<.5){ vec3 id; vec4 t=tile(d,id); float gone=smoothstep(t.w,t.w+.03,uGone), back=pa>0.?1.:0.; vec2 e=min(t.xy,1.-t.xy)*1.5707963/t.z/uPix; float ln=smoothstep(1.7,.5,min(e.x,e.y)), cr=smoothstep(1.4,.6,min(e.x,e.y))*step(max(e.x,e.y),9.);
        if(gone>.01){ vec3 r=h3(vec3(id.xy,id.z+7.*floor(uStep*.5+t.w*3.))); float y=t.xy.y*(6.+floor(r.x*3.)*5.), row=floor(y), w=h3(vec3(row,id.x+id.y*37.,id.z)).x, bar=step(fract(y),.55)*step(t.xy.x,.12+.72*w)*step(.12,t.xy.x)*step(.72,r.y); vec3 hole=vec3(.0035,.003,.0045)+ERR*(.050*ln+.30*cr+.030*bar); c=mix(c,hole,gone*(1.-back)); }
        float q=max(pa,0.); c+=GRN*back*step(.02,uGone)*(ln*.55+.035)*exp(-q*5.); }
      for(int i=0;i<3;i++){ vec4 g=uGb[i]; float b=dot(g.xyz,d), R=g.w, h=sqrt(max(dot(g.xyz,g.xyz)-b*b,0.)); if(b<=0.||h>R*1.6) continue; vec3 k=i==0?vec3(.24,.52,1.):i==1?vec3(.10,.42,.58):vec3(.86,.70,.62), s=normalize(d*b-g.xyz); float x=max(h-R,0.)/R, nl=dot(s,uSunW), day=smoothstep(-.30,.45,nl); k=mix(k,vec3(1.,.42,.16)*.8,smoothstep(.34,-.06,nl)*(i==1?.25:.8));
        c+=k*day*(exp(-x*62.)*1.15+exp(-x*15.)*.10)*smoothstep(.5,.35,x)*uAir[i]; if(h<R){ c+=ERR*.012*(1.-uAir[i]); if(uMir>.5){ vec3 n=normalize(d*(b-sqrt(R*R-h*h))-g.xyz); c=mix(c,(i==0?vec3(.16,.30,.48):i==1?vec3(.08,.16,.22):vec3(.62,.52,.44))*max(dot(n,uSunW)*1.2,0.),uAir[i]); } } }
      if(uMir>.5){ vec4 e=escort(d); c=c*(1.-e.a)+e.rgb; } if(uMir>.5&&uWr>0.){ float x=ang(d)-uWr; c+=GRN*(exp(-x*x*90.)*5.+(x<0.?exp(x*3.)*.5:0.))*smoothstep(1.6,.6,uTw); }
      gl_FragColor=vec4(min(max(c,0.),vec3(60.))*uDark,0.); }`, WIN); skyM.name = 'sky with holes'; const sky = new T.Mesh(q4, skyM); sky.renderOrder = 0;

  /* ---------- the stars: real ones, until their tile is missing; some are pulled out into long lines ---------- */
  const inst = (geo, n, attr) => { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attr) g.setAttribute(k, new T.InstancedBufferAttribute(attr[k], attr[k].length / n)); g.instanceCount = n; return g; };
  const stars = new T.Mesh(inst(q4, list.n, { aP: list.dir, aC: list.col }), new T.ShaderMaterial({ uniforms: U, ...ADD, vertexShader: `${HEAD} ${CELL} uniform mat4 uVP,uVP0; uniform mat3 uSkyI; uniform vec2 uRes; uniform float uStar,uAir[3],uSpike; attribute vec3 aP; attribute vec4 aC; varying vec2 vQ; varying float vL,vBox; varying vec3 vC; void none(){ gl_Position=vec4(2.,2.,2.,1.); }
      bool behind(vec3 d){ for(int i=0;i<3;i++){ vec4 g=uGb[i]; float b=dot(d,g.xyz); if(uAir[i]>.5&&b>0.&&dot(g.xyz,g.xyz)-b*b<g.w*g.w) return true; } return false; }
      void main(){ vec3 d=uSkyI*aP; vec4 q=uVP*vec4(d,0.), p=uVP0*vec4(d,0.); vBox=0.; if(uStar<.004||q.w<.03||behind(d)){ none(); return; } vec2 b=q.xy/q.w*.5*uRes, a=p.w>.03?mix(b,p.xy/p.w*.5*uRes,.5):b, m=b-a; float k=1., r=mix(.62,1.05,clamp(log(aC.w)/4.8,0.,1.))*uRes.y/1080.; vec3 tint=aC.rgb;
        if(uGone>.001&&past(d)<0.){ vec3 id; vec4 t=tile(d,id); if(uGone>t.w+.015){ none(); return; } vec3 h=h3(vec3(floor(d.xy*400.),floor(d.z*400.)+floor(uStep))); if(h.x<uSpike*.30){ float g=uRes.y/72.; b=(floor(b/g)+.5)*g; m=vec2(0.,uRes.y*(.02+.22*h.y*h.y*h.y)); a=b-m; vBox=1.; k=2.6; tint=mix(vec3(1.),h.z>.5?vec3(1.,.25,.2):vec3(.4,1.,1.),.75); r*=1.2; } }
        float l=min(length(m),uRes.y*.3); vec2 u=l>.01?normalize(m):vec2(1.,0.), w=vec2(-u.y,u.x), z=position.xy*vec2(l*.5+r*2.6+.5,r*2.6+.5); vQ=z/r; vL=l*.5/r; vC=mix(vec3(1.),tint,.85)*pow(aC.w,1.12)*.085*uStar*k/(1.+l*.5/max(r,.5)*(1.-.75*vBox)); if(max(vC.r,max(vC.g,vC.b))<.0015){ none(); return; } gl_Position=vec4((b-u*l*.5+u*z.x+w*z.y)/uRes*2.,.9999,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vQ; varying float vL,vBox; varying vec3 vC; void main(){ vec2 q=vec2(max(abs(vQ.x)-vL,0.),vQ.y); float a=vBox>.5?step(max(q.x,abs(q.y)),.8)*(.25+.75*smoothstep(-vL,vL,vQ.x)):exp(-dot(q,q)*1.1); if(a<.003) discard; gl_FragColor=vec4(vC*a,0.); }` })); stars.renderOrder = 1; stars.material.name = 'stars of scene 5';

  /* ---------- the planets in pieces, and their wireframes ---------- */
  const MOVE = i => `
#define G uGb[${i}]
    attribute vec4 aP,aC,aR,aB; attribute vec3 aE; uniform mat4 uVP; uniform float uSpin,uBurst; const vec3 AX=vec3(${sin(TURN[i][2]).toFixed(6)},${cos(TURN[i][2]).toFixed(6)},0.);
    vec3 back(vec3 n){ float a=uSpin*${TURN[i][0].toFixed(2)}+${TURN[i][1].toFixed(2)}, c=cos(a), s=sin(a); n=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c); return vec3(n.x*${cos(TURN[i][2]).toFixed(6)}+n.y*${sin(TURN[i][2]).toFixed(6)},-n.x*${sin(TURN[i][2]).toFixed(6)}+n.y*${cos(TURN[i][2]).toFixed(6)},n.z); }
    vec3 turn(vec3 v, vec3 k, float a){ float c=cos(a), s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
    vec4 put(vec3 p){ vec4 q=uVP*vec4(p,1.); q.z=(.957+.007*log2(max(q.w,0.)+1.))*q.w; return q; }`;
  const rim = ['vec3(.24,.52,1.)', 'vec3(.10,.42,.58)', 'vec3(.86,.70,.62)'], fn = ['isles', 'storm', 'cream'], tint = ['vec3(1.,.62,.50)', 'vec3(.50,.88,1.)', 'vec3(1.,.84,.60)'], sets = [];
  for (let i = 0; i < 3; i++) {
    const g = shell(i || small ? 3 : 4, i || small ? { 1: .04, 2: .30 } : { 2: .16, 3: .32 }, rnd, (m, s, r) => o.when(i, m, s, r)); await step((i + 1) / 3);
    const solid = new T.Mesh(g.solid, new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `${HEAD} ${MOVE(i)} varying vec3 vB,vN0,vP,vD,vS,vE; varying vec4 vK;
        void main(){ vec3 c0=back(aC.xyz), n0=back(aP.xyz); float a=max(uV-aB.w,0.), pa=past(normalize(G.xyz+c0*G.w))-.14*aR.x, q=clamp(pa/.80,0.,1.); q=q*q*(3.-2.*q); float w=1.-q;      // a = seconds since this piece came loose, w = 0: it is home again
          float k=(1.-exp(-a*1.9))*w, L=(.05+uBurst*(.10+1.30*aR.x*aR.x*aR.x+.55*aR.y*(1.-min(aC.w*3.,.85))))*k, sw=-(.10+.60*aR.z)*(1.-exp(-a*.24))*uBurst*w*pow(1.+L,-1.5), an=(aR.w-.35)*6.*(1.-exp(-a*.5))*(.12+uBurst)*w; vec3 ax=normalize(aR.yzw-.5+vec3(.013,.017,.011));
          vec3 p=turn(c0,AX,sw)*(1.+L)+turn(turn(n0*aP.w-c0,AX,sw),ax,an); if(a<=0.||w<=0.) p=n0*aP.w; vP=G.xyz+p*G.w; vB=aB.xyz; vE=aE; vN0=n0; vS=turn(turn(uSunW,ax,-an),AX,-sw); vD=turn(turn(vP,ax,-an),AX,-sw); vK=vec4(aP.w>.9999?1.:0.,uV-aB.w,max(pa-.80,0.)*step(.80,pa),k); gl_Position=put(vP); }`,
      fragmentShader: `${HEAD} uniform float uSpin; varying vec3 vB,vN0,vP,vD,vS,vE; varying vec4 vK; vec3 uSunD; ${GROUND3}
        void main(){ vec3 w=fwidth(vB), e3=mix(vec3(1.),smoothstep(vec3(0.),w*2.6,vB),vE), gn=normalize(cross(dFdx(vP),dFdy(vP))); float R=uGb[${i}].w, D=length(vP), px=uPix*D/R, edge=1.-min(e3.x,min(e3.y,e3.z)), loose=vK.y>0.?1.:0., hot=exp(-max(vK.y,0.)*1.5)*loose*(1.-step(1e-4,vK.z)); uSunD=normalize(vS); vec3 n=normalize(vN0), d=normalize(vD), c; float mu=max(-dot(n,d),0.);
          if(vK.x>.995){ c=${fn[i]}(n,d,px*(1.+1.2*min(vK.w*4.,1.))/max(mu,.08),mu,0.); float nl=dot(n,uSunD), day=smoothstep(-.30,.45,nl); vec3 k=mix(${rim[i]},vec3(1.,.42,.16)*.8,smoothstep(.34,-.06,nl)*${i === 1 ? '.25' : '.8'}); c+=k*day*(pow(1.-mu,3.2)*1.25+.05)*(1.-.9*min(vK.w*3.,1.)); c+=ERR*edge*(hot*4.2+.20*vK.w)+ERR*hot*.10; c+=GRN*edge*exp(-vK.z*3.4)*step(1e-4,vK.z)*3.; }
          else { if(dot(gn,vP)>0.) gn=-gn; vec4 r=textureLod(tN,n*3.7+vK.x*.21,0.); c=vec3(.052,.046,.050)*(.25+1.2*r.r)*(max(dot(gn,uSunW),0.)*1.5+.10)+ERR*(.022+.55*hot)*(1.-vK.x)+ERR*vK.x*hot*1.3+ERR*edge*(.10+hot*1.2)*(1.-vK.x); }      // broken edge and underside: dark rock that glows where it tore
          gl_FragColor=vec4(min(c,vec3(40.))*uDark,1.); }` })); solid.renderOrder = -6; solid.material.name = 'planet ' + i + ' in pieces';
    const wire = new T.Mesh(g.wire, new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, ...ADD, vertexShader: `${HEAD} ${MOVE(i)} uniform float uSpike; varying vec3 vB; varying vec4 vK; varying float vF;
        void main(){ vec3 c0=back(aC.xyz), n0=back(aP.xyz); float a=uV-aB.w, pa=past(normalize(G.xyz+c0*G.w))-.14*aR.x; if(a<0.||pa>1.25){ gl_Position=vec4(2.,2.,2.,1.); return; }
          float hv=fract(sin(dot(floor(aP.xyz*256.+.5),vec3(12.9898,78.233,37.719)))*43758.5453), sp=step(1.-.05*uSpike,fract(hv*17.31+floor(uStep+hv*5.)*.61803))*uSpike; vec3 p=G.xyz+n0*G.w*(.994+sp*(.25+2.4*fract(hv*91.7)*fract(hv*37.3))); vB=aB.xyz; vK=vec4(a,pa,aR.x,sp); vF=dot(n0,-normalize(p)); gl_Position=put(p); }`,
      fragmentShader: `${HEAD} uniform vec2 uRes; varying vec3 vB; varying vec4 vK; varying float vF; void main(){ vec3 w=fwidth(vB)*(.35+uRes.y/1500.), l=smoothstep(w*1.5,w*.4,vB); float e=max(l.x,max(l.y,l.z)); if(e<.01) discard; float age=vK.x, heal=vK.y>0.?1.:0.; vec3 c=mix(ERR*3.4,mix(${tint[i]},vec3(1.),.25)*.24,smoothstep(0.,1.5,age)); c+=mix(ERR,${tint[i]},.4)*.7*pow(.5+.5*sin(uV*2.2+vK.z*40.),12.);
          c=mix(c,GRN*2.6*exp(-max(vK.y,0.)*2.2),heal); c*=vF>0.?1.:.34; c*=smoothstep(.0,.25,abs(vF))*.7+.3; gl_FragColor=vec4(c*e*uDark*smoothstep(0.,.10,age),0.); }` })); wire.renderOrder = 2; wire.material.name = 'wireframe ' + i;
    solid.frustumCulled = wire.frustumCulled = false; sets.push({ solid, wire, n: g.n });
  }

  /* ---------- the wave: an edge of green light that runs outwards from the place where the bug was, over everything outside ---------- */
  const wave = new T.Mesh(q4, new T.ShaderMaterial({ uniforms: U, ...ADD, vertexShader: `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,.9540,1.); }`, fragmentShader: `${HEAD} uniform mat4 uInvP,uCamW; uniform float uWA; varying vec2 vU;
    void main(){ vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)), u=normalize(cross(uWc,vec3(.02,1.,.01))), v=cross(u,uWc); float a=ang(d), x=a-uWr, s=.05+uWr; vec2 q=normalize(vec2(dot(d,u),dot(d,v))+1e-5);
      vec4 n=textureLod(tN,vec3(q*.42,uWr*.30),0.), m=textureLod(tN,vec3(q*2.3,uWr*.22+.4),0.); x+=(n.r-.5)*.10*s+(m.r-.5)*.03*s; float w=.012+.045*uWr, f=exp(-x*x/(w*w)), k=exp(-x*x/(w*w*.05)), tail=x<0.?exp(x*3.4/s):0., ray=smoothstep(.52,.86,m.g*.6+n.b*.5);
      vec3 c=GRN*(f*1.5+tail*(.10+.95*ray*exp(x*2.2/s)))+vec3(.72,1.,.84)*k*2.6; gl_FragColor=vec4(min(c*uWA*uDark,vec3(30.)),0.); }` })); wave.renderOrder = 4.6; wave.material.name = 'wave';
  const ship = new T.Mesh(q4, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: `uniform mat4 uVP; uniform vec4 uEsc; varying vec2 vG; void main(){ vG=uEsc.xy+position.xy*uEsc.z*2.6; vec4 q=uVP*vec4(vG,-1.,1.); q.z=.9775*q.w; gl_Position=q; }`,
    fragmentShader: `precision highp float; uniform vec4 uEsc; uniform vec2 uEscV; uniform float uEscL,uPix,uT,uGain,uDark; varying vec2 vG; ${ESCORT}
    void main(){ vec4 e=escort(vec3(vG,-1.))*uDark; if(max(e.a,max(e.r,max(e.g,e.b)))<.002) discard; gl_FragColor=e; }` })); ship.renderOrder = 2.2; ship.material.name = 'small ship';
  for (const m of [sky, stars, wave, ship]) m.frustumCulled = false; wave.visible = ship.visible = false;

  const m4 = new T.Matrix4(); let fresh = true;
  return {
    U, sky, stars, sets, wave, mir, pic: PIC.value, tN: U.tN, materials: [skyM], meshes: [sky, stars, wave, ship, ...sets.flatMap(s => [s.solid, s.wire])], reset() { fresh = true; }, resize(W, H) { U.uRes.value.set(W, H); },
    update(cam, pix) { U.uPix.value = pix; U.uInvP.value.copy(cam.projectionMatrixInverse); U.uCamW.value.copy(cam.matrixWorld); m4.extractRotation(cam.matrixWorldInverse); U.uVP0.value.copy(U.uVP.value); U.uVP.value.multiplyMatrices(cam.projectionMatrix, m4); if (fresh) { U.uVP0.value.copy(U.uVP.value); fresh = false; } wave.visible = U.uWr.value > 0 && U.uWA.value > .004; ship.visible = U.uEsc.value.z > 0; },
    render() { keep.copy(PIC.value); PIC.value.copy(FULL); U.uMir.value = 1; pass(R, skyM, mir); PIC.value.copy(keep); U.uMir.value = 0; R.setRenderTarget(null); }
  };
}
