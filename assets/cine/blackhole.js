// The black hole: a hot disk ray-marched at reduced resolution (cleaned up over time), and a full-resolution sky
// (real star positions, the Milky Way, the name) bent by the same light paths.
import * as T from '../vendor/three.module.min.js';
import { GR, LENS, DEFLECT_FS, shadowPsi, blackbodyTable } from './gr.js';
import { sdfTexture } from './sdf.js';

export const R_IN = 3, R_OUT = 13.5;
const BASE = new URL('./', import.meta.url).href;
const FSQ = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
// the same, but only over the part of the screen where the picture is (not under the film bars or the dashboard)
const PIC = { value: new T.Vector4(-1, -1, 1, 1) }, PICW = { value: new T.Vector4(-1, -1, 1, 1) };      // PICW: the same, a little wider, for the small passes
const PSQ = `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const PSF = PSQ.replace('vec4(p,0.,1.)', 'vec4(p,1.,1.)');
const quadGeo = new T.PlaneGeometry(2, 2), fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// one full-screen pass
export function pass(R, mat, target) { const s = pass.s || (pass.s = new T.Scene()), m = pass.m || (pass.m = new T.Mesh(quadGeo)); if (!m.parent) { m.frustumCulled = false; s.add(m); } m.material = mat; R.setRenderTarget(target); if (pass.prof) pass.prof(mat.name || "pass", () => R.render(s, fsCam)); else R.render(s, fsCam); }
export const fsMat = (uniforms, frag, o) => new T.ShaderMaterial(Object.assign({ uniforms, vertexShader: FSQ, fragmentShader: frag, depthTest: false, depthWrite: false }, o));

// one copy for all scenes: tiling 3D noise (64 x 64 x 64, four kinds): r, g, a = soft clouds at three sizes, b = thin ridges
let noiseTex = null;
export function noise3D() {
  if (noiseTex) return noiseTex;
  const S = 64, N3 = S * S * S, out = [0, 1, 2, 3].map(() => new Float32Array(N3)), im = Math.imul;
  const add = (o, w, n, sh, ridge) => {      // one layer of gradient noise that repeats after n cells
    const g = new Float32Array(n * n * n * 3); for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = im(x, 1597334673) ^ im(y, 3812015801) ^ im(z, 2798796415), i = (z * n * n + y * n + x) * 3; [1597334673, 3812015801, 2798796415].forEach((m, c) => { let r = im(k, m) >>> 0; r = (r ^ r >>> 16) >>> 0; r = im(r, 0x45d9f3b) >>> 0; r = (r ^ r >>> 16) >>> 0; g[i + c] = r * 2 / 4294967295 - 1; }); }
    const X = new Int32Array(S), X1 = new Int32Array(S), F = new Float32Array(S), U = new Float32Array(S); for (let i = 0; i < S; i++) { const p = ((i + .5) / S + sh) * n, q = Math.floor(p), t = p - q; X[i] = q % n; X1[i] = (q + 1) % n; F[i] = t; U[i] = t * t * t * (t * (t * 6 - 15) + 10); }
    for (let z = 0, o3 = 0; z < S; z++) { const z0 = X[z] * n * n, z1 = X1[z] * n * n, fz = F[z], uz = U[z]; for (let y = 0; y < S; y++) { const y0 = X[y] * n, y1 = X1[y] * n, fy = F[y], uy = U[y], a = z0 + y0, b = z0 + y1, c = z1 + y0, d = z1 + y1; for (let x = 0; x < S; x++, o3++) { const i0 = X[x], i1 = X1[x], fx = F[x], ux = U[x], h = (i, dx, dy, dz) => g[i * 3] * dx + g[i * 3 + 1] * dy + g[i * 3 + 2] * dz;
      const q0 = h(a + i0, fx, fy, fz), q1 = h(a + i1, fx - 1, fy, fz), q2 = h(b + i0, fx, fy - 1, fz), q3 = h(b + i1, fx - 1, fy - 1, fz), q4 = h(c + i0, fx, fy, fz - 1), q5 = h(c + i1, fx - 1, fy, fz - 1), q6 = h(d + i0, fx, fy - 1, fz - 1), q7 = h(d + i1, fx - 1, fy - 1, fz - 1), a0 = q0 + (q1 - q0) * ux, a1 = q2 + (q3 - q2) * ux, a2 = q4 + (q5 - q4) * ux, a3 = q6 + (q7 - q6) * ux, b0 = a0 + (a1 - a0) * uy, b1 = a2 + (a3 - a2) * uy, v = b0 + (b1 - b0) * uz; o[o3] += w * (ridge ? 1 - Math.abs(v) * 2.1 : v); } } }
  };
  const fb = (o, n, sh) => { add(o, .55 * .95, n, sh); add(o, .28 * .95, n * 2, sh + .31); add(o, .17 * .95, n * 4, sh + .67); }; fb(out[0], 3, 0); fb(out[1], 7, .4); fb(out[3], 14, .2); add(out[2], .62, 6, .13, 1); add(out[2], .38, 12, .57, 1);
  const d = new Uint8Array(N3 * 4); for (let i = 0; i < N3; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = Math.max(0, Math.min(255, (out[c][i] + (c === 2 ? 0 : .5)) * 255 + .5));
  const t = new T.Data3DTexture(d, S, S, S); t.format = T.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.addEventListener('dispose', () => { noiseTex = null; }); return noiseTex = t;
}

// distance field of the name, two rows: sharp letters at any size, and a clean glow around them
function nameField(rows, font) {
  const W = 1536, RH = 256, H = RH * rows.length, S = 40, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = '16px';
  let half = 0; rows.forEach((t, i) => { let z = 236; do { x.font = '900 ' + z + 'px ' + font; z -= 4; } while (x.measureText(t).width > W - S * 2 && z > 60); const m = x.measureText(t); half = Math.max(half, m.width / 2); x.fillText(t, W / 2 + 8, i * RH + RH / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); });
  const t = sdfTexture(x, W, H, S, RH);
  return { tex: t, spread: S / RH, halfW: half / RH, rows: rows.length, aspect: W / RH };
}

export async function makeBlackHole(R, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), half = T.HalfFloatType;
  const bb = new T.DataTexture(blackbodyTable(), 256, 1, T.RGBAFormat, T.FloatType); bb.minFilter = bb.magFilter = T.LinearFilter;
  { const h = new Uint16Array(1024), f = bb.image.data; for (let i = 0; i < 1024; i++) h[i] = T.DataUtils.toHalfFloat(Math.max(-60, Math.min(60000, f[i]))); bb.image = { data: h, width: 256, height: 1 }; bb.type = half; bb.needsUpdate = true; }
  const load = n => new Promise(r => new T.TextureLoader().load(BASE + n, r, undefined, () => r(null)));
  const [glow, stars] = await Promise.all([load('milkyway.jpg'), fetch(BASE + 'stars.bin').then(r => r.arrayBuffer())]);
  // the Milky Way as a cube map: cheap to look up in any direction
  const cube = new T.WebGLCubeRenderTarget(512, { type: half, generateMipmaps: false }); if (glow) { glow.colorSpace = T.SRGBColorSpace; glow.flipY = false; glow.wrapS = T.RepeatWrapping; glow.generateMipmaps = false; glow.minFilter = T.LinearFilter; glow.needsUpdate = true; cube.fromEquirectangularTexture(R, glow); glow.dispose(); }
  const nm = nameField(o.name.map(s => s.toUpperCase()), o.font);

  // shared by every shader here
  const U = {
    uCam: { value: V(0, 3, 40) }, uObs: { value: new T.Vector4(40, .158, .158, 3) }, tBB: { value: bb }, tDef: { value: null },
    uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() }, uT: { value: 0 }
  };
  const RT = (w, h, f) => new T.WebGLRenderTarget(w, h, { type: half, format: T.RGBAFormat, minFilter: f || T.LinearFilter, magFilter: f || T.LinearFilter, depthBuffer: false, generateMipmaps: false });
  const defRT = RT(1024, 1); U.tDef.value = defRT.texture;
  const defM = fsMat({ uCam: U.uCam, uObs: U.uObs, tBB: U.tBB }, DEFLECT_FS);

  /* ---------- the disk ---------- */
  const dU = { ...U, uPic: PICW, tN: { value: noise3D() }, uJit: { value: new T.Vector2() }, uSeed: { value: 0 }, uSteps: { value: 90 }, uPix: { value: .001 }, uGain: { value: 1 }, uTin: { value: 5200 }, uSub: { value: 5 } };
  const diskM = fsMat(dU, `precision highp float; precision highp sampler3D; ` + GR + `
    uniform mat4 uInvP,uCamW; uniform vec2 uJit; uniform float uT,uSeed,uPix,uGain,uTin,uSub; uniform int uSteps; uniform sampler3D tN; varying vec2 vU;
    const float RI=${R_IN.toFixed(1)}, RO=${R_OUT.toFixed(1)};
    float thick(float r){ return .028+.024*(r-2.4); }
    void main(){
      vec4 pp=uInvP*vec4((vU+uJit)*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)), er=uCam/uObs.x; float e; vec3 v0=gRay(d,er,e);
      // a light path never leaves its plane, so march it there: x along er (outward), y along et
      float vr=dot(v0,er); vec3 et=v0-vr*er; float vt=length(et); et/=max(vt,1e-6);
      float E=1.+uObs.y*(vr-uObs.y), R0=uObs.x, h=R0*vt, h2=h*h, Ly=-h*(er.z*et.x-er.x*et.z)*e/max(E,1e-4);
      if(e<=0.||E<=0.||(R0>RO&&(vr>0.||h2>(RO+1.5)*(RO+1.5)*E*E))){ gl_FragColor=vec4(0.,0.,0.,1.); return; }     // never meets the disk
      vec2 p=vec2(R0,0.), v=vec2(vr,vt), up=vec2(er.y,et.y); float r2=R0*R0, ir=1./R0, k5=-1.5*h2, y=p.x*up.x, tr=1., tot=0.; vec2 a=k5*p*(ir*ir*ir*ir*ir); vec3 col=vec3(0.);
      float nz=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*vec2(5.588238,3.171),vec2(.06711056,.00583715))));
      for(int i=0;i<160;i++){
        if(i>=uSteps) break;
        float r=r2*ir, dt=r*min(.125+max(r-5.,0.)*.012,.3); if(r<2.) dt/=max(1.,length(v));
        v+=a*(dt*.5); vec2 q=p+v*dt; float q2=dot(q,q), iq=inversesqrt(q2), i2=iq*iq; a=(k5*i2*i2*iq)*q; v+=a*(dt*.5);       // acceleration = -1.5 h^2 pos / r^5
        float yq=dot(q,up), hm=.0575*max(r,q2*iq);
        if((y*yq<0.||min(abs(y),abs(yq))<hm)&&max(r2,q2)>5.5){
          float dy=yq-y, ta=0., tb=1.; if(abs(dy)>1e-4){ float s0=(-hm-y)/dy, s1=(hm-y)/dy; ta=clamp(min(s0,s1),0.,1.); tb=clamp(max(s0,s1),0.,1.); }
          float seg=length(q-p), len=(tb-ta)*seg;
          if(len>0.){
            float ns=clamp(ceil(len*5.),1.,uSub), dl=len/ns;
            for(float j=0.;j<ns;j+=1.){
              vec2 c=mix(p,q,mix(ta,tb,(j+nz)/ns)); float hy=dot(c,up), rs=sqrt(max(dot(c,c)-hy*hy,0.)); if(rs<2.35||rs>RO) continue;
              float th=thick(rs), y0=hy/th; if(abs(y0)>2.2) continue;
              vec2 xz=c.x*er.xz+c.y*et.xz; float om=.70710678/(rs*sqrt(rs)), an=(atan(xz.y,xz.x)+uT*6.*om)*.1591549, lod=log2(max((tot+seg*.5+.3)*uPix*36.,1.));
              // gas: big swirls, then fine threads carried by them. It turns with Kepler's law (fast inside, slow outside), so it winds itself up
              vec4 A=textureLod(tN,vec3(an*2.,log(rs)*1.4,hy*.3),lod), B=textureLod(tN,vec3(an*4.+A.r*.30,rs*.95+A.g*.34,hy*.7+.3),lod+.8);
              float n=A.r*.55+B.r*.45, fil=B.b, w=(.5+1.2*A.g), yy=y0/w, fine=.5;
              if(lod<2.2){ vec4 C=textureLod(tN,vec3(an*9.+A.g*.4,rs*3.6+B.r*.4,hy*2.4+.6),lod+1.2); float k=1.-smoothstep(1.2,2.2,lod); fine=mix(.5,C.b,k); n+=(C.r-.5)*.30*k; }
              float g=smoothstep(.40,.70,n+(fil-.5)*.34+(fine-.5)*.16)*exp(-yy*yy*1.5)*smoothstep(2.35,3.2,rs)*(1.-smoothstep(RO*.45,RO,rs+(A.r-.5)*4.)); if(g<.004) continue;
              float sh=sqrt(max(0.,1.-1.5/max(rs,1.52)))/max(e-om*Ly,.05);                                      // Doppler + gravity shift, exact for a circular orbit
              float hot=clamp((n-.40)*2.5+(fil-.52)*1.05+(fine-.5)*.62,0.,1.6);
              float T=uTin*pow(RI/rs,.75)*mix(.66,1.30,min(hot,1.));                                                  // temperature falls as r^(-3/4); lumps are a little hotter or cooler
              float lit=.02+2.2*hot*hot*hot, op=1.-exp(-g*dl*mix(15.,6.,smoothstep(3.,9.,rs)));
              col+=tr*op*lit*bbody(sh*T,.5); tr*=1.-op;
            }
          }
        }
        tot+=dt; p=q; y=yq; r2=q2; ir=iq;
        if(tr<.012) break; float o=dot(p,v); if((q2<.98&&o<0.)||(q2>RO*RO*1.12&&o>0.)) break;
      }
      gl_FragColor=vec4(min(col*uGain,vec3(90.)),tr);
    }`, { vertexShader: PSQ });

  /* ---------- clean-up over time: each frame looks through slightly different points, and the history averages them ---------- */
  let rtCur = RT(4, 4), rtA = RT(4, 4), rtB = RT(4, 4); for (const t of [rtA, rtB]) { t.texture.generateMipmaps = true; t.texture.minFilter = T.LinearMipmapLinearFilter; }
  const tU = { uPic: PICW, tC: { value: null }, tH: { value: null }, uPx: { value: new T.Vector2() }, uK: { value: .12 }, uSoft: { value: .3 }, uInvP: U.uInvP, uCamW: U.uCamW, uPrev: { value: new T.Matrix4() }, uJit: dU.uJit };
  const taaM = fsMat(tU, `precision highp float; uniform sampler2D tC,tH; uniform vec2 uPx,uJit; uniform vec4 uPic; uniform float uK,uSoft; uniform mat4 uInvP,uCamW,uPrev; varying vec2 vU;
    vec4 tm(vec4 c){ return vec4(c.rgb/(1.+max(c.r,max(c.g,c.b))),c.a); } vec4 it(vec4 c){ return vec4(c.rgb/max(1.-max(c.r,max(c.g,c.b)),.008),c.a); }
    void main(){ vec4 c=tm(texture2D(tC,vU)), lo=c, hi=c, m=c, s=c*c;
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ if(i==0&&j==0) continue; vec4 q=tm(texture2D(tC,vU+vec2(i,j)*uPx)); lo=min(lo,q); hi=max(hi,q); m+=q; s+=q*q; }
      m/=9.; c=mix(c,m,uSoft); vec4 sd=sqrt(max(s/9.-m*m,0.)); lo=max(lo,m-sd*1.6); hi=min(hi,m+sd*1.6);
      vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec4 q=uPrev*vec4(mat3(uCamW)*(pp.xyz/pp.w),0.); vec2 u=q.xy/q.w*.5+.5;
      vec4 b=uPic*.5+.5; float k=q.w<=0.||u.x<b.x+uPx.x||u.y<b.y+uPx.y||u.x>b.z-uPx.x||u.y>b.w-uPx.y?1.:uK; vec4 h=clamp(tm(textureLod(tH,u,0.)),lo,hi); gl_FragColor=it(mix(h,c,k)); }`, { vertexShader: PSQ });

  /* ---------- the sky behind, at full resolution ---------- */
  const cU = { ...U, uPic: PIC, tN: dU.tN, tDisk: { value: null }, uDPx: { value: new T.Vector2() }, tGlow: { value: cube.texture }, uGlow: { value: 1 }, tName: { value: nm.tex }, uNameA: { value: 1 }, uNC: { value: V(0, 0, -22) }, uNX: { value: V(1, 0, 0) }, uNY: { value: V(0, 1, 0) }, uNN: { value: V(0, 0, -1) },
    uRow: { value: [new T.Vector3(0, 0, 1), new T.Vector3(0, 0, 1)] }, uSkyR: { value: new T.Matrix3() }, uDef: { value: 0 }, tGlass: { value: null }, uCrack: { value: 0 }, uEye: { value: V(0, 0, 0) }, uHead: { value: new T.Matrix4() }, uKx: { value: 1 }, uAsp: { value: 1.78 }, uDark: { value: 1 } };
  const compM = fsMat(cU, `precision highp float; precision highp sampler3D; ` + GR + LENS + `
    uniform sampler3D tN; uniform mat4 uInvP,uCamW; uniform mat3 uSkyR; uniform samplerCube tGlow; uniform sampler2D tDisk,tName,tGlass; uniform vec2 uDPx; uniform vec3 uNC,uNX,uNY,uNN,uRow[2]; uniform float uGlow,uNameA,uT,uDef,uCrack,uAsp,uDark; uniform vec3 uEye; uniform mat4 uHead; varying vec2 vU; ` + (o.glass || 'vec2 glassUV(vec3 e, vec3 d){ return vec2(-1.); } vec2 crackT(vec2 g){ return vec2(9.); }') + `
    vec4 cubic(sampler2D t, vec2 u, vec2 px){ vec2 p=u/px-.5, f=fract(p); p-=f; vec2 f2=f*f, f3=f2*f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 g0=w0+w1, g1=w2+w3, a=(p-.5+w1/g0+.0)*px, b=(p+1.5+w3/g1)*px;
      return g0.y*(g0.x*textureLod(t,a,0.)+g1.x*textureLod(t,vec2(b.x,a.y),0.))+g1.y*(g0.x*textureLod(t,vec2(a.x,b.y),0.)+g1.x*textureLod(t,b,0.)); }
    vec4 soft(vec2 u){ float R=uDef*.075, l=log2(max(R*.55/uDPx.y,1.)); vec4 s=vec4(0.); for(int i=0;i<12;i++){ float a=float(i)*2.39996+.4, r=sqrt((float(i)+.5)/12.)*R; s+=textureLod(tDisk,u+vec2(cos(a)/uAsp,sin(a))*r,l); } return s/12.; }
    // the name, written in light on a plane behind the hole
    vec3 nameLight(vec2 h, float px){
      vec3 c=vec3(0.);
      for(int i=0;i<2;i++){
        vec2 q=(h-uRow[i].xy)/uRow[i].z; if(abs(q.x)>${(nm.aspect / 2).toFixed(4)}||abs(q.y)>.5) continue;
        float sd=(texture2D(tName,vec2(q.x/${nm.aspect.toFixed(4)}+.5,(float(i)+.5-q.y)/${nm.rows}.)).r-.5)*2.*${nm.spread.toFixed(5)};
        float w=clamp(px/uRow[i].z+uDef*.16,.0015,.16), ew=max(.0075,min(w*.8,.045)), fill=smoothstep(-w,w,sd)*step(-.150,sd), edge=exp(-pow((sd-.004)/ew,2.))*pow(.0075/ew,.75), halo=(exp(min(sd,0.)*30.)*(1.-smoothstep(.09,.15,-sd)))*(1.-fill);
        vec4 A=textureLod(tN,vec3(q*vec2(.55,.8)+float(i)*.37,uT*.012),1.), B=textureLod(tN,vec3(q*1.9+A.rg*.7,uT*.02+.4),1.);
        float gas=smoothstep(.28,.82,A.r*.6+B.r*.5)*(.35+1.1*B.b*B.b), rim=exp(min(-sd,0.)*26.)*fill;
        c+=vec3(1.,.50,.17)*(fill*(.05+.62*gas)+rim*.42+halo*.30)+vec3(1.,.74,.42)*edge*2.3;
      }
      return c;
    }
    void main(){
      vec2 uv=vU; vec4 pp=uInvP*vec4(uv*2.-1.,1.,1.);
      if(uCrack>0.){ vec2 g=glassUV(uEye,mat3(uHead)*(pp.xyz/pp.w)); if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){ vec2 ct=crackT(g); float c0=min(ct.x,ct.y); uv+=(texture2D(tGlass,g).xy-.5)*.042*smoothstep(c0,c0+.03,uCrack); pp=uInvP*vec4(uv*2.-1.,1.,1.); } }
       vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)), er=uCam/uObs.x; float e; vec3 v0=gRay(d,er,e);
      float c=dot(d,er), cc=cos(uObs.w), aa=max(length(vec2(dFdx(c),dFdy(c))),1e-7)*(.7+uDef*40.), sky=smoothstep(-aa,aa,c-cc); vec3 col=vec3(0.);
      if(sky>0.){
        // turn the view direction by the bend of its light path
        vec3 tn=d-c*er; float s=length(tn); tn/=max(s,1e-5); vec3 bd=bendAt(c,cc); float cp=c*bd.x-s*bd.y, sp=s*bd.x+c*bd.y; vec3 u=cp*er+sp*tn; float g=1./max(e,.02);
        vec3 mw=textureLod(tGlow,uSkyR*u,0.).rgb; col=shiftCol(mix(vec3(dot(mw,vec3(.3,.55,.15))),mw,.75)*vec3(1.05,.98,.95),g)*uGlow;
        float dn=dot(u,uNN);
        if(uNameA>0.&&dn>.04){
          float vr=dot(v0,er); vec3 n0=(sp*er-cp*tn)*(uObs.x*length(v0-vr*er)/max(1.+uObs.y*(vr-uObs.y),.02));   // closest point of the outgoing path
          vec3 h=n0+u*dot(uNC-n0,uNN)/dn-uNC; vec2 q=vec2(dot(h,uNX),dot(h,uNY)), dx=dFdx(q), dy=dFdy(q); float px=sqrt(max(min(dot(dx,dx),dot(dy,dy)),1e-8)); if(px<3.) col+=nameLight(q,px)*uNameA*min(g*g,2.5);
        }
        col*=sky;
      }
      vec4 k=uDef>.012?soft(uv):cubic(tDisk,uv,uDPx); col=col*k.a+k.rgb; gl_FragColor=vec4(col*uDark,0.);
    }`, { vertexShader: PSF, depthTest: true });
  const quad = new T.Mesh(quadGeo, compM); quad.frustumCulled = false; quad.renderOrder = -1000;

  /* ---------- the stars: 14 000 real positions; each one is drawn where its bent light arrives, twice (light also goes round the far side) ---------- */
  const n = stars.byteLength / 8, dv = new DataView(stars), order = Array.from({ length: n }, (_, i) => i).sort((a, b) => dv.getUint8(b * 8 + 4) - dv.getUint8(a * 8 + 4)), n2 = Math.min(n, 4200), N = n + n2, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), k2 = new Float32Array(N * 2);
  for (let j = 0; j < n; j++) { const i = order[j];
    const l = (.5 - dv.getUint16(i * 8, true) / 65535) * 2 * Math.PI, b = (dv.getUint16(i * 8 + 2, true) / 65535 - .5) * Math.PI, f = Math.pow(122, dv.getUint8(i * 8 + 4) / 255), c = [5, 6, 7].map(q => Math.pow(dv.getUint8(i * 8 + q) / 255, 1.6));
    const a = [Math.cos(b) * Math.cos(l), Math.sin(b), -Math.cos(b) * Math.sin(l)]; for (let k = 0; k < (j < n2 ? 2 : 1); k++) { const o = k * n + j; pos.set(a, o * 3); col.set(c, o * 3); k2[o * 2] = f; k2[o * 2 + 1] = k; }
  }
  const sG = new T.BufferGeometry(); sG.setAttribute('position', new T.BufferAttribute(pos, 3)); sG.setAttribute('aC', new T.BufferAttribute(col, 3)); sG.setAttribute('aK', new T.BufferAttribute(k2, 2));
  const sU = { uCam: U.uCam, uObs: U.uObs, tBB: U.tBB, tDef: U.tDef, uSkyI: { value: new T.Matrix3() }, uRes: { value: new T.Vector2(1, 1) }, uStar: { value: 1 }, uMax: { value: 1 }, uDef: cU.uDef, uPrev: tU.uPrev, uShut: { value: 0 }, uVPR: { value: new T.Matrix4() }, tDisk: cU.tDisk, uDark: cU.uDark };
  const stM = new T.ShaderMaterial({
    uniforms: sU, depthTest: true, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `precision highp float; ` + GR + LENS + `uniform mat3 uSkyI; uniform vec2 uRes; uniform float uStar,uDef,uShut,uDark,uMax; uniform mat4 uPrev,uVPR; uniform sampler2D tDisk; attribute vec3 aC; attribute vec2 aK; varying vec3 vC; varying vec4 vS; varying float vP;
      float cc, psi; float F(float t){ float x=t*t; psi=acos(clamp(cc+(1.-cc)*x*x,-1.,1.)); return psi+textureLod(tDef,vec2(t,.5),0.).b; }
      vec2 scr(vec3 d){ vec4 q=uVPR*vec4(d,0.); return q.xy/q.w*.5*uRes; }
      void main(){
        if(uMax<1.&&float(gl_VertexID%${n})>uMax*${n}.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        cc=cos(uObs.w); vec3 S=uSkyI*position, er=uCam/uObs.x; float c=dot(S,er); vec3 tn=S-c*er; float sn=length(tn); tn/=max(sn,1e-5); float want=atan(sn,c); if(aK.y>.5){ want=2.*PI-want; tn=-tn; }
        float a=0., b=1.; for(int i=0;i<11;i++){ float m=(a+b)*.5; if(F(m)>want) a=m; else b=m; } float t=(a+b)*.5, fa=F(a), fb=F(b); if(fa>fb) t=mix(a,b,clamp((fa-want)/(fa-fb),0.,1.));
        const float dt=.004; float f1=F(min(t+dt,1.)), p1=psi, f0=F(max(t-dt,0.)), dpsi=abs(p1-psi), dphi=abs(f1-f0); F(t); float sp=sin(psi); vec3 d=cos(psi)*er+sp*tn;
        float mt=clamp(sp/max(sn,1e-3),0.,60.), mr=clamp(dpsi/max(dphi,1e-6),0.,1.5), mu=min(mt*mr,30.);     // magnification: along the ring and across it
        float e; gRay(d,er,e); float g=1./max(e,.02);
        vec4 q=uVPR*vec4(d,0.); float edgeF=smoothstep(.012,.09,mu); if(q.w<=0.||t<.03||mu<.012){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        vec2 s0=q.xy/q.w*.5*uRes, along=scr(d+normalize(cross(er,tn))*.002)-s0;   // screen direction along the ring
        float px=length(along)/.002; along/=max(length(along),1e-5);
        float arc=min(.00022*mt*px,34.);                                                                        // a star's image is stretched into an arc near the ring
        vec4 pq=uPrev*vec4(d,0.); vec2 mv=pq.w>0.?(s0-pq.xy/pq.w*.5*uRes)*uShut:vec2(0.); if(length(mv)>arc){ along=mv/length(mv); arc=min(length(mv),60.); }  // motion blur: a streak while the camera turns
        float rad=mix(.62,1.05,clamp(log(aK.x)/4.8,0.,1.))*uRes.y/1080.+uDef*uRes.y*.010, sz=2.*(rad*2.6+arc*.5)+1.;
        vC=shiftCol(mix(vec3(1.),aC,.85),g)*pow(aK.x,1.12)*.085*uStar*mu*edgeF/(1.+arc*.5/max(rad,.5))/(1.+uDef*uDef*90.)*uDark; vS=vec4(along,arc*.5,rad); vP=sz;
        vec2 suv=q.xy/q.w*.5+.5; vC*=textureLod(tDisk,suv,0.).a;
        gl_Position=vec4(q.xy/q.w,1.,1.); gl_PointSize=min(sz,120.); if(max(vC.r,max(vC.g,vC.b))<.0015){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; }
      }`,
    fragmentShader: `varying vec3 vC; varying vec4 vS; varying float vP; uniform float uDef; void main(){ vec2 p=(gl_PointCoord-.5)*vP*vec2(1.,-1.); float u=dot(p,vS.xy); vec2 q=p-vS.xy*clamp(u,-vS.z,vS.z); float r=length(q)/vS.w;
      float a=mix(exp(-r*r*1.1),smoothstep(1.25,1.05,r)*(.75+.5*smoothstep(.6,1.05,r)),clamp(uDef*4.,0.,1.)); if(a<.003) discard; gl_FragColor=vec4(vC*a,0.); }`
  });
  const starP = new T.Points(sG, stM); starP.frustumCulled = false; starP.renderOrder = -999;

  /* ---------- per frame ---------- */
  const vpRot = new T.Matrix4(), prevRot = new T.Matrix4(), m4 = new T.Matrix4(); let fi = 0, fresh = 2, W = 4, H = 4, w = 4, h = 4;
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const api = {
    U, tDisk: cU.tDisk, tN: dU.tN, bb, pic: PIC.value, disk: dU, comp: cU, star: sU, quad, starP, name: nm, meshes: [quad, starP], psiC: 3,
    resize(pw, ph, q) { W = pw; H = ph; w = Math.max(8, Math.round(pw * q.march)); h = Math.max(8, Math.round(ph * q.march)); [rtCur, rtA, rtB].forEach(t => t.setSize(w, h)); tU.uPx.value.set(1 / w, 1 / h); cU.uDPx.value.set(1 / w, 1 / h); sU.uRes.value.set(pw, ph); dU.uSteps.value = q.steps; dU.uSub.value = q.sub; cU.uAsp.value = pw / ph; fresh = 2; },
    reset() { fresh = 2; },
    // cam: a camera whose world matrix is the ship's; w01: 1 = hovering, 0 = free fall
    update(cam, w01, time) {
      const p = U.uCam.value.setFromMatrixPosition(cam.matrixWorld), r = Math.max(p.length(), .02), be = Math.sqrt(1 / r), w = Math.min(w01 * be, .985);
      api.r = r; api.w = w; api.psiC = shadowPsi(r, w); U.uObs.value.set(r, be, w, api.psiC); U.uT.value = time;
      U.uInvP.value.copy(cam.projectionMatrixInverse); U.uCamW.value.copy(cam.matrixWorld);
      m4.extractRotation(cam.matrixWorldInverse); vpRot.multiplyMatrices(cam.projectionMatrix, m4); sU.uVPR.value.copy(vpRot); tU.uPrev.value.copy(fresh ? vpRot : prevRot); prevRot.copy(vpRot);
    },
    render() {
      { const p = PIC.value, q = PICW.value, m = 6 / Math.min(w, h); q.set(Math.max(p.x - m, -1), Math.max(p.y - m, -1), Math.min(p.z + m, 1), Math.min(p.w + m, 1)); }
      pass(R, defM, defRT);
      const i = fi++ % 16 + 1; dU.uJit.value.set((halton(i, 2) - .5) / w, (halton(i, 3) - .5) / h); dU.uSeed.value = fi % 64;
      pass(R, diskM, rtCur); tU.tC.value = rtCur.texture; tU.tH.value = rtA.texture; tU.uK.value = fresh ? 1 : .1; if (fresh) fresh--;
      pass(R, taaM, rtB); [rtA, rtB] = [rtB, rtA]; cU.tDisk.value = rtA.texture; R.setRenderTarget(null);
    },
    setStars(k) { sU.uMax.value = k; }, materials: (defM.name = "deflect", diskM.name = "disk", taaM.name = "taa", [defM, diskM, taaM, compM, stM]), setPix(v) { dU.uPix.value = v; }, soft: tU.uSoft
  };
  return api;
}
