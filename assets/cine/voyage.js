// The world of scene 2: low over the rings of Saturn, a tunnel of star streaks, and the Whirlpool Galaxy.
// Everything outside is seen by a very fast ship. With b = v/c, light from direction a arrives under  cos(a') = (cos(a) + b) / (1 + b cos(a)):
// the whole sky crowds together ahead. Written with half angles the same formula is  tan(a'/2) = k tan(a/2),  k = sqrt((1 - b) / (1 + b)),
// and that form stays exact however close b comes to 1. Every colour is multiplied by  D = (1/k + k t^2) / (1 + t^2),  t = tan(a/2): blue ahead, red behind.
// Units near Saturn: 1000 km. The ship flies along -z, the rings lie in the plane y = 0.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass, noise3D } from './blackhole.js';
import { bbTexture, milkyCube, starList } from './sky.js';
import { BB_T0, BB_T1 } from './gr.js';

const { PI, sin, cos, sqrt, max, min, abs, floor } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
export const SAT = { R: 60.27, flat: .902, in: 69.5, wide: 71.5 };               // Saturn's radius, how flat it is, and the reach of the ring picture
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// where the ship sees something that really stands in direction d, and its colour factor D
export function seen(d, k, out) { const s = Math.hypot(d.x, d.y), t = s / max(1 - d.z, 1e-5), u = t * k, q = 1 / (1 + u * u), f = 2 * u * q / max(s, 1e-7); out.set(d.x * f, d.y * f, -(1 - u * u) * q); return (1 / k + t * t * k) / (1 + t * t); }

const SR = `const float PI=3.14159265; uniform sampler2D tBB; uniform float uK;
  // colour and brightness of white light after the shift D; pw squeezes the brightness range for the screen
  vec3 dop(float D, float pw){ vec4 q=textureLod(tBB,vec2(clamp(log(${(6500 / BB_T0).toFixed(5)}*D)/${Math.log(BB_T1 / BB_T0).toFixed(6)},.002,.998),.5),0.); return q.rgb*exp(q.a*pw); }
  vec3 deep(float D, float pw){ vec4 q=textureLod(tBB,vec2(clamp(log(${(6500 / BB_T0).toFixed(5)}*D)/${Math.log(BB_T1 / BB_T0).toFixed(6)},.002,.998),.5),0.); return pow(max(q.rgb,1e-3),vec3(1.7))*exp(q.a*pw); }      // the same with stronger colours
  // direction in the ship -> direction outside, and the other way round
  vec3 rest(vec3 v, out float D){ float s=length(v.xy), t=s/max(1.-v.z,.004)/uK, t2=t*t, q=1./(1.+t2); D=(1./uK+t2*uK)*q; return vec3(v.xy*(2.*t*q/max(s,1e-6)),-(1.-t2)*q); }
  vec3 seen(vec3 d, float k, out float D){ float s=length(d.xy), t=s/max(1.-d.z,1e-4), u=t*k, q=1./(1.+u*u); D=(1./k+t*t*k)/(1.+t*t); return vec3(d.xy*(2.*u*q/max(s,1e-6)),-(1.-u*u)*q); }`;
const RING = `uniform sampler2D tRing,tBand; uniform vec3 uP; const float EQ=${SAT.R}, OB=${SAT.flat}, RI=${SAT.in}, RW=${SAT.wide};
  float tau(float a){ return -log(1.-min(a,1.)*.985); }`;
const EYE = `uniform mat4 uInvP,uCamW; varying vec2 vU; vec3 eye(vec2 u){ vec4 p=uInvP*vec4(u*2.-1.,1.,1.); return normalize(mat3(uCamW)*(p.xyz/p.w)); }`;

export const ESCORT = `float band(float x, float h, float w){ return clamp((min(x+w*.5,h)-max(x-w*.5,-h))/max(w,1e-4),0.,1.); }
    // a small ship that flies ahead of us, seen from behind; then the line of light it leaves
    vec4 escort(vec3 v){ if(v.z>-.2) return vec4(0.); vec2 g=v.xy/-v.z; vec4 c=vec4(0.);
      if(uEsc.z>0.){ vec2 p=(g-uEsc.xy)/uEsc.z; if(abs(p.x)<2.6&&abs(p.y)<2.6){ float w=uPix/uEsc.z*1.4, x=abs(p.x), hull=1.-smoothstep(.17-w,.17+w,length(p*vec2(1.,1.3))), wing=band(p.y+.20*x-.02,.045*(1.-x*.72),w)*step(x,1.), fin=band(x-.30-p.y*.40,.030,w)*step(-.02,p.y)*step(p.y,.46), a=clamp(hull+wing+fin,0.,1.); vec3 b=vec3(.60,.66,.74)*(.05+.85*smoothstep(-.8,1.1,p.x+p.y*.8));
        float r=length(vec2(x-.095,p.y+.01)), bl=step(.82,fract(uT*1.1)); c=vec4(b*uGain*a,a); c.rgb+=vec3(.45,.72,1.)*(exp(-r*r*330.)*9.+exp(-r*r*(30.-22.*uEsc.w))*(.55+3.2*uEsc.w)); r=length(vec2(x-1.,p.y+.19)); c.rgb+=(p.x<0.?vec3(1.,.08,.04):vec3(.1,1.,.35))*exp(-r*r*500.)*bl*5.; } }
      if(uEscL>0.){ vec2 a=uEsc.xy, b=mix(uEscV,a,.06), e=b-a; float k=clamp(dot(g-a,e)/dot(e,e),0.,1.), r=length(g-a-e*k), w=.0011+uPix*.6; c.rgb+=vec3(.55,.78,1.)*exp(-r*r/(w*w))*uEscL*(1.-k*.55)*7.; r=length(g-b); c.rgb+=vec3(.6,.8,1.)*(exp(-r*r*9e3)*9.+exp(-r*42.)*.5)*uEscL; } return c; }`;

// one row of values -> a texture with exactly averaged smaller copies, so that any blur along the radius costs a single look-up
function rowTexture(data, n, wrap) {
  const mips = []; let d = data, w = n; for (;;) { const h = new Uint16Array(w * 4); for (let i = 0; i < w * 4; i++) h[i] = T.DataUtils.toHalfFloat(d[i]); mips.push({ data: h, width: w, height: 1 }); if (w === 1) break; const m = w >> 1, e = new Float32Array(m * 4); for (let i = 0; i < m * 4; i++) { const c = i & 3, k = (i >> 2) * 8 + c; e[i] = (d[k] + d[k + 4]) / 2; } d = e; w = m; }
  const t = new T.DataTexture(mips[0].data, n, 1, T.RGBAFormat, T.HalfFloatType); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}

export async function makeVoyage(R, o) {
  const step = o.step || (async () => {}), url = n => new URL('../space/' + n, import.meta.url).href, image = n => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url(n); });
  const [cube, list, satI, ringI, galI] = await Promise.all([milkyCube(R), starList(), image('saturn_2k.jpg'), image('saturn_ring.png'), image('heic0506a.jpg')]); await step(.3);
  const pixels = (img, w, h, ...src) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); if (img) x.drawImage(img, ...src, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  const tex = (img, rep) => { const t = new T.Texture(img || pixels.none || (pixels.none = document.createElement('canvas'))); t.colorSpace = T.SRGBColorSpace; t.wrapS = rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const RT = (w, h, mip) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: !!mip });
  const mir = RT(320, 180, true), gas = RT(4, 4), PIC = { value: new T.Vector4(-1, -1, 1, 1) }, PICW = { value: new T.Vector4(-1, -1, 1, 1) }, FULL = new T.Vector4(-1, -1, 1, 1), keep = new T.Vector4(), rnd = rng(9);

  /* the rings: colour and density along the radius (a real picture), and finer ringlets than the picture can hold */
  const RN = 4096, rp = pixels(ringI, RN, 1, 0, 250, 8192, 1), rd = new Float32Array(RN * 4); for (let i = 0; i < RN; i++) { const a = rp[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) rd[i * 4 + c] = Math.pow(rp[i * 4 + c] / 255, 2.2) * a; rd[i * 4 + 3] = a; }
  const BN = 2048, bd = new Float32Array(BN * 4); for (let c = 0; c < 4; c++) { for (const [w, a] of [[90, .5], [31, .55], [9, .6], [3, .35]]) { let i = 0, first = rnd() - .5, v = first; while (i < BN) { const l = max(1, floor(w * (.35 + rnd() * 1.4))), n = i + l >= BN ? first : rnd() - .5; for (let k = 0; k < l && i + k < BN; k++) { const u = min(k / max(l * .22, 1), 1); bd[(i + k) * 4 + c] += a * (v + (n - v) * u * u * (3 - 2 * u)); } v = n; i += l; } } for (let i = 0; i < BN; i++) bd[i * 4 + c] = max(0, min(1, .5 + bd[i * 4 + c] * .62)); }

  /* ---------- shared by all shaders here ---------- */
  const U = { tBB: { value: bbTexture() }, uK: { value: 1 }, uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() }, uPix: { value: .001 }, uT: { value: 0 }, tN: { value: noise3D() }, uDark: { value: 1 }, uP: { value: V(95, 6, 88) }, tRing: { value: rowTexture(rd, RN) }, tBand: { value: rowTexture(bd, BN, true) }, tMw: { value: cube.texture }, uSky: { value: new T.Matrix3() }, tGas: { value: gas.texture } };
  const vert = `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`, full = { vertexShader: vert, depthTest: true };
  const HEAD = `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform samplerCube tMw; uniform mat3 uSky; uniform float uPix,uT,uDark; ${SR} ${EYE}
    vec3 milky(vec3 d){ vec3 c=textureLod(tMw,uSky*d,0.).rgb; return mix(vec3(dot(c,vec3(.3,.55,.15))),c,.8); }`;

  /* ---------- 1. Saturn ---------- */
  const nU = { ...U, uPic: PIC, tSat: { value: tex(satI, true) }, uS: { value: V(.84, .24, -.48).normalize() }, uSs: { value: V(0, 0, 1) }, uSsC: { value: new T.Color(1, 1, 1) }, uEsc: { value: new T.Vector4(0, 0, 0, 0) }, uEscL: { value: 0 }, uEscV: { value: new T.Vector2(0, 0) }, uBl: { value: 0 }, uIris: { value: 0 }, uGain: { value: 1 } };
  const nearM = fsMat(nU, `${HEAD} ${RING} uniform sampler2D tSat,tGas; uniform vec3 uS,uSs,uSsC; uniform vec4 uEsc; uniform vec2 uEscV; uniform float uEscL,uBl,uIris,uGain;
    // colour (times density) and density of the rings at radius r, averaged over a width w
    vec4 prof(float r, float w){ float x=(r-RI)/RW; if(x<0.||x>1.) return vec4(0.); vec4 c=textureLod(tRing,vec2(x,.5),log2(max(w*${(RN / SAT.wide).toFixed(2)},1.)));
      float a=textureLod(tBand,vec2(r*.385,.5),log2(max(w*788.,1.))).r-.5, b=textureLod(tBand,vec2(r*2.71,.5),log2(max(w*5550.,1.))).g-.5; float k=clamp(1.+a*1.1+b*.9,.12,1.9); return vec4(c.rgb*mix(1.,k,.75),c.a*mix(1.,min(k,1.35),.45)); }
    // light that the globe keeps away from a point
    float globe(vec3 p){ vec3 q=p*vec3(1.,1./OB,1.), l=normalize(uS*vec3(1.,1./OB,1.)); float b=dot(q,l); if(b>0.) return 1.; return smoothstep(EQ-.5,EQ+.9,sqrt(max(dot(q,q)-b*b,0.))); }
    vec4 rings(vec3 d, float D, float t, float nz){
      vec2 p=uP.xz+d.xz*t; float r=length(p), mu=max(abs(d.y),.0004), fp=t*uPix*D; if(r<RI||r>RI+RW) return vec4(0.); vec2 e=p/r; float g=abs(dot(normalize(d.xz),e)), w=fp*mix(1.,1./mu,g)+abs(e.y)*uBl; vec4 c=prof(r,w); if(c.a<.002) return vec4(0.);
      // near the ship the bands break up into countless lumps of ice; they smear out along the flight
      float gr=1., near=smoothstep(.10,.012,fp); if(near>0.){ float s=0., l1=log2(max(fp*90.,1.)), l2=log2(max(fp*420.,1.)); for(int i=0;i<3;i++){ vec2 q=p+vec2(0.,uBl*((float(i)+nz)/3.-.5)); s+=textureLod(tN,vec3(q*.71,.3+q.x*.017),l1).r*.5+textureLod(tN,vec3(q.yx*3.3,.7+q.y*.05),l2).a*.5; } gr=mix(1.,clamp(1.+(s/3.-.5)*3.2,.25,2.2),near); }
      float T=tau(c.a), m0=max(uS.y,.02), re=m0/(mu+m0)*(1.-exp(-T*gr*(1./mu+1./m0))), f=dot(d,uS), ph=.85+.9*pow(max(-f,0.),2.)+3.2*pow(max(f,0.),14.); vec3 al=c.rgb/max(c.a,.02);
      return vec4(al*vec3(1.05,.98,.90)*re*ph*gr*globe(vec3(p.x,0.,p.y))*uGain*3.4,1.-exp(-T/mu)); }
    vec4 planet(vec3 d, float D, out float t){
      vec3 k=vec3(1.,1./OB,1.), o=uP*k, r=d*k; float A=dot(r,r), b=dot(o,r)/A, h=sqrt(max(dot(o,o)-b*b*A,0.)), px=max(-b,0.)*uPix*D; t=-1.; if(b>0.||h>EQ+px+2.4) return vec4(0.);
      float air=smoothstep(EQ+1.9,EQ,h); t=-b-sqrt(max(EQ*EQ-h*h,0.)/A); vec3 p=uP+d*t, n=normalize(p*vec3(1.,1./(OB*OB),1.)); float nv=max(-dot(n,d),0.), nl=dot(n,uS), cov=smoothstep(EQ+px,EQ-px,h);
      float la=asin(clamp(p.y/(OB*EQ),-1.,1.)), lo=atan(p.z,p.x), fp=px/.185; vec4 q=textureLod(tN,vec3(lo*1.9,la*9.,.2),1.), q2=textureLod(tN,vec3(lo*5.,la*31.,.6),log2(max(fp*2.,1.))); vec3 c=textureLod(tSat,vec2(lo*.15915494+.5,la*.31830989+.5+(q.r-.5)*.010),log2(max(fp,1.))).rgb; c=pow(c,vec3(1.35))*(1.+(q2.r-.5)*.28+(q.g-.5)*.12);
      float ts=-p.y/uS.y, sh=1.; if(ts>0.){ vec2 s=p.xz+uS.xz*ts; sh=exp(-tau(prof(length(s),.25).a)/uS.y); }      // the shadow of the rings
      float li=smoothstep(-.10,.55,nl)*(.35+.65*max(nl,0.)); vec3 lc=mix(vec3(1.,.55,.28),vec3(1.),smoothstep(-.05,.35,nl)); return vec4((c*lc*li*sh*(.40+.60*pow(nv,.45))*1.15+vec3(.55,.62,.80)*pow(1.-nv,4.)*smoothstep(-.1,.4,nl)*.30+c*.006*(1.+n.y))*uGain,max(cov,air*air*.35*smoothstep(-.1,.4,nl))); }
    ${ESCORT}
    void main(){ vec3 v=eye(vU); float D, tp; vec3 d=rest(v,D); float nz=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uT*7.)*vec2(31.,17.),vec2(.06711056,.00583715))));
      vec3 c=milky(d); vec4 P=planet(d,D,tp), G=vec4(0.); float tr=d.y*uP.y<0.?-uP.y/d.y:-1.; if(tr>0.&&!(P.a>.99&&tp>0.&&tp<tr)) G=rings(d,D,tr,nz);
      if(P.a>0.&&tr>tp){ c=c*(1.-G.a)+G.rgb; c=c*(1.-P.a)+P.rgb*P.a; } else { c=c*(1.-P.a)+P.rgb*P.a; c=c*(1.-G.a)+G.rgb; }
      c*=dop(D,.62); { float s=acos(clamp(dot(v,uSs),-1.,1.)), hid=P.a*step(0.,dot(d,uS)-.999); c+=uSsC*(smoothstep(.0050,.0030,s)*60.+.85*exp(-s*55.)+.10*exp(-s*9.))*(1.-hid); }
      vec4 e=escort(v); c=c*(1.-e.a)+e.rgb;
      if(uIris>0.){ float t=length(v.xy)/max(1.-v.z,.02), x=t-uIris; vec3 g=textureLod(tGas,vU,0.).rgb; float in_=smoothstep(.02+uIris*.16,-.02-uIris*.16,x); c=mix(c,g,in_)+dop(2.4,.4)*exp(-abs(x)*(26./(.25+uIris)))*2.6*smoothstep(1.5,.3,uIris); }      // the tunnel opens from the point ahead
      gl_FragColor=vec4(min(max(c,0.),vec3(80.))*uDark,0.); }`, full); nearM.name = 'saturn';

  /* ---------- 2. the tunnel: thin gas on five walls, one inside the other, worked out at half resolution ---------- */
  const gU = { ...U, uPic: PICW, uGo: { value: 0 }, uTw: { value: 0 }, uCore: { value: 1 }, uHalf: { value: 2 } };
  const gasM = fsMat(gU, `${HEAD} uniform float uGo,uTw,uCore,uHalf;
    void main(){ vec3 v=eye(vU); float s=length(v.xy), tp=s/max(1.-v.z,.02), t=tp/uK, D=uK*(1.+tp*tp)/(uK*uK+tp*tp), ct=(1.-t*t)/(2.*t+1e-4), si=2.*t/(1.+t*t), da=D*uPix*uHalf; vec2 u=v.xy/max(s,1e-5); vec3 c=vec3(0.); float tr=1.;
      for(int i=0;i<5;i++){ float f=float(i), r=1.+f*.85+f*f*.22, z=r*ct, a=uTw*(mod(f,2.)<.5?1.:-.7)*(1.+f*.2)+z*.012, cs=cos(a), sn=sin(a); vec2 q=vec2(u.x*cs-u.y*sn,u.x*sn+u.y*cs)*(.34+.10*f);
        float w=r*da/max(si*si,1e-4), l=log2(max(w*.022*64.,1.)); vec3 p=vec3(q+f*.31,z*.022+uGo*(1.+.12*f)+f*.17); vec4 n=textureLod(tN,p,l), m=textureLod(tN,vec3(p.xy*2.9+n.rg*.10,p.z*1.7),l+.7);
        float den=smoothstep(.43,.76,n.r*.62+m.r*.34+(n.b-.5)*.18), st=pow(clamp(m.b*1.05,0.,1.),6.)*smoothstep(.36,.64,n.g); float far=exp(-abs(z)*.020);
        c+=tr*(den*den*.105+st*.24)*far*mix(vec3(.62,.70,1.20),vec3(1.12,.62,.86),n.a)*(1.1-.12*f); tr*=1.-min(den*.46,.7); }
      float an=atan(s,-v.z); vec3 ht=dop(1.6/uK,.12);
      c=c*deep(D,.44)+ht*uCore*(.20*exp(-an*9.)+1.9*exp(-an*34.)); gl_FragColor=vec4(min(c,vec3(60.)),1.); }`, { vertexShader: vert.replace('vec4(p,1.,1.)', 'vec4(p,0.,1.)') }); gasM.name = 'gas';
  const tunU = { ...U, uPic: PIC, uSpot: { value: 0 } };
  const tunM = fsMat(tunU, `${HEAD} uniform sampler2D tGas; uniform float uSpot; void main(){ vec3 v=eye(vU); float an=atan(length(v.xy),-v.z); vec3 c=textureLod(tGas,vU,0.).rgb;
      c+=mix(vec3(.72,.86,1.),vec3(1.),exp(-an*900.))*uSpot*(exp(-an*an/(uPix*uPix*3.))*60.+exp(-an*210.)*5.+exp(-an*38.)*.55); gl_FragColor=vec4(min(c,vec3(80.))*uDark,0.); }`, full); tunM.name = 'tunnel';

  /* ---------- 3. the Whirlpool Galaxy: the real picture on a tilted plane with some thickness, and thousands of its stars standing in front of and behind it ---------- */
  const fU = { ...U, uPic: PIC, tG: { value: tex(galI) }, uGc: { value: V(0, 0, -1) }, uGx: { value: V(1, 0, 0) }, uGy: { value: V(0, .7, 0) }, uGal: { value: 1 } };
  const farM = fsMat(fU, `${HEAD} uniform sampler2D tG; uniform vec3 uGc,uGx,uGy; uniform float uGal;
    vec3 pic(vec2 q, float l){ vec3 c=max(textureLod(tG,q*.5+.5,l).rgb-vec3(.0055,.0085,.0095),0.); vec2 e=smoothstep(vec2(1.),vec2(.72,.80),abs(q)); return c*e.x*e.y*smoothstep(.001,.022,dot(c,vec3(.33))); }
    void main(){ vec3 v=eye(vU); float D; vec3 d=rest(v,D), n=normalize(cross(uGx,uGy)), c=milky(d)*.10, g=vec3(0.); float dn=dot(d,n), hx=dot(uGx,uGx), hy=dot(uGy,uGy);
      if(dn*dot(uGc,n)>0.){ for(int i=0;i<5;i++){ float z=(float(i)-2.)*.016, t=(dot(uGc,n)+z)/dn; vec3 h=d*t-uGc; vec2 q=vec2(dot(h,uGx)/hx,dot(h,uGy)/hy); if(abs(q.x)>1.||abs(q.y)>1.) continue; float l=log2(max(t*uPix*D*640./sqrt(hx),1.)); g+=pic(q,i==2?l:l+1.1+abs(float(i)-2.))*(i==2?.62:.095); } }
      float L=dot(g,vec3(.3,.55,.15)); g=mix(vec3(L),g,1.22)*(1.+3.2*L*L); c+=g*uGal; gl_FragColor=vec4(min(c*dop(D,.6),vec3(80.))*uDark,0.); }`, full); farM.name = 'whirlpool';
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), nearM); quad.frustumCulled = false; quad.renderOrder = 0; await step(.6);

  /* ---------- stars: every one is a short line from where it was seen when the shutter opened to where it is seen now ---------- */
  const q4 = new T.PlaneGeometry(2, 2), inst = (P, C) => { const g = new T.InstancedBufferGeometry(); g.index = q4.index; g.setAttribute('position', q4.attributes.position); g.setAttribute('aP', new T.InstancedBufferAttribute(P, P.length * 4 / C.length)); g.setAttribute('aC', new T.InstancedBufferAttribute(C, 4)); g.instanceCount = C.length / 4; return g; };
  const ADD = { depthTest: true, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  const sU = { ...U, uVP: { value: new T.Matrix4() }, uVP0: { value: new T.Matrix4() }, uK0: { value: 1 }, uRes: { value: new T.Vector2(1, 1) }, uStar: { value: 1 }, uShut: { value: .5 }, uSat: { value: 1 }, uSkyI: { value: new T.Matrix3() }, uQ: { value: V(0, 0, 0) }, uGs: { value: 0 }, uGo: { value: 0 }, uLen: { value: 5 }, uA: { value: 0 }, uIr: { value: 9 } };
  const LINE = `uniform mat4 uVP,uVP0; uniform vec2 uRes; attribute vec4 aC; varying vec2 vQ; varying float vL; void none(){ gl_Position=vec4(2.,2.,2.,1.); }
    // a line from screen point a to b, r = half its width; returns how much its light is spread out
    float line(vec2 a, vec2 b, float r){ vec2 m=b-a; float l=length(m), cap=uRes.y*.55; if(l>cap){ a=b-m*cap/l; m=b-a; l=cap; } vec2 u=l>.01?m/l:vec2(1.,0.), w=vec2(-u.y,u.x), q=position.xy*vec2(l*.5+r*2.6+.5,r*2.6+.5); vQ=q/r; vL=l*.5/r; gl_Position=vec4(((a+b)*.5+u*q.x+w*q.y)/uRes*2.,.99999,1.); return 1.+l*.5/max(r,.5); }`;
  const dot_ = `varying vec2 vQ; varying float vL; varying vec3 vC; void main(){ vec2 q=vec2(max(abs(vQ.x)-vL,0.),vQ.y); float a=exp(-dot(q,q)*1.1); if(a<.003) discard; gl_FragColor=vec4(vC*a,0.); }`;
  const starM = gal => new T.ShaderMaterial({ uniforms: sU, ...ADD, fragmentShader: `precision highp float; ` + dot_, vertexShader: `precision highp float; ${SR} ${RING} ${LINE} uniform float uK0,uStar,uShut,uSat,uGs; uniform mat3 uSkyI; uniform vec3 uQ; attribute vec3 aP; varying vec3 vC;
      void main(){ vec3 d=${gal ? 'normalize(aP-uQ)' : 'uSkyI*aP'}; float D, D0; vec3 v=seen(d,uK,D), v0=seen(d,uK0,D0); vec4 q=uVP*vec4(v,0.), p=uVP0*vec4(v0,0.); if(q.w<.03){ none(); return; }
        float k=${gal ? 'uGs' : 'uStar'}; ${gal ? '' : `if(uSat>0.){ vec3 e=vec3(1.,1./OB,1.), o=uP*e, r=normalize(d*e); float b=dot(o,r); if(b<0.&&dot(o,o)-b*b<EQ*EQ){ none(); return; } if(d.y*uP.y<0.){ float x=(length(uP.xz-d.xz*uP.y/d.y)-RI)/RW; if(x>0.&&x<1.) k*=exp(-tau(textureLod(tRing,vec2(x,.5),3.).a)/abs(d.y)); } }`}
        vec2 b=q.xy/q.w*.5*uRes, a=p.w>.03?mix(b,p.xy/p.w*.5*uRes,uShut):b; float r=${gal ? '.72' : 'mix(.62,1.05,clamp(log(aC.w)/4.8,0.,1.))'}*uRes.y/1080.; vC=${gal ? 'aC.rgb*aC.w' : 'mix(vec3(1.),aC.rgb,.85)*pow(aC.w,1.12)*.085'}*k*dop(D,.75); vC/=line(a,b,r); if(max(vC.r,max(vC.g,vC.b))<.0015) none(); }` });
  const stars = new T.Mesh(inst(list.dir, list.col), starM(false)); stars.frustumCulled = false; stars.renderOrder = 1;

  /* stars of the galaxy: placed where the picture is bright, in the picture's own colours, inside a thin disk */
  const GN = 5200, gw = 480, gh = 333, gp = pixels(galI, gw, gh), gP = new Float32Array(GN * 3), gC = new Float32Array(GN * 4); { let i = 0, guard = 0; while (i < GN && guard++ < 4e5) { const x = floor(rnd() * gw), y = floor(rnd() * gh), k = (y * gw + x) * 4, c = [0, 1, 2].map(j => Math.pow(gp[k + j] / 255, 2.2)), l = c[0] * .3 + c[1] * .5 + c[2] * .2, sat = max(...c) - min(...c), ed = min(1, min(x, gw - x) / 60) * min(1, min(y, gh - y) / 40), u = x / gw * 2 - 1, w = 1 - y / gh * 2; if (rnd() > (l * 1.1 + sat * 1.6) * ed) continue; const m = max(...c, .02), z = (rnd() + rnd() + rnd() - 1.5) * .055; gP.set([u, w, z], i * 3); gC.set([...c.map(v => .35 + .65 * Math.pow(v / m, 1.5)), .10 + 1.3 * Math.pow(rnd(), 7)], i * 4); i++; } }
  const gS = new T.Mesh(inst(gP.slice(), gC), starM(true)); gS.frustumCulled = false; gS.renderOrder = 2; gS.visible = false;

  /* the streaks of the tunnel: real points that the ship flies past. x, y = distance from the flight line, z = place along it; w > 1: a big one that lights up the cabin */
  const SN = 1700, LEN = 430, BACK = 130, sP = new Float32Array(SN * 4), sC = new Float32Array(SN * 4); for (let i = 0; i < SN; i++) { const a = rnd() * 2 * PI, r = 2.4 + 44 * Math.pow(rnd(), .72), t = 3600 + 9000 * Math.pow(rnd(), 1.6), h = i < o.big.length ? o.big[i] : null; sP.set(h ? [h.x, h.y, h.z, 2] : [cos(a) * r, sin(a) * r, rnd() * LEN, rnd()], i * 4); sC.set([1, 1, 1, h ? 26 : .5 + 5 * Math.pow(rnd(), 5)], i * 4); if (!h) { const q = (t - 6500) / 6000; sC.set([1 - max(q, 0) * .35, 1 - abs(q) * .16, 1 + min(q, 0) * .6], i * 4); } }
  const strM = new T.ShaderMaterial({ uniforms: sU, ...ADD, side: T.DoubleSide,
    vertexShader: `precision highp float; ${SR} ${LINE} uniform float uGo,uLen,uA,uIr; attribute vec4 aP; varying vec3 vC,vV; vec3 way(float z){ float D; return seen(normalize(vec3(aP.xy,-z)),uK,D); }
      void main(){ float z=aP.w>1.5?aP.z-uGo:mod(aP.z-uGo,${LEN}.)-${BACK}.; vec3 v=way(z), v0=way(z+uLen); vec4 q=uVP*vec4(v,0.), p=uVP*vec4(v0,0.); if(p.w<.04||(aP.w>1.5&&abs(z)>400.)){ none(); return; } if(q.w<.04){ float k=(p.w-.04)/(p.w-q.w); q=mix(p,q,k); v=mix(v0,v,k); }
        float s=length(vec3(aP.xy,z)), far=smoothstep(${LEN - BACK}.,${LEN - BACK - 130}.,z), t=length(v.xy)/max(1.-v.z,.02); float r=(aP.w>1.5?2.6:.62+.5*aP.w)*uRes.y/1080.*(1.+7./s); vC=aC.rgb*aC.w*uA*far*min(26./s,3.)*smoothstep(uIr+.1,uIr-.1,t); vV=position.x>0.?v:v0; vC/=pow(line(p.xy/p.w*.5*uRes,q.xy/q.w*.5*uRes,r),.62); if(vC.r<.002) none(); }`,
    fragmentShader: `precision highp float; ${SR} varying vec2 vQ; varying float vL; varying vec3 vC,vV; void main(){ vec2 q=vec2(max(abs(vQ.x)-vL,0.),vQ.y); float a=exp(-dot(q,q)*1.1); if(a<.004) discard; vec3 v=normalize(vV); float t=length(v.xy)/max(1.-v.z,.02), D=uK*(1.+t*t)/(uK*uK+t*t); gl_FragColor=vec4(min(vC*a*dop(D,.42),vec3(40.)),0.); }` }); strM.name = 'streaks';
  const streaks = new T.Mesh(inst(sP, sC), strM); streaks.frustumCulled = false; streaks.renderOrder = 2; streaks.visible = false;

  /* how the sky is turned: the Milky Way stands over the rings */
  { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(.95, .55, .75)); U.uSky.value.setFromMatrix4(m); sU.uSkyI.value.copy(U.uSky.value).transpose(); }
  const m4 = new T.Matrix4(), vp = new T.Matrix4(), prev = new T.Matrix4(), gx = V(0, 0, 0), gy = V(0, 0, 0), gn = V(0, 0, 0), gc = V(0, 0, 0); let fresh = 1, k0 = 1, mode = 0;
  const api = { U: nU, gas: gU, tun: tunU, far: fU, star: sU, quad, streaks, mir, tN: U.tN, pic: PIC.value, meshes: [quad, stars, gS, streaks], materials: [nearM, gasM, tunM, farM],
    resize(W, H, q) { gas.setSize(max(8, W >> 1), max(8, H >> 1)); sU.uRes.value.set(W, H); stars.geometry.instanceCount = floor(list.n * q.stars); streaks.geometry.instanceCount = floor(SN * (.4 + .6 * q.stars)); gS.geometry.instanceCount = floor(GN * (.4 + .6 * q.stars)); fresh = 1; }, reset() { fresh = 1; },
    // the galaxy: centre as seen from the ship at rest, half width, tilt and turn; its stars are moved there once
    galaxy(c, w, rx, rz) { gc.copy(c); const q = new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz, 'XZY')); gx.set(w, 0, 0).applyQuaternion(q); gy.set(0, w * 888 / 1280, 0).applyQuaternion(q); gn.crossVectors(gx, gy).normalize(); fU.uGx.value.copy(gx); fU.uGy.value.copy(gy); const a = gS.geometry.attributes.aP; for (let i = 0; i < GN; i++) for (let k = 0; k < 3; k++) { const e = k === 0 ? 'x' : k === 1 ? 'y' : 'z'; a.array[i * 3 + k] = gc[e] + gP[i * 3] * gx[e] + gP[i * 3 + 1] * gy[e] + gP[i * 3 + 2] * gn[e] * w; } a.needsUpdate = true; },
    // m: 0 = Saturn, 1 = tunnel, 2 = galaxy; k = sqrt((1-b)/(1+b)); q = place of the ship in front of the galaxy
    update(cam, m, k, pix, q) { mode = m; quad.material = [nearM, tunM, farM][m]; U.uK.value = k; U.uPix.value = pix; U.uInvP.value.copy(cam.projectionMatrixInverse); U.uCamW.value.copy(cam.matrixWorld); m4.extractRotation(cam.matrixWorldInverse); vp.multiplyMatrices(cam.projectionMatrix, m4); sU.uVP.value.copy(vp); sU.uVP0.value.copy(fresh ? vp : prev); sU.uK0.value = fresh ? k : k0; prev.copy(vp); k0 = k; fresh = 0; sU.uSat.value = m === 0 ? 1 : 0; gS.visible = m === 2; streaks.visible = sU.uA.value > .003 && m < 2; if (q) { sU.uQ.value.copy(q); fU.uGc.value.copy(gc).sub(q); } },
    render() { if (mode === 1 || nU.uIris.value > 0) { const p = PIC.value, w = PICW.value, m = 8 / gas.height; w.set(max(p.x - m, -1), max(p.y - m, -1), min(p.z + m, 1), min(p.w + m, 1)); pass(R, gasM, gas); } keep.copy(PIC.value); PIC.value.copy(FULL); pass(R, quad.material, mir); PIC.value.copy(keep); R.setRenderTarget(null); }
  };
  return api;
}
