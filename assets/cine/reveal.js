// Scene 7, everything outside the cabin: a black hole, planets, rocks and a galaxy whose pictures are worked out once while loading, the ship from behind,
// streaks of dust, and one shader for the ball of the universe and the test report. The whole world is flat and lives on a scale that shrinks: a place is
// kept as "how far from the middle, at which zoom", so that one unbroken pull-back can go from a ship to the edge of everything.
import * as T from '../vendor/three.module.min.js';
import { GR } from './gr.js';
import { bbTexture } from './sky.js';
import { pass, fsMat, noise3D } from './blackhole.js';
import { GROUND3 } from './globes.js';

const { PI, sin, cos, sqrt, max, min, pow, abs, hypot } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
export const HOLE = { w: 17, h: 8.5, sh: 2.598 / 8.5 };      // half width and half height of the picture of the hole in r_s; sh = the shadow as a part of the half height
export const DUST = 3.0;                                      // decades of zoom that the dust fills
const rng = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; let t = Math.imul(s ^ s >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
const HP = 'precision highp float; precision highp sampler3D;';

export async function makeReveal(R, o) {
  const step = o.step, small = o.small, tN = { value: noise3D() }, bb = bbTexture(), half = T.HalfFloatType, wait = () => new Promise(r => setTimeout(r, 0));
  const RT = (w, h, mip = true) => { const t = new T.WebGLRenderTarget(w, h, { type: half, format: T.RGBAFormat, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }); return t; };
  const gal = await new Promise(ok => new T.TextureLoader().load(new URL('../space/heic0506a.jpg', import.meta.url).href, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => { const t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; ok(t); }));

  /* ---------- the black hole: light paths marched once, with acceleration = -1.5 h^2 pos / r^5 ----------
     The eye is far away, so all lines of sight are parallel and the distance from the middle of the picture is the impact parameter.
     uMode 0: the picture (alpha = what shines through from behind). uMode 1: for every point the place on the disk that is seen there, so that the gas can go on turning */
  const HU = { tBB: { value: bb }, tN, uMode: { value: 0 }, uCam: { value: V(0, 0, 40) }, uObs: { value: new T.Vector4(40, 0, 0, 0) } };
  const holeM = fsMat(HU, `${HP} ${GR} uniform sampler3D tN; uniform float uMode; varying vec2 vU;
    void main(){
      float inc=.165; vec2 q=(vU*2.-1.)*vec2(${HOLE.w.toFixed(1)},${HOLE.h.toFixed(1)}); vec3 f=vec3(0.,-sin(inc),-cos(inc)), up=vec3(0.,cos(inc),-sin(inc)), p=vec3(1.,0.,0.)*q.x+up*q.y-f*32., v=f; vec3 hv=cross(p,v); float h2=dot(hv,hv), tr=1., nz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 col=vec3(0.); vec4 map=vec4(0.);
      for(int i=0;i<230;i++){
        float r=length(p), dt=r*min(.085+max(r-6.,0.)*.010,.30); vec3 a=-1.5*h2*p/pow(r,5.); v+=a*dt*.5; vec3 n=p+v*dt; float r1=length(n); v-=1.5*h2*n/pow(r1,5.)*dt*.5;
        float hm=.0575*max(r,r1);
        if((p.y*n.y<0.||min(abs(p.y),abs(n.y))<hm)&&max(r,r1)>2.3&&min(r,r1)<15.5){
          float dy=n.y-p.y, ta=0., tb=1.; if(abs(dy)>1e-4){ float s0=(-hm-p.y)/dy, s1=(hm-p.y)/dy; ta=clamp(min(s0,s1),0.,1.); tb=clamp(max(s0,s1),0.,1.); }
          float len=(tb-ta)*length(n-p); if(len>0.){ float ns=clamp(ceil(len*9.),1.,9.), dl=len/ns;
            for(float j=0.;j<9.;j+=1.){ if(j>=ns) break; vec3 c=mix(p,n,mix(ta,tb,(j+nz)/ns)); float rs=length(c.xz); if(rs<2.35||rs>13.5) continue; float th=.028+.024*(rs-2.4), y0=c.y/th; if(abs(y0)>2.2) continue;
              float om=.70710678/(rs*sqrt(rs)), an=atan(c.z,c.x)*.1591549; vec4 A=textureLod(tN,vec3(an*2.,log(rs)*1.4,c.y*.3),0.), B=textureLod(tN,vec3(an*4.+A.r*.30,rs*.95+A.g*.34,c.y*.7+.3),0.), C=textureLod(tN,vec3(an*9.+A.g*.4,rs*3.6+B.r*.4,c.y*2.4+.6),0.);
              float m=A.r*.55+B.r*.45+(C.r-.5)*.30, fil=B.b, w=.5+1.2*A.g, yy=y0/w, g=smoothstep(.40,.70,m+(fil-.5)*.34+(C.b-.5)*.16)*exp(-yy*yy*1.5)*smoothstep(2.35,3.2,rs)*(1.-smoothstep(6.,13.5,rs+(A.r-.5)*4.)); if(g<.004) continue;
              float sh=sqrt(max(0.,1.-1.5/max(rs,1.52)))/max(1.-om*hv.y,.05), hot=clamp((m-.40)*2.5+(fil-.52)*1.05+(C.b-.5)*.62,0.,1.6), Te=5600.*pow(3./rs,.75)*mix(.66,1.30,min(hot,1.)), lit=.05+2.4*hot*hot*hot, op=1.-exp(-g*dl*mix(15.,6.,smoothstep(3.,9.,rs)));
              if(tr>.5&&tr*(1.-op)<.93&&map.a<.5) map=vec4(log(rs)/3.,cos(an*6.2831853),sin(an*6.2831853),1.);
              col+=tr*op*lit*bbody(sh*Te,.5); tr*=1.-op; } } }
        p=n; if(tr<.01||r1<1.02) { if(r1<1.02) tr=0.; break; } if(r1>34.&&dot(p,v)>0.) break;
      }
      vec2 e=smoothstep(vec2(1.),vec2(.90),abs(vU*2.-1.)); float k=e.x*e.y; gl_FragColor=uMode>.5?map:vec4(min(col,vec3(60.))*k,(1.-tr)*k);
    }`); holeM.name = 'hole';
  // rows of the picture one after the other: a slow graphics chip must never be busy for long in one go
  const slices = async (mat, rt, n, x = 0, w = rt.width, clear = true) => { rt.scissorTest = true; for (let i = 0; i < n; i++) { const y = Math.floor(rt.height * i / n); rt.scissor.set(x, y, w, Math.ceil(rt.height * (i + 1) / n) - y); const ac = R.autoClear; R.autoClear = clear; pass(R, mat, rt); R.autoClear = ac; if (i % 2) await wait(); } rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); };
  const mips = rt => { rt.texture.generateMipmaps = true; const p = R.properties.get(rt.texture), gl = R.getContext(); if (p && p.__webglTexture) { gl.bindTexture(gl.TEXTURE_2D, p.__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); R.resetState(); } };
  const HW = small ? 1024 : 1792, holeT = RT(HW, HW / 2), holeMap = RT(512, 256, false); HU.uMode.value = 0; await slices(holeM, holeT, small ? 8 : 16); await step(.45); HU.uMode.value = 1; await slices(holeM, holeMap, 2); await step(.5);

  /* ---------- three planets and two rocks, all lit from the left ---------- */
  const PS = small ? 320 : 512, pics = RT(PS * 5, PS), PU = { tN, uT: { value: 3 }, uSpin: { value: 0 }, uSunD: { value: V(-.88, .10, .46).normalize() }, uK: { value: 0 }, uPx: { value: 2.3 / PS } };
  const picM = fsMat(PU, `${HP} uniform sampler3D tN; uniform float uT,uSpin,uK,uPx; uniform vec3 uSunD; varying vec2 vU; ${GROUND3}
    float rock(vec3 p, float s){ float r=length(p); vec3 n=p/max(r,.001); vec4 A=textureLod(tN,n*.17+s*.31+.2,0.), B=textureLod(tN,n*.52+s*.17,0.), C=textureLod(tN,n*1.9+s*.7,0.); vec3 e=n*vec3(1.,1.25+.2*s,1.12); float c=clamp((B.r-.30)*2.2,0.,1.); return (r*length(e)-(.70+.80*(A.r-.5)+.24*(B.r-.5)+.030*(C.r-.5)-.07*smoothstep(.36,.20,B.g)))*.6; }
    void main(){ float cell=floor(vU.x*5.); if(cell!=uK){ discard; } vec2 q=(vec2(fract(vU.x*5.),vU.y)*2.-1.)*1.15; float h=length(q); vec3 c=vec3(0.); float a=0.;
      if(uK<2.5){ float z=sqrt(max(1.-h*h,0.)), mu=z, px=uPx; vec3 n=normalize(vec3(q,z)), d=vec3(0.,0.,-1.); a=smoothstep(1.+px*.7,1.-px*.7,h); int i=int(uK+.5);
        if(a>0.) c=(i==0?isles(n,d,px/max(mu,.08),mu,0.):i==1?storm(n,d,px/max(mu,.08),mu,.35):cream(n,d,px/max(mu,.08),mu,0.))*a;
        vec3 k=i==0?vec3(.24,.52,1.):i==1?vec3(.10,.42,.58):vec3(.86,.70,.62), m=a>.5?n:normalize(vec3(q,0.)); float nl=dot(m,uSunD), day=smoothstep(-.30,.45,nl), x=max(h-1.,0.); k=mix(k,vec3(1.,.42,.16)*.8,smoothstep(.34,-.06,nl)*(i==1?.25:.8)); c+=k*day*((pow(1.-mu,3.2)*1.25+.05)*a+(1.-a)*(exp(-x*62.)*1.15+exp(-x*15.)*.10)*smoothstep(1.14,1.07,h)); }
      else { vec3 p=vec3(q,1.6); float s=uK-3., t=0., m=1.; for(int i=0;i<70;i++){ m=rock(p,s); if(m<.0015||p.z<-1.2) break; p.z-=m; } if(m<.004){ vec2 e=vec2(.007,0.); vec3 n=normalize(vec3(rock(p+e.xyy,s)-rock(p-e.xyy,s),rock(p+e.yxy,s)-rock(p-e.yxy,s),rock(p+e.yyx,s)-rock(p-e.yyx,s))); vec4 B=textureLod(tN,p*1.6,0.), C=textureLod(tN,p*4.,0.); n=normalize(n+(C.rga-.5)*.22); float sh=1.; for(int i=1;i<9;i++) sh=min(sh,clamp(rock(p+n*.02+uSunD*float(i)*.055,s)*22.+.25,0.,1.)); a=1.; c=vec3(.25,.205,.17)*(.45+.8*B.r)*(max(dot(n,uSunD),0.)*sh*2.7*vec3(1.,.86,.68)+vec3(.030,.040,.060)*(.6+.4*n.y)+vec3(1.,.72,.42)*pow(1.-max(n.z,0.),3.)*.22*smoothstep(-.3,.5,dot(n,uSunD))); } }
      gl_FragColor=vec4(c,a); }`); picM.name = 'pictures';
  R.setRenderTarget(pics); R.setClearColor(0, 0); R.clear(); for (let k = 0; k < 5; k++) { PU.uK.value = k; await slices(picM, pics, 3, k * PS, PS, false); await step(.5 + .08 * (k + 1)); }
  mips(holeT); mips(pics); R.setRenderTarget(null);

  /* ---------- sprites ----------
     One quad each: place, size, the same a moment ago (so that fast ones are drawn out along their way), colour, kind.
     0 the hole, 1 a cell of the pictures, 2 the Whirlpool, 3 a soft light, 4 a small distant galaxy, 5 a ring */
  const MAX = 230, F = ['aA', 'aB', 'aC', 'aD'].map(() => new Float32Array(MAX * 4)), quad = new T.PlaneGeometry(2, 2);
  const SU = { tHole: { value: holeT.texture }, tMap: { value: holeMap.texture }, tPic: { value: pics.texture }, tG: { value: gal }, tN, uAsp: { value: 1.78 }, uT: { value: 0 }, uPx: { value: .001 }, uGain: { value: 1 } };
  const mk = (from, depth) => {
    const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); const at = F.map((_, i) => { const b = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(['aA', 'aB', 'aC', 'aD'][i], b); return b; });
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, depthTest: depth, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      // aA: x, y, size, turn · aB: the same a moment ago, alpha · aC: colour, kind · aD: width : height, cell or seed, tilt, -
      vertexShader: `uniform float uAsp,uPx; attribute vec4 aA,aB,aC,aD; varying vec2 vP; varying vec4 vA,vB,vC,vD; void main(){ float w=max(aD.x,1.), r0=aA.z*w*1.02+uPx*2., r1=aB.z*w*1.02+uPx*2.; vec2 lo=min(aA.xy-r0,aB.xy-r1), hi=max(aA.xy+r0,aB.xy+r1), p=mix(lo,hi,position.xy*.5+.5); vP=p; vA=aA; vB=aB; vC=aC; vD=aD; gl_Position=vec4(p.x/uAsp,p.y,.9999,1.); }`,
      fragmentShader: `${HP} uniform sampler2D tHole,tMap,tPic,tG; uniform sampler3D tN; uniform float uT,uPx,uGain; varying vec2 vP; varying vec4 vA,vB,vC,vD;
        vec4 look(vec2 q, float px){ int k=int(vC.w+.5); vec4 c=vec4(0.);
          if(k==0){ vec2 u=vec2(q.x*.5,q.y)*.5+.5; if(any(greaterThan(abs(u-.5),vec2(.499)))) return c; c=textureLod(tHole,u,log2(max(px*${(HW / 4).toFixed(1)},1.))); vec4 m=textureLod(tMap,u,0.); if(m.a>.02&&px<.02){ float rs=exp(m.x/max(m.a,.02)*3.), an=atan(m.z,m.y)*.1591549, w=uT*1.5*.70710678/(rs*sqrt(rs)); float n=textureLod(tN,vec3(an*3.+w,log(rs)*2.6,uT*.02),0.).r*.6+textureLod(tN,vec3(an*7.+w*2.3,rs*1.5,uT*.03+.4),0.).b*.45; c.rgb*=mix(1.,.40+1.10*smoothstep(.36,.80,n),m.a*.85); } c.rgb*=1.25; }
          else if(k==1){ vec2 u=q/1.15*.5+.5; if(any(greaterThan(abs(u-.5),vec2(.495)))) return c; c=textureLod(tPic,vec2((u.x+vD.y)/5.,u.y),log2(max(px*${(PS / 2.3).toFixed(1)},1.))); }
          else if(k==2){ q.y/=vD.z; float h=length(q); vec2 u=vec2(.387,.516)+q*vec2(.390,.563); vec2 b=min(u,1.-u); float e=smoothstep(0.,.10,b.x)*smoothstep(0.,.13,b.y); if(e<=0.) return c; vec3 g=max(textureLod(tG,u,log2(max(px*500.,1.))).rgb-vec3(.0055,.0085,.0095),0.); c.rgb=(g*g*1.1+g*.72)*e*smoothstep(1.62,1.15,h); }
          else if(k==3){ float h=dot(q,q); c.rgb=vec3(exp(-h*26.)*1.6+exp(-h*5.)*.16)*smoothstep(1.,.5,h); }
          else if(k==4){ q.y/=vD.z; float h=length(q), a=atan(q.y,q.x); if(h>1.) return c; float arm=.5+.5*sin(a*2.+log(h+.05)*5.*(vD.y>.5?1.:-1.)); c.rgb=(vec3(exp(-h*13.)*2.2)+vC.rgb*exp(-h*4.2)*mix(.25,1.,arm*smoothstep(.06,.2,h))*.55)*smoothstep(1.,.6,h); }
          else { float h=length(q); c.rgb=vec3(smoothstep(vD.y+px,vD.y,abs(h-.9))); }
          return c; }
        void main(){ vec4 s=vec4(0.); float mv=length(vA.xy-vB.xy)+abs(vA.z-vB.z), n=mv>uPx*3.?8.:1., j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); 
          for(float i=0.;i<8.;i+=1.){ if(i>=n) break; float f=n>1.?(i+j)/n:0.; vec2 c=mix(vA.xy,vB.xy,f); float r=mix(vA.z,vB.z,f), t=vA.w, cs=cos(t), sn=sin(t); vec2 q=(vP-c)/r; q=vec2(q.x*cs+q.y*sn,-q.x*sn+q.y*cs); s+=look(q,uPx/r); }
          s*=vB.w/n; int k=int(vC.w+.5); vec3 c=s.rgb*(k==4?vec3(1.):vC.rgb); if(max(s.a,max(c.r,max(c.g,c.b)))<.0008) discard; gl_FragColor=vec4(min(c,vec3(40.)),s.a); }` })); m.frustumCulled = false; m.renderOrder = from; m.material.name = 'sprites'; let n = 0;
    return { m, begin() { n = 0; }, put(x, y, r, turn, x0, y0, r0, a, c, kind, w = 1, cell = 0, tilt = 1) { if (n >= MAX || a < .003 || r < 1e-5) return; const i = n++ * 4; at[0].array.set([x, y, r, turn], i); at[1].array.set([x0, y0, r0, a], i); at[2].array.set([c[0], c[1], c[2], kind], i); at[3].array.set([w, cell, tilt, 0], i); }, end() { g.instanceCount = n; m.visible = n > 0; for (const b of at) b.needsUpdate = true; } };
  };
  const back = mk(1.5, true), over = mk(43, false);

  /* ---------- dust: thousands of small lights at all distances at once; what leaves on the inside comes back from the outside ---------- */
  const r = rng(77), ND = small ? 700 : 1300, dA = new Float32Array(ND * 4), dC = new Float32Array(ND * 4); for (let i = 0; i < ND; i++) { dA.set([r() * PI * 2, r(), .35 + pow(r(), 5) * 2.6, r()], i * 4); const k = r(); dC.set(k < .22 ? [1, .62, .32, r()] : k < .5 ? [.62, .78, 1, r()] : [1, .94, .86, r()], i * 4); }
  const DU = { uL: { value: 0 }, uV: { value: 0 }, uC: { value: new T.Vector2() }, uAsp: SU.uAsp, uPx: SU.uPx, uA: { value: 1 }, uTint: { value: new T.Color(1, 1, 1) }, uHide: { value: 0 } }, dg = new T.InstancedBufferGeometry(); dg.index = quad.index; dg.setAttribute('position', quad.attributes.position); dg.setAttribute('aA', new T.InstancedBufferAttribute(dA, 4)); dg.setAttribute('aC', new T.InstancedBufferAttribute(dC, 4)); dg.instanceCount = ND;
  const dust = new T.Mesh(dg, new T.ShaderMaterial({ uniforms: DU, transparent: true, depthWrite: false, depthTest: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `precision highp float; uniform float uL,uV,uAsp,uPx,uA,uHide; uniform vec2 uC; uniform vec3 uTint; attribute vec4 aA,aC; varying vec2 vQ; varying float vL; varying vec3 vC; void main(){ float e=fract(aA.y-uL/${DUST.toFixed(1)}), x=e*${DUST.toFixed(1)}-${(DUST - .55).toFixed(2)}, a=uA*smoothstep(.12,.62,e)*smoothstep(1.,.93,e), rd=pow(10.,x); vec2 d=vec2(cos(aA.x),sin(aA.x)); float l=rd*(pow(10.,clamp(uV,0.,.6))-1.), w=(uPx*1.05+.0011*aA.z*(.4+rd)); if(a<.004||rd<uHide){ gl_Position=vec4(2.,2.,2.,1.); return; }
      vec2 n=vec2(-d.y,d.x), c=uC+d*(rd+l*.5), z=position.xy*vec2(l*.5+w*2.6,w*2.6), p=c+d*z.x+n*z.y; vQ=z/w; vL=l*.5/w; vC=aC.rgb*uTint*a*aA.z*(.55+.6*aC.w)*1.15/(1.+vL*.42); gl_Position=vec4(p.x/uAsp,p.y,.9999,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vQ; varying float vL; varying vec3 vC; void main(){ vec2 q=vec2(max(abs(vQ.x)-vL,0.),vQ.y); float a=exp(-dot(q,q)*1.1); if(a<.004) discard; gl_FragColor=vec4(vC*a,0.); }` })); dust.frustumCulled = false; dust.renderOrder = 1.2; dust.material.name = 'streaks';

  /* ---------- the ball of the universe, and the report it turns out to be a part of ----------
     uB: middle of our ball, its radius, distance between two dots · uG: columns, rows, our column, our row · uK: green, ball > dot, dots that are lit, beat */
  const BU = { tN, uAsp: SU.uAsp, uPx: SU.uPx, uT: SU.uT, uB: { value: new T.Vector4(0, 0, .3, 1) }, uG: { value: new T.Vector4(30, 9, 12, 4) }, uK: { value: new T.Vector4(0, 0, 0, 0) }, uSky: { value: 1 }, uBall: { value: 0 }, uAll: { value: 1 }, uTurn: { value: 0 }, uSkyC: { value: new T.Color(1, .6, .3) } };
  const field = new T.Mesh(quad, new T.ShaderMaterial({ uniforms: BU, transparent: true, depthWrite: false, depthTest: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,.99995,1.); }',
    fragmentShader: `${HP} uniform sampler3D tN; uniform float uAsp,uPx,uT,uSky,uBall,uAll,uTurn; uniform vec4 uB,uG,uK; uniform vec3 uSkyC; varying vec2 vU;
      const vec3 GRN=vec3(.13,1.,.40);
      void main(){ vec2 s=vU*vec2(uAsp,1.), p=s-uB.xy; vec3 c=vec3(0.);
        // a faint veil of gas, so that space is never flat black
        if(uSky>.003){ vec4 A=textureLod(tN,vec3(s*.16+.2,.3+uTurn*.05),0.), B=textureLod(tN,vec3(s*.42+A.rg*.5,.7),0.); float v=smoothstep(.42,.80,A.r*.55+B.r*.5); c+=(uSkyC*v*v*.055+vec3(.05,.10,.20)*smoothstep(.45,.8,A.g)*.10)*(.35+B.b)*uSky; }
        if(uBall>.003){ float R=uB.z, h=length(p)/R, px=uPx/R; vec3 web=vec3(0.);
          if(h<1.&&uK.y<.995){ float z=sqrt(1.-h*h), l=max(log2(px*64.*.9),0.), ca=cos(uTurn), sa=sin(uTurn); vec3 a=vec3(0.); 
            for(int i=0;i<7;i++){ float f=(float(i)+.5)/7.*2.-1.; vec3 q=vec3(p/R,z*f); q=vec3(q.x*ca+q.z*sa,q.y,-q.x*sa+q.z*ca); vec4 A=textureLod(tN,q*.42+.1,l), B=textureLod(tN,q*1.02+A.rga*.20+.37,l); float n=smoothstep(.74,.99,B.b), k=smoothstep(.36,.66,A.r), nn=n*n; a+=mix(vec3(.20,.16,.62),vec3(.62,.36,.95),k)*nn*(.12+1.0*k*k)*(1.+.35*f)+vec3(1.,.72,.42)*nn*nn*nn*smoothstep(.46,.64,A.g)*k*4.2+vec3(.05,.03,.12)*k*.12; }
            web=a*(.62+.55*pow(1.-z,2.)); web+=vec3(.35,.34,1.)*pow(1.-z,4.)*.55; web=mix(web,GRN*(dot(web,vec3(.45))+.05),uK.x); web*=smoothstep(1.,1.-px*1.5,h); }
          float disc=smoothstep(1.+px*.75,1.-px*.75,h), halo=exp(-max(h-1.,0.)*mix(5.5,2.2,uK.y))*(1.-disc), g=1.+.9*uK.w; vec3 dot_=GRN*(disc*(2.3+.7*(1.-min(h,1.)))+halo*.26)*g+vec3(.7,1.,.8)*exp(-h*h*4.)*1.1*uK.y*g; c+=mix(web+mix(vec3(.45,.40,1.),GRN,uK.x)*halo*.20*uK.x,dot_,uK.y)*uBall; }
        // the other tests: they light up one after the other
        if(uK.z>0.){ vec2 u=p/uB.w+vec2(uG.z,-uG.w), id=floor(vec2(u.x,-u.y)+.5); if(id.x>=0.&&id.y>=0.&&id.x<uG.x&&id.y<uG.y&&!(id.x==uG.z&&id.y==uG.w)){ float n=id.y*uG.x+id.x, R=uB.z*.84, h=length(p-vec2(id.x-uG.z,uG.w-id.y)*uB.w)/R, px=uPx/R, on=smoothstep(0.,1.,uK.z-n), hot=on*exp(-max(uK.z-n,0.)*.055); float disc=smoothstep(1.+px*.75,1.-px*.75,h), halo=exp(-max(h-1.,0.)*3.)*(1.-disc)*smoothstep(uB.w*.5/R,uB.w*.3/R,h), wob_=.86+.14*sin(n*12.7+uT*.9); c+=(GRN*.62*wob_*(disc+halo*.12)*on+vec3(.55,1.,.72)*(disc+halo*.5)*hot*2.2+GRN*.028*disc*min(uK.z,1.))*uAll; } }
        gl_FragColor=vec4(c,0.); }` })); field.frustumCulled = false; field.renderOrder = 1; field.material.name = 'universe';

  /* ---------- the ship from behind: a hatch with a short tunnel, the hull, four engines, two wings ---------- */
  const P = [], N = [], M = [], a_ = V(0, 0, 0), b_ = V(0, 0, 0), tri = (a, b, c, m) => { a_.subVectors(b, a); b_.subVectors(c, a); a_.cross(b_).normalize(); for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(a_.x, a_.y, a_.z); M.push(m); } }, face = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
  const NS = 40, ring = (z, rx, ry, cy, e = 2, tw = 0) => Array.from({ length: NS }, (_, i) => { const a = i / NS * PI * 2 + tw, c = cos(a), s = sin(a), f = q => Math.sign(q) * pow(abs(q), 2 / e); return V(f(c) * rx, cy + f(s) * ry, z); }), loft = (A, B, m, flip) => { for (let i = 0; i < NS; i++) { const j = (i + 1) % NS; flip ? face(A[i], B[i], B[j], A[j], m) : face(A[i], A[j], B[j], B[i], m); } };
  { const T0 = z => ring(z, .60, .56, .03, 5), lamp = z => { const A = ring(z, .565, .525, .03, 5), B = ring(z + .035, .565, .525, .03, 5), C = ring(z - .03, .60, .56, .03, 5), D = ring(z + .065, .60, .56, .03, 5); loft(C, A, 1, true); loft(A, B, 2, true); loft(B, D, 1, true); }; const zs = [.56, .95, 1.35, 1.75, 2.15, 2.42]; for (let i = 0; i < zs.length - 1; i++) loft(T0(zs[i]), T0(zs[i + 1]), 1, true); [.92, 1.32, 1.72, 2.12].forEach(lamp);
    // the back of the hull is stepped: a collar round the hatch, a plate, and the outer skin
    const c0 = ring(2.42, .60, .56, .03, 5), c1 = ring(2.42, .72, .68, .03, 5), c2 = ring(2.24, .76, .72, .03, 5), h0 = ring(2.24, 1.46, .86, -.06, 3), h1 = ring(2.08, 1.60, .98, -.06, 3), h2 = ring(1.35, 1.74, 1.06, -.08, 3), h3 = ring(.56, 1.70, 1.02, -.10, 3), h4 = ring(.50, 1.30, .74, -.02, 3); loft(c0, c1, 0); loft(c1, c2, 0, true); loft(c2, h0, 0); loft(h0, h1, 0, true); loft(h1, h2, 0, true); loft(h2, h3, 0, true); loft(h3, h4, 0, true);
    for (const x of [-1, 1]) for (const [ex, ey] of [[1.08, .30], [1.08, -.42]]) { const q = (z, k) => ring(z, .235 * k, .235 * k, ey).map(p => p.setX(p.x + x * ex)); const e = [q(2.20, 1.05), q(2.50, 1.12), q(2.66, .96), q(2.62, .84), q(2.34, .70)]; loft(e[0], e[1], 0, true); loft(e[1], e[2], 0, true); loft(e[2], e[3], 5); loft(e[3], e[4], 5); const m = V(x * ex, ey, 2.34); for (let i = 0; i < NS; i++) tri(m, e[4][i], e[4][(i + 1) % NS], 3); }
    for (const x of [-1, 1]) { const w = (px, py, z0, z1, t) => [V(x * px, py + t, z0), V(x * px, py + t, z1), V(x * px, py - t, z1), V(x * px, py - t, z0)], A = w(1.55, -.10, .75, 2.12, .085), B = w(3.3, -.34, 1.50, 2.34, .050), C = w(5.2, -.62, 2.15, 2.66, .022), D = [V(x * 5.32, .32, 2.62), V(x * 5.32, .32, 2.92), V(x * 5.28, .32, 2.92), V(x * 5.28, .32, 2.62)]; for (const [p, q] of [[A, B], [B, C], [C, D]]) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; x > 0 ? face(p[i], q[i], q[j], p[j], 0) : face(p[i], p[j], q[j], q[i], 0); } face(...(x > 0 ? D : D.slice().reverse()), 0); }
    // a fin on the back, and a floor in the cabin, which nobody has seen so far
    { const A = [V(-.05, .82, .8), V(-.05, .84, 2.0), V(.05, .84, 2.0), V(.05, .82, .8)], B = [V(-.015, 1.66, 1.75), V(-.015, 1.66, 2.28), V(.015, 1.66, 2.28), V(.015, 1.66, 1.75)]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(A[i], A[j], B[j], B[i], 0); } face(B[0], B[1], B[2], B[3], 0); } face(V(-1.3, -.72, .6), V(1.3, -.72, .6), V(1.3, -.72, -.9), V(-1.3, -.72, -.9), 1); }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); hg.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); hg.setAttribute('aM', new T.Float32BufferAttribute(M, 1));
  const LU = { uLamp: { value: 0 }, uHot: { value: 0 }, uLit: { value: new T.Color(1, .7, .4) }, uEye: { value: V(0, 0, 0) }, uSeen: { value: 1 }, tN };
  const ship = new T.Mesh(hg, new T.ShaderMaterial({ uniforms: LU, side: T.DoubleSide, vertexShader: 'attribute float aM; varying vec3 vP,vN; varying float vM; void main(){ vP=position; vN=normal; vM=aM; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `${HP} uniform sampler3D tN; uniform float uLamp,uHot,uSeen; uniform vec3 uLit,uEye; varying vec3 vP,vN; varying float vM;
      float seam(float x){ float f=abs(fract(x)-.5), w=max(fwidth(x),.002); return smoothstep(.5-w*1.4-.008,.5-w*.3-.004,f)/(1.+w*18.); }
      void main(){ int m=int(vM+.5); vec3 n=normalize(vN), v=normalize(uEye-vP); if(dot(n,v)<0.) n=-n; vec4 A=textureLod(tN,vP*.9,1.), B=textureLod(tN,vP*vec3(5.,5.,1.2),1.); vec3 al=vec3(.085,.088,.094)*(.65+.7*B.r), c; float nv=max(dot(n,v),0.), edge=pow(1.-nv,3.);
        float ax=abs(n.z)>.6?seam(vP.x*2.1)+seam(vP.y*2.7):seam(vP.z*1.9)+seam(atan(vP.y,vP.x)*3.2); if(m==0) al*=1.-.7*min(ax,1.);
        // the hole stands behind the ship: only the skin that turns away from us is lit by it, and the edges shine. A little cold light comes from behind
        vec3 L=normalize(vec3(.1,.35,-1.)); c=al*(uLit*max(dot(n,L)+.30,0.)*1.9+vec3(.16,.22,.34)*(.45+1.1*max(dot(n,normalize(vec3(-.5,.75,.55))),0.)))+uLit*edge*.55*smoothstep(-.75,.2,dot(n,L));
        float near=0.; for(int i=0;i<4;i++){ float z=vP.z-(.94+.4*float(i)); near+=exp(-z*z*26.); }
        if(m==1) c=vec3(.070,.066,.062)*(.6+.8*B.r)*(1.-.6*min(seam(vP.z*2.5+.12)+seam(vP.x*2.2),1.))*(vec3(1.,.72,.44)*near*2.1*uLamp+uLit*.10); else if(m==2) c=vec3(1.,.70,.40)*2.6*uLamp; else if(m==3){ float r=length(vec2(abs(vP.x)-1.08,vP.y>-.06?vP.y-.30:vP.y+.42))/.165; float a7=atan(vP.y>-.06?vP.y-.30:vP.y+.42,abs(vP.x)-1.08); c=vec3(.012)+uHot*(vec3(1.,.36,.10)*(.10+.9*exp(-r*r*3.2))*(.75+.35*cos(a7*12.)*smoothstep(.25,.7,r))+vec3(1.,.80,.55)*exp(-r*r*16.)*2.2+vec3(1.,.5,.2)*smoothstep(.05,.0,abs(r-.62))*.5); } else if(m==5) c=al*.6+vec3(1.,.36,.10)*uHot*.20*smoothstep(2.66,2.34,vP.z)+uLit*edge*.2;
        gl_FragColor=vec4(c*uSeen,1.); }` })); ship.frustumCulled = false; ship.renderOrder = 6; ship.material.name = 'ship'; ship.visible = false;

  /* a small picture of what stands in front of the ship, for the reflections on the glass of the instruments */
  const mir = RT(256, 144, false), mirM = fsMat({ tHole: SU.tHole, uAsp: SU.uAsp, uB: { value: new T.Vector4(0, .3, .8, .2) } }, `${HP} uniform sampler2D tHole; uniform float uAsp; uniform vec4 uB; varying vec2 vU; void main(){ vec2 q=((vU*2.-1.)*vec2(uAsp,1.)-uB.xy)/uB.z; float c=cos(uB.w), s=sin(uB.w); q=vec2(q.x*c+q.y*s,-q.x*s+q.y*c); vec2 u=vec2(q.x*.5,q.y)*.5+.5; vec4 k=any(greaterThan(abs(u-.5),vec2(.499)))?vec4(0.):textureLod(tHole,u,2.); gl_FragColor=vec4(k.rgb,1.-k.a); }`); mirM.name = 'mirror';
  return { back, over, dust, field, ship, S: SU, D: DU, B: BU, H: LU, mir, mirM, tN, mirror() { pass(R, mirM, mir); }, materials: [mirM], meshes: [field, dust, back.m, over.m, ship], dispose() { for (const t of [holeT, holeMap, pics, mir]) t.dispose(); } };
}
