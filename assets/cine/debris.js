// What flies past, and over the film frame: a moon being pulled apart, rocks, ice, splinters of glass, and fine grit for the feeling of speed.
// Each large piece is modelled in its own small picture every frame, then drawn along its path during the shutter time: true motion blur and depth of field.
import * as T from '../vendor/three.module.min.js';
import { fsMat } from './blackhole.js';
import { clamp, mix, smooth, wob } from './engine.js';

const { PI, sin, cos, min, max, abs, sqrt, exp, floor, log2, hypot, asin, tan } = Math, NT = 8, TW = 4, TH = 2;
const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* the pieces, in metres in the ship's own space. t = when it is closest, x/y = how far off it passes, v = speed (below 0: it comes from behind and flies away),
   s = size, k = 0 rock, 1 ice, 2 glass, heat = glowing cracks, abs = on the clock of the scene (c.at), whatever the time of the world does */
const ROCKS = [
  { t: 8.75, x: 1.35, y: .80, v: 15, s: .55, k: 0, h: 0 }, { t: 9.55, x: -2.4, y: 1.0, v: 13, s: .95, k: 0, h: .25 }, { t: 10.15, x: .95, y: 1.15, v: 30, s: .30, k: 1, h: 0 }, { t: 10.75, x: 2.7, y: 1.15, v: 12.5, s: 1.25, k: 0, h: .5 },
  { t: 11.25, x: -1.2, y: .75, v: 34, s: .26, k: 0, h: 0 }, { t: 11.60, x: -.9, y: 1.5, v: 26, s: .42, k: 1, h: 0 }, { t: 12.45, x: -2.7, y: 1.2, v: 14, s: 1.25, k: 0, h: .8 }, { t: 12.85, x: 1.5, y: .5, v: 38, s: .28, k: 0, h: .6 },
  { t: 13.25, x: .7, y: 1.35, v: 32, s: .38, k: 1, h: 0 }, { t: 13.55, x: 2.2, y: 1.05, v: 17, s: .95, k: 0, h: 1 }, { t: 14.30, x: -1.5, y: .95, v: 36, s: .36, k: 0, h: 1 }, { t: 14.60, x: -.35, y: 1.75, v: 19, s: .85, k: 0, h: 1 },
  { t: 14.95, x: 1.35, y: .75, v: 40, s: .32, k: 1, h: .3 }, { t: 15.30, x: 1.9, y: 1.3, v: 22, s: .8, k: 0, h: 1 }];
/* slow, close and out of focus: these cross the whole screen in front of everything */
const DRIFT = [{ t0: 3.9, t1: 7.4, a: [-1.02, -.02, -.80], b: [.98, .62, -.62], s: .075, k: 1 }, { t0: 16.0, t1: 19.4, a: [.86, -.42, -.62], b: [-.42, .46, -.74], s: .046, k: 2 }, { t0: 15.7, t1: 19.6, a: [-.80, -.34, -.66], b: [-.26, .50, -.50], s: .034, k: 2 }];

export function makeDebris(E, o) {
  const R = E.R, V = (x, y, z) => new T.Vector3(x, y, z), rnd = rng(77), low = () => o.opt.gentle;
  const Z0 = o.depth || .99995, pieces = o.rocks || ROCKS, drift = o.drift || DRIFT, all = [...pieces.map(r => ({ ...r })), ...(o.bare ? [] : o.hits).map((h, i) => ({ t: h.t, hit: h, v: 24 + i * 5, s: .20 + i * .05, k: 1, h: 0 })), ...drift.map(d => ({ ...d, drift: 1, h: 0 }))].map((r, i) => ({ ...r, seed: 3.7 + i * 1.93, ax: V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), w: (r.drift ? .5 : .8 + rnd() * 2.2) * (rnd() < .5 ? -1 : 1), ph: rnd() * 6 }));

  /* ---------- the little pictures: 8 tiles, each one shape seen from the right side, lit by the disk ---------- */
  let TS = 256; const rt = new T.WebGLRenderTarget(TS * TW, TS * TH, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
  const q4 = new T.PlaneGeometry(2, 2), tg = new T.InstancedBufferGeometry(); tg.index = q4.index; tg.setAttribute('position', q4.attributes.position);
  const inst = (g, n, names) => names.map(([k, s]) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; });
  const [aT, aQ, aD, aL] = inst(tg, NT, [['aT', 4], ['aQ', 4], ['aD', 3], ['aL', 4]]);
  const lit = o.light || o.ck.U, tU = { tN: o.bh.disk.tN, uL: lit.uL, uLC: lit.uLC, uAl: o.ck.U.uAl };
  const tileM = new T.ShaderMaterial({ uniforms: tU, depthTest: false, depthWrite: false,
    vertexShader: `attribute vec4 aT,aQ,aL; attribute vec3 aD; varying vec2 vQ; varying vec4 vT,vR,vL; varying vec3 vD; void main(){ vQ=position.xy; vT=aT; vR=aQ; vD=aD; vL=aL; vec2 c=(vec2(mod(aT.x,${TW}.),floor(aT.x/${TW}.))+.5+position.xy*.5*aT.w)/vec2(${TW}.,${TH}.); gl_Position=vec4(c*2.-1.,0.,1.); }`,
    fragmentShader: `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform vec3 uL,uLC; varying vec2 vQ; varying vec4 vT,vR,vL; varying vec3 vD;
      vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
      vec3 h3(float n){ return fract(sin(vec3(n,n+7.3,n+15.1)*vec3(127.1,311.7,74.7))*43758.5453); }
      vec4 PL[11]; float KD;
      float shape(vec3 p){ float d=-9.; for(int i=0;i<11;i++) d=max(d,dot(p,PL[i].xyz)-PL[i].w); return d; }
      vec3 DN[4]; float DR[4];
      float map(vec3 p){
        float d=shape(p); if(KD<.5){ d=mix(d,length(p*vec3(1.,1.22,1.08))-.70,.30); if(d<.42){ for(int i=0;i<4;i++){ float c=length(p-DN[i])-DR[i]; d=max(d,-c)-.02*exp(-c*c*260.); } vec4 a=textureLod(tN,p*.23+vT.y,0.), b=textureLod(tN,p*.71+vT.y*1.7,0.); d+=(a.r-.5)*.55+(.5-a.b)*.10+(b.r-.5)*.16; } }
        else if(d<.2){ vec4 a=textureLod(tN,p*.21+vT.y,0.); d+=(a.r-.5)*.26+(a.b-.5)*(KD>1.5?.01:.05); } return d; }
      void main(){
        KD=vT.z; float sd=vT.y; if(dot(vQ,vQ)*1.3924>1.12){ gl_FragColor=vec4(0.); return; }
        for(int i=0;i<11;i++){ float k=(float(i)+.5)/11., z=1.-2.*k, r=sqrt(1.-z*z), a=float(i)*2.399963; vec3 n=normalize(vec3(cos(a)*r,sin(a)*r,z)+(h3(sd+float(i)*3.1)-.5)*.75); float w=.44+.44*h3(sd*1.7+float(i)).x; if(KD>1.5){ n.z*=2.6; n=normalize(n); w=mix(w*1.1,.10,smoothstep(.55,.95,abs(n.z))); } else if(KD>.5) w*=mix(1.05,.78,abs(n.y)); PL[i]=vec4(n,w); }
        for(int i=0;i<4;i++){ vec3 n=normalize(h3(sd*2.3+float(i)*5.1)-.5); DR[i]=.10+.22*h3(sd+float(i)*9.7).y; DN[i]=n*(.74+DR[i]*.55); }
        vec3 f=normalize(vD), rt=normalize(cross(f,vec3(0.,1.,0.))), up=cross(rt,f), ro0=(rt*vQ.x+up*vQ.y)*1.18-f*1.06; vec4 qi=vec4(-vR.xyz,vR.w); vec3 ro=rot(qi,ro0), rd=rot(qi,f), l=rot(qi,uL), n=vec3(0.), p=vec3(0.); float t=0., dm=9., d=0., ao=1., px=2.36/float(${TS}); int st=0; bool hit=false;
        // march to the surface, then use the same loop four times more for the normal and once for the shading in the hollows
        for(int i=0;i<40;i++){
          vec3 q=st==0?ro+rd*t:st<5?p+(st==1?vec3(1.,-1.,-1.):st==2?vec3(-1.,-1.,1.):st==3?vec3(-1.,1.,-1.):vec3(1.))*.010:p+normalize(n+1e-5)*.12; d=map(q);
          if(st==0){ dm=min(dm,d); if(d<.005||(i>33&&d<.02)){ hit=true; p=q; st=1; continue; } t+=d*.78; if(t>2.2||i>34) break; }
          else if(st<5){ n+=(st==1?vec3(1.,-1.,-1.):st==2?vec3(-1.,-1.,1.):st==3?vec3(-1.,1.,-1.):vec3(1.))*d; st++; }
          else { ao=clamp(d/.12,0.,1.)*.8+.2; break; }
        }
        if(!hit){ if(dm>px*1.6||dm<0.){ gl_FragColor=vec4(0.); return; } p=ro+rd*t; n=-rd; } n=normalize(n);
        vec4 a=textureLod(tN,p*.55+sd,0.), b=textureLod(tN,p*1.7+sd*1.3,0.); vec3 c; float nl, nv=clamp(dot(n,-rd),0.,1.); vec3 lamp=vec3(.55,.70,1.)*vL.x;
        if(KD<.5){ // rock
          vec4 g=textureLod(tN,p*3.7+sd*.7,0.); n=normalize(n+(vec3(b.r,b.g,a.g)-.5)*.85+(vec3(g.r,g.g,g.a)-.5)*.75); nl=max(dot(n,l),0.); float al=.035+.16*a.r*b.g*2.+.07*smoothstep(.45,.8,g.a)+.05*smoothstep(.6,.9,b.b);
          c=vec3(1.,.93,.84)*al*(uLC*(nl*2.6+.02*max(dot(n,l)*.5+.5,0.))*ao+lamp*max(dot(n,-rd),0.)*ao)+uLC*pow(1.-nv,4.)*max(dot(n,l)+.35,0.)*.10;
          float cr=smoothstep(.86,1.0,a.b*.60+b.b*.44)*vL.y*smoothstep(.35,.6,a.a); c+=vec3(1.,.22,.03)*cr*cr*3.2+vec3(1.,.42,.10)*pow(cr,6.)*7.;
        } else { // ice, glass
          vec3 n2=normalize(n+(vec3(b.r,b.g,a.g)-.5)*(KD>1.5?.10:.5)); nl=max(dot(n2,l),0.); vec3 h=normalize(l-rd), rr=refract(rd,n2,.76); float tr=pow(max(dot(rr,l),0.),5.), fr=.03+.97*pow(1.-nv,4.), vein=smoothstep(.55,.9,b.b)*.5+a.r*.6; vec3 ice=vec3(.62,.84,1.);
          vec4 in1=textureLod(tN,(p+rr*.22)*.95+sd*.6,0.), in2=textureLod(tN,(p+rr*.45)*2.1+sd,0.); float split=smoothstep(.70,.92,in1.b)+.6*smoothstep(.74,.95,in2.b), milk=smoothstep(.45,.75,in1.r)*.5+in2.g*.25;      // seen through the surface
          float cl=KD>1.5?1.:.30; c=ice*uLC*cl*(nl*(KD>1.5?.16:.10+.45*milk)*(.4+vein)+tr*(KD>1.5?.55+vein+split*1.3:.16+.5*vein*milk+split*2.2))+uLC*pow(max(dot(n2,h),0.),70.)*5.5+uLC*fr*.55*max(dot(n2,l)+.45,0.)+ice*lamp*(.05+.30*nl+.30*split+.18*milk)*.6+ice*fr*.06;
        }
        float cov=hit?1.:smoothstep(px*1.6,0.,dm), op=KD>1.5?.30+.6*(1.-nv):KD>.5?.55+.45*pow(1.-nv,1.5):1.; gl_FragColor=vec4(min(c,vec3(30.))*cov,cov*op);
      }` });
  const tS = new T.Scene(), tM = new T.Mesh(tg, tileM); tM.frustumCulled = false; tS.add(tM); const fc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---------- the pieces on screen ---------- */
  const MAXS = 48, sg = new T.InstancedBufferGeometry(); sg.index = q4.index; sg.setAttribute('position', q4.attributes.position); const [sA, sB, sC] = inst(sg, MAXS, [['aA', 4], ['aB', 4], ['aC', 4]]), sg2 = sg.clone(), [cA, cB, cC] = inst(sg2, MAXS, [['aA', 4], ['aB', 4], ['aC', 4]]); sg2.index = q4.index;
  const sU = { tT: { value: rt.texture }, uRes: { value: new T.Vector2(1, 1) }, uPic: { value: new T.Vector4(-1, -1, 1, 1) } };
  const smat = (mode) => new T.ShaderMaterial({ ...ADD, uniforms: sU, depthTest: mode < 2,
    // aA: centre now and centre when the shutter opened (px) · aB: size now, size then, focus blur (px), strength · aC: tile, turn, brightness
    vertexShader: `uniform vec2 uRes; attribute vec4 aA,aB,aC; varying vec2 vP; varying vec4 vA,vB,vC; void main(){ vec2 d=aA.xy-aA.zw; float l=length(d); vec2 u=l>.5?d/l:vec2(1.,0.), v=vec2(-u.y,u.x); float r=max(aB.x,aB.y)+aB.z*1.6+2.; vec2 m=(aA.xy+aA.zw)*.5, p=m+u*position.x*(l*.5+r)+v*position.y*r; vP=p; vA=aA; vB=aB; vC=aC; gl_Position=vec4(p/uRes*2.,${Z0},1.); }`,
    fragmentShader: `precision highp float; uniform sampler2D tT; uniform vec2 uRes; uniform vec4 uPic; varying vec2 vP; varying vec4 vA,vB,vC;
      void main(){ vec2 n=vP/uRes*2.; bool in_=n.x>uPic.x&&n.x<uPic.z&&n.y>uPic.y&&n.y<uPic.w; ${mode === 0 ? 'if(!in_) discard;' : mode === 1 ? 'if(in_||n.y<uPic.y) discard;' : ''}
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), ca=cos(vC.y), sa=sin(vC.y); vec4 s=vec4(0.); vec2 tl=vec2(mod(vC.x,${TW}.),floor(vC.x/${TW}.));
        for(int i=0;i<14;i++){ float k=(float(i)+j)/14., r=mix(vB.x,vB.y,k), a=float(i)*2.39996+j*6.28; vec2 q=(vP-mix(vA.xy,vA.zw,k)+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/14.)*vB.z)/r; q=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca); if(abs(q.x)<.93&&abs(q.y)<.93) s+=textureLod(tT,(tl+q*.5*vC.w+.5)/vec2(${TW}.,${TH}.),clamp(log2(${TS / 2}.*vC.w/r+vB.z/r*${(TS * .30).toFixed(1)}*vC.w),0.,4.)); }
        s*=vB.w/14.; s.rgb*=vC.z; if(s.a<.002&&max(s.r,max(s.g,s.b))<.002) discard; gl_FragColor=s; }` });
  const near = [0, 1].map(m => { const k = new T.Mesh(sg, smat(m)); k.renderOrder = m ? 43 : 6; k.frustumCulled = false; E.scene.add(k); return k; }), cabin = new T.Mesh(sg2, smat(2)); cabin.renderOrder = 60; cabin.frustumCulled = false; E.scene.add(cabin);

  /* ---------- fine grit: streaks past the window ---------- */
  const NG = 300, gg = new T.InstancedBufferGeometry(); gg.index = q4.index; gg.setAttribute('position', q4.attributes.position); { const a = new Float32Array(NG * 4); for (let i = 0; i < NG * 4; i++) a[i] = rnd(); gg.setAttribute('aR', new T.InstancedBufferAttribute(a, 4)); }
  const gU = { uLen: { value: 0 }, uDist: { value: 0 }, uF: { value: new T.Matrix4() }, uRes: sU.uRes, uLC: tU.uLC, uA: { value: 1 }, uPic: sU.uPic, uL: tU.uL };
  const grit = new T.Mesh(gg, new T.ShaderMaterial({ ...ADD, uniforms: gU,
    vertexShader: `uniform float uLen,uDist,uA; uniform mat4 uF; uniform vec2 uRes; uniform vec3 uLC,uL; attribute vec4 aR; varying vec2 vQ; varying vec4 vC; varying float vL;
      void main(){ vec3 b=vec3(26.,15.,46.), p=vec3((aR.x-.5)*b.x,(aR.y-.5)*b.y,mod(aR.z*b.z+uDist*(.75+.5*aR.w),b.z)-b.z); if(length(p.xy)<1.1) p.xy*=1.1/max(length(p.xy),.05); vec3 q=p-vec3(0.,0.,uLen*(.75+.5*aR.w)); mat4 M=projectionMatrix*viewMatrix*uF; vec4 a=M*vec4(p,1.), c=M*vec4(q,1.); if(a.w<.35||c.w<.35){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vec2 s0=a.xy/a.w*uRes*.5, s1=c.xy/c.w*uRes*.5, d=s0-s1; float l=length(d); vec2 u=l>.01?d/l:vec2(1.,0.), v=vec2(-u.y,u.x); float sz=(.006+.016*aR.w*aR.w)*projectionMatrix[1][1]*uRes.y*.5/a.w, w=max(sz,.75), k=min(sz/w,1.)*w/(w+l*.35); vec2 g=(s0+s1)*.5+u*position.x*(l*.5+w)+v*position.y*w; vQ=position.xy; vL=(l*.5)/w;
        float fw=max(dot(normalize(p),-uL),0.), ph=.35+2.2*pow(max(dot(normalize((uF*vec4(p,0.)).xyz),uL),0.),8.); vC=vec4(uLC*ph*(aR.w>.72?vec3(.62,.85,1.15):vec3(1.,.82,.62)),0.)*k*uA*smoothstep(-46.,-30.,p.z)*smoothstep(-.6,-3.,p.z); gl_Position=vec4(g/uRes*2.,${o.depth ? o.depth + .0005 : .99996},1.); }`,
    fragmentShader: `precision highp float; uniform vec4 uPic; uniform vec2 uRes; varying vec2 vQ; varying vec4 vC; varying float vL; void main(){ vec2 n=gl_FragCoord.xy/uRes*2.-1.; if(n.x<uPic.x||n.x>uPic.z||n.y>uPic.w||n.y<uPic.y) discard; vec2 q=vec2(max(abs(vQ.x)*(vL+1.)-vL,0.),vQ.y); float a=exp(-dot(q,q)*3.2); gl_FragColor=vec4(vC.rgb*a,0.); }` })); grit.renderOrder = 5; grit.frustumCulled = false; E.scene.add(grit);

  /* ---------- the moon: a real sphere, met by every line of sight. Tiny beside the disk at first, huge as it goes by ---------- */
  const mR = .46, MP = V(0, 0, 0); if (!o.ahead) { const p = o.path(8.55, V(0, 0, 0)), f = p.clone().negate().normalize(), r = V(0, 0, 0).crossVectors(f, V(0, 1, 0)).normalize(), u = V(0, 0, 0).crossVectors(r, f); MP.copy(p).addScaledVector(r, 1.15).addScaledVector(u, .30).addScaledVector(f, .10); }
  const mU = { tM: { value: null }, tN: tU.tN, uInvP: o.bh.U.uInvP, uCamW: o.bh.U.uCamW, uCam: o.bh.U.uCam, uM: { value: V(MP.x, MP.y, MP.z) }, uR: { value: mR }, uPic: sU.uPic, uGain: { value: 1 }, uBox: { value: new T.Vector4(0, 0, .1, .1) }, uT: o.ck.U.uT, uBlur: { value: 0 }, uSh: { value: new T.Vector2() }, uDark: { value: 1 } };
  if (!o.ahead) new T.TextureLoader().load(new URL('../space/moon_2k.jpg', import.meta.url).href, t => { t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; mU.tM.value = t; mU.uHas.value = 1; }); mU.uHas = { value: 0 };
  const mm = mode => new T.ShaderMaterial({ ...ADD, uniforms: mU, vertexShader: `uniform vec4 uBox; varying vec2 vU; void main(){ vec2 p=uBox.xy+position.xy*uBox.zw; vU=p; gl_Position=vec4(p,.99999,1.); }`,
    fragmentShader: `precision highp float; precision highp sampler3D; uniform sampler2D tM; uniform sampler3D tN; uniform mat4 uInvP,uCamW; uniform vec3 uCam,uM; uniform float uR,uGain,uT,uBlur,uHas,uDark; uniform vec2 uSh; uniform vec4 uPic; varying vec2 vU;
      vec4 look(vec2 v){ vec4 pp=uInvP*vec4(v,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)), oc=uCam-uM; float b=dot(oc,d), h=sqrt(max(dot(oc,oc)-b*b,0.)), px=length(oc)*fwidth(vU.y)*1.3+uBlur; vec3 L=normalize(-uM+vec3(-3.,0.,0.)*.4); vec3 am=vec3(1.,.66,.36)*uGain;
        float hz=max(h-uR,0.)/uR; vec3 side=normalize(oc+d*(-b)); vec3 c=am*exp(-hz*7.)*.20*smoothstep(-.7,.9,dot(side,L))*step(b,0.); float a=0.;
        if(h<uR+px&&b<0.){ float t=-b-sqrt(max(uR*uR-h*h,0.)); vec3 n=normalize(oc+d*t); float cv=smoothstep(uR+px*.5,uR-px*.5,h);
          float f=1.1, cs=cos(f), sn=sin(f); vec3 q=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs); vec2 uv=vec2(atan(q.z,q.x)*.1591549+.5,asin(clamp(q.y,-1.,1.))*.3183099+.5); vec2 dx=dFdx(uv), dy=dFdy(uv); if(abs(dx.x)>.5) dx.x=0.; if(abs(dy.x)>.5) dy.x=0.;
          vec4 A=texture(tN,q*.40+.2), B=texture(tN,q*1.5+.7); float s=uHas>.5?textureGrad(tM,uv,dx,dy).r:.35+.3*A.r, s1=uHas>.5?textureGrad(tM,uv+vec2(.0014,0.),dx,dy).r:s, s2=uHas>.5?textureGrad(tM,uv+vec2(0.,.0022),dx,dy).r:s;
          vec3 te=normalize(cross(vec3(0.,1.,0.),n)), tn=cross(n,te); vec3 N=normalize(n-te*(s1-s)*2.6-tn*(s2-s)*2.6+(vec3(A.r,B.r,A.g)-.5)*.35); float nl=smoothstep(-.10,1.,dot(N,L)*.9+.05), m0=dot(n,L);
          c+=am*(.10+.95*s*s)*nl*1.7*cv; c+=vec3(.05,.06,.08)*s*.10*cv;                                                              // the disk lights one side only
          float cr=smoothstep(.93,1.04,A.b*.72+B.b*.34)*smoothstep(.42,.62,A.r), near=smoothstep(-.5,.7,m0); c+=(vec3(1.,.20,.03)*cr*3.2+vec3(1.,.52,.16)*pow(cr,5.)*7.)*(.25+near)*cv;                 // tides squeeze it until the inside glows
          a=cv; }
        return vec4(c,a); }
      void main(){ bool in_=vU.x>uPic.x&&vU.x<uPic.z&&vU.y>uPic.y&&vU.y<uPic.w; ${mode ? 'if(in_||vU.y<uPic.y) discard;' : 'if(!in_) discard;'}
        vec4 s=vec4(0.); float ml=length(uSh); if(ml>.004){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<5;i++) s+=look(vU-uSh*(float(i)+j)/5.); s/=5.; } else s=look(vU); if(max(s.a,max(s.r,s.g))<.002) discard; gl_FragColor=s*uDark; }` });
  const moon = (o.ahead ? [] : [0, 1]).map(m => { const k = new T.Mesh(q4, mm(m)); k.frustumCulled = false; k.renderOrder = m ? 42 : 3; E.scene.add(k); return k; });

  /* ---------- splinters thrown into the cabin when the glass is hit ---------- */
  const SH = o.hits.flatMap((h, k) => Array.from({ length: 15 }, (_, i) => { const a = rnd() * 2 * PI, s = .35 + rnd() * .9; return { t: h.t + rnd() * .03, p: V(h.x, -.205 + .8137 * h.s, -1.12 + .5813 * h.s), v: V(cos(a) * s * .75 - h.x * .5, sin(a) * s * .7 + .12, .35 + rnd() * 1.15), s: .006 + rnd() * rnd() * .030, tile: rnd() * 2 | 0, w: (rnd() - .5) * 14, k, i }; }));

  /* ---------- per frame ---------- */
  const F = V(0, 0, -1), W1 = V(0, 0, 0), W2 = V(0, 0, 0), v = V(0, 0, 0), v2 = V(0, 0, 0), p0 = V(0, 0, 0), p1 = V(0, 0, 0), qr = new T.Quaternion(), m4 = new T.Matrix4(), act = []; let resX = 1, resY = 1, nT = 0;
  // speed of the grit along the flight (m/s) and the distance it has covered
  const spd = o.spd || (t => .8 + 5 * smooth(5.5, 8.5, t) + 34 * smooth(8.2, 13.5, t) - 36 * smooth(15.4, 16.2, t)), DS = 60, dist = [0]; for (let i = 1; i < 24 * DS; i++) dist[i] = dist[i - 1] + (o.signed ? spd(i / DS) : max(spd(i / DS), .5)) / DS;
  const place = (r, t, out) => { if (r.drift) { let k = clamp((t - r.t0) / (r.t1 - r.t0)); if (r.e) k = 1 - (1 - k) ** r.e; return out.set(mix(r.a[0], r.b[0], k) * (r.k === 1 ? o.ck.U.uKx.value : o.ck.U.uKx.value), mix(r.a[1], r.b[1], k) + sin(k * 3) * .03, mix(r.a[2], r.b[2], k)); }
    const d = r.v * (r.t - t); if (r.hit) return out.set(r.hit.x * o.ck.U.uKx.value, -.205 + .8137 * r.hit.s, -1.12 + .5813 * r.hit.s).addScaledVector(F, max(d, 0) + r.s * .8); return out.set(r.x * (.55 + .45 * o.ck.U.uKx.value), r.y, -.9).addScaledVector(F, d); };
  const px = (cam, w, out) => { out.copy(w).applyMatrix4(cam.matrixWorldInverse); const z = -out.z; if (z < .06) return 0; const e = cam.projectionMatrix.elements; const x = (e[0] * out.x + e[8] * out.z) / z, y = (e[5] * out.y + e[9] * out.z) / z; out.set(x * resX / 2, y * resY / 2, z); return z; };
  const api = {
    MP, mR, scene: [tS, fc], rocks: all, passes: pieces.map(r => ({ t: r.t, x: r.x, y: r.y, s: r.s, v: r.v })),
    resize(W, H) { resX = W; resY = H; sU.uRes.value.set(W, H); },
    update(t, dt, snap, c) {
      const { cam, P, qi, S } = c, gl = low(), SHU = gl ? .004 : 1 / 72; sU.uPic.value.set(-E.pic.x, -E.pic.y, E.pic.x, E.pic.y);
      // where things come from: the direction of flight, seen from the ship
      o.path(t + .05, W1); o.path(t - .05, W2); W1.sub(W2).normalize().applyQuaternion(qi); F.set(0, 0, -1); if (!o.ahead) F.lerp(W1, .55).normalize(); F.y = clamp(F.y, -.06, .10); F.normalize();
      const far_ = o.range || 150, when = r => r.abs ? c.at : t; act.length = 0; for (const r of all) { const q = when(r); if (c.over && !r.abs) continue; if (r.drift ? q < r.t0 || q > r.t1 : r.v < 0 ? q < r.t - .12 || (r.t - q) * r.v > far_ : q > r.t + (r.hit ? 0 : .12) || (r.t - q) * r.v > far_ || q < (o.from || 0)) continue; act.push(r); } act.sort((a, b) => (a.drift ? -9 : a.t) - (b.drift ? -9 : b.t));
      let ns = 0, nc = 0; nT = 0; const put = (A, B, C, i, a, b, k) => { A.array.set(a, i * 4); B.array.set(b, i * 4); C.array.set(k, i * 4); };
      const camFocus = 1 / 2.2; // focus sits a little outside the window
      for (const r of act) { if (nT >= NT - 2) break; const t = when(r);
        const z0 = px(cam, place(r, t, v), p0); if (!z0) continue; v2.copy(v).sub(cam.position); const far = v2.length(); const z1 = px(cam, place(r, t - SHU, v), p1); const fpx = cam.projectionMatrix.elements[5] * resY / 2, R0 = r.s * 1.18 * fpx / z0, R1 = r.s * 1.18 * fpx / max(z1, .06); if (R0 < .4) continue;
        const i = nT++, sc = clamp(R0 * 1.15 / (TS / 2), .16, 1); qr.setFromAxisAngle(r.ax, r.ph + r.w * t); aT.array.set([i, r.seed, r.k, sc], i * 4); aQ.array.set([qr.x, qr.y, qr.z, qr.w], i * 4); v2.normalize(); aD.array.set([v2.x, v2.y, v2.z], i * 3); aL.array.set([(r.drift ? .10 : .75) / (1 + far * far / 90), r.h * 1.0, 0, 0], i * 4);
        const coc = abs(1 / z0 - camFocus) * .0085 * fpx * (r.drift ? 1.0 : .35), al = (r.drift ? smooth(r.t0, r.t0 + .35, t) * smooth(r.t1, r.t1 - .35, t) : smooth(far_, far_ * .4, (r.t - t) * r.v)) * S.fade * (1 - S.flash), a = [p0.x, p0.y, z1 ? p1.x : p0.x, z1 ? p1.y : p0.y], b = [R0, min(R1, R0 * 1.6) || R0, min(coc, R0 * .55), al], k = [i, 0, 1, sc];
        if (r.drift) { if (nc < MAXS) put(cA, cB, cC, nc++, a, b, k); } else if (ns < MAXS) put(sA, sB, sC, ns++, a, b, k); }
      // splinters share two tiles
      const back = o.heal && c.at > o.heal[0] ? (o.heal[1] - c.at) * 1.5 : null, age = q => back !== null ? back - q.i * .012 : t - q.t, alive = c.clean ? [] : SH.filter(q => age(q) > 0 && age(q) < 1.6 && (!gl || q.i < 6)); if (alive.length) for (let j = 0; j < 2; j++) { const i = NT - 2 + j; qr.setFromAxisAngle(v.set(.6, .7 - j, .3).normalize(), t * (5 + j * 3)); aT.array.set([i, 41.3 + j * 7, 2, .5], i * 4); aQ.array.set([qr.x, qr.y, qr.z, qr.w], i * 4); aD.array.set([0, 0, -1], i * 3); aL.array.set([.35, 0, 0, 0], i * 4); }
      for (const q of alive) { const g0 = age(q), at = (a, out) => { a = max(a, 0); const k = (1 - exp(-a * 1.1)) / 1.1; return out.copy(q.p).multiply(W2.set(o.ck.U.uKx.value, 1, 1)).addScaledVector(q.v, k * (gl ? .6 : 1)); }; const z0 = px(cam, at(g0, v), p0), z1 = px(cam, at(g0 - SHU, v), p1); if (!z0 || nc >= MAXS) continue; const fpx = cam.projectionMatrix.elements[5] * resY / 2, R0 = q.s * 1.4 * fpx / z0, coc = abs(1 / z0 - 1 / 1.05) * .0060 * fpx; put(cA, cB, cC, nc++, [p0.x, p0.y, z1 ? p1.x : p0.x, z1 ? p1.y : p0.y], [R0, z1 ? q.s * 1.4 * fpx / z1 : R0, min(coc, R0 * .8), smooth(1.6, .9, g0)], [NT - 2 + q.tile, q.w * g0, 1.4, .5]); }
      api.tiles = nT > 0 || alive.length > 0; tg.instanceCount = alive.length ? NT : nT; if (alive.length) for (let i = nT; i < NT - 2; i++) aT.array.set([i, 1, 3, 0], i * 4);
      for (const a of [aT, aQ, aD, aL]) a.needsUpdate = true; sg.instanceCount = ns; sg2.instanceCount = nc; near[0].visible = near[1].visible = ns > 0; cabin.visible = nc > 0; for (const a of [sA, sB, sC]) a.needsUpdate = ns > 0; for (const a of [cA, cB, cC]) a.needsUpdate = nc > 0;
      // grit
      const i = clamp(t * DS, 0, dist.length - 2), k = floor(i), D = mix(dist[k], dist[k + 1], i - k), sp = max(o.signed ? abs(spd(t)) : spd(t), .5); gU.uDist.value = D; gU.uLen.value = sp * (gl ? .004 : .016); W1.copy(F).negate(); W2.set(0, 1, 0).cross(W1).normalize(); v.crossVectors(W1, W2); gU.uF.value.makeBasis(W2, v, W1); gU.uA.value = 1.3 * S.fade * (1 - S.focus * .9) * (1 - S.flash) * (o.gritK ? o.gritK(t) : 1 - .75 * smooth(15.4, 16.4, t));
      // moon: the box on screen that holds it
      if (!o.ahead) { v.copy(MP).sub(P); const d = v.length(); v.applyQuaternion(qi).applyMatrix4(m4.extractRotation(cam.matrixWorldInverse)); const z = -v.z, e = cam.projectionMatrix.elements, th = asin(min(mR / d, .98)); let vis = z > d * .12 && t < 10.2; if (vis) { const x = (e[0] * v.x + e[8] * v.z) / z, y = (e[5] * v.y + e[9] * v.z) / z, cz = z / d, ext = tan(min(th * 1.9 + .004, 1.25)) / (cz * cz) + .002; mU.uBox.value.set(x, y, min(ext * e[0], 3), min(ext * e[5], 3)); vis = x - ext * e[0] < 1 && x + ext * e[0] > -1;
          o.path(t - SHU, W1); v2.copy(MP).sub(W1).applyQuaternion(qi).applyMatrix4(m4); const z2 = -v2.z; mU.uSh.value.set(x - (e[0] * v2.x + e[8] * v2.z) / z2, y - (e[5] * v2.y + e[9] * v2.z) / z2); const s = mU.uSh.value.length(); if (s > .12) mU.uSh.value.multiplyScalar(.12 / s); }
        moon[0].visible = vis; const B = mU.uBox.value; moon[1].visible = vis && (B.y + B.w > E.pic.y || abs(B.x) + B.z > E.pic.x); mU.uGain.value = S.gain * .62 * (.45 + .55 * smooth(.5, 0, S.focus)); mU.uBlur.value = S.focus * d * .012; mU.uDark.value = 1 - S.focus * .55; }
    },
    render() { if (!api.tiles) return; R.setRenderTarget(rt); R.clear(); R.render(tS, fc); R.setRenderTarget(null); }
  };
  api.rt = rt; return api;
}
