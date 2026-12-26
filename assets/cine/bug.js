// The bug of scene 5: a beetle of black lacquer with red light inside. It is modelled as a real solid in a small picture of its own every frame (rays that march to
// the surface), so it can walk over a planet or sit huge on the windshield, and is then drawn along its path during the shutter time.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass } from './blackhole.js';

const { PI, sin, max, floor } = Math, V = (x, y, z) => new T.Vector3(x, y, z), EXT = 1.62;      // the picture shows this many body half-lengths to every side
const LEG = [[.28, .50, .98, .98], [.33, .16, 1.22, .06], [.31, -.14, 1.06, -.94]], GAIT = .34 / .6;      // hip x y, foot x y; way per step

export function makeBug(R, o) {
  const SIZE = o.small ? 224 : 352, mkT = n => new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }), rts = [SIZE >> 1, SIZE * 8 / 11 & -16, SIZE].map(mkT), rt = rts[2];      // the smallest one that is as fine as the screen is used
  // first a very coarse look, one ray for each square of the picture: where is it empty, and how far may the fine rays jump at once
  const CN = 44, CR = (EXT / CN * Math.SQRT2 + EXT * 2 / (SIZE >> 1) * 1.3 + .012).toFixed(4), rtC = new T.WebGLRenderTarget(CN, CN, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const U = { tN: o.tN, uB: { value: new T.Matrix3() }, uF: { value: V(0, 0, -1) }, uL: o.ck.U.uL, uLC: o.ck.U.uLC, uJ: { value: Array.from({ length: 24 }, () => V(0, 0, 0)) }, uT: { value: 0 }, uWing: { value: 0 }, uWire: { value: 0 }, uGlow: { value: 1 }, uBad: { value: 0 }, uSeed: { value: 0 }, uPx: { value: EXT * 2 / SIZE }, uLook: { value: new T.Vector2(0, 0) }, tC: { value: rtC.texture } };
  const SOLID = `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform mat3 uB; uniform vec3 uF,uL,uLC,uJ[24]; uniform float uT,uWing,uWire,uGlow,uBad,uSeed,uPx; uniform vec2 uLook; uniform sampler2D tC; varying vec2 vU;
    const vec3 ERR=vec3(1.,.085,.045), GRN=vec3(.16,1.,.42);
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float cap(vec3 p, vec3 a, vec3 b, float r, float s){ vec3 e=b-a, q=p-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(r,s,h); }
    float ell(vec3 p, vec3 r){ float k=length(p/r); return k*(k-1.)/max(length(p/(r*r)),1e-3); }
    float sm(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
    vec4 LF; vec3 A0,A1,A2,A3; vec3 lift(vec3 q){ vec3 h=q-vec3(.03,.36,.30); h=vec3(h.x*LF.x+h.y*LF.y,-h.x*LF.y+h.y*LF.x,h.z); h=vec3(h.x,h.y*LF.z-h.z*LF.w,h.y*LF.w+h.z*LF.z); return h+vec3(.03,.36,.30); }
    vec3 feel(float s, bool tip){ return tip?vec3((.62+.10*sin(uT*3.1+s*1.7))*s+uLook.x*.30,1.42+uLook.y*.22,.40+.08*sin(uT*2.7+s)):vec3((.34+.05*sin(uT*3.1+s))*s+uLook.x*.12,1.16+uLook.y*.10,.50+.04*sin(uT*2.3+s*2.)); }
    void once(){ LF=vec4(cos(uWing*1.05),sin(uWing*1.05),cos(uWing*.55),sin(uWing*.55)); A0=feel(-1.,false); A1=feel(-1.,true); A2=feel(1.,false); A3=feel(1.,true); }
    vec3 PARTS;      // distance to the wing cases, to the rest of the body, to the legs
    float map(vec3 p){ float s=p.x<0.?-1.:1.; vec3 q=vec3(abs(p.x),p.yz), h=lift(q);
      float e=ell(h-vec3(0.,-.30,.25),vec3(.52,.76,.37)); if(e<.06) e=max(e,.004-h.x)+.012*exp(-h.x*h.x*1500.)+.0065*sin(h.x*44.)*smoothstep(.50,.30,h.x)*smoothstep(-1.0,-.75,h.y)*smoothstep(.40,.20,h.y); e=max(e,.07-h.z);
      float b=ell(p-vec3(0.,-.28,.20),vec3(.42,.70,.17)), t=ell(p-vec3(0.,.47,.27),vec3(.40,.245,.25)); { float z=(p.y-.36)*33.3; t+=.012*exp(-z*z); } float hd=ell(p-vec3(0.,.78,.21),vec3(.235,.19,.155)); b=sm(b,sm(t,hd,.03),.02);
      b=min(b,length(q-vec3(.165,.86,.245))-.072); vec3 m=vec3(q.x,p.yz); b=min(b,min(cap(m,vec3(.075,.92,.16),vec3(.125,1.06,.13),.034,.026),cap(m,vec3(.125,1.06,.13),vec3(.035,1.15,.12),.026,.007)));
      if(p.y>.62){ vec3 a0=vec3(.10*s,.90,.27), a1=s<0.?A0:A2, a2=s<0.?A1:A3; b=min(b,min(cap(p,a0,a1,.022,.017),cap(p,a1,a2,.017,.011))); } else b=min(b,.28+(.62-p.y));
      float l=9.; int k0=s<0.?0:12; for(int i=0;i<3;i++){ int k=k0+i*4; vec3 A=uJ[k], B=uJ[k+1], C=uJ[k+2], F=uJ[k+3]; l=min(l,min(cap(p,A,B,.075,.052),min(cap(p,B,C,.050,.026),cap(p,C,F,.024,.010)))); } PARTS=vec3(e,b,l); return min(e,min(b,l)); }
    vec3 rtv,upv; void rays(vec2 u, float o, out vec3 ro, out vec3 rd, out float t, out float te){ vec3 f=normalize(uF); rtv=normalize(cross(f,vec3(0.,1.,0.))); upv=cross(rtv,f); ro=((rtv*u.x+upv*u.y)*${EXT.toFixed(2)}-f*3.)*uB; rd=f*uB; vec3 iv=1./(rd+vec3(1e-5)), ta=(vec3(-1.5,-1.3,-.62)-o-ro)*iv, tb=(vec3(1.5,1.62,1.1)+o-ro)*iv, t0=min(ta,tb), t1=max(ta,tb); t=max(t0.x,max(t0.y,t0.z)); te=min(t1.x,min(t1.y,t1.z)); }`;
  const matC = fsMat(U, SOLID + `void main(){ once(); vec3 ro,rd; float t,te,s=-1.; rays(vU*2.-1.,.09,ro,rd,t,te); if(te>t){ for(int i=0;i<40;i++){ float d=map(ro+rd*t); if(d<${CR}){ s=max(t-.006,0.); break; } t+=max((d-${CR})*.86,.012); if(t>te) break; } } gl_FragColor=vec4(s,0.,0.,1.); }`); matC.name = 'bug, coarse';
  const mat = fsMat(U, SOLID + `
    void main(){ once(); vec2 u=vU*2.-1.; { vec2 g=floor(vU*13.); float h=h1(g+floor(uSeed)); if(h<uBad*.55) u=(floor(vU*52.)+.5)/52.*2.-1.; }      // some squares of it have lost their detail
      vec3 ro,rd,l=uL*uB; float t,te,px=uPx,dm=9.,cov=0.,go=texelFetch(tC,ivec2(clamp((u*.5+.5)*${CN}.,0.,${CN - 1}.)),0).r; rays(u,0.,ro,rd,t,te); vec3 c=vec3(0.), p=vec3(0.); float al=0.; bool hit=false; t=max(t,go);
      if(te>t&&go>-.5){ for(int i=0;i<46;i++){ p=ro+rd*t; float d=map(p); dm=min(dm,d); if(d<.004){ hit=true; break; } t+=d*.86; if(t>te) break; } }
      cov=hit?1.:smoothstep(px*1.3,0.,dm);
      if(cov>0.){ map(p); vec3 parts=PARTS; vec2 e=vec2(1.,-1.); float q=.006; vec3 n=normalize(e.xyy*map(p+e.xyy*q)+e.yyx*map(p+e.yyx*q)+e.yxy*map(p+e.yxy*q)+e.xxx*map(p+e.xxx*q)), hv=normalize(l-rd); float nv=max(dot(n,-rd),0.), nl=max(dot(n,l),0.), ao=clamp(map(p+n*.13)/.13,0.,1.)*.75+.25; vec3 r=reflect(rd,n);
        bool shell_=parts.x<parts.y&&parts.x<parts.z, leg=parts.z<parts.y&&!shell_; vec4 N=textureLod(tN,p*.62+.3,0.), M=textureLod(tN,p*1.9+.1,0.); vec3 q3=vec3(abs(p.x),p.yz), h=lift(q3);
        // black lacquer: a hard highlight, a soft one, and colours like oil at a flat angle
        vec3 film=mix(vec3(.9,.10,.06),vec3(.08,.42,.50),.5+.5*sin(nv*9.+p.y*3.+N.r*4.)), base=vec3(.012,.010,.012)+vec3(.030,.012,.010)*N.g; c=uLC*(base*2.2*nl+(pow(max(dot(n,hv),0.),160.)*5.+pow(max(dot(n,hv),0.),18.)*.16)*(leg?.5:1.))*ao;
        float lamp=smoothstep(.62,.98,r.z)*.05+smoothstep(.2,.9,dot(r,normalize(vec3(-.35,.3,.88))))*.035; c+=film*(pow(1.-nv,3.)*.34+lamp)*ao+vec3(1.,.93,.85)*(pow(max(dot(r,normalize(vec3(-.42,.36,.83))),0.),70.)*2.6+pow(max(dot(r,normalize(vec3(-.30,.55,.78))),0.),9.)*.11)*(leg?.35:1.)*ao+vec3(.42,.62,.95)*smoothstep(.35,.95,dot(r,normalize(vec3(.62,.55,.45))))*.14*(leg?.4:1.)*ao;
        // light inside: between the wing cases, in thin cracks, at the joints, in the eyes
        float beat=.72+.28*sin(uT*7.), crack=smoothstep(.79,.97,N.b*.55+M.b*.45), g=0.; if(shell_) g=exp(-h.x*h.x*2600.)*smoothstep(-1.02,-.8,h.y)*1.25+crack*crack*.55; else if(!leg) g=crack*crack*.35+exp(-pow((p.y-.63)/.022,2.))*.40; else { int k0=p.x<0.?0:12; for(int i=0;i<3;i++){ int k=k0+i*4; vec3 a=p-uJ[k+1], b=p-uJ[k+2]; g+=.55*exp(-dot(a,a)*220.)+.35*exp(-dot(b,b)*420.); } }
        c+=ERR*g*beat*uGlow*3.4; float eye=smoothstep(.095,.075,length(q3-vec3(.165,.86,.245))); c+=mix(ERR*1.6,vec3(1.,.22,.10)*4.6,smoothstep(.62,.98,nv))*eye*uGlow;
        // once it is caught, the bug itself turns into a wireframe
        if(uWire>0.){ vec3 z=abs(fract(p*7.)-.5), w=1.-abs(n); float ln=max(smoothstep(.43,.49,z.x)*w.x,max(smoothstep(.43,.49,z.y)*w.y,smoothstep(.43,.49,z.z)*w.z)); c=mix(c,GRN*(ln*3.6+.05+pow(1.-nv,2.)*.8),uWire); }
        al=cov; c*=cov; }
      // the thin wings under the cases, a blur of beats
      if(uWing>.02&&abs(rd.z)>.05){ float tw=(.42-ro.z)/rd.z; if(tw<t||!hit){ vec3 w=ro+rd*tw; vec2 e=vec2(abs(w.x)-.08,w.y-.22); float r=length(e), a=atan(e.x,-e.y); float fan=smoothstep(1.42,1.30,r*(1.+.10*sin(a*9.)))*smoothstep(.15,.45,a)*smoothstep(2.1,1.7,a); vec4 n=textureLod(tN,vec3(a*.30,r*.16,floor(uSeed*4.)*.17),0.); fan*=uWing*(.35+.65*smoothstep(.45,.8,n.r)+1.2*smoothstep(.62,.9,n.b)); c+=(ERR*.55+vec3(.10,.30,.34)*.5)*fan; al=max(al,fan*.28); } }
      gl_FragColor=vec4(min(c,vec3(40.)),al); }`); mat.name = 'bug';

  /* ---------- the bug on the screen: once inside the picture, once over the film bars ---------- */
  const S = { tB: { value: rt.texture }, uSz: { value: SIZE }, uRes: { value: new T.Vector2(1, 1) }, uPic: { value: new T.Vector4(-1, -1, 1, 1) }, uA: { value: new T.Vector4(0, 0, 0, 0) }, uR: { value: new T.Vector2(1, 1) }, uBl: { value: 0 }, uAl: { value: 1 }, uZ: { value: .5 }, uGl: { value: 0 }, uSd: { value: 0 }, uPop: { value: 0 }, uGlowC: { value: new T.Color(1, .085, .045) }, uHalo: { value: 1 }, uN: { value: 10 } }, q4 = new T.PlaneGeometry(2, 2);
  const mk = m => new T.ShaderMaterial({ uniforms: S, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `uniform vec2 uRes,uR; uniform vec4 uA; uniform float uBl,uZ; varying vec2 vP; void main(){ vec2 d=uA.xy-uA.zw; float l=length(d); vec2 u=l>.5?d/l:vec2(1.,0.), v=vec2(-u.y,u.x), m=(uA.xy+uA.zw)*.5; float r=max(uR.x,uR.y)*1.45+uBl*1.6+3.; vec2 p=m+u*position.x*(l*.5+r)+v*position.y*r; vP=p; gl_Position=vec4(p/uRes*2.,uZ,1.); }`,
    fragmentShader: `precision highp float; uniform sampler2D tB; uniform vec2 uRes,uR; uniform vec4 uA,uPic; uniform float uBl,uAl,uGl,uSd,uPop,uHalo,uSz,uN; uniform vec3 uGlowC; varying vec2 vP; float h1(float n){ return fract(sin(n*91.7)*43758.5); }
      void main(){ vec2 n=vP/uRes*2.; bool in_=n.x>uPic.x&&n.x<uPic.z&&n.y>uPic.y&&n.y<uPic.w; ${m ? 'if(in_||n.y<uPic.y) discard;' : 'if(!in_) discard;'}
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), b=floor((vP.y-uA.y)/max(uR.x*.085,3.)), sl=step(1.-.42*uGl,h1(b*1.7+floor(uSd)))*(h1(b+floor(uSd)*3.1)-.5)*uR.x*1.1*uGl; vec4 s=vec4(0.);
        for(int i=0;i<10;i++){ if(float(i)>=uN) break; float k=(float(i)+j)/uN, r=mix(uR.x,uR.y,k), a=float(i)*2.39996+j*6.28; vec2 q=(vP-mix(uA.xy,uA.zw,k)+vec2(sl,0.)+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/uN)*uBl)/r; if(abs(q.x)<.985&&abs(q.y)<.985) s+=textureLod(tB,q*.5+.5,clamp(log2(uSz*(.5+uBl*.3)/r),0.,5.)); } s/=uN;
        vec2 q=(vP-uA.xy+vec2(sl,0.))/uR.x; if(uGl>.01){ vec2 o=vec2(.05+.10*uGl,0.); float a=max(abs(q.x)+o.x,abs(q.y))<.97?1.:0.; vec4 x=textureLod(tB,(q+o)*.5+.5,1.), y=textureLod(tB,(q-o)*.5+.5,1.); s.rgb+=a*uGl*(vec3(1.,.05,.03)*x.a*.35*(1.-s.a)+vec3(.05,.7,.8)*y.a*.22*(1.-s.a)); }
        float r=length(q); s.rgb+=uGlowC*uHalo*(.075*exp(-r*r*2.6)+.020*exp(-r*2.2))*(1.-s.a*.6)*smoothstep(1.45,.9,r); s*=uAl;
        if(uPop>.001){ vec2 z=abs(vP-uA.xy)/uRes.y; float d=length(z); s.rgb+=(vec3(.70,1.,.82)*(exp(-d*d*9e3)*26.+exp(-d*70.)*2.2)+vec3(.16,1.,.42)*(exp(-d*13.)*.55+exp(-z.y*900.)*exp(-z.x*16.)*3.))*uPop; }
        if(max(s.a,max(s.r,max(s.g,s.b)))<.0015) discard; gl_FragColor=s; }` });
  const in_ = new T.Mesh(q4, mk(0)), out = new T.Mesh(q4, mk(1)); in_.renderOrder = 12; out.renderOrder = 43.5; in_.frustumCulled = out.frustumCulled = false; in_.material.name = 'bug on the glass'; out.material.name = 'bug over the bars';

  const J = U.uJ.value; let on = true;
  return {
    U, S, meshes: [in_, out], mat, rt, EXT, get on() { return on; }, set on(v) { on = v; },
    resize(W, H) { S.uRes.value.set(W, H); },
    // which of the two pictures is needed at all, and how fine the blur has to be
    place(show) { const a = S.uA.value, r = S.uR.value, b = S.uBl.value, w = S.uRes.value.x / 2, h = S.uRes.value.y / 2, z = S.uPic.value, way = Math.hypot(a.x - a.z, a.y - a.w), R0 = max(r.x, r.y) * 1.45 + b * 1.6 + 3 + way; S.uN.value = Math.min(10, Math.ceil(2 + way / 2 + Math.abs(r.x - r.y) / 2 + b)); in_.visible = show;
      out.visible = show && ((z.x > -.999 && a.x - R0 < z.x * w) || (z.z < .999 && a.x + R0 > z.z * w) || (z.w < .999 && a.y + R0 > z.w * h)); },
    // the feet: three stand, three swing. D = way walked in body half-lengths, fly = 1: legs hang in the air
    legs(D, fly, t) { for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) { const g = s ? 1 : -1, [hx, hy, fx, fy] = LEG[i], ph = D / GAIT + (i + s) % 2 * .5, u = ph - floor(ph); let y, z = 0; if (u < .6) y = .5 - u / .6; else { const w = (u - .6) / .4; y = -.5 + w * w * (3 - 2 * w); z = .20 * sin(PI * w); }
        const X = g * (fx * (1 - .22 * fly)), Y = fy + y * .34 * (1 - fly) - .16 * fly + .05 * fly * sin(t * 23 + i * 2 + s), Z = z * (1 - fly) - .34 * fly, k = s * 12 + i * 4; J[k].set(g * hx, hy, .19); J[k + 1].set(g * hx + (X - g * hx) * .46, hy + (Y - hy) * .40, .56 + z * .6 - .20 * fly); J[k + 2].set(X + (g * hx - X) * .17, Y + (hy - Y) * .15, Z + .14); J[k + 3].set(X, Y, Z); } },
    render() { if (!on) return; const w = max(S.uR.value.x, S.uR.value.y) * 2, t = w < rts[0].width * 1.1 ? rts[0] : w < rts[1].width * 1.1 ? rts[1] : rt; S.tB.value = t.texture; S.uSz.value = t.width; U.uPx.value = EXT * 2 / t.width; pass(R, matC, rtC); pass(R, mat, t); R.setRenderTarget(null); }
  };
}
